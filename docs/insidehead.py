"""What goes on in his head while he paints somebody who isn't there. flipbook.py calls this (part "inside").

He is in the middle of a painting: still a lot of dust, and he looks at it once. The picture walks through his 15 rooms: down
to 8 x 8 spots and up again. In every room we ask: which picture could you read out of these numbers? The reader is as simple
as it gets, one weighted sum per colour, and it has learned that on some hundred portraits from his school. So everything you
see was really in that room, at that spot. Upstairs that's a mess, downstairs it's a face.
"""

import io
import math
import sys
import types
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image


def some_portraits(o, many, seed=11):
    """Portraits from his school, 128 x 128. If they aren't there: the 40 examples of the page."""
    pack = o.portraits / "faces.pack"
    if pack.exists():
        at, data = np.load(o.portraits / "faces_at.npy"), np.memmap(pack, np.uint8, "r")
        which = np.random.default_rng(seed).choice(len(at) - 1, many, replace=False)
        faces = [np.asarray(Image.open(io.BytesIO(data[at[i] : at[i + 1]].tobytes())).convert("RGB")) for i in sorted(which)]
    else:
        faces = [np.asarray(Image.open(f).convert("RGB")) for f in sorted((o.school / "examples").glob("*.webp"))]
    return (torch.from_numpy(np.stack(faces)).float() / 127.5 - 1).permute(0, 3, 1, 2)


