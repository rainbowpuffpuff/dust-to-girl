"""The bet from the start of the video: there is no girl in this dust, and you will see her anyway.

    python bet.py                    he finds her, and then we take her away again (bet.png and bet.gif)
    python bet.py --words man beard  there is no man in it either
    python bet.py --dust 7           another handful of dust
"""

import argparse
from pathlib import Path

import numpy as np
import torch
from PIL import Image, ImageFilter

from model import STEPS, computer, load, picture_left
from paint import handful, paint, switches, without
from pictures import WALL, grains, write

HERE = Path(__file__).resolve().parent
BET = 263


def alike(dust, picture):
    """How much does the finished picture look like the dust it came from? 0 = not at all, 1 = the same. (Both blurred, as if you squint.)"""
    soft = []
    for x in (dust, picture):
        x = np.asarray(x, dtype=np.float32).mean(0)
        image = Image.fromarray(((x + 3) / 6 * 255).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))
        soft.append(np.asarray(image, dtype=np.float32).ravel())
    return float(np.corrcoef(*soft)[0, 1])


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("--words", nargs="+", default=["girl", "pearl earring", "headscarf"])
    ask.add_argument("--dust", type=int, default=BET, help="number of the handful (default: the one from the bet)")
    ask.add_argument("--painter", type=Path, default=HERE / "painter.pt")
    ask.add_argument("--out", default="bet")
    o = ask.parse_args()

    device = computer()
    painter, dust = load(o.painter, device), handful(o.dust)
    print("49,152 numbers, and every one of them was rolled with a dice. The first five:", *[f"{x:+.2f}" for x in dust.flatten()[:5].tolist()])

    a, b = switches(painter, o.words).to(device), switches(painter, without(o.words)).to(device)
    wipes = [dust[0].numpy()] + [rest[0].cpu().numpy() for _, rest in paint(painter, dust.to(device), a, b)]
    left = picture_left(torch.linspace(STEPS, 0, len(wipes))).tolist()
    print(f'You say "{" + ".join(o.words)}", he wipes fifty times.')
    print(f"How much of her was already in the dust: {alike(wipes[0], wipes[-1]):.2f} (0 = nothing, 1 = all of it)")

    size, gap, some = 256, 10, [0, 10, 20, 30, 40, 50]
    row = Image.new("RGB", (len(some) * (size + gap) + gap, size + 2 * gap + 36), WALL)
    for i, n in enumerate(some):
        row.paste(grains(wipes[n], size, left[n]), (gap + i * (size + gap), gap))
        write(row, gap + i * (size + gap) + size // 2, size + gap + 24, "DUST" if n == 0 else f"{n} wipes", 20)
    row.save(f"{o.out}.png")

    pages = [grains(w, 384, x) for w, x in zip(wipes, left)]
    pages = pages + pages[-2::-3] + pages[:1]  # there she is, and gone again
    times = [1600] + [80] * 49 + [2200] + [40] * (len(pages) - 52) + [3200]
    pages[0].save(f"{o.out}.gif", save_all=True, append_images=pages[1:], duration=times, loop=0, optimize=True)
    print(f"saved {o.out}.png and {o.out}.gif")


if __name__ == "__main__":
    main()
