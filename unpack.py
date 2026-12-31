"""Opens the portraits.

    from unpack import faces
    pictures = faces("data")          uint8 [N, 128, 128, 3], all of them in memory. 95,000 portraits need 4.7 GB

get_school.py puts them into one big file (faces.npy). On our own PC there was no room left for that, so there they lie packed
(faces.pack: one little WebP after the other, without loss, every dot stays the same). It doesn't matter which one you have.
"""

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np


def faces(folder, some=None, threads=8):
    """All portraits, or only those with the numbers in "some"."""
    folder = Path(folder)
    if not (folder / "faces.pack").exists():
        there = np.load(folder / "faces.npy", mmap_mode="r")
        return np.array(there if some is None else there[some])
    import cv2  # only the packed ones need it

    at = np.load(folder / "faces_at.npy")  # portrait number i lies between at[i] and at[i + 1]
    pack = np.memmap(folder / "faces.pack", np.uint8, "r")
    some = np.arange(len(at) - 1) if some is None else np.asarray(some)
    out = np.empty((len(some), 128, 128, 3), np.uint8)

    def handful(start):
        for k in range(start, min(start + 256, len(some))):
            i = some[k]
            out[k] = cv2.imdecode(np.array(pack[at[i] : at[i + 1]]), cv2.IMREAD_COLOR)[:, :, ::-1]

    with ThreadPoolExecutor(threads) as crowd:
        list(crowd.map(handful, range(0, len(some), 256)))
    return out
