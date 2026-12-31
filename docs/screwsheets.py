"""The map of all his screws, painted once for the film (flipbook.py calls this).

The page "Play around" draws the same map live, out of all his numbers. Whoever only scrolls shouldn't have to download those.
So here we paint it as sheets that lie inside each other, like the ones for the flight into the pearl:

  map-0    the whole map, three by three screws are one dot
  map-1    a part of it, every screw is one dot
  map-2    256 x 256 screws around the one we fly to, as exact numbers: where it stands today, where it stood on his first
           day, and how far this one lesson turns it
  map-ask  "how much of that was you?": how strongly the mistake of one lesson pulls at the screws, everywhere on the map

Where a screw lies is the same as in js/screwmap.js (lay). If you change it there, change it here, too.
"""

import json
import math

import numpy as np
import torch
from PIL import Image

G, S = 84, 16  # the gaps between two boards, and between the parts of one board (as in js/screwmap.js)
WALL = np.array([13, 19, 18], np.float32)  # the wall of the film
BOARD, LINE = np.array([22, 34, 33], np.float32), np.array([43, 64, 61], np.float32)
WOOD, MORE, LESS = (np.array(c, np.float32) * 255 for c in ((0.072, 0.112, 0.108), (0.96, 0.77, 0.27), (0.45, 0.64, 0.97)))
ROOM = 60  # so many screws of empty wall around the map
CLIP = 4.0  # nobody is shown larger than four times the usual size


def half_up(v):
    return math.floor(v + 0.5)


def pieces(painter):
    """All his numbers in the order in which a picture meets them. Every piece knows where in his head it belongs (as in xray.py)."""
    belongs, rooms, bridges, floor = {"hear": ("hear", 0), "first": ("first", 0), "last": ("last", 0)}, 0, 0, 0
    for side in ("down", "middle", "up"):
        for i, part in enumerate(getattr(painter, side)):
            kind = type(part).__name__
            if kind == "Look":
                belongs[f"{side}.{i}"] = ("room", rooms)
                rooms += 1
            elif kind == "Bridge":
                belongs[f"{side}.{i}"] = ("bridge", bridges)
                bridges += 1
            else:
                floor -= kind == "Bigger"
                belongs[f"{side}.{i}"] = (kind.lower(), floor)
                floor += kind == "Smaller"
    out, start = [], 0
    for name, w in painter.state_dict().items():
        o, n, shape = next(k for k in belongs if name.startswith(k + ".")), w.numel(), list(w.shape)
        size, many, three = shape[0], shape[1] if len(shape) > 1 else 1, len(shape) > 2 and shape[2] == 3
        row = n == size
        out.append({"full": name, "n": n, "start": start, "owner": belongs[o], "name": name[len(o) + 1 :], "out": size, "many": n if row else many, "three": three, "turned": False,
                    "w": n if row else many * 3 if three else many, "h": 1 if row else size * 3 if three else size, "x": 0, "y": 0})  # fmt: skip
        start += n
    return out


