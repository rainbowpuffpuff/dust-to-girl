"""Paints the pearl out.

    python twins.py

Girls with a pearl are different from other girls in many ways: finer clothes, hair pinned up, other centuries. If we only showed him
those, "pearl earring" would also mean velvet and curls. So for every girl with a pearl we make a twin: the same picture, only without
the pearl. He sees both, one with the word and one without. What's the difference? Nothing but the pearl.

Needs the portraits, words.npy and pearl_box.npy (where the pearls hang, one box for each ear), makes twins.npz.
"""

import json
import sys
from pathlib import Path

import numpy as np

from unpack import faces

HERE = Path(__file__).resolve().parent


def paint_over(face, box):
    """The spot inside the box gets its colours from its edge: every dot moves towards the average of its four neighbours, again and again."""
    x0, y0, x1, y1 = box
    top, left, bottom, right = max(0, y0 - 3), max(0, x0 - 3), min(128, y1 + 3), min(128, x1 + 3)
    patch = face[top:bottom, left:right].astype(np.float32)
    y, x = np.mgrid[top:bottom, left:right]
    middle_y, middle_x, high, wide = (y0 + y1 - 1) / 2, (x0 + x1 - 1) / 2, (y1 - y0) / 2 + 1.2, (x1 - x0) / 2 + 1.2
    hole = ((y - middle_y) / high) ** 2 + ((x - middle_x) / wide) ** 2 < 1.35
    hole[[0, -1]] = hole[:, [0, -1]] = False
    grain = patch - blur(patch)  # paintings are never perfectly smooth
    patch[hole] = patch[~hole].mean(0)
    for _ in range(400):
        around = (np.roll(patch, 1, 0) + np.roll(patch, -1, 0) + np.roll(patch, 1, 1) + np.roll(patch, -1, 1)) / 4
        patch[hole] = (0.4 * patch + 0.6 * around)[hole]
    dice = np.random.default_rng(x0 * 1000 + y0)
    patch[hole] += dice.normal(size=(hole.sum(), 1)) * np.quantile(np.abs(grain[~hole]), 0.25)
    new = face.copy()
    new[top:bottom, left:right] = patch.clip(0, 255).round()
    return new


def blur(patch):
    return sum(np.roll(patch, (a, b), (0, 1)) for a in (-1, 0, 1) for b in (-1, 0, 1)) / 9


def main():
    data = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "data"
    words, boxes = np.load(data / "words.npy"), np.load(data / "pearl_box.npy")
    pearl = json.loads((data / "meta.json").read_text())["words"].index("pearl earring")
    boxes = boxes.reshape(len(words), -1, 4)
    number = np.nonzero((words[:, pearl] == 1) & (boxes[:, :, 0] >= 0).any(1))[0]
    twins = faces(data, some=number)
    for twin, ears in zip(twins, boxes[number].astype(int)):
        for box in ears[ears[:, 0] >= 0]:
            twin[:] = paint_over(twin, box)
    np.savez(data / "twins.npz", number=number, face=twins)
    print(f"{len(number):,} girls have a twin without a pearl now")


if __name__ == "__main__":
    main()
