"""Packs the painter for the web page: docs/model/painter.onnx and manifest.json.

    python export.py                          painter.pt, half the digits (about 60 MB)
    python export.py --painter my_painter.pt

A browser can't read Python. So we write down every single multiplication he does in a file format that browsers understand (ONNX).
Afterwards we ask both, the original and the copy, the same questions and compare the answers.
"""

import argparse
import json
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn

from model import SIZE, STEPS, load, picture_left

HERE = Path(__file__).resolve().parent


class ForTheBrowser(nn.Module):
    """Outside normal numbers, inside short ones (16 bits). Only the dustiness stays exact, it is too fine for short numbers."""

    def __init__(self, painter, short=True):
        super().__init__()
        self.painter, self.short = painter, short

    def forward(self, x, t, w):
        told = self.painter.told(t, w)
        change = self.painter.think(x.half(), told.half()).float() if self.short else self.painter.think(x, told)
        left = picture_left(t)[:, None, None, None]
        return left.sqrt() * x - (1 - left).sqrt() * change


def pack(painter, path, short=True):
    painter = painter.half() if short else painter.float()
    x, t, w = torch.randn(2, 3, SIZE, SIZE), torch.tensor([500.0, 900.0]), torch.zeros(2, len(painter.words))
    torch.onnx.export(
        ForTheBrowser(painter, short).eval(), (x, t, w), str(path), dynamo=False, opset_version=18,
        input_names=["x", "t", "w"], output_names=["guess"], dynamic_axes={name: {0: "B"} for name in ("x", "t", "w", "guess")},
    )  # fmt: skip


@torch.no_grad()
def compare(painter, path):
    """The same dust and the same words for both. How far apart are the answers, on a scale from -1 to 1?"""
    import onnxruntime

    copy = onnxruntime.InferenceSession(str(path), providers=["CPUExecutionProvider"])
    painter, dice = painter.float(), torch.Generator().manual_seed(1)
    worst, mean = 0.0, []
    for step in (1000, 900, 700, 500, 300, 100, 20):
        x = torch.randn((2, 3, SIZE, SIZE), generator=dice)
        t = torch.full((2,), float(step))
        w = (torch.rand((2, len(painter.words)), generator=dice) < 0.3).float()
        apart = np.abs(painter(x, t, w).numpy() - copy.run(["guess"], {"x": x.numpy(), "t": t.numpy(), "w": w.numpy()})[0])
        worst, mean = max(worst, float(apart.max())), mean + [float(apart.mean())]
    return worst, float(np.mean(mean))


def contents(painter, version, wipes=50, **more):
    """What the web page has to know about him."""
    steps = torch.linspace(STEPS, 0, wipes + 1, dtype=torch.float64)
    return {
        "version": version, "size": SIZE, "channels": 3, "words": painter.words,
        "t": steps.tolist(), "ab": [float(f"{v:.8g}") for v in picture_left(steps).tolist()],
        "inputs": {"x": ["B", 3, SIZE, SIZE], "t": ["B"], "w": ["B", len(painter.words)]}, "outputs": {"guess": ["B", 3, SIZE, SIZE]},
        "numbers": sum(p.numel() for p in painter.parameters()), "maps": {}, **more,
    }  # fmt: skip


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("--painter", type=Path, default=HERE / "painter.pt")
    ask.add_argument("--out", type=Path, default=HERE / "docs" / "model")
    ask.add_argument("--version", type=int, help="default: one more than the version that is there")
    ask.add_argument("--note", default="", help="a sentence for the manifest")
    o = ask.parse_args()

    o.out.mkdir(parents=True, exist_ok=True)
    there = o.out / "manifest.json"
    old = json.loads(there.read_text()) if there.exists() else {}
    painter = load(o.painter)
    new = o.out / "painter.part.onnx"
    pack(painter, new)
    worst, mean = compare(load(o.painter), new)
    print(f"{new.stat().st_size / 1e6:.1f} MB. Copy and original differ by {mean:.5f} on average, {worst:.4f} at most (on a scale from -1 to 1)")

    # First the numbers, then the list of contents, each one in a single move, so nobody ever reads half a file.
    told = contents(painter, o.version or old.get("version", 0) + 1, dust=old.get("dust", {}), note=o.note, difference={"mean": mean, "worst": worst})
    (o.out / "manifest.part.json").write_text(json.dumps(told, indent=1))
    new.rename(o.out / "painter.onnx")
    (o.out / "manifest.part.json").rename(there)
    print("saved", o.out / "painter.onnx", "version", told["version"])


if __name__ == "__main__":
    main()
