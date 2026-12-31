"""Teach a painter of your own.

    python train.py --hours 9        what we did, on one graphics card (RTX 5070 Ti)
    python train.py --go-on          the computer went off? He goes on where he stopped
    python paint.py girl "pearl earring" --painter my_painter.pt

First you need the portraits: have a look into the folder "school".
He never paints while he learns. He only gets portraits that we ruined with dust, and has to say what is under it.
In short this is the whole lesson. The real one is further down, with all the details:

    while hours < 9:
        portrait, words = next(school)
        dusty = ruin(portrait)
        guess = look(dusty, words)
        wrong = (guess - portrait) ** 2
        wrong.backward()
        teacher.step()
"""

import argparse
import copy
import json
import sys
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F

from diary import Diary
from model import STEPS, Painter, computer, picture_left, save
from unpack import faces

HERE = Path(__file__).resolve().parent


class School:
    """All the portraits, and for each of them the words that fit."""

    def __init__(self, folder, device):
        self.words, self.device = json.loads((folder / "meta.json").read_text())["words"], device
        self.pearl = self.words.index("pearl earring")
        self.faces = torch.from_numpy(faces(folder))
        words = torch.from_numpy(np.load(folder / "words.npy"))
        self.said = (words == 1).float()  # 2 means "not sure". Then we say nothing

        hidden = torch.from_numpy(np.load(folder / "holdout.npy"))  # he never gets to see these, they are for the exam
        # Something shines at her ear, but we can't tell what? She stays at home. Or he learns that a girl sometimes comes with a pearl, and nobody said a word.
        chance = torch.from_numpy(np.load(folder / "earring_chance.npy"))[:, 1]  # in percent. 255 means nobody looked, mostly men
        seen = ~((words[:, self.pearl] == 2) & (chance >= 20) & (chance < 255))
        seen[hidden] = False
        self.lesson, self.exam = seen.nonzero()[:, 0], hidden
        print(f"{len(self.faces):,} portraits. {len(self.lesson):,} to learn from, {len(hidden):,} hidden for the exam")
        other = {"turned left": "turned right", "turned right": "turned left"}
        self.in_the_mirror = [self.words.index(other.get(word, word)) for word in self.words]

        # A pearl is tiny and rare. So girls with a pearl come three times as often, and each has a twin without it (twins.py).
        twins = np.load(folder / "twins.npz")
        self.twins = torch.from_numpy(twins["face"])
        self.boxes = torch.from_numpy(np.load(folder / "pearl_box.npy")).long().view(len(self.faces), -1, 4)
        self.twin = torch.full((len(self.faces),), -1)
        self.twin[torch.from_numpy(twins["number"])] = torch.arange(len(self.twins))
        with_twin = self.lesson[self.twin[self.lesson] >= 0]
        self.lesson = torch.cat([self.lesson, with_twin, with_twin])
        print(f"{len(with_twin):,} of them wear a pearl and have a twin without one")

    def get(self, pick):
        faces = self.faces[pick].to(self.device, non_blocking=True).permute(0, 3, 1, 2).float() / 127.5 - 1
        return faces, self.said[pick].to(self.device, non_blocking=True)

    def some(self, how_many):
        """A handful of portraits: half of them in a mirror, some of them bent, and now and then we keep quiet about a word."""
        pick = self.lesson[torch.randint(len(self.lesson), (how_many,))]
        faces, words = self.get(pick)

        # Every second time the twin sits there instead, and then of course nobody says "pearl earring".
        swap = ((self.twin[pick] >= 0) & (torch.rand(how_many) < 0.5)).nonzero()[:, 0]
        faces[swap] = self.twins[self.twin[pick[swap]]].to(self.device).permute(0, 3, 1, 2).float() / 127.5 - 1
        words[swap, self.pearl] = 0
        faces = torch.cat([faces, self.care(pick)], dim=1)  # a fourth layer: where he should look more carefully

        maybe = lambda chance, *shape: (torch.rand(how_many, *shape, device=self.device) < chance).float()
        mirror, bent = maybe(0.5, 1, 1, 1), maybe(0.3, 1)
        faces = torch.where(mirror > 0, faces.flip(3), faces)
        words = torch.where(mirror[:, :, 0, 0] > 0, words[:, self.in_the_mirror], words)  # in a mirror, left is right
        faces = torch.where(bent[..., None, None] > 0, bend(faces), faces)
        words = words * (1 - maybe(0.1, words.shape[1])) * (1 - maybe(0.13, 1))  # one word in ten, and every eighth time all of them
        return faces[:, :3], words, bent, faces[:, 3:]

    def care(self, pick):
        """Mistakes around the pearl count five times, with the pearl and without. All others count once."""
        x0, y0, x1, y1 = self.boxes[pick].to(self.device).unbind(2)
        y, x = torch.meshgrid(torch.arange(128, device=self.device), torch.arange(128, device=self.device), indexing="ij")
        away = lambda a, b, at: torch.maximum(a[..., None, None] - at, at - b[..., None, None])
        near = (torch.maximum(away(x0, x1, x), away(y0, y1, y)) < 4) & (x0 >= 0)[..., None, None]
        return 1 + 4 * near.any(1, keepdim=True).float()


