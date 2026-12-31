"""Finds the heads in a painting and cuts them out, always in the same way.

    python heads.py my_painting.jpg          writes my_painting_heads.png

All portraits in the school look alike in one point: every head has the same size, and the eyes are always at the same height.
So he never has to learn where a face could be. He can spend all his time on what it looks like.
"""

import sys
import threading
import urllib.request
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

cv2.utils.logging.setLogLevel(cv2.utils.logging.LOG_LEVEL_ERROR)  # it likes to talk, but it has nothing to say

HERE = Path(__file__).resolve().parent
FINDER = "https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx"

SIZE = 128  # dots, wide and high
WIDE = 4.9  # the picture is this many eye distances wide. Wide enough for a headscarf, an ear and a pearl
EYES = 0.49  # and the eyes sit at this height (0 = top, 1 = bottom)

_mine = threading.local()  # every thread gets a face finder of its own


def finder():
    """YuNet, a small and fast face finder (53,121 numbers, MIT licence). It gets loaded once, 230 kB."""
    if not hasattr(_mine, "finder"):
        there = HERE / "face_finder.onnx"
        if not there.exists():
            half = there.with_suffix(f".{threading.get_ident()}.part")
            urllib.request.urlretrieve(FINDER, half)
            half.replace(there)
        _mine.finder = cv2.FaceDetectorYN.create(str(there), "", (320, 320), 0.6, 0.3, 500)
    return _mine.finder


def find(picture):
    """All faces in a picture. Each one is: a box (4 numbers), five points (eyes, nose, corners of the mouth) and how sure we are.

    We look twice, at a large and at a small copy, because very big faces are only seen in the small one.
    """
    high, wide = picture.shape[:2]
    faces = []
    for side in (640, 320):
        scale = side / max(high, wide)
        w, h = max(32, round(wide * scale)), max(32, round(high * scale))
        small = cv2.resize(picture, (w, h), interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_LINEAR)
        finder().setInputSize((w, h))
        found = finder().detect(small)[1]
        for row in found if found is not None else []:
            face = row.astype(np.float64)
            face[0:14:2] *= wide / w
            face[1:14:2] *= high / h
            faces.append(face)

    faces.sort(key=lambda face: -face[14])
    keep = []
    for face in faces:
        if not any(same(face, other) for other in keep):
            keep.append(face)
    return keep


def same(a, b):
    """Do two boxes show the same face?"""
    w = max(0, min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0]))
    h = max(0, min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1]))
    both, one, two = w * h, a[2] * a[3], b[2] * b[3]
    return both > 0.3 * (one + two - both) or both > 0.6 * min(one, two)


def where(face):
    """Where the head is: the middle, how much it is tilted, how big it is, and where the nose points to.

    big = one eye distance, as if the face looked straight at us. In a head that is turned away the eyes come closer
    together, but the way from the eyes to the mouth stays the same. So we take whichever is larger.
    nose = below 0: she looks to the left side of the picture, above 0: to the right side.
    """
    left, right, tip, mouth_l, mouth_r = face[4:14].reshape(5, 2)
    eyes, mouth = (left + right) / 2, (mouth_l + mouth_r) / 2
    across, down = right - left, mouth - eyes
    level = across + np.array([down[1], -down[0]])  # the line of the eyes, and the same line as the mouth sees it
    tilt = np.arctan2(level[1], level[0])
    big = max(np.hypot(*across), 0.95 * np.hypot(*down))
    line = np.array([np.cos(tilt), np.sin(tilt)])
    nose = (tip - eyes) @ line / big

    # The head is where the nose does not point to. Without this the ear with the pearl would be cut off.
    box = np.array([face[0] + face[2] / 2, face[1] + face[3] / 2])
    aside = 0.65 * (box - eyes) @ line - np.clip(1.2 * nose, -0.45, 0.45) * big
    return eyes + aside * line, tilt, big, nose


def cut(picture, face, size=SIZE):
    """The finished portrait, and how much of it lies outside of the painting (0 = nothing)."""
    middle, tilt, big, _ = where(face)
    wide = big * WIDE
    k = max(1, int(np.ceil(wide / size)))  # first a bit larger, then smaller again. That is sharper than doing it at once
    scale = size * k / wide
    c, s = scale * np.cos(tilt), scale * np.sin(tilt)
    turn = np.array([[c, s, 0], [-s, c, 0]])
    turn[:, 2] = np.array([0.5, EYES]) * size * k - turn[:, :2] @ middle
    big_one = cv2.warpAffine(picture, turn, (size * k, size * k), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    inside = cv2.warpAffine(np.ones(picture.shape[:2], np.float32), turn, (size * k, size * k), flags=cv2.INTER_NEAREST)
    image = Image.fromarray(cv2.cvtColor(big_one, cv2.COLOR_BGR2RGB))
    return image if k == 1 else image.resize((size, size), Image.Resampling.LANCZOS), 1 - float(inside.mean())


def main():
    there = Path(sys.argv[1])
    picture = cv2.imread(str(there))
    heads = [cut(picture, face, 256)[0] for face in find(picture) if face[14] > 0.86]
    if not heads:
        raise SystemExit("I can't find a face in there.")
    wall = Image.new("RGB", (256 * len(heads), 256))
    for i, head in enumerate(heads):
        wall.paste(head, (256 * i, 0))
    wall.save(there.with_name(there.stem + "_heads.png"))
    print(len(heads), "heads")


if __name__ == "__main__":
    main()
