"""His whole school on one wall. Cuts docs/wall/ out of the portraits, so that you can walk up to every single one.

    python docs/schoolwall.py research/data                       every portrait once, in such an order that they show the painting
    python docs/schoolwall.py research/data --order order.npy     in an order that you already have (which portrait hangs where)

The portraits stay as they are, nothing is recoloured. The dark ones hang where the painting is dark, the light ones where it's light.
It also writes down how much the 1,000 hidden portraits look like the ones at school: that's the yardstick for "did he copy?".
"""

import argparse
import json
import uuid
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
DARK = (24, 22, 26)  # an empty place
LIGHT = np.array([0.3, 0.59, 0.11], np.float32)
TILE, DOTS = 20, 64  # one file = 20 x 20 portraits, 64 x 64 dots each


def portraits(folder):
    """Gives back how many there are, and a function that opens one of them."""
    at, pack = np.load(folder / "faces_at.npy"), np.memmap(folder / "faces.pack", np.uint8, "r")
    return len(at) - 1, lambda i: Image.open(BytesIO(pack[at[i] : at[i + 1]].tobytes())).convert("RGB")


def hang(small, painting):
    """Which portrait hangs where? Dark to dark, light to light, and among equally light ones cold to cold and warm to warm."""
    n = len(small)
    across, down = min(((c * r - n) / c + 10 * abs(c / r / (16 / 9) - 1), c, r) for r in range(5, 400) for c in range(8, 700) if c * r >= n)[1:]
    w, h = painting.size
    top, high = int(h * 0.165), int(w * down / across)
    a = np.asarray(painting.crop((0, top, w, top + high)).resize((across, down), Image.BOX), np.float32)
    light, warm = a @ LIGHT, (a[..., 0] - a[..., 2]) / (a @ LIGHT + 20)
    f = small.astype(np.float32).mean((1, 2))
    own, cosy = f @ LIGHT, (f[:, 0] - f[:, 2]) / (f @ LIGHT + 20)
    places = np.argsort((light + np.random.default_rng(1665).normal(0, 1.2, light.shape)).ravel(), kind="stable")[across * down - n :]
    faces, order = np.argsort(own, kind="stable"), np.full(across * down, -1, np.int32)
    for i in range(0, n, n // 60 + 1):
        p, q = places[i : i + n // 60 + 1], faces[i : i + n // 60 + 1]
        order[p[np.argsort(warm.ravel()[p], kind="stable")]] = q[np.argsort(cosy[q], kind="stable")]
    return order, across, down


def alike(some, all_of_them):
    """How far is each of "some" from the nearest of all_of_them? (Mirrored counts, too.) The same sum as in js/alike.js."""

    def prepared(x):  # the colour of the whole picture only counts a quarter
        x = x.reshape(len(x), 64, 3).astype(np.float32)
        mean = x.mean(1, keepdims=True)
        return np.concatenate([(x - mean).reshape(len(x), -1), 4 * mean[:, 0]], 1)

    s, best = prepared(some), []
    for school in (all_of_them, all_of_them[:, :, ::-1]):
        b = prepared(school)
        best.append(np.min((b**2).sum(1)[None] - 2 * s @ b.T, 1) + (s**2).sum(1))
    return np.sqrt(np.maximum(0, np.minimum(*best)) / 192)


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("school", type=Path, help="the folder with the portraits")
    ask.add_argument("--order", type=Path, help="which portrait hangs where")
    ask.add_argument("--out", type=Path, default=HERE / "wall")
    ask.add_argument("--quality", type=int, default=42)
    ask.add_argument("--threads", type=int, default=5)
    ask.add_argument("--only-numbers", action="store_true", help="the pictures are already there, only write wall.json again")
    ask = ask.parse_args()
    out = ask.out
    (out / "tiles").mkdir(parents=True, exist_ok=True)

    n, open_one = portraits(ask.school)
    crowd = ThreadPoolExecutor(ask.threads)
    small = np.stack(list(crowd.map(lambda i: np.floor(np.asarray(open_one(i)).reshape(8, 16, 8, 16, 3).mean((1, 3)) + 0.5).astype(np.uint8), range(n), chunksize=256)))
    if ask.order:
        order = np.load(ask.order)
        down = next(r for r in range(int((len(order) / 1.9) ** 0.5), len(order)) if len(order) % r == 0)
        across = len(order) // down
    else:
        order, across, down = hang(small, Image.open(HERE / "vermeer" / "whole.webp").convert("RGB"))
    print(n, "portraits,", across, "x", down, "places,", int((order < 0).sum()), "of them empty")

    # from far away: 8 x 8 dots per portrait. The same numbers are what the page compares
    near = np.zeros((across * down, 8, 8, 3), np.uint8)
    near[order >= 0] = small[order[order >= 0]]
    near.tofile(out / "near.bin")
    far = near.copy()
    far[order < 0] = DARK
    if not ask.only_numbers:
        Image.fromarray(far.reshape(down, across, 8, 8, 3).transpose(0, 2, 1, 3, 4).reshape(down * 8, across * 8, 3)).save(out / "far.webp", quality=88, method=6)

    # from close by: files with 20 x 20 portraits
    def cut(place):
        x, y = place
        w, h = min(TILE, across - x * TILE), min(TILE, down - y * TILE)
        sheet = Image.new("RGB", (w * DOTS, h * DOTS), DARK)
        for j in range(h):
            for i in range(w):
                who = order[(y * TILE + j) * across + x * TILE + i]
                if who >= 0:
                    sheet.paste(open_one(who).resize((DOTS, DOTS), Image.LANCZOS), (i * DOTS, j * DOTS))
        sheet.save(out / "tiles" / f"{x:02d}-{y:02d}.webp", quality=ask.quality, method=6)

    if not ask.only_numbers:
        list(crowd.map(cut, [(x, y) for y in range(-(-down // TILE)) for x in range(-(-across // TILE))]))

    # where every portrait comes from: 18 bytes each (museum, ending, number of the picture in PD12M)
    credits = [json.loads(line) for line in open(ask.school / "credits.jsonl", encoding="utf-8")]
    base = credits[0]["url"].rsplit("/", 1)[0] + "/"
    count = {}
    for c in credits:
        count[c["source"]] = count.get(c["source"], 0) + 1
    sources, kinds, who = sorted(count, key=lambda s: -count[s]), [], bytearray(18 * len(order))
    for p, i in enumerate(order):
        if i < 0:
            continue
        name, kind = credits[i]["url"][len(base) :].rsplit(".", 1)
        if kind not in kinds:
            kinds.append(kind)
        who[p * 18 : p * 18 + 18] = bytes([sources.index(credits[i]["source"]), kinds.index(kind)]) + uuid.UUID(name).bytes
    (out / "who.bin").write_bytes(who)

    # the yardstick: real portraits that he has never seen, and the most similar ones at his school
    hidden = np.load(ask.school / "holdout.npy")
    school = np.ones(n, bool)
    if (ask.school / "earring_chance.npy").exists():  # is that an earring or not? Those didn't come to school (see train.py)
        words, chance = np.load(ask.school / "words.npy"), np.load(ask.school / "earring_chance.npy")[:, 1]
        school[(words[:, json.load(open(ask.school / "meta.json"))["words"].index("pearl earring")] == 2) & (chance >= 20) & (chance != 255)] = False
    school[hidden] = False
    unclear = np.setdiff1d(np.nonzero(~school)[0], hidden)
    d = alike(small[hidden], small[school])
    rng = np.random.default_rng(1665)
    a, b = small[rng.choice(n, 4000)], small[rng.choice(n, 4000)]
    x, y = (v.reshape(-1, 64, 3).astype(np.float32) for v in (a, b))
    colour = x.mean(1) - y.mean(1)
    lot = np.sqrt((((x - y) ** 2).sum((1, 2)) - 48 * (colour**2).sum(1)) / 192)
    place = np.empty(n, np.int64)
    place[order[order >= 0]] = np.nonzero(order >= 0)[0]
    json.dump(dict(
        n=n, across=across, down=down, tile=TILE, dots=DOTS, school=json.load(open(ask.school / "meta.json"))["version"],
        hidden=sorted(int(p) for p in place[hidden]), unclear=sorted(int(p) for p in place[unclear]), empty=[int(p) for p in np.nonzero(order < 0)[0]],
        real=[round(float(v), 1) for v in np.sort(d)], lot=round(float(np.median(lot)), 1),
        url=base, kinds=kinds, sources=[[s, count[s]] for s in sources],
        what="real: how far each hidden portrait is from the most similar one at his school. lot: how far two portraits are from each other that were drawn by lot (the median)",
    ), open(out / "wall.json", "w", encoding="utf-8"), separators=(",", ":"), ensure_ascii=False)
    weight = lambda f: sum(p.stat().st_size for p in ([f] if f.is_file() else f.iterdir())) / 1e6
    print({f.name: round(weight(f), 2) for f in sorted(out.iterdir())}, "MB")
    print("at school:", int(school.sum()), "hidden:", len(hidden), "unclear earrings:", len(unclear))
    print("hidden portraits:", np.percentile(d, [0, 1, 5, 50, 95, 100]).round(1), "drawn by lot:", round(float(np.median(lot)), 1))


if __name__ == "__main__":
    main()
