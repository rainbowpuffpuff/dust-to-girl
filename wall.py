"""Makes the pictures of the README.

    python wall.py          everything (about a minute with a graphics card, some minutes without one)
    python wall.py wall     only one of them: wall, minus, words, silence, years
"""

import json
import sys
from pathlib import Path

import numpy as np
import torch
from PIL import Image

from model import STEPS, computer, load, picture_left
from paint import DUST, handful, paint, switches, without
from pictures import WALL, grains, sheet, show, write

HERE = Path(__file__).resolve().parent
OUT = HERE / "pictures"
COLOURS = [(38, 68, 146), (60, 60, 150), (98, 46, 150), (31, 122, 82), (170, 110, 20), (196, 50, 32)]


def run(painter, dust, wishes, loud=2.0):
    """Every guess on the way, and the finished pictures. A wish is a list of words."""
    device = next(painter.parameters()).device
    a = torch.cat([switches(painter, w) for w in wishes]).to(device)
    b = torch.cat([switches(painter, without(w)) for w in wishes]).to(device)
    steps = list(paint(painter, dust.to(device), a, b, loud))
    return torch.stack([g for g, _ in steps], 1).cpu().numpy(), steps[-1][1].cpu().numpy()


def wall(painter):
    """Every row starts with the same dust. From left to right he wipes, from top to bottom I get louder."""
    loud, wipes, s, g, side, head = [0, 1, 2, 4, 8, 30], [5, 10, 15, 20, 30, 50], 170, 14, 130, 56
    guesses, _ = run(painter, handful(DUST).repeat(len(loud), 1, 1, 1), [["girl", "pearl earring"]] * len(loud), loud)
    image = Image.new("RGB", (side + 7 * (s + g) + g, head + len(loud) * (s + 2 * g)), WALL)
    write(image, side + g + s // 2, head // 2, "DUST", 24)
    for c, n in enumerate(wipes):
        write(image, side + g + (c + 1) * (s + g) + s // 2, head // 2, f"{n} wipes", 24)
    for r, colour in enumerate(COLOURS):
        y = head + r * (s + 2 * g)
        image.paste(colour, (0, y, image.width, y + s + 2 * g))
        write(image, side // 2 + 4, y + g + s // 2, f"x {loud[r]:g}", 40)
        image.paste(grains(handful(DUST)[0].numpy(), s), (side + g, y + g))
        for c, n in enumerate(wipes):
            image.paste(show(guesses[r, n - 1], s), (side + g + (c + 1) * (s + g), y + g))
    image.save(OUT / "wall.png")


def words(painter):
    """The same dust, other words."""
    wishes = [["girl"], ["girl", "pearl earring"], ["girl", "headscarf"], ["girl", "pearl earring", "headscarf"], ["old", "girl"]]
    wishes += [["child"], ["man"], ["man", "beard"], ["man", "hat"], ["old", "man", "beard"]]
    _, done = run(painter, handful(DUST).repeat(len(wishes), 1, 1, 1), wishes)
    sheet([show(p, 256) for p in done], 5, [" + ".join(w) for w in wishes]).save(OUT / "words.png")


def silence(painter):
    """Many handfuls of dust, and nobody says a word. That is what he paints when you leave him alone."""
    done = []
    for i in range(0, 200, 40):
        _, some = run(painter, torch.cat([handful(n) for n in range(i, i + 40)]), [[]] * 40, 0.0)
        done += [show(p) for p in some]
    sheet(done, 20, gap=4).save(OUT / "silence.jpg", quality=90)


def years(painter):
    """The same handfuls of dust, painted by him at different ages. Out of the diary he kept while he was learning."""
    folder = HERE / "my_painter"
    pages, rows, s, side = json.loads((folder / "diary.json").read_text())["pages"], [], 128, 190
    want = [0, 60, 180, 600, 1800, 3600, 3 * 3600, 1e9]
    chosen = sorted({min(range(len(pages)), key=lambda p: abs(pages[p]["seconds"] - t)) for t in want})
    image = Image.new("RGB", (side + 10 * (s + 6) + 6, len(chosen) * (s + 6) + 6), WALL)
    for r, p in enumerate(chosen):
        t, y = pages[p]["seconds"], 6 + r * (s + 6)
        write(image, side // 2, y + s // 2, "new" if t < 1 else f"{t:.0f} seconds" if t < 100 else f"{t / 60:.0f} minutes" if t < 5400 else f"{t / 3600:.0f} hours", 24)
        for c, face in enumerate(np.load(folder / f"page_{p:02d}.npy")[[0, 1, 2, 16, 17, 18, 32, 33, 48, 52]]):
            image.paste(Image.fromarray(face), (side + 6 + c * (s + 6), y))
    image.save(OUT / "years.jpg", quality=92)


def main():
    makers = {f.__name__: f for f in (wall, words, silence, years)}
    painter = load(HERE / "painter.pt", computer())
    OUT.mkdir(exist_ok=True)
    for name in sys.argv[1:] or makers:
        makers[name](painter)
        print("made", name)


if __name__ == "__main__":
    main()
