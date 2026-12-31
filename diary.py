"""His diary: how old he is, what he can do, and what it costs.

While he learns, he gets the same 64 handfuls of dust again and again, always with the same words. Every page goes into the folder
my_painter/, together with diary.json: how many portraits he had seen by then, how many minutes that took, how wrong he still is
in the exam (portraits he has never seen), and how much electricity went into him.

Much more often he gets the same eight ruined portraits, and we write down what he believes is under the dust (eight.npz).
"""

import json
import shutil
import subprocess
import threading
import time

import numpy as np
import torch

from model import picture_left
from paint import handful, paint, switches, without

SECONDS = [0, 10, 30, 60, 180, 600, 1800] + [3600 * h for h in range(1, 100)]
PORTRAITS = [round(a * 10**k) for k in range(3, 9) for a in (1, 3)]
# 64 wishes, and the number of the dust is the number of the wish
WISHES = [["girl"]] * 16 + [["girl", "pearl earring"]] * 16 + [["girl", "pearl earring", "headscarf"]] * 12 + [["man"]] * 4
WISHES += [["man", "beard"]] * 4 + [["man", "hat"]] * 2 + [["old", "man", "beard"]] * 2 + [["old", "girl"]] * 2 + [["child"]] * 4 + [[]] * 2


class Diary:
    def __init__(self, folder, painter, calm, teacher, school, eight=None, go_on=False, keep_free=2.0):
        self.folder, self.painter, self.calm, self.teacher, self.school, self.keep_free = folder, painter, calm, teacher, school, keep_free
        self.eight = torch.tensor(eight) if eight else school.lesson[:: len(school.lesson) // 8][:8]
        self.steps = self.seen = 0
        self.pages, self.wrong, self.spent, self.watts, self.kwh = [], [], 0.0, [], 0.0
        folder.mkdir(parents=True, exist_ok=True)
        if go_on:
            rest = torch.load(folder / "rest.pt", map_location="cpu", weights_only=True)
            painter.load_state_dict(rest["painter"])
            calm.load_state_dict(rest["calm"])
            teacher.load_state_dict(rest["teacher"])
            self.steps, self.seen, self.spent, self.kwh = rest["steps"], rest["seen"], rest["spent"], rest["kwh"]
            old = json.loads((folder / "diary.json").read_text())
            self.pages, self.wrong, self.watts = [p for p in old["pages"] if p["seen"] <= self.seen], old["wrong"], old["watts"]
            torch.manual_seed(self.steps)  # not the same portraits again
        threading.Thread(target=self._watch_the_meter, daemon=True).start()
        self.warm, self.start, self.rested = 0, None, time.time()
        self.shots = self.ruin_eight()
        if go_on:
            old = np.load(folder / "eight.npz")
            before = old["seen"] <= self.seen
            self.shots.update({name: old[name][before] for name in ("guess", "seen", "seconds", "error")})
        if not self.pages:
            self.shot()
            self.page()

    @property
    def seconds(self):
        """How long he has been learning. The clock stands still while the computer plans ahead, and while he paints for this diary."""
        return self.spent + (time.time() - self.start if self.start else 0)

    @property
    def hours(self):
        return self.seconds / 3600

    def write(self, how_many, wrong):
        """After every step. Most of the time there is nothing to do."""
        self.steps += 1
        self.seen += how_many
        self.warm += 1
        if self.warm == 3:
            wrong.item()  # wait until the card is really done with the planning
            self.start = time.time()
        if self.steps % 50 == 0:
            self.wrong.append(wrong.item())
        if self.seen >= 1.15 * self.shots["seen"][-1]:
            self.shot()
        last = self.pages[-1]
        if any(last["seconds"] < s <= self.seconds for s in SECONDS) or any(last["seen"] < n <= self.seen for n in PORTRAITS):
            self.page()
        if time.time() - self.rested > 1200:
            self.rest()

    @torch.no_grad()
    def ruin_eight(self):
        """Eight portraits from his lessons, half ruined (step 500), once and for all."""
        picture, words = self.school.get(self.eight)
        left = picture_left(torch.tensor(500.0))
        dusty = left.sqrt() * picture + (1 - left).sqrt() * torch.cat([handful(n) for n in range(8)]).to(picture.device)
        nothing = {"guess": np.zeros((0, 8, 128, 128, 3), np.uint8), "seen": np.zeros(0, np.int64), "seconds": np.zeros(0), "error": np.zeros((0, 8))}
        return {"number": self.eight.numpy(), "words": words.cpu().numpy(), "picture": colours(picture), "dusty": dusty.cpu().numpy().astype(np.float16), **nothing}

    @torch.no_grad()
    def shot(self):
        """What does he believe is under them now?"""
        device, old = self.school.device, self.shots
        dusty, picture = torch.from_numpy(old["dusty"]).to(device).float(), torch.from_numpy(old["picture"]).to(device).permute(0, 3, 1, 2) / 127.5 - 1
        step = torch.full((8,), 500.0, device=device)
        with torch.autocast(device, torch.bfloat16, enabled=device == "cuda"):
            guess = self.calm(dusty, step, torch.from_numpy(old["words"]).to(device))
        error = ((guess - picture) ** 2).mean((1, 2, 3)) / (1 - picture_left(step))
        for name, new in {"guess": colours(guess), "seen": self.seen, "seconds": self.seconds, "error": error.cpu().numpy()}.items():
            old[name] = np.concatenate([old[name], np.asarray(new)[None]])

    def page(self):
        """One page: 64 pictures, the exam, the meter."""
        self.spent, self.start, number = self.seconds, None, len(self.pages)
        if self.room(0.02):
            np.save(self.folder / f"page_{number:02d}.npy", self.sixtyfour())
        exam, lesson = self.exam(self.school.exam), self.exam(self.school.lesson[:: max(1, len(self.school.lesson) // 1000)][:1000])
        self.pages.append({"page": number, "seconds": round(self.spent, 1), "seen": self.seen, "error": exam, "error_at_school": lesson, "kwh": round(self.kwh, 4)})
        told = {"wishes": WISHES, "dust": list(range(64)), "loud": 2, "pages": self.pages, "watts": self.watts, "wrong": self.wrong}
        if self.room(0.02):
            (self.folder / "diary.json").write_text(json.dumps(told))
            self.save_shots()
        print(f"page {number:>2}  {self.spent / 60:7.1f} min  {self.seen:>11,} portraits  error {exam:.5f} (at school {lesson:.5f})  {self.kwh:.2f} kWh", flush=True)
        self.start = time.time() if self.warm >= 3 else None

    @torch.no_grad()
    def sixtyfour(self):
        device = self.school.device
        dust = torch.cat([handful(n) for n in range(64)]).to(device)
        known = [[w for w in wish if w in self.calm.words] for wish in WISHES]
        a = torch.cat([switches(self.calm, w) for w in known]).to(device)
        b = torch.cat([switches(self.calm, without(w)) for w in known]).to(device)
        with torch.autocast(device, torch.bfloat16, enabled=device == "cuda"):
            for _, picture in paint(self.calm, dust, a, b, 2.0):
                pass
        return colours(picture)

    @torch.no_grad()
    def exam(self, pick):
        """How wrong is he? Always the same portraits and the same dust, from thin to thick."""
        device, dice, wrong = self.school.device, torch.Generator().manual_seed(5), []
        for i in range(0, len(pick), 100):
            picture, words = self.school.get(pick[i : i + 100])
            step = torch.linspace(50, 950, len(picture), device=device)
            left = picture_left(step)[:, None, None, None]
            dust = torch.randn(picture.shape, generator=dice).to(device)
            with torch.autocast(device, torch.bfloat16, enabled=device == "cuda"):
                guess = self.calm(left.sqrt() * picture + (1 - left).sqrt() * dust, step, words)
            wrong.append(((guess - picture) ** 2 / (1 - left)).mean((1, 2, 3)))
        return round(torch.cat(wrong).mean().item(), 6)

    def rest(self):
        """Everything he needs to go on tomorrow. First a new file, then swap, so there is always a good one."""
        self.rested = time.time()
        if not self.room(0.6):
            return
        rest = {"painter": self.painter.state_dict(), "calm": self.calm.state_dict(), "teacher": self.teacher.state_dict()}
        torch.save({**rest, "steps": self.steps, "seen": self.seen, "spent": self.seconds, "kwh": self.kwh}, self.folder / "rest.part")
        (self.folder / "rest.part").rename(self.folder / "rest.pt")
        self.save_shots()

    def room(self, gigabytes):
        """Is there room on the disk? We never fill it up, other programs live there too. If it gets tight, he goes on learning and only stops writing."""
        free = shutil.disk_usage(self.folder).free / 2**30 - gigabytes
        if free < self.keep_free:
            print(f"the disk is almost full ({free:.1f} GB would be left), I don't write anything now", flush=True)
        return free >= self.keep_free

    def save_shots(self):
        with open(self.folder / "eight.part", "wb") as file:
            np.savez(file, **self.shots)
        (self.folder / "eight.part").rename(self.folder / "eight.npz")

    def close(self):
        self.shot()
        self.page()
        self.rest()

    def _watch_the_meter(self):
        """Asks the graphics card every five seconds how many watts it is using."""
        try:
            ask = ["nvidia-smi", "--query-gpu=power.draw", "--format=csv,noheader,nounits", "-l", "5"]
            for line in subprocess.Popen(ask, stdout=subprocess.PIPE, text=True).stdout:
                self.watts.append(float(line))
                self.kwh += float(line) * 5 / 3600 / 1000
        except (OSError, ValueError):
            pass  # no such card, no such number


def colours(pictures):
    """From -1 ... 1 to 0 ... 255"""
    return ((pictures.float().clamp(-1, 1) + 1) * 127.5).round().byte().permute(0, 2, 3, 1).cpu().numpy()