def bend(faces):
    """Closer, tilted, pushed, in another light, always only a little. So he can't learn the pictures by heart.

    When we do that, we tell him (the switch "bent" in model.py). So he knows that real pictures don't look like this.
    """
    n, device = len(faces), faces.device
    some = lambda much: (torch.rand(n, device=device) * 2 - 1) * much
    zoom, tilt = 0.93 + some(0.12), some(0.15)
    c, s = zoom * tilt.cos(), zoom * tilt.sin()
    where = torch.stack([torch.stack([c, -s, some(0.08)], 1), torch.stack([s, c, some(0.08)], 1)], 1)
    faces = F.grid_sample(faces, F.affine_grid(where, faces.shape, align_corners=False), padding_mode="reflection", align_corners=False)
    colours, care = faces[:, :3], faces[:, 3:]
    grey = colours.mean(1, keepdim=True)
    light, contrast, colour = (some(much)[:, None, None, None] for much in (0.15, 0.15, 0.3))
    return torch.cat([((grey + (colours - grey) * (1 + colour)) * (1 + contrast) + light).clamp(-1, 1), care], dim=1)


def ruin(picture, how_dusty):
    """Throw dust on a picture. how_dusty = 1: you hardly see it. how_dusty = 1000: you see nothing else."""
    left = picture_left(how_dusty)[:, None, None, None]
    return left.sqrt() * picture + (1 - left).sqrt() * torch.randn_like(picture), 1 - left


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("--hours", type=float, default=9)
    ask.add_argument("--batch", type=int, default=128, help="portraits per step. If your graphics card runs out of memory, try 32")
    ask.add_argument("--data", type=Path, default=HERE / "data")
    ask.add_argument("--out", type=Path, default=HERE / "my_painter.pt")
    ask.add_argument("--go-on", action="store_true", help="go on where he stopped")
    ask.add_argument("--eight", type=int, nargs=8, help="numbers of eight portraits for his diary: what does he believe is under their dust?")
    ask.add_argument("--keep-free", type=float, default=2, help="so many gigabytes always stay free on the disk")
    o = ask.parse_args()

    torch.manual_seed(7)
    torch.backends.cuda.matmul.allow_tf32 = True
    device = computer()
    fast = device == "cuda"  # half the digits, twice the speed
    if not fast:
        print("I see no NVIDIA card here. You can watch how it works, but learning takes far too long, and every page of his diary some minutes")
    school = School(o.data, device)

    painter = Painter(school.words, late={"pearl earring": 800}).to(device, memory_format=torch.channels_last)
    calm = copy.deepcopy(painter).eval()  # the average of what he was in the last minutes. He is the one who paints in the end
    teacher = torch.optim.AdamW(painter.parameters(), lr=5e-4, betas=(0.9, 0.99), weight_decay=1e-3, fused=fast)
    student = torch.compile(painter) if fast and sys.platform == "linux" else painter  # the same painter, the computer only plans ahead
    diary = Diary(o.out.with_suffix(""), painter, calm, teacher, school, o.eight, o.go_on, o.keep_free)
    print(f"{sum(p.numel() for p in painter.parameters()) / 1e6:.1f} million numbers to learn")

    while diary.hours < o.hours:
        # These lines are the whole lesson.
        picture, words, bent, care = school.some(o.batch)
        how_dusty = ((1.2 * torch.randn(o.batch, device=device)).sigmoid() * STEPS).clamp(1)  # mostly half ruined, that's where he learns the most
        dusty, dust_share = ruin(picture, how_dusty)
        with torch.autocast(device, torch.bfloat16, enabled=fast):
            guess = student(dusty, how_dusty, words, bent)  # which picture is under this dust?
        wrong = (care * (guess - picture) ** 2 / dust_share).mean()  # how far off? With little dust on it, small mistakes count more

        done = diary.hours / o.hours
        teacher.param_groups[0]["lr"] = 5e-4 * min(1, (diary.steps + 1) / 500, (1 - done) * 4)  # careful at first, and calmer and calmer in the last quarter
        teacher.zero_grad(set_to_none=True)
        wrong.backward()
        torch.nn.utils.clip_grad_norm_(painter.parameters(), 1.0)
        teacher.step()

        with torch.no_grad():
            trust = 0.5 ** (o.batch / min(500_000, 1 + diary.seen / 20))  # he slowly forgets what he was half a million portraits ago
            torch._foreach_lerp_(list(calm.parameters()), list(painter.parameters()), 1 - trust)
        diary.write(o.batch, wrong)

    diary.close()
    save(calm, o.out, seen=diary.seen, hours=diary.hours)
    print("saved", o.out)


if __name__ == "__main__":
    main()