def readers(inside, faces, left, t, words, on, test=48, batch=16):
    """For every room: the one weighted sum per colour that reads the clean picture best out of its numbers."""
    dice, sums, errors = torch.Generator().manual_seed(4), None, []
    parts = [(faces[test:], True), (faces[:test], False)]
    for lot, learn in parts:
        for some in lot.split(batch):
            x = math.sqrt(left) * some + math.sqrt(1 - left) * torch.randn(some.shape, generator=dice)
            _, views, _ = inside(x, torch.full((len(some),), t), words.expand(len(some), -1), on.expand(len(some), -1))
            if sums is None:
                sums = [[torch.zeros(v.shape[1] + 1, v.shape[1] + 1, dtype=torch.float64), torch.zeros(v.shape[1] + 1, 3, dtype=torch.float64)] for v in views]
                errors = [[0.0, 0.0] for _ in views]
            for r, v in enumerate(views):
                h = v.permute(0, 2, 3, 1).reshape(-1, v.shape[1]).double()
                h = torch.cat([h, torch.ones(len(h), 1, dtype=torch.float64)], 1)
                y = F.avg_pool2d(some, faces.shape[-1] // v.shape[-1]).permute(0, 2, 3, 1).reshape(-1, 3).double()
                if learn:
                    sums[r][0] += h.T @ h
                    sums[r][1] += h.T @ y
                else:
                    errors[r][0] += ((h @ read[r] - y) ** 2).sum().item()
                    errors[r][1] += ((y - y.mean(0)) ** 2).sum().item()
        if learn:
            read = [torch.linalg.solve(a + 3e-4 * a.diagonal().mean() * torch.eye(len(a), dtype=a.dtype), b) for a, b in sums]
    return read, [round(1 - e / a, 3) for e, a in errors]


def find_eyes(picture):
    """Where are the two eyes? 0 to 1, first the one on the left. Eyes are the two small dark spots that lie side by side in the middle."""
    g = torch.from_numpy(np.array(Image.fromarray(picture).convert("L").resize((128, 128), Image.LANCZOS))).float()[None, None] / 255

    def blur(x, s):
        r = int(3 * s)
        w = torch.exp(-(torch.arange(-r, r + 1).float() ** 2) / 2 / s / s)
        w = w / w.sum()
        return F.conv2d(F.conv2d(F.pad(x, (r, r, r, r), mode="replicate"), w[None, None, None]), w[None, None, :, None])

    dark = (blur(g, 7) - blur(g, 2.2))[0, 0]
    found = [(float(dark[y, x]), x, y) for y in range(34, 78) for x in range(30, 100) if dark[y, x] > 0.02 and dark[y, x] == dark[y - 3 : y + 4, x - 3 : x + 4].max()]
    pairs = [(min(a[0], b[0]) + 0.17 * (a[0] + b[0]) - 0.006 * abs(a[2] - b[2]) - 0.0016 * abs((a[1] + b[1]) / 2 - 64) - 0.002 * abs(b[1] - a[1] - 25), a, b) for a in found for b in found if 16 <= b[1] - a[1] <= 40 and abs(a[2] - b[2]) <= 8]
    if not pairs:
        return None
    _, a, b = max(pairs)
    return [[round(q[1] / 128, 3), round(q[2] / 128, 3)] for q in (a, b)]


@torch.no_grad()
def paint(book, o):
    try:
        import onnx  # noqa: F401
    except ImportError:
        sys.modules["onnx"] = types.ModuleType("onnx")
    import xray

    xray.SIZE, xray.picture_left = book.man["size"], book.left
    rooms, bridges = xray.plan(book.painter)
    whole = [i for i, r in enumerate(rooms) if r["whole"]]
    inside = xray.Inside(book.painter, rooms, bridges, short=False).eval()
    inside.switches = len(rooms) + len(whole) + len(bridges)
    k, on = o.inside, torch.ones(1, inside.switches, device=book.device)
    left, t = book.man["ab"][k], float(book.man["t"][k])
    faces = some_portraits(o, 368)
    inside.cpu()
    read, good = readers(inside, faces, left, t, book.words([]).cpu(), on.cpu())
    print("  how much of the clean picture can you read out of the rooms? (1 = all of it)", good)

    known = {int(e.split(":")[0]): [float(v) for v in e.split(":")[1].split(",")] for e in o.eyes}
    told = {"step": k, "good": good, "rooms": [{**r, "at": i} for i, r in enumerate(rooms)], "who": []}
    floors = max(b["floor"] for b in bridges)
    for one in book.told["nobody"]:
        n, wish = one["dust"], one["words"]
        dust = book.handful(n).to(book.device)
        inside.to(book.device)
        # ---- the painting, up to the moment when we look in
        x, pages = dust, None
        for i, (_, x) in enumerate(book.paint(book.painter, dust, book.words(wish), book.words([]), 2.0, book.wipes)):
            if i + 1 == k:
                break
        inside.cpu()
        guess, views, eyes = inside(x.cpu(), torch.tensor([t]), book.words(wish).cpu(), on.cpu())
        sheet = np.zeros((128, 64 * 8, 3), np.uint8)
        for r, v in enumerate(views):
            m, (row, column) = v.shape[-1], divmod(r, 8)
            h = v[0].permute(1, 2, 0).reshape(-1, v.shape[1]).double()
            y = (h @ read[r][:-1] + read[r][-1]).reshape(m, m, 3)
            sheet[row * 64 : row * 64 + m, column * 64 : column * 64 + m] = ((y.clamp(-1, 1) + 1) * 127.5).round().byte().numpy()
        Image.fromarray(sheet).save(o.out / f"inside-{n}.webp", lossless=True, quality=100, method=6)
        answer = ((guess[0].clamp(-1, 1) + 1) * 127.5).round().byte().permute(1, 2, 0).numpy()
        Image.fromarray(answer).save(o.out / f"inside-{n}-answer.webp", quality=98, method=6, use_sharp_yuv=True)

        # ---- who talks to whom? The two eyes, and in the pair of his own eyes that listens to them most: everybody
        film = o.out / one["film"]
        last = np.asarray(Image.open(film if film.exists() else Path(__file__).resolve().parent / "flipbook" / one["film"]).convert("RGB"))
        pages = book.wipes
        y0, x0 = (pages - 1) // 10 * 128, (pages - 1) % 10 * 128
        at = [known[n][:2], known[n][2:]] if n in known else find_eyes(last[y0 : y0 + 128, x0 : x0 + 128]) or [[0.4, 0.44], [0.6, 0.44]]
        talks = {}
        for size in (8, 16):
            spot = [int(v[1] * size) * size + int(v[0] * size) for v in at]
            best = None
            for room, e in zip(whole, eyes):
                if rooms[room]["spots"] != size:
                    continue
                for h in range(e.shape[1]):
                    for a, b in (spot, spot[::-1]):
                        if best is None or e[0, h, a, b] > best[0]:
                            best = (float(e[0, h, a, b]), room, h, a, b)
            strong, room, h, a, b = best
            m = eyes[whole.index(room)][0, h].numpy().copy()
            np.fill_diagonal(m, 0)
            links = [[i, int(j), round(float(m[i, j]), 3)] for i in range(len(m)) for j in np.argsort(-m[i])[:2]] if size == 8 else []
            talks[str(size)] = {"room": room, "head": h, "from": a, "to": b, "strong": round(strong, 3), "even": round(1 / size**2, 4), "links": links}

        # ---- whom do the eyes, the nose and the mouth listen to, more than everybody else does? All pairs of eyes of the 16 x 16 rooms
        # together. Nobody has told him what a head is, but that's what lights up
        size, (l, r) = 16, at
        mid, wide = ((l[0] + r[0]) / 2, (l[1] + r[1]) / 2), r[0] - l[0]
        face, some, all_ = [l, r, (mid[0], mid[1] + 0.55 * wide), (mid[0], mid[1] + wide)], np.zeros(256), np.zeros(256)
        for room, e in zip(whole, eyes):
            if rooms[room]["spots"] == size:
                m = e[0].mean(0).numpy()
                some, all_ = some + sum(m[int(y * size) * size + int(x * size)] for x, y in face) / len(face), all_ + m.mean(0)
        heard = some / all_
        low, top = np.quantile(heard, 0.12), np.quantile(heard, 0.96)
        heard = (np.clip((heard - low) / (top - low), 0, 1) * 255).round().astype(int).tolist()
        told["who"].append({"dust": n, "film": f"inside-{n}.webp", "answer": f"inside-{n}-answer.webp", "eyes": at, "talks": talks, "heard": heard})
        print(" ", n, "eyes at", at, {s: (q["room"], q["head"], q["strong"]) for s, q in talks.items()})

        # ---- and without one of the notes? 64, 32, 16, 8
        if o.sweaters:
            inside.to(book.device)
            offs = [set(), *[{len(rooms) + len(whole) + j for j, b in enumerate(bridges) if b["floor"] == f} for f in range(floors + 1)]]
            some = torch.ones(len(offs), inside.switches, device=book.device)
            for i, gone in enumerate(offs):
                some[i, list(gone)] = 0
            words, fewer, start = book.words(wish), book.words([]), dust.repeat(len(offs), 1, 1, 1)
            steps, x = torch.linspace(1000, 0, book.wipes + 1, device=book.device), start
            for step, then in zip(steps, steps[1:]):
                a, b = (inside(x, step.expand(len(x)), w.expand(len(x), -1), some)[0] for w in (words, fewer))
                x = book.wipe(x, b + 2.0 * (a - b), step, then)
            all_ = ((x.clamp(-1, 1) + 1) * 127.5).round().byte().permute(0, 2, 3, 1).cpu().numpy()
            Image.fromarray(np.concatenate(all_, 1)).save(o.out / f"sweater-{n}.webp", quality=98, method=6, use_sharp_yuv=True)
            told["who"][-1]["sweater"] = f"sweater-{n}.webp"
    book.painter.to(book.device)
    return told
