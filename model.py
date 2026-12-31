"""The painter.

A neural network of the kind people call a "U-Net". You give him three things: a dusty picture, how dusty it is, and a few words.
He answers one question: which picture could be under this dust?

That is all he ever learns. Nobody ever teaches him how to paint.
"""

import math
import os

import torch
import torch.nn as nn
import torch.nn.functional as F

SIZE = 128  # a picture has 128 x 128 dots, and every dot is three numbers: red, green and blue, from -1 to 1
STEPS = 1000  # 0 = a clean picture, 1000 = nothing but dust


def picture_left(step):
    """How much of a picture is left after this many steps of dust: 1 = all of it, 0 = nothing at all.

    Why times 2? A big picture is harder to hide than a small one, because he can average over more dots. So we throw more.
    """
    angle = step / STEPS * math.pi / 2
    picture, dust = torch.cos(angle), 2 * torch.sin(angle)
    return picture**2 / (picture**2 + dust**2)


class Block(nn.Module):
    """Looks at small neighbourhoods of the picture, and listens to what he has heard: how dusty is it, and which words did they say?"""

    def __init__(self, wide, heard, drop):
        super().__init__()
        self.norm1 = nn.GroupNorm(16, wide)
        self.conv1 = nn.Conv2d(wide, wide, 3, padding=1)
        self.listen = nn.Linear(heard, 2 * wide)
        self.norm2 = nn.GroupNorm(16, wide)
        self.drop = nn.Dropout(drop)
        self.conv2 = nn.Conv2d(wide, wide, 3, padding=1)
        silent(self.conv2)

    def forward(self, x, heard):
        h = self.conv1(F.silu(self.norm1(x)))
        shift, scale = self.listen(heard)[..., None, None].chunk(2, dim=1)
        h = self.norm2(h) * (1 + scale) + shift
        return x + self.conv2(self.drop(F.silu(h)))


