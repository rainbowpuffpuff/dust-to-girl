"""From numbers to pictures."""

import numpy as np
from PIL import Image, ImageDraw, ImageFont

WALL = (42, 26, 60)


def show(numbers, size=None):
    """3 x 128 x 128 numbers become a picture. -1 is dark, 1 is bright, and whatever lies outside gets cut off."""
    v = np.clip((np.asarray(numbers, dtype=np.float32) + 1) * 127.5, 0, 255).round().astype(np.uint8)
    image = Image.fromarray(v.transpose(1, 2, 0))
    return image if size in (None, image.width) else image.resize((size, size), Image.Resampling.LANCZOS)


def grains(dust, size=None, left=0.0):
    """The dust itself. Every little square is one dot, nothing is smoothed. Pure dust is printed paler, or nearly half of it would be cut off.

    left = how much of a picture is already in it (0 = only dust, 1 = finished)
    """
    image = show(np.asarray(dust, dtype=np.float32) / (1 + 1.5 * (1 - left) ** 0.5))
    return image if size is None else image.resize((size, size), Image.Resampling.NEAREST if left < 1 else Image.Resampling.LANCZOS)


def write(image, x, y, text, size=22, colour=(255, 255, 255), anchor="mm"):
    ImageDraw.Draw(image).text((x, y), text, fill=colour, font=ImageFont.load_default(size), anchor=anchor)


def sheet(images, across, names=None, gap=10):
    """Many pictures in rows. names = a line under each of them."""
    size, line = images[0].width, 34 if names else 0
    rows = -(-len(images) // across)
    wall = Image.new("RGB", (across * (size + gap) + gap, rows * (size + gap + line) + gap), WALL)
    for i, image in enumerate(images):
        x, y = gap + i % across * (size + gap), gap + i // across * (size + gap + line)
        wall.paste(image, (x, y))
        if names:
            write(wall, x + size // 2, y + size + line // 2 + 2, names[i], min(20, size // 8))
    return wall