def lay(painter, rooms, bridges):
    """Which piece lies where, counted in screws. Down on the left, the bottom in the middle, up again on the right."""
    every, boards = pieces(painter), []

    def board(owner, no, turned=False):
        mine = [p for p in every if p["owner"] == (owner, no)]
        tables, lists = [p for p in mine if p["h"] > 1], [p for p in mine if p["h"] == 1]
        find = lambda end: next((p for p in mine if p["name"].endswith(end)), None)
        if turned:
            for p in tables:
                p["w"], p["h"], p["turned"] = p["h"], p["w"], True
        x = h = 0

        def put(p, y=0):
            nonlocal h
            p["x"], p["y"], h = x, y, max(h, y + p["h"])
            return p

        if owner == "room":
            for end in ("conv1.weight", "conv2.weight", "ask.weight"):
                if find(end):
                    x += put(find(end))["w"] + S
            out, listen = find("out.weight"), find("listen.weight")
            if out:
                put(out)
            x += put(listen, out["h"] + S if out else 0)["w"]
        else:
            for p in tables:
                x += put(p)["w"] + S
        b = {"all": mine, "x": 0, "y": 0, "w": max(p["x"] + p["w"] for p in tables), "h": h}
        lx, ly = 0, h + S
        for p in lists:
            if lx and lx + p["w"] > b["w"]:
                lx, ly = 0, ly + 1 + S // 2
            p["x"], p["y"], lx = lx, ly, lx + p["w"] + S // 2
        b["h"] = ly + 1
        boards.append(b)
        return b

    def move(b, x, y):
        for p in b["all"]:
            p["x"] += x
            p["y"] += y
        b["x"], b["y"] = x, y

    down, up, at = [board("first", 0, True)], [board("last", 0)], {}
    middle = next(i for i, r in enumerate(rooms) if r["side"] == "middle")
    for i, r in enumerate(rooms):
        if r["side"] == "down":
            if i and r["floor"] > rooms[i - 1]["floor"]:
                down.append(board("smaller", r["floor"] - 1))
            at[i] = board("room", i)
            down.append(at[i])
    for i in range(len(rooms) - 1, middle, -1):
        if i < len(rooms) - 1 and rooms[i]["floor"] > rooms[i + 1]["floor"]:
            up.append(board("bigger", rooms[i]["floor"] - 1, True))
        at[i] = board("room", i)
        up.append(at[i])
    at[middle] = board("room", middle)
    across = down[-1]["w"] + at[middle]["w"] + up[-1]["w"] + 2 * G
    high = lambda some: sum(b["h"] + G for b in some) - G
    tall, lines = max(high(down), high(up)), []
    for some, right in ((down, False), (up, True)):
        y = tall - high(some)
        for b in some:
            move(b, across - b["w"] if right else 0, y)
            y += b["h"] + G
    move(at[middle], down[-1]["w"] + G, tall - at[middle]["h"])
    for j, r in enumerate(bridges):
        b, a, to = board("bridge", j), at[r["from"]], at[r["to"]]
        bottom = to["y"] + to["h"] >= tall - 1
        y = to["y"] - G - b["h"] if bottom else half_up(to["y"] + (to["h"] - b["h"]) / 2)
        move(b, half_up((across - b["w"]) / 2), y)
        if not bottom:
            lines += [(a["x"] + a["w"], y + b["h"] / 2, b["x"] - a["x"] - a["w"]), (b["x"] + b["w"], y + b["h"] / 2, to["x"] - b["x"] - b["w"])]
    ears = board("hear", 0)
    move(ears, half_up((across - ears["w"]) / 2), 0)
    return {"pieces": every, "boards": boards, "lines": lines, "across": across, "down": tall}


def spread(piece, w):
    """The numbers of one piece, as a picture: 3 x 3 blocks stay together."""
    w = w.detach().float().cpu().numpy()
    if piece["h"] == 1 or (piece["turned"] and piece["w"] == 1):
        return w.reshape(piece["h"], piece["w"])
    if piece["three"]:
        o, i = w.shape[:2]
        w = w.transpose(0, 2, 1, 3).reshape(o * 3, i * 3)
    else:
        w = w.reshape(w.shape[0], -1)
    return w.T if piece["turned"] else w


def whole(plan, numbers, usual=None):
    """Everything on one large map (not a number = nothing there). usual: every piece gets divided by its usual size."""
    out = np.full((plan["down"], plan["across"]), np.nan, np.float32)
    for p in plan["pieces"]:
        out[p["y"] : p["y"] + p["h"], p["x"] : p["x"] + p["w"]] = spread(p, numbers[p["full"]]) / (usual[p["full"]] if usual else 1)
    return out


