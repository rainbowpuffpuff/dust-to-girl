"""The flip book: all the pictures for the page "Just scroll", painted beforehand by the real painter.

    python docs/flipbook.py            after every  python export.py

Whoever only scrolls should never have to wait for him, and shouldn't have to download him either. So he paints everything
here, once, and the page only turns the pages. Nothing is touched up: a picture is 128 x 128 dots, just as it comes out.

A film of fifty wipes is one file with fifty small pictures. They are the clean part of what is on the canvas after every
wipe. The dust isn't in there, because every handful of dust has a number, and the page can roll it again by itself.
"""

import argparse
import json
import math
import random
import sys
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
START, END, SURE = -7.2, -0.4, 0.7  # the game: from where to where, and how sure he has to be (as in js/figures/eyetest.js)
log = lambda ab: math.log(ab / (1 - ab))


def bytes_of(pictures):
    """From -1..1 to 0..255, dot by dot."""
    return ((pictures.clamp(-1, 1) + 1) * 127.5).round().byte().permute(0, 2, 3, 1).cpu().numpy()


def strip(pictures, file, across=10):
    """Many small pictures in one file, from left to right and from top to bottom."""
    n, h, w, _ = pictures.shape
    down = -(-n // across)
    sheet = np.full((down * h, min(n, across) * w, 3), 128, np.uint8)
    for i, p in enumerate(pictures):
        y, x = divmod(i, across)
        sheet[y * h : y * h + h, x * w : x * w + w] = p
    Image.fromarray(sheet).save(file, quality=98, method=6, use_sharp_yuv=True) if file.suffix == ".webp" else Image.fromarray(sheet).save(file, quality=82, subsampling="4:4:4", speed=3)
    return f"{file.name} {file.stat().st_size / 1000:.0f} KB"


class Book:
    def __init__(self, o):
        sys.path.insert(0, str(o.code))
        from model import computer, load, picture_left
        from paint import handful, paint, switches, wipe

        self.device = torch.device("cpu") if o.cpu else computer()
        self.painter = load(o.code / "painter.pt", self.device).float()
        self.man = json.loads((o.model / "manifest.json").read_text())
        self.handful, self.paint, self.switches, self.wipe, self.left = handful, paint, switches, wipe, picture_left
        self.out, self.school, self.told = o.out, o.school, {}
        self.list = json.loads((o.school / "examples.json").read_text())
        self.wipes = len(self.man["t"]) - 1

    def words(self, *lists):
        return torch.cat([self.switches(self.painter, w) for w in lists]).to(self.device)

    # ---- one painting from the first wipe to the last: the clean part after every wipe, and what he believed every time
    @torch.no_grad()
    def film(self, numbers, words, fewer, loud=2.0):
        start = torch.cat([self.handful(n) for n in numbers]).to(self.device)
        left = self.man["ab"]
        clean, believed = [], []
        for i, (guess, x) in enumerate(self.paint(self.painter, start, self.words(*words), self.words(*fewer), loud, self.wipes)):
            clean.append(bytes_of(x - math.sqrt(1 - left[i + 1]) * start))
            believed.append(bytes_of(guess))
        return np.stack(clean, 1), np.stack(believed, 1)  # [which dust, which wipe, high, wide, colour]

    # ---- the game: who is under the dust?
    @torch.no_grad()
    def game(self, o):
        files = [p["file"] for p in self.list]
        faces = np.stack([np.asarray(Image.open(self.school / "examples" / f).convert("RGB")) for f in files])
        x0 = (torch.from_numpy(faces.copy()).float() / 127.5 - 1).permute(0, 3, 1, 2).to(self.device)
        small = np.stack([f.reshape(8, 16, 8, 16, 3).mean((1, 3)) for f in faces.astype(np.float32)])
        dice, rounds = random.Random(o.seed), []
        order = dice.sample([j for j, f in enumerate(files) if f not in (o.ruin[0], o.lesson[0])], o.rounds)  # those two have their own scene
        never = [j for j in range(len(files)) if j not in order]  # whoever hides under the dust in one round isn't a wrong face in another
        for r, i in enumerate(order):
            others = never
            if r >= o.easy:  # later, the others look a bit like the right one
                others = sorted(others, key=lambda j: apart(small[i], small[j]))[:9]
            rounds.append({"face": files[i], "others": [files[j] for j in dice.sample(others, 3)], "dust": 31000 + dice.randrange(10**6)})
        dust = torch.cat([self.handful(r["dust"]) for r in rounds]).to(self.device)
        under, nobody = x0[order], self.words([]).expand(len(rounds), -1)
        saw, last = [None] * len(rounds), [None] * len(rounds)
        for k in range(1, self.wipes):
            ab = self.man["ab"][k]
            if log(ab) < START:
                continue
            if log(ab) > END or all(s is not None for s in saw):
                break
            t = torch.full((len(rounds),), float(self.man["t"][k]), device=self.device)
            guess = self.painter(math.sqrt(ab) * under + math.sqrt(1 - ab) * dust, t, nobody).clamp(-1, 1)
            for r, one in enumerate(rounds):
                if saw[r] is not None:
                    continue
                four = [one["face"], *one["others"]]
                far = [((guess[r] - x0[files.index(f)]) ** 2).sum().item() for f in four]
                first, second = sorted(far)[:2]
                who = far.index(first)
                if second / first - 1 > SURE and last[r] == who:
                    one |= {"at": round(log(ab), 4), "who": who}
                    saw[r] = guess[r]
                last[r] = who if second / first - 1 > SURE else None
        saw = [s if s is not None else torch.zeros_like(x0[0]) for s in saw]
        print("  he was right", sum(r.get("who") == 0 for r in rounds), "times out of", len(rounds), [f"{100 / (1 + math.exp(r['at'])):.1f} %" if "at" in r else "never" for r in rounds])
        print(" ", strip(bytes_of(torch.stack(saw)), self.out / "game.webp", len(rounds)))
        self.told["game"] = {"rounds": rounds, "easy": o.easy, "saw": "game.webp"}

        # and the last round: nobody is under this dust
        words = [["girl"]] * len(o.nobody)
        clean, sees = self.film(o.nobody, words, [[]] * len(o.nobody))
        self.told["nobody"] = []
        for n, film, saw in zip(o.nobody, clean, sees):
            like = film[-1].astype(np.float32).reshape(8, 16, 8, 16, 3).mean((1, 3))
            near = sorted(never, key=lambda j: apart(like, small[j]))[:4]
            print(" ", strip(film, self.out / f"nobody-{n}.webp"), strip(saw[[k - 1 for k in o.looks]], self.out / f"nobody-{n}-sees.webp"))
            self.told["nobody"].append({"dust": n, "words": ["girl"], "film": f"nobody-{n}.webp", "options": [files[j] for j in near], "looks": o.looks, "sees": f"nobody-{n}-sees.webp"})

    # ---- a portrait and the dust: what he still sees in it, for every amount of dust. And then he cleans it, but there was hardly anything left
    @torch.no_grad()
    def ruin(self, o):
        file, number, k0 = o.ruin[0], int(o.ruin[1]), int(o.ruin[2])
        under, dust, ab = self.portrait(file), self.handful(number).to(self.device), self.man["ab"]
        told = torch.tensor(self.man["t"], device=self.device)
        x = torch.cat([math.sqrt(a) * under + math.sqrt(1 - a) * dust for a in ab])
        sees = torch.cat([self.painter(q, t, self.words([]).expand(len(q), -1)) for q, t in zip(x.split(17), told.split(17))])
        print(" ", strip(bytes_of(sees), self.out / "ruin.webp"))
        clean, _ = self.clean_up(x[k0 : k0 + 1], dust, k0, [])
        print(" ", strip(clean, self.out / "again.webp"))
        self.told["ruin"] = {"face": file, "dust": number, "film": "ruin.webp", "pages": len(ab), "from": k0, "again": "again.webp"}

    # from this much dust to the last wipe, without a word
    def clean_up(self, x, dust, k0, words):
        ab, clean, believed, w = self.man["ab"], [], [], self.words(words)
        for k in range(k0, self.wipes):
            now, then = (torch.tensor([float(self.man["t"][j])], device=self.device) for j in (k, k + 1))
            guess = self.painter(x, now, w)
            x = self.wipe(x, guess, now, then)
            clean.append(bytes_of(x - math.sqrt(1 - ab[k + 1]) * dust)[0])
            believed.append(bytes_of(guess)[0])
        return np.stack(clean), np.stack(believed)

    # ---- one lesson: a portrait, dust on it, and his guess
    @torch.no_grad()
    def lesson(self, o):
        file, number, k = o.lesson[0], int(o.lesson[1]), int(o.lesson[2])
        guess = self.once(file, number, k, [])
        print(" ", strip(bytes_of(guess), self.out / "lesson.webp"))
        self.told["lesson"] = {"face": file, "dust": number, "step": k, "film": "lesson.webp"}

    def once(self, file, number, k, words, told=None):
        a = self.man["ab"][k]
        x = math.sqrt(a) * self.portrait(file) + math.sqrt(1 - a) * self.handful(number).to(self.device)
        return self.painter(x, torch.tensor([float(self.man["t"][k if told is None else told])], device=self.device), self.words(words))

    def portrait(self, file):
        return (torch.from_numpy(np.asarray(Image.open(self.school / "examples" / file).convert("RGB")).copy()).float() / 127.5 - 1).permute(2, 0, 1)[None].to(self.device)

    # ---- the same dust, and only the words are different
    def say(self, o):
        sets = [w.split("+") for w in o.say]
        clean, _ = self.film([o.dust] * len(sets), sets, [w[:1] if len(w) > 1 else [] for w in sets])
        self.told["say"] = {"dust": o.dust, "films": []}
        for i, (w, film) in enumerate(zip(sets, clean)):
            print(" ", " + ".join(w), strip(film, self.out / f"say-{i}.webp"))
            self.told["say"]["films"].append({"words": w, "film": f"say-{i}.webp"})

    # ---- a, b, a - b: what he believes with the pearl, and what without, at every wipe
    @torch.no_grad()
    def pearl(self, o):
        words, fewer = self.words(o.pearl), self.words(o.pearl[:1])
        start = x = self.handful(o.dust).to(self.device)
        steps, pages = torch.linspace(1000, 0, self.wipes + 1, device=self.device), [[], [], []]
        for k, (step, then) in enumerate(zip(steps, steps[1:])):
            a, b = (self.painter(x, step[None], w) for w in (words, fewer))
            x = self.wipe(x, b + 2.0 * (a - b), step[None], then[None])
            for page, picture in zip(pages, (x - math.sqrt(1 - self.man["ab"][k + 1]) * start, a, b)):
                page.append(bytes_of(picture)[0])
        apart = [np.abs(a.astype(int) - b.astype(int)).max() for a, b in zip(pages[1], pages[2])]
        print(" ", strip(np.stack(sum(pages, [])), self.out / "pearl.webp"), "| he hears it from wipe", next(i + 1 for i, v in enumerate(apart) if v > 2))
        clear = int(np.argmax(apart[: len(apart) * 3 // 4]))  # where the two are furthest apart. Those two we keep exactly, because the film shows one minus the other
        Image.fromarray(np.concatenate([pages[1][clear], pages[2][clear]], 1)).save(self.out / "pearl-clear.webp", lossless=True, quality=100, method=6)
        self.told["pearl"] = {"dust": o.dust, "words": o.pearl, "film": "pearl.webp", "hears": next(i + 1 for i, v in enumerate(apart) if v > 2), "clear": clear + 1, "both": "pearl-clear.webp"}

    # ---- louder and louder, up to 30. Between two marks of the dial there are eight clicks
    def loud(self, o):
        marks, clicks = [0, 0.5, 1, 2, 4, 8, 15, 30], 8
        dial = [round(a + (b - a) * i / clicks, 4) for a, b in zip(marks, marks[1:]) for i in range(clicks)] + [30]
        done = []
        for some in [dial[i : i + 19] for i in range(0, len(dial), 19)]:
            clean, _ = self.film([o.dust] * len(some), [o.pearl] * len(some), [o.pearl[:1]] * len(some), some)
            done += list(clean[:, -1])
        print(" ", strip(np.stack(done), self.out / "loud.webp"))
        self.told["loud"] = {"dust": o.dust, "words": o.pearl, "film": "loud.webp", "dial": dial, "marks": marks, "clicks": clicks}

    # ---- the map of all his screws, how the mistake of one lesson walks back through it, and one single screw (screwsheets.py)
    def map(self, o):
        import screwsheets

        self.told["map"] = screwsheets.paint(self, o)

    # ---- take his screws out, the smallest ones first: what does he still paint?
    def screws(self, o):
        whole = {n: w.clone() for n, w in self.painter.state_dict().items()}
        size = torch.cat([p.detach().abs().flatten().half() for p in self.painter.parameters()]).float().cpu().numpy()
        shares, done, borders, order = [round(0.025 * i, 3) for i in range(25)], [], [], np.sort(size)
        for share in shares:
            border = 0.0 if share == 0 else float(order[int(share * len(order)) - 1])
            borders.append(border)
            with torch.no_grad():
                for p in self.painter.parameters():
                    p[p.abs() <= border] = 0
            clean, _ = self.film([o.dust], [o.pearl], [o.pearl[:1]])
            done.append(clean[0, -1])
            self.painter.load_state_dict(whole)
        print(" ", strip(np.stack(done), self.out / "screws.webp"))
        # some painters turn green before she falls apart, others only fade. The page picks its words by this number (green minus the middle of red and blue)
        colour = np.stack(done).astype(float).reshape(len(done), -1, 3).mean(1)
        green = max(float(c[1] - (c[0] + c[2]) / 2) for c, share in zip(colour, shares) if 0.28 < share < 0.34)
        print("  how green she gets when three tenths are gone:", round(green, 1), "(the page says green from 14 on)")
        self.told["screws"] = {"dust": o.dust, "words": o.pearl, "film": "screws.webp", "shares": shares, "borders": borders, "all": len(order), "green": round(green, 1)}

    # ---- the lid off: what lights up on every step, and what he paints without the notes from one of the floors
    @torch.no_grad()
    def head(self, o):
        try:
            import onnx  # noqa: F401
        except ImportError:  # xray.py wants it for writing files, and here we only borrow its windows
            import types

            sys.modules["onnx"] = types.ModuleType("onnx")
        import xray

        xray.SIZE, xray.picture_left = self.man["size"], self.left
        rooms, bridges = xray.plan(self.painter)
        whole = [i for i, r in enumerate(rooms) if r["whole"]]
        inside = xray.Inside(self.painter, rooms, bridges, short=False).eval()
        inside.switches, inside.found = len(rooms) + len(whole) + len(bridges), []
        faces = torch.cat([self.portrait(f.name) for f in sorted((self.school / "examples").glob("*.webp"))[:24]])
        for _ in xray.find_colours(inside.cpu(), faces.cpu(), torch.zeros(len(faces), len(self.painter.words))):
            pass
        file, number, k = o.head[0], int(o.head[1]), int(o.head[2])
        a, words = self.man["ab"][k], next(p["words"] for p in self.list if p["file"] == file)
        x = (math.sqrt(a) * self.portrait(file) + math.sqrt(1 - a) * self.handful(number).to(self.device)).cpu()
        t, on = torch.tensor([float(self.man["t"][k])]), torch.ones(1, inside.switches)
        guess, views, eyes = inside(x, t, self.switches(self.painter, words), on)
        sheet = Image.new("RGB", (64 * len(rooms), 64), (127, 127, 127))
        for i, (v, (spread, turn)) in enumerate(zip(views, inside.found)):
            h = v / spread[None, :, None, None]
            see = F.conv2d(h - h.mean((2, 3), keepdim=True), turn[:, :, None, None])
            light, warm, red = (see / see.pow(2).mean((1, 2, 3), keepdim=True).sqrt().clamp(min=1e-3))[0].unbind(0)
            light, warm, red = 127 + 46 * light, 46 * warm, 46 * red
            picture = torch.stack([light + 0.35 * warm + 0.5 * red, light + 0.35 * warm - 0.5 * red, light - 0.7 * warm], -1)
            sheet.paste(Image.fromarray(picture.round().clamp(0, 255).byte().numpy()), (64 * i, 0))
        sheet.save(self.out / "head.webp", lossless=True, quality=100)
        print("  head.webp", round((self.out / "head.webp").stat().st_size / 1000), "KB")
        strip(bytes_of(guess), self.out / "answer.webp")
        # whom do the spots look at? All pairs of eyes together, and for one eye the pairs that look the furthest
        spots, n = [(0.4, 0.49), (0.6, 0.49), (0.5, 0.71), (0.27, 0.62)], 16
        looks = []
        for fx, fy in spots:
            together, alone = np.zeros((n, n)), []
            for room, e in zip(whole, eyes):
                m = rooms[room]["spots"]
                for h in range(e.shape[1]):
                    row = e[0, h, int(fy * m) * m + int(fx * m)].reshape(m, m).numpy()
                    big = np.kron(row, np.ones((n // m, n // m))) / row.max()
                    together += big
                    alone.append(big)
            far = lambda b: sum(b[y, x] for y in range(n) for x in range(n) if abs(x - int(fx * n)) > 3 or abs(y - int(fy * n)) > 3) / b.sum()
            best = sorted(alone, key=far)[-3:]
            looks.append({"spot": [fx, fy], "all": (together / together.max() * 255).round().astype(int).flatten().tolist(), "far": [(b / b.max() * 255).round().astype(int).flatten().tolist() for b in best]})
        # the notes: one after the other off the line
        floors = max(b["floor"] for b in bridges)
        offs = [set(), *[{len(rooms) + len(whole) + j for j, b in enumerate(bridges) if b["floor"] == f} for f in range(floors + 1)]]
        on = torch.ones(len(offs), inside.switches)
        for i, gone in enumerate(offs):
            on[i, list(gone)] = 0
        inside.to(self.device)
        words, fewer = self.words(o.pearl), self.words(o.pearl[:1])
        start = dust = self.handful(o.notes).to(self.device).repeat(len(offs), 1, 1, 1)
        steps, on = torch.linspace(1000, 0, self.wipes + 1, device=self.device), on.to(self.device)
        for step, then in zip(steps, steps[1:]):
            a, b = (inside(dust, step.expand(len(dust)), w.expand(len(dust), -1), on)[0] for w in (words, fewer))
            dust = self.wipe(dust, b + 2.0 * (a - b), step, then)
        print(" ", strip(bytes_of(dust), self.out / "notes.webp"))
        self.told["head"] = {"face": file, "dust": number, "step": k, "rooms": [{**r, "at": i} for i, r in enumerate(rooms)], "film": "head.webp", "answer": "answer.webp", "looks": looks, "pairs": sum(e.shape[1] for e in eyes),
                             "notes": {"dust": o.notes, "words": o.pearl, "film": "notes.webp", "spots": [None, *[self.man["size"] // 2 >> f for f in range(floors + 1)]]}}  # fmt: skip
        if o.notes_away:  # the same pictures for the film, dot by dot
            o.notes_away.mkdir(parents=True, exist_ok=True)
            for picture, spots in zip(bytes_of(dust), self.told["head"]["notes"]["spots"]):
                Image.fromarray(picture).save(o.notes_away / (f"no{spots}.png" if spots else "all.png"))
            (o.notes_away / "notes.json").write_text(json.dumps({"dust": o.notes, "words": o.pearl, "compared with": o.pearl[:1], "loud": 2, "wipes": self.wipes, "painter": self.man["version"]}, indent=1))

    # ---- a look into his head in the middle of a painting: what can you read out of every room, and who talks to whom? (insidehead.py)
    def inside(self, o):
        import insidehead

        self.told["inside"] = insidehead.paint(self, o)

    # ---- lie to him: the same dusty portrait, and fifty different answers to "how much dust is on it?"
    @torch.no_grad()
    def lie(self, o):
        file, number, k = o.lie[0], int(o.lie[1]), int(o.lie[2])
        words = next(p["words"] for p in self.list if p["file"] == file)
        a, t = self.man["ab"][k], torch.tensor(self.man["t"][: self.wipes], device=self.device)
        x = (math.sqrt(a) * self.portrait(file) + math.sqrt(1 - a) * self.handful(number).to(self.device)).expand(len(t), -1, -1, -1)
        done = torch.cat([self.painter(q, s, self.words(words).expand(len(q), -1)) for q, s in zip(x.split(10), t.split(10))])
        print(" ", strip(bytes_of(done), self.out / "lie.webp"))
        self.told["lie"] = {"face": file, "dust": number, "step": k, "film": "lie.webp"}

    # ---- his school years, a little smaller
    def years(self, o):
        there = o.years / "years.json"
        if not there.exists():
            return print("  no diary yet")
        diary, pages = json.loads(there.read_text()), []
        for shot in diary["shots"]:
            name = f"years-{len(pages):02}.webp"
            Image.open(o.years / shot["file"]).convert("RGB").resize((768, 768), Image.LANCZOS).save(self.out / name, quality=80 if shot["seconds"] > 45 else 55, method=6)
            pages.append({"seconds": shot["seconds"], "seen": shot["seen"], "error": shot["error"], "kwh": shot.get("kwh"), "file": name})
        print("  years", len(pages), "pages", round(sum((self.out / p["file"]).stat().st_size for p in pages) / 1e6, 2), "MB")
        self.told["years"] = pages
        # the one face that the camera comes from and flies back to, in full size: page after page of the diary
        n, across, rows = diary["size"], 10, -(-len(pages) // 10)
        strip, left, top = Image.new("RGB", (across * n, rows * n)), o.grow % diary["across"] * n, o.grow // diary["across"] * n
        for i, shot in enumerate(diary["shots"]):
            strip.paste(Image.open(o.years / shot["file"]).convert("RGB").crop((left, top, left + n, top + n)), (i % across * n, i // across * n))
        strip.save(self.out / "grow.webp", quality=93, method=6, use_sharp_yuv=True)
        self.told["grow"] = {"which": o.grow, "film": "grow.webp", "dust": diary["dust"][o.grow], "words": diary["words"][o.grow]}

    # ---- the bet: the dust from the very beginning
    def bet(self, o):
        bet = self.man["dust"]["bet"]
        clean, believed = self.film([bet["number"]], [bet["words"]], [bet["without"]], bet["loud"])
        print(" ", strip(clean[0], self.out / "bet.webp"), strip(believed[0], self.out / "bet-sees.webp"))
        self.told["bet"] = {**bet, "film": "bet.webp", "sees": "bet-sees.webp"}

    # ---- he can paint anybody: other dust, other words, only the finished pictures
    def anybody(self, o):
        numbers, words = zip(*[(int(n), w.split("+")) for n, w in (v.split(":") for v in o.anybody)])
        clean, _ = self.film(list(numbers), list(words), [w[:1] if len(w) > 1 else [] for w in words])
        print(" ", strip(clean[:, -1], self.out / "anybody.webp"))
        self.told["anybody"] = {"film": "anybody.webp", "who": [{"dust": n, "words": w} for n, w in zip(numbers, words)]}

    # ---- did he copy her? The girl with the pearl, compared with everybody he has learned from: by what a big model sees in the pictures (--near,
    # that's research for one minute on a graphics card), or, without it, by their colours (the same sum as in js/alike.js)
    def alike(self, o):
        wall, order = json.loads((o.wall / "wall.json").read_text()), o.order and np.load(o.order).ravel()
        near = np.fromfile(o.wall / "near.bin", np.uint8).reshape(-1, 64, 3).astype(np.float32)
        clean, _ = self.film([o.dust], [o.pearl], [o.pearl[:1]])
        girl = clean[0, -1]
        her = np.floor(girl.reshape(8, 16, 8, 16, 3).mean((1, 3)) + 0.5).astype(np.float32)

        def far(a):  # the colour of the whole picture only counts a quarter
            d = near - a.reshape(1, 64, 3)
            return np.sqrt(np.maximum(0, (d**2).sum((1, 2)) - 48 * (d.mean(1) ** 2).sum(1)) / 192)

        one, two = far(her), far(her[:, ::-1])
        apart_, mirrored, wide = np.minimum(one, two), two < one, wall["lot"] * 0.34
        if o.near:
            seen = np.load(o.near)[np.maximum(order, 0)]
            apart_, mirrored, wide = 100 * (1 - seen.max(1)), seen[:, 1] > seen[:, 0], 14
        apart_[wall["hidden"] + wall["unclear"] + wall["empty"]] = np.inf  # he has never seen these
        best = np.argsort(apart_, kind="stable")[:5]
        # how brightly every place on the wall shines: the more alike, the brighter
        light = 255 * np.maximum(0, 1 - (np.minimum(apart_, 1e6) - apart_[best[0]]) / wide) ** 2
        Image.fromarray(light.round().astype(np.uint8).reshape(wall["down"], wall["across"])).convert("RGB").save(self.out / "alike-wall.webp", lossless=True, quality=100, method=6)
        pages = [girl]
        for p in best:
            if order is not None and (o.portraits / "faces.pack").exists():
                at, pack, i = np.load(o.portraits / "faces_at.npy"), np.memmap(o.portraits / "faces.pack", np.uint8, "r"), order[p]
                import io

                face = Image.open(io.BytesIO(pack[at[i] : at[i + 1]].tobytes())).convert("RGB")
            else:  # the sheets of the wall have every portrait, only smaller
                x, y, t, n = p % wall["across"], p // wall["across"], wall["tile"], wall["dots"]
                face = Image.open(o.wall / "tiles" / f"{x // t:02d}-{y // t:02d}.webp").convert("RGB").crop((x % t * n, y % t * n, x % t * n + n, y % t * n + n)).resize((128, 128), Image.LANCZOS)
            face = np.asarray(face)
            pages.append(face[:, ::-1] if mirrored[p] else face)
        # how much of it could he keep? The same portrait with fewer and fewer dots, until it fits into the room that he has for each of them
        school = int(np.isfinite(apart_).sum())
        coarse = [64, 32, 16, round((self.man["numbers"] / school / 3) ** 0.5)]
        pages += [np.asarray(Image.fromarray(pages[1]).resize((n, n), Image.BOX).resize((128, 128), Image.NEAREST)) for n in coarse]
        print(" ", strip(np.stack(pages), self.out / "alike.webp"))
        told = [{"at": [int(p % wall["across"]), int(p // wall["across"])], "far": round(float(apart_[p]), 1), "mirrored": bool(mirrored[p]), "alike": round(100 - float(apart_[p])) if o.near else round(100 * max(0, 1 - float(apart_[p]) / wall["lot"]))} for p in best]
        real = np.array(json.loads(o.near.with_suffix(".json").read_text())["real"] if o.near else wall["real"])  # how close the closest one is for 1,000 hidden portraits, and those are surely no copies
        self.told["alike"] = {"dust": o.dust, "words": o.pearl, "film": "alike.webp", "light": "alike-wall.webp", "best": told, "real": len(real), "closer": int((real < apart_[best[0]]).sum()), "copy": round(float(real[0] * 0.8), 1),
                              "school": school, "coarse": coarse, "by": "sight" if o.near else "colours"}  # fmt: skip
        print("  the most alike:", told[0], "| closer cousins have", self.told["alike"]["closer"], "of", len(real))

    # ---- the last scene: there is no "he", there is a file. Real numbers out of it, evenly picked from the first one to the last
    def file(self, o):
        every = torch.cat([v.detach().flatten().float().cpu() for v in self.painter.state_dict().values()])
        some = every[torch.linspace(0, len(every) - 1, o.numbers, dtype=torch.float64).round().long()].tolist()
        (self.out / "numbers.txt").write_text(" ".join(f"{v + 0.0:.4f}".replace("-0.0000", "0.0000") for v in some) + "\n")
        self.told["file"] = {"numbers": "numbers.txt", "many": o.numbers, "of": len(every)}
        print("  numbers.txt", o.numbers, "of", len(every), "| for example", " ".join(f"{v:.4f}" for v in some[:6]))


def apart(a, b):
    """How far apart are two pictures that were shrunk to 8 x 8? The mean colour only counts a quarter (as in js/likeness.js)."""
    d = a - b
    return math.sqrt(max(0.0, float((d**2).sum() - 48 * (d.mean((0, 1)) ** 2).sum())) / 192)


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("--code", type=Path, default=HERE.parent, help="the folder with model.py and painter.pt")
    ask.add_argument("--model", type=Path, default=HERE / "model")
    ask.add_argument("--school", type=Path, default=HERE / "school")
    ask.add_argument("--out", type=Path, default=HERE / "flipbook")
    ask.add_argument("--only", nargs="+", help="for example: game")
    ask.add_argument("--rounds", type=int, default=14)
    ask.add_argument("--easy", type=int, default=5, help="this many of them are for practice")
    ask.add_argument("--seed", type=int, default=5)
    ask.add_argument("--nobody", type=int, nargs="+", default=[14, 9, 18])
    ask.add_argument("--looks", type=int, nargs="+", default=[1, 3, 8], help="the last round once more from the front: at which wipes we look at what he sees")
    ask.add_argument("--ruin", nargs=3, default=["34.webp", "21", "6"], help="a portrait, a handful of dust, and at which step he starts to clean")
    ask.add_argument("--lesson", nargs=3, default=["03.webp", "8", "20"])
    ask.add_argument("--dust", type=int, default=7, help="the handful for: pearl, loud, say, screws")
    ask.add_argument("--pearl", nargs="+", default=["girl", "pearl earring"])
    ask.add_argument("--say", nargs="+", default=["girl", "man+beard", "old+man", "man+hat", "child"])
    ask.add_argument("--head", nargs=3, default=["03.webp", "8", "36"])
    ask.add_argument("--notes", type=int, default=7, help="the handful of dust for the pictures without notes")
    ask.add_argument("--notes-away", type=Path, help="write these pictures into this folder, too")
    ask.add_argument("--inside", type=int, default=22, help="after how many wipes we look into his head")
    ask.add_argument("--eyes", nargs="*", default=[], help="where the eyes are if nobody finds them, for example 14:0.40,0.42,0.61,0.43")
    ask.add_argument("--sweaters", action=argparse.BooleanOptionalAction, default=True, help="also paint the last faces without his notes")
    ask.add_argument("--lie", nargs=3, default=["32.webp", "11", "35"], help="a portrait, a handful of dust, and at which step it is: half of it is dust then")
    ask.add_argument("--years", type=Path, default=HERE / "years")
    ask.add_argument("--grow", type=int, default=31, help="which of the 64 faces of the diary the film flies to")
    ask.add_argument("--anybody", nargs="+", default=["101:man+beard", "102:old+girl", "103:child", "104:girl+hat", "105:man+hat", "106:girl+headscarf", "107:old+man+beard", "108:girl", "109:child+hat", "110:man", "111:old+girl+headscarf", "112:girl+pearl earring+hat"], help="dust:words for the faces that come and go on the empty nail")
    ask.add_argument("--wall", type=Path, default=HERE / "wall", help="for the copy check: near.bin and wall.json")
    ask.add_argument("--near", type=Path, help="for the copy check: how alike every portrait is by what a big model sees (portraits x 2: as it is, mirrored; -1 = he never saw it), and next to it a .json with the same for the hidden ones")
    ask.add_argument("--order", type=Path, help="which portrait hangs where on the wall (mosaic_girl_order.npy)")
    ask.add_argument("--portraits", type=Path, default=HERE.parent / "research" / "data", help="the folder with faces.pack, for the lookalikes in full size")
    ask.add_argument("--numbers", type=int, default=3000, help="this many of his numbers stand on the TV in the last scene")
    ask.add_argument("--cpu", action="store_true")
    o = ask.parse_args()
    o.out.mkdir(parents=True, exist_ok=True)
    book, file = Book(o), o.out / "flipbook.json"
    if file.exists() and o.only:
        book.told = json.loads(file.read_text())
    m = book.man
    book.told |= {"version": m["version"], "size": m["size"], "channels": m["channels"], "words": m["words"], "ab": m["ab"], "numbers": m.get("numbers"), "bet": m["dust"]["bet"]}
    for part in ("game", "ruin", "lesson", "pearl", "loud", "say", "map", "screws", "head", "inside", "lie", "years", "bet", "anybody", "alike", "file"):
        if not o.only or part in o.only:
            print(part)
            getattr(book, part)(o)
            file.write_text(json.dumps(book.told))
    file.write_text(json.dumps(book.told))
    print("the whole flip book:", round(sum(f.stat().st_size for f in o.out.iterdir()) / 1e6, 2), "MB")


if __name__ == "__main__":
    main()