class Attention(nn.Module):
    """Every spot looks at every other spot. The left eye wants to know where the right eye is."""

    def __init__(self, wide):
        super().__init__()
        self.heads = wide // 64
        self.norm = nn.GroupNorm(16, wide)
        self.ask = nn.Conv2d(wide, 3 * wide, 1)
        self.out = nn.Conv2d(wide, wide, 1)
        silent(self.out)

    def forward(self, x):
        b, c, h, w = x.shape
        query, key, value = self.ask(self.norm(x)).reshape(b, 3, self.heads, c // self.heads, h * w).transpose(-1, -2).unbind(1)
        answer = F.scaled_dot_product_attention(query, key, value)
        return x + self.out(answer.transpose(-1, -2).reshape(b, c, h, w))


class Look(nn.Module):
    """One look: first the neighbourhood, and on the two lower floors then the whole picture."""

    def __init__(self, wide, heard, whole):
        super().__init__()
        self.block = Block(wide, heard, drop=0.1 if whole else 0.0)
        self.attention = Attention(wide) if whole else nn.Identity()

    def forward(self, x, heard):
        return self.attention(self.block(x, heard))


class Smaller(nn.Module):
    """One floor down: four neighbouring spots become one. He steps back from the picture."""

    def __init__(self, wide, wide_below):
        super().__init__()
        self.mix = nn.Conv2d(4 * wide, wide_below, 1)

    def forward(self, x, heard):
        return self.mix(F.pixel_unshuffle(x, 2))


class Bigger(nn.Module):
    """One floor up: one spot becomes four. He steps closer again."""

    def __init__(self, wide, wide_above):
        super().__init__()
        self.mix = nn.Conv2d(wide, 4 * wide_above, 1)

    def forward(self, x, heard):
        return F.pixel_shuffle(self.mix(x), 2)


class Bridge(nn.Module):
    """On the way up he gets back the note he left on this floor on his way down.

    In it he wrote where every speck of dust is, on each floor in one size. Without the note of the 64 x 64 floor the static stays in the
    picture, and without the one of 32 x 32 she looks knitted.
    """

    def __init__(self, wide):
        super().__init__()
        self.mix = nn.Conv2d(2 * wide, wide, 1)

    def forward(self, x, note):
        return self.mix(torch.cat([x, note], dim=1))


class Painter(nn.Module):
    def __init__(self, words, wide=(64, 192, 384, 384), looks=(2, 2, 2, 1), heard=384, late=None):
        super().__init__()
        self.words, late = list(words), dict(late or {})
        self.shape = {"wide": tuple(wide), "looks": tuple(looks), "heard": heard, "late": late}
        self.register_buffer("late", torch.tensor([float(late.get(word, STEPS)) for word in words]), persistent=False)
        self.hear = nn.Sequential(nn.Linear(64 + len(words) + 1, heard), nn.SiLU(), nn.Linear(heard, heard), nn.SiLU())

        # Four neighbouring dots with three colours each become one spot with twelve numbers.
        self.first = nn.Conv2d(12, wide[0], 3, padding=1)

        # Four floors: 64 x 64 spots, 32 x 32, 16 x 16, 8 x 8. On the lowest one he sees the whole face at once.
        floors = [(f, w, n, f >= len(wide) - 2) for f, (w, n) in enumerate(zip(wide, looks))]
        self.down, self.middle, self.up = nn.ModuleList(), nn.ModuleList([Look(wide[-1], heard, True)]), nn.ModuleList()
        for f, w, n, whole in floors:
            self.down.extend(Look(w, heard, whole) for _ in range(n))
            if f < len(wide) - 1:
                self.down.append(Smaller(w, wide[f + 1]))
        for f, w, n, whole in reversed(floors):
            for _ in range(n):
                self.up.extend([Bridge(w), Look(w, heard, whole)])
            if f > 0:
                self.up.append(Bigger(w, wide[f - 1]))

        self.last = nn.Sequential(nn.GroupNorm(16, wide[0]), nn.SiLU(), nn.Conv2d(wide[0], 12, 3, padding=1))
        silent(self.last[-1])

    def forward(self, dusty, step, words, bent=None):
        change = self.think(dusty, self.told(step, words, bent)).float()
        left = picture_left(step)[:, None, None, None]
        return left.sqrt() * dusty - (1 - left).sqrt() * change  # "I think this picture is under the dust"

    def told(self, step, words, bent=None):
        """What we tell him: how dusty it is, the words, and a secret switch: "this picture was bent" (only at school, see train.py).

        When he paints, he hears "pearl earring" a little late, as soon as he can see where the ear is (late = {"pearl earring": 800}).
        If we say it while there is nothing but dust, he doesn't hang a pearl on the girl. He paints another girl.
        """
        if not self.training:
            words = words * ((self.late - step[:, None]) / 10 + 1).clamp(0, 1)
        return torch.cat([waves(step), words, torch.zeros_like(words[:, :1]) if bent is None else bent], dim=1)

    def think(self, x, told):
        heard = self.hear(told)
        x = self.first(F.pixel_unshuffle(x, 2))
        notes = []
        for step in self.down:
            x = step(x, heard)
            if isinstance(step, Look):
                notes.append(x)
        for step in self.middle:
            x = step(x, heard)
        for step in self.up:
            x = step(x, notes.pop() if isinstance(step, Bridge) else heard)
        return F.pixel_shuffle(self.last(x), 2)


def silent(layer):
    """At the beginning this layer says nothing. That makes learning calmer."""
    nn.init.zeros_(layer.weight)
    nn.init.zeros_(layer.bias)


def waves(step, wide=64):
    """A number between 0 and 1000, written as slow and fast waves. Networks like that better than one big number."""
    speed = torch.exp(-math.log(10000) * torch.arange(wide // 2, device=step.device) / (wide // 2))
    angle = step[:, None].float() * speed[None]
    return torch.cat([angle.sin(), angle.cos()], dim=1)


def save(painter, path, **more):
    """Half the digits are enough for painting, and the file is half as big."""
    numbers = {name: w.half().cpu().contiguous() for name, w in painter.state_dict().items()}
    torch.save({"words": painter.words, "shape": painter.shape, "numbers": numbers, **more}, path)


def load(path, device="cpu"):
    saved = torch.load(path, map_location=device, weights_only=True)
    painter = Painter(saved["words"], *saved["shape"].values()).to(device)
    painter.load_state_dict({name: w.float() for name, w in saved["numbers"].items()})
    return painter.eval()


def computer():
    """The graphics card if there is one. Without one it works too, it only takes a little longer."""
    if torch.cuda.is_available():
        return "cuda"
    if torch.backends.mps.is_available():
        return "mps"
    cores = len(os.sched_getaffinity(0)) if hasattr(os, "sched_getaffinity") else os.cpu_count() or 2
    torch.set_num_threads(max(1, min(8, cores // 2)))  # with all of them he gets slower: they wait for each other
    return "cpu"