def cloth(v, many):
    """many x many screws become one dot of the picture: how big are they, and are there more yellow or more blue ones?"""
    h, w = (v.shape[0] // many) * many, (v.shape[1] // many) * many
    boxes = v[:h, :w].reshape(h // many, many, w // many, many).transpose(0, 2, 1, 3).reshape(h // many, w // many, many * many)
    there = np.isfinite(boxes)
    n, boxes = there.sum(-1), np.where(there, np.clip(boxes, -CLIP, CLIP), 0)
    size, side = np.abs(boxes).sum(-1) / np.maximum(n, 1), boxes.sum(-1) / np.maximum(np.abs(boxes).sum(-1), 1e-6)
    tint = np.clip(side * (3.4 if many > 1 else 1), -1, 1)[..., None] * 0.5 + 0.5  # from far away yellow and blue would only be grey
    strong = 1 - np.exp(-size * (1.35 if many > 1 else 0.95))[..., None]
    c = WOOD + (LESS + (MORE - LESS) * tint - WOOD) * strong
    return c, (n / many**2)[..., None]


def picture(plan, v, box, many):
    """A part of the map as a picture. box: left, top, wide, high, counted in screws (it may stick out over the edge)."""
    x0, y0, w, h = box
    view = np.full((h, w), np.nan, np.float32)
    ax, ay = max(0, x0), max(0, y0)
    bx, by = min(plan["across"], x0 + w), min(plan["down"], y0 + h)
    view[ay - y0 : by - y0, ax - x0 : bx - x0] = v[ay:by, ax:bx]
    c, there = cloth(view, many)
    ground = np.empty_like(c)
    ground[:] = WALL
    cut = lambda q, most: max(0, min(most, half_up(q / many)))
    for x, y, long in plan["lines"]:
        ground[cut(y - 9 - y0, c.shape[0]) : cut(y + 9 - y0, c.shape[0]), cut(x - x0, c.shape[1]) : cut(x + long - x0, c.shape[1])] = LINE
    for b in plan["boards"]:
        ground[cut(b["y"] - 26 - y0, c.shape[0]) : cut(b["y"] + b["h"] + 26 - y0, c.shape[0]), cut(b["x"] - 26 - x0, c.shape[1]) : cut(b["x"] + b["w"] + 26 - x0, c.shape[1])] = BOARD
    return Image.fromarray((ground + (c - ground) * there).round().clip(0, 255).astype(np.uint8))


def where(plan, x, y):
    """Which screw lies here? Its piece, and which number in it."""
    p = next(p for p in plan["pieces"] if p["x"] <= x < p["x"] + p["w"] and p["y"] <= y < p["y"] + p["h"])
    a, b = x - p["x"], y - p["y"]
    if p["turned"]:
        a, b = b, a
    return p, ((b // 3) * p["many"] + a // 3) * 9 + (b % 3) * 3 + a % 3 if p["three"] else b * p["many"] + a


def order(plan, rooms, bridges):
    """In which order does the mistake walk back through him? 0 = the exit, 1 = the entrance."""
    way, last = {("last", 0): 0}, len(rooms)
    # a picture goes: first, the rooms on the way down, the middle, the rooms on the way up, last. The mistake walks the other way round
    for i in range(last):
        way[("room", i)] = (last - i) * 2
    way[("first", 0)] = last * 2 + 2
    way[("hear", 0)] = last * 2 + 2
    for j, b in enumerate(bridges):
        way[("bridge", j)] = way[("room", b["to"])] + 1
    for p in plan["pieces"]:
        kind, no = p["owner"]
        if kind in ("smaller", "bigger"):
            side = [i for i, r in enumerate(rooms) if r["floor"] == no and (r["side"] == ("down" if kind == "smaller" else "up"))]
            way[(kind, no)] = way[("room", max(side) if kind == "smaller" else min(side))] + (-1 if kind == "smaller" else 1)
    most = max(way.values())
    return {k: v / most for k, v in way.items()}


def save(picture, file, quality):
    picture.save(file, quality=quality, subsampling="4:4:4", speed=3)
    return f"{file.name} {file.stat().st_size / 1000:.0f} KB"


# ---- everything the film needs, from any painter
FLY_TO = (("room", 10), "block.conv1.weight")  # the first room on the way up from 16 x 16 to 32 x 32
NEAR = 256


def first_day(painter):
    """His screws before the first lesson. train.py rolls them with torch.manual_seed(7), so we can roll them again."""
    torch.manual_seed(7)
    return type(painter)(painter.words, *painter.shape.values()).state_dict()


def one_lesson(painter, picture_left, picture, dust, left, step, words):
    """One lesson, as in train.py: guess, look how wrong it is, and ask every screw how much of that was its fault."""
    painter.zero_grad(set_to_none=True)
    guess = painter(math.sqrt(left) * picture + math.sqrt(1 - left) * dust, step, words)
    wrong = ((guess - picture) ** 2 / (1 - left)).mean()
    wrong.backward()
    pulls = {name: p.grad.detach().clone() for name, p in painter.named_parameters()}
    painter.zero_grad(set_to_none=True)
    return pulls, wrong.item()


def sheets(painter, rooms, bridges, pulls, out):
    plan, now = lay(painter, rooms, bridges), painter.state_dict()
    usual = {n: float(w.float().pow(2).mean().sqrt()) or 1.0 for n, w in now.items()}
    today = whole(plan, now, usual)
    told = {"across": plan["across"], "down": plan["down"], "sheets": []}
    # ---- the screw we fly to: a yellow one, not too big and not too small, near the middle of its piece
    piece = next(p for p in plan["pieces"] if (p["owner"], p["name"]) == FLY_TO)
    x0, y0, w, h = piece["x"], piece["y"], piece["w"], piece["h"]
    part = today[y0 : y0 + h, x0 : x0 + w]
    yy, xx = np.mgrid[0:h, 0:w]
    far = np.hypot(xx - w * 0.46, yy - h * 0.5) + 1e6 * ((part < 1.0) | (part > 1.5) | (xx % 3 != 1) | (yy % 3 != 0))
    cy, cx = divmod(int(far.argmin()), w)
    cx, cy = cx + x0, cy + y0
    p, i = where(plan, cx, cy)
    value = float(now[p["full"]].flatten()[i])
    told["one"] = {"x": cx, "y": cy, "number": p["start"] + i + 1, "stands": value, "usual": usual[p["full"]], "from": (i // 9) % p["many"] + 1, "to": i // 9 // p["many"] + 1, "piece": p["full"], "which": i, "box": [x0, y0, w, h]}
    # ---- the sheets
    for many, box in ((3, (-ROOM, -ROOM, plan["across"] + 2 * ROOM, plan["down"] + 2 * ROOM)), (1, (cx - 1700, cy - 1060, 3200, 2120))):
        name = f"map-{len(told['sheets'])}.avif"
        print(" ", save(picture(plan, today, box, many), out / name, 48))
        told["sheets"].append({"file": name, "left": box[0], "top": box[1], "wide": box[2] // many * many, "high": box[3] // many * many, "many": many})
    # ---- the whole map on his first day: many of them at random, many at zero, and nobody has learned anything yet
    begin = first_day(painter)
    then, pull = whole(plan, begin, usual), whole(plan, pulls)
    many, box = 6, (-ROOM, -ROOM, plan["across"] + 2 * ROOM, plan["down"] + 2 * ROOM)
    print(" ", save(picture(plan, then * 2.2, box, many), out / "map-first.avif", 45))
    told["first"] = {"file": "map-first.avif", "left": box[0], "top": box[1], "wide": box[2] // many * many, "high": box[3] // many * many}
    told["zero"] = round(float(sum(int((w == 0).sum()) for w in begin.values()) / sum(w.numel() for w in begin.values())), 4)
    # ---- the exact numbers around the one: today, on his first day, and how this lesson pulls at them
    x, y = cx - NEAR // 2, cy - NEAR // 2
    cut = lambda v: np.nan_to_num(v[y : y + NEAR, x : x + NEAR])
    push = -cut(pull)
    push = push / np.sqrt((push**2).mean())
    three = np.stack([cut(today), cut(then), push], -1)
    Image.fromarray((np.clip(three, -CLIP, CLIP) / CLIP * 127 + 128).round().astype(np.uint8)).save(out / "map-2.webp", lossless=True, quality=100)
    told["near"] = {"file": "map-2.webp", "left": x, "top": y, "side": NEAR, "clip": CLIP}
    # ---- how much of the mistake was whose fault? 16 x 16 screws are one dot. And in which order does he ask?
    many, way = 16, order(plan, rooms, bridges)
    strong = np.nan_to_num(pull) ** 2
    H, W = plan["down"] // many, plan["across"] // many
    strong = np.sqrt(strong[: H * many, : W * many].reshape(H, many, W, many).mean((1, 3)))
    when = np.zeros((H, W))
    for b in plan["boards"]:
        first, last = (max(0, b["x"] - 26) // many, max(0, b["y"] - 26) // many), ((b["x"] + b["w"] + 26) // many + 1, (b["y"] + b["h"] + 26) // many + 1)
        when[first[1] : last[1], first[0] : last[0]] = way[b["all"][0]["owner"]]
    top = np.quantile(strong[strong > 0], 0.995)
    light = np.clip(strong / top, 0, 1) ** 0.5
    full = (~np.isnan(today))[: H * many, : W * many].reshape(H, many, W, many).mean((1, 3))  # the page counts the screws in its window with that
    ask = np.stack([light * 255, when * 255, full * 255], -1).round().astype(np.uint8)
    Image.fromarray(ask).save(out / "map-ask.webp", lossless=True, quality=100)
    told["ask"] = {"file": "map-ask.webp", "many": many, "wide": W * many, "high": H * many}
    print("  map-2.webp", (out / "map-2.webp").stat().st_size // 1000, "KB, map-ask.webp", (out / "map-ask.webp").stat().st_size // 1000, "KB")
    return told


def paint(book, o):
    """flipbook.py calls this: the map, the way of one mistake through his head, and one single screw that gets turned."""
    import sys
    import types

    try:
        import onnx  # noqa: F401
    except ImportError:  # xray.py wants it for writing files, and here we only ask it for the plan of his head
        sys.modules["onnx"] = types.ModuleType("onnx")
    import xray

    xray.SIZE = book.man["size"]
    rooms, bridges = xray.plan(book.painter)
    file, number, k = o.lesson[0], int(o.lesson[1]), int(o.lesson[2])
    step = torch.tensor([float(book.man["t"][k])], device=book.device)
    pulls, wrong = one_lesson(book.painter, book.left, book.portrait(file), book.handful(number).to(book.device), book.man["ab"][k], step, book.words([]))
    told = sheets(book.painter, rooms, bridges, pulls, o.out) | {"wrong": wrong}
    # ---- turn the one screw once round. Its slot shows where it stands: 60 degrees for every "usual size", so once round is six of them
    one, whose = told["one"], dict(book.painter.named_parameters())
    screw, turns, done = whose[one["piece"]].data.view(-1), [0, 0.25, 0.5, 0.75, 1], []
    for t in turns:
        screw[one["which"]] = one["stands"] + t * 6 * one["usual"]
        clean, _ = book.film([o.dust], [o.pearl], [o.pearl[:1]])
        done.append(clean[0, -1])
    screw[one["which"]] = one["stands"]
    apart = [np.abs(d.astype(int) - done[0].astype(int)) for d in done]
    sheet = np.concatenate(done, 1)
    Image.fromarray(sheet).save(o.out / "screw.webp", quality=98, method=6, use_sharp_yuv=True)
    one |= {"film": "screw.webp", "turns": turns, "apart": [round(float(a.mean()), 4) for a in apart], "most": [int(a.max()) for a in apart]}
    print("  one screw, turned:", list(zip(turns, one["apart"], one["most"])), "(of 255)")
    return told
