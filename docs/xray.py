"""An X-ray of his head. With it, the web page can look into every room of him, and switch rooms off.

    python docs/xray.py        after every  python export.py

It writes three small files to docs/inside:
  inside.onnx   the same head once more, but with windows and switches. Only the plan is in there. His millions of numbers
                stay in painter.onnx, the page fetches them from there, so nobody has to download him twice.
  loose.onnx    the same head a third time, and now all his screws are loose: his numbers lie next to him, and the page can
                turn every single one while he works
  inside.json   which rooms there are, how many numbers live in each of them, and where they are in painter.onnx
And it copies the code that the page shows to docs/code.
"""

import argparse
import hashlib
import json
import shutil
import sys
from pathlib import Path

import numpy as np
import onnx
import torch
import torch.nn as nn
import torch.nn.functional as F

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True


def what_block_adds(block, x, heard):
    """The same as Block.forward in model.py, only without the last "x +"."""
    h = block.conv1(F.silu(block.norm1(x)))
    shift, scale = block.listen(heard)[..., None, None].chunk(2, dim=1)
    return block.conv2(F.silu(block.norm2(h) * (1 + scale) + shift))


def what_attention_adds(attention, x):
    """The same as Attention.forward in model.py, without the "x +", but it also tells us who looked at whom."""
    b, c, h, w = x.shape
    n = attention.heads
    query, key, value = attention.ask(attention.norm(x)).reshape(b, 3, n, c // n, h * w).transpose(-1, -2).unbind(1)
    eyes = torch.softmax(query @ key.transpose(-1, -2) / (c // n) ** 0.5, dim=-1)
    return attention.out((eyes @ value).transpose(-1, -2).reshape(b, c, h, w)), eyes


class Inside(nn.Module):
    """The painter with a switch at every room ("on": 1 or 0) and a window in every room."""

    def __init__(self, painter, rooms, bridges, short):
        super().__init__()
        self.painter, self.rooms, self.bridges, self.short = painter, rooms, bridges, short
        self.whole = [i for i, r in enumerate(rooms) if r["whole"]]
        self.colours = nn.ModuleList()  # empty until we know them

    def room(self, part, x, heard, on, i, eyes):
        """A room never changes anything, it only adds something. So we can switch it off with "times 0"."""
        x = x + on[:, i] * what_block_adds(part.block, x, heard)
        if self.rooms[i]["whole"]:
            more, who = what_attention_adds(part.attention, x)
            eyes.append(who)
            x = x + on[:, len(self.rooms) + self.whole.index(i)] * more
        return x

    def forward(self, x, t, w, on):
        p, short = self.painter, (lambda v: v.half()) if self.short else (lambda v: v)
        heard, on = p.hear(short(p.told(t, w))), short(on)[:, :, None, None, None]
        h = p.first(F.pixel_unshuffle(short(x), 2))
        views, eyes, notes, i, j = [], [], [], 0, 0
        for step in [*p.down, *p.middle, *p.up]:
            kind = type(step).__name__
            if kind == "Look":
                h = self.room(step, h, heard, on, i, eyes)
                views.append(h)
                if self.rooms[i]["side"] == "down":
                    notes.append(h)
                i += 1
            elif kind == "Bridge":
                h = step(h, notes.pop() * on[:, len(self.rooms) + len(self.whole) + j])  # a note that was taken away is an empty sheet
                j += 1
            else:
                h = step(h, heard)
        change = F.pixel_shuffle(p.last(h), 2).float()
        left = picture_left(t)[:, None, None, None]
        guess = left.sqrt() * x - (1 - left).sqrt() * change
        if not len(self.colours):
            return guess, views, eyes
        see, word, everything = zip(*[c(v.float()) for c, v in zip(self.colours, views)])
        # One parcel for all windows, because every trip from the graphics card to the page takes time:
        # first his answer, then the colours of all rooms, then what the words change in all rooms.
        view = torch.cat([v.flatten(1) for v in (guess, *see, *word)], dim=1)
        return (view, torch.cat([e.float().flatten(1) for e in eyes], dim=1), *everything)


class Colours(nn.Module):
    """A window: 64 or 384 numbers per spot are too many for one picture. So we ask: how does this spot differ from the rest
    of the picture? And we show the three strongest answers as colours."""

    def __init__(self, spread, turn):
        super().__init__()
        self.register_buffer("spread", spread[None, :, None, None])
        self.register_buffer("turn", turn[:, :, None, None])

    def forward(self, h):
        h = h / self.spread
        see = F.conv2d(h - h.mean((2, 3), keepdim=True), self.turn)
        see = see / see.pow(2).mean((1, 2, 3), keepdim=True).sqrt().clamp(min=1e-3)  # the same contrast in every room
        word = (h - h[:1]).pow(2).mean(1).sqrt()  # how much does it differ from the first picture, at every spot?
        return see, word, h


def plan(painter):
    """Which rooms are there? We read it from the painter himself."""
    rooms, bridges, floor, side, stack = [], [], 0, "down", []
    count = lambda part: sum(p.numel() for p in part.parameters())
    spots = SIZE // 2
    for part in [*painter.down, *painter.middle, *painter.up]:
        kind = type(part).__name__
        if kind == "Look":
            if part is painter.middle[0]:
                side = "middle"
            whole = type(part.attention).__name__ == "Attention"
            rooms.append({"side": side, "floor": floor, "spots": spots >> floor, "wide": part.block.conv1.in_channels, "whole": whole, "heads": part.attention.heads if whole else 0, "numbers": count(part)})
            if side == "down":
                stack.append(len(rooms) - 1)
            if side == "middle":
                side = "up"
        elif kind == "Bridge":
            bridges.append({"from": stack.pop(), "to": len(rooms), "floor": floor, "numbers": count(part)})
        elif kind == "Smaller":
            floor += 1
        elif kind == "Bigger":
            floor -= 1
    return rooms, bridges


@torch.no_grad()
def find_colours(inside, faces, words):
    """The three strongest directions of every room, measured on a few portraits with more and less dust on them.
    Then we turn the colours so that they fit the room before, otherwise everything would flicker on the way through his head."""
    left = lambda t: picture_left(torch.tensor([float(t)])).item()
    dice = torch.Generator().manual_seed(3)
    pictures, asked = [], []
    for t in (940, 820, 700, 580, 460, 340, 220, 100):
        a = left(t)
        pictures.append((a**0.5 * faces + (1 - a) ** 0.5 * torch.randn(faces.shape, generator=dice), torch.full((len(faces),), float(t)), words))
        asked.append(faces)
    views = None
    for x, t, w in pictures:
        _, v, _ = inside(x, t, w, torch.ones(len(x), inside.switches))
        v = [q.float() for q in v]
        views = v if views is None else [torch.cat([a, b]) for a, b in zip(views, v)]
    clean = torch.cat(asked)
    r, g, b = clean.unbind(1)
    target = torch.stack([(r + g + b) / 3, (r + g) / 2 - b, r - g], 1)  # light, yellow or blue, red or green: the painter's own box of colours
    for v in views:
        v = v - v.mean((2, 3), keepdim=True)
        spread = v.pow(2).mean((0, 2, 3)).sqrt().clamp(min=1e-3)
        flat = (v / spread[None, :, None, None]).permute(0, 2, 3, 1).reshape(-1, v.shape[1])
        strength, ways = torch.linalg.eigh(flat.T @ flat / len(flat))
        turn = (ways[:, -3:] / strength[-3:].sqrt()).T  # three directions, each with the same strength
        goal = F.interpolate(target, size=v.shape[-2:], mode="area") if v.shape[-1] <= target.shape[-1] else F.interpolate(target, size=v.shape[-2:], mode="bilinear")
        goal = (goal - goal.mean((2, 3), keepdim=True)).permute(0, 2, 3, 1).reshape(-1, 3)
        goal = goal / goal.std(0)
        u, _, vh = torch.linalg.svd(goal.T @ (flat @ turn.T))
        turn = (u @ vh) @ turn
        inside.found.append((spread, turn))
        target = (flat @ turn.T).reshape(len(v), *v.shape[-2:], 3).permute(0, 3, 1, 2)
        yield strength[-3:].sum().item() / strength.sum().item()


def share_numbers(small, big_bytes):
    """Every number that is already in painter.onnx gets thrown out of inside.onnx. We only write down where it is."""
    where, at = [], 0
    for t in small.graph.initializer:
        raw = t.raw_data
        if len(raw) < 512:
            continue
        found = big_bytes.find(raw)
        if found < 0:
            continue
        where.append([found, at, len(raw)])
        t.ClearField("raw_data")
        t.data_location = onnx.TensorProto.EXTERNAL
        for key, value in (("location", "numbers.bin"), ("offset", at), ("length", len(raw))):
            t.external_data.add(key=key, value=str(value))
        at += (len(raw) + 63) // 64 * 64
    return where, at


def loosen(painter, big_bytes):
    """All his numbers come out of the plan and become something you hand him, like the dusty picture and the words.
    Gives back the plan and a list: what is this piece called, how is it shaped, where is it in painter.onnx, and where in his head does it belong?"""
    head, belongs, rooms, bridges, floor = onnx.load_from_string(big_bytes), {"hear": ["hear", 0], "first": ["first", 0], "last": ["last", 0]}, 0, 0, 0
    for side in ("down", "middle", "up"):
        for i, part in enumerate(getattr(painter, side)):
            kind = type(part).__name__
            if kind == "Look":
                belongs[f"{side}.{i}"] = ["room", rooms]
                rooms += 1
            elif kind == "Bridge":
                belongs[f"{side}.{i}"] = ["bridge", bridges]
                bridges += 1
            else:  # between two floors: we count the upper one
                floor -= kind == "Bigger"
                belongs[f"{side}.{i}"] = [kind.lower(), floor]
                floor += kind == "Smaller"
    names = {w.half().contiguous().numpy().tobytes(): name for name, w in painter.state_dict().items()}
    loose, stay = {}, []
    for t in head.graph.initializer:
        name = names.get(t.raw_data) if t.data_type == onnx.TensorProto.FLOAT16 else None
        if name is None:
            stay.append(t)
            continue
        owner = next(o for o in belongs if name.startswith(o + "."))
        loose[name] = [t.name, list(t.dims), big_bytes.find(t.raw_data), len(t.raw_data), *belongs[owner], name[len(owner) + 1 :]]
        head.graph.input.append(onnx.helper.make_tensor_value_info(t.name, t.data_type, list(t.dims)))
    del head.graph.initializer[:]
    head.graph.initializer.extend(stay)
    screws = [loose[name] for name in painter.state_dict() if name in loose]  # in the order in which a picture meets them
    return head, screws


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("--code", type=Path, default=HERE.parent, help="the folder with model.py")
    ask.add_argument("--painter", type=Path, help="default: painter.pt next to model.py")
    ask.add_argument("--model", type=Path, default=HERE / "model", help="the folder with painter.onnx")
    ask.add_argument("--out", type=Path, default=HERE / "inside")
    ask.add_argument("--faces", type=Path, nargs="+", help="a few portraits. Without them: docs/school/examples, or pictures that he paints himself")
    o = ask.parse_args()
    o.faces = o.faces or sorted(f for f in (HERE / "school" / "examples").glob("*") if f.suffix in (".webp", ".png", ".jpg"))
    sys.path.insert(0, str(o.code))
    global picture_left, SIZE
    from model import SIZE, load, picture_left
    from paint import handful, paint, switches

    painter = load(o.painter or o.code / "painter.pt").float()
    rooms, bridges = plan(painter)
    whole = [i for i, r in enumerate(rooms) if r["whole"]]
    inside = Inside(painter, rooms, bridges, short=False).eval()
    inside.switches, inside.found = len(rooms) + len(whole) + len(bridges), []

    if o.faces:
        from PIL import Image

        faces = torch.stack([torch.from_numpy(np.asarray(Image.open(f).convert("RGB").resize((SIZE, SIZE)), dtype=np.float32) / 127.5 - 1).permute(2, 0, 1) for f in o.faces])
        words = torch.zeros(len(faces), len(painter.words))
    else:
        wishes = [w for w in (["girl"], ["man"], ["girl", "pearl earring"], ["man", "beard"], ["child"], ["girl", "headscarf"], ["man", "hat"], ["old", "man"]) if all(x in painter.words for x in w)]
        words = torch.cat([switches(painter, w) for w in wishes])
        with torch.no_grad():
            for _, faces in paint(painter, torch.cat([handful(100 + i) for i in range(len(wishes))]), words, torch.zeros_like(words), 2.0, 12):
                pass
    faces = torch.cat([faces, faces.flip(3)])
    words = torch.cat([words, words])
    for i, share in enumerate(find_colours(inside, faces, words)):
        print(f"room {i + 1:2}: {rooms[i]['side']:6} floor {rooms[i]['floor'] + 1}, {rooms[i]['spots']:2} x {rooms[i]['spots']:<2} spots, {rooms[i]['wide']} numbers each, three colours show {share:.0%} of it")

    # with everything switched on he must be the same as before
    x, t, w = torch.randn(2, 3, SIZE, SIZE, generator=torch.Generator().manual_seed(1)), torch.tensor([500.0, 900.0]), words[:2]
    on = torch.ones(2, inside.switches)
    with torch.no_grad():
        apart = (inside(x, t, w, on)[0] - painter(x, t, w)).abs().max().item()
    print(f"all switches on: {apart:.6f} apart from the painter himself")
    assert apart < 1e-3

    inside.colours = nn.ModuleList(Colours(*f) for f in inside.found)
    inside.short = True
    painter.half()
    names = ["view", "eyes", *[f"all{i}" for i in range(len(rooms))]]
    free = {name: {0: "B"} for name in ("x", "t", "w", "on", *names)}
    o.out.mkdir(parents=True, exist_ok=True)
    part = o.out / "inside.part.onnx"
    torch.onnx.export(inside, (x, t, w, on), str(part), dynamo=False, opset_version=18, input_names=["x", "t", "w", "on"], output_names=names, dynamic_axes=free)
    small, big = onnx.load(str(part)), (o.model / "painter.onnx").read_bytes()
    where, size = share_numbers(small, big)
    if size < 0.9 * len(big):
        part.unlink()
        sys.exit("painter.pt and painter.onnx don't have the same numbers in them. Run export.py first.")
    part.write_bytes(small.SerializeToString())
    head, screws = loosen(painter, big)
    count, all_of_them = sum(s[3] // 2 for s in screws), sum(p.numel() for p in painter.parameters())
    assert count == all_of_them, f"{all_of_them - count} screws are missing"
    (o.out / "loose.onnx").write_bytes(head.SerializeToString())
    told = {
        "version": json.loads((o.model / "manifest.json").read_text())["version"], "bytes": len(big), "print": hashlib.sha256(big).hexdigest(), "size": size, "where": where,
        "rooms": rooms, "bridges": bridges, "eyes": whole, "switches": inside.switches,
        "late": painter.shape.get("late", {}), "numbers": all_of_them, "hear": sum(p.numel() for p in painter.hear.parameters()), "screws": screws,
    }  # fmt: skip
    part.rename(o.out / "inside.onnx")
    (o.out / "inside.json").write_text(json.dumps(told))
    for name in ("model.py", "paint.py", "train.py", "export.py"):  # the page also shows the real code
        if o.out == HERE / "inside" and (o.code / name).exists():
            (HERE / "code").mkdir(exist_ok=True)
            shutil.copyfile(o.code / name, HERE / "code" / name)
    print(f"inside.onnx: {(o.out / 'inside.onnx').stat().st_size / 1e6:.2f} MB, shares {len(where)} pieces ({size / 1e6:.1f} MB) with painter.onnx")
    print(f"loose.onnx: {(o.out / 'loose.onnx').stat().st_size / 1e6:.2f} MB, {len(screws)} pieces, {count:,} screws, and all of them are loose")


if __name__ == "__main__":
    main()
