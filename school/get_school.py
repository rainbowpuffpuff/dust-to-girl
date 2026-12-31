"""Builds the same school that our painter went to: 95,222 portraits, their words, and where the pearls hang.

    python get_school.py --some 2000     a small school to try things out (about five minutes)
    python get_school.py                 all of it (a few hours, about 83 GB pass by, and 5 GB stay)

school.csv.gz is the list: one line per portrait. The paintings themselves are not in this folder. They lie in PD12M, a public
collection of pictures that belong to everybody: https://huggingface.co/datasets/Spawning/PD12M
Each painting is loaded, we find the face again, cut it out (heads.py) and throw the painting away.
The files go to ../data, where train.py looks for them. If you stop it and start it again, it goes on where it was.

Your portraits will be about one step of 255 away from ours, because ours took a detour through smaller copies. You can't see it.
"""

import argparse
import csv
import gzip
import json
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np

from heads import SIZE, WIDE, cut, find, where

HERE = Path(__file__).resolve().parent
PICTURES = "https://pd12m.s3.us-west-2.amazonaws.com/images/"
SMALLER = {1: cv2.IMREAD_COLOR, 2: cv2.IMREAD_REDUCED_COLOR_2, 4: cv2.IMREAD_REDUCED_COLOR_4, 8: cv2.IMREAD_REDUCED_COLOR_8}


def read_list():
    with gzip.open(HERE / "school.csv.gz", "rt", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def load(name):
    for _ in range(3):
        try:
            with urllib.request.urlopen(PICTURES + name, timeout=60) as answer:
                return np.frombuffer(answer.read(), np.uint8)
        except OSError:
            pass
    return None


def stamp(face):
    """Nine grey values. Enough to see whether we have found the right head again."""
    return cv2.resize(np.asarray(face).mean(2).astype(np.float32), (3, 3), interpolation=cv2.INTER_AREA)


def portrait(line):
    """The finished portrait for one line of the list, or None if the painting is gone."""
    data = load(line["picture"])
    if data is None:
        return None
    jpeg, wide, dots = line["picture"].endswith("jpeg"), max(int(line["wide"]), int(line["high"])), float(line["dots"])
    coarse = 1
    while jpeg and coarse < 8 and wide / (coarse * 2) >= 700:  # finding a face works fine on a small copy, and is much faster
        coarse *= 2
    small = cv2.imdecode(data, SMALLER[coarse])
    if small is None:
        return None
    fine = coarse
    while fine > 1 and dots / fine < 4 * SIZE:  # but the portrait is cut out of a sharp one
        fine //= 2
    sharp = small if fine == coarse else cv2.imdecode(data, SMALLER[fine])

    right = np.frombuffer(bytes.fromhex(line["stamp"]), np.uint8).reshape(3, 3).astype(np.float32)
    best, how_far = None, 12  # so many grey steps may be between our portrait and yours
    for face in find(small):
        if not 0.9 < where(face)[2] * WIDE * coarse / dots < 1.1:
            continue
        face[:14] *= sharp.shape[1] / small.shape[1]
        image = cut(sharp, face)[0]
        far = np.abs(stamp(image) - right).mean()
        if far < how_far:
            best, how_far = np.asarray(image), far
    return best


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("--some", type=int, help="only so many portraits")
    ask.add_argument("--at-once", type=int, default=16, help="how many paintings to load at the same time")
    ask.add_argument("--to", type=Path, default=HERE.parent / "data")
    o = ask.parse_args()
    lines = read_list()
    if o.some:
        lines = lines[:: max(1, len(lines) // o.some)][: o.some]
    o.to.mkdir(exist_ok=True, parents=True)

    # A half-finished school: the portraits so far, and for each line: 0 = not yet, 1 = here, 2 = gone.
    part, state = o.to / "faces.part.npy", o.to / "state.part.npy"
    if part.exists() and state.exists() and len(np.load(state)) == len(lines):
        faces, done = np.lib.format.open_memmap(part, "r+"), np.load(state)
    else:
        faces = np.lib.format.open_memmap(part, "w+", np.uint8, (len(lines), SIZE, SIZE, 3))
        done = np.zeros(len(lines), np.uint8)
    todo = np.flatnonzero(done == 0)
    with ThreadPoolExecutor(o.at_once) as crowd:
        for start in range(0, len(todo), 200):
            some = todo[start : start + 200]
            for i, face in zip(some, crowd.map(portrait, [lines[i] for i in some])):
                done[i] = 2 if face is None else 1
                if face is not None:
                    faces[i] = face
            np.save(state, done)
            print(f"{(done == 1).sum():,} portraits, {(done == 2).sum():,} not found again, {(done == 0).sum():,} to go", flush=True)

    here = np.flatnonzero(done == 1)
    lines = [lines[i] for i in here]
    words = json.loads((HERE / "words.json").read_text())
    box = [[[int(v) for v in line[ear].split()] or [-1] * 4 for ear in ("left_earring", "right_earring")] for line in lines]
    chance = [[int(v) for v in line["chance"].split()] or [255, 255] for line in lines]  # empty = nobody looked, mostly men
    np.save(o.to / "faces.npy", faces[here])
    np.save(o.to / "words.npy", np.array([[int(v) for v in line["words"]] for line in lines], np.uint8))
    np.save(o.to / "pearl_box.npy", np.array(box, np.int16))
    np.save(o.to / "earring_chance.npy", np.array(chance, np.uint8))  # how sure is it, in percent: a pearl, any earring
    np.save(o.to / "holdout.npy", np.flatnonzero([line["hidden"] == "1" for line in lines]))
    (o.to / "meta.json").write_text(json.dumps({"n": len(lines), "words": list(words)}, indent=1))
    part.unlink()
    state.unlink()
    print("The school is ready:", o.to)
    print("Next: python twins.py, and then python train.py")


if __name__ == "__main__":
    main()
