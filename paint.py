"""Paint a portrait out of dust.

    python paint.py girl "pearl earring"                      say it out loud (loudness 2)
    python paint.py girl "pearl earring" --loud 0 1 2 8 30    the same dust, louder and louder
    python paint.py girl "pearl earring" headscarf --dust 7   another handful of dust
    python paint.py man beard hat --many 40                   forty handfuls of dust, forty men
    python paint.py girl --wipes 10                           he has to hurry
    python paint.py                                           nobody says a word

The first word says who it is. All the others are what you really want, and those are the ones that get louder.
"""

import argparse
from pathlib import Path

import torch

from model import SIZE, STEPS, computer, load, picture_left
from pictures import sheet, show

HERE = Path(__file__).resolve().parent
DUST = 263  # if you don't say which handful: the one from the video


def look(painter, dust, step, words):
    """What could be under this dust, if somebody says these words?"""
    return painter(dust, step.expand(len(dust)), words)


def wipe(dust, guess, step, next_step):
    """Go one small step from the dust towards the guess. Not all the way: he wants to look again."""
    left, left_next = picture_left(step), picture_left(next_step)
    guess = guess.clamp(-1, 1)
    grains = (dust - left.sqrt() * guess) / (1 - left).sqrt()
    return left_next.sqrt() * guess + (1 - left_next).sqrt() * grains


@torch.no_grad()
def paint(painter, dust, words, fewer, loud=2.0, wipes=50):
    """These are the five lines from the video. Gives back every step: the guess, and the dust that is left."""
    loud = torch.as_tensor(loud, device=dust.device, dtype=dust.dtype).expand(len(dust))[:, None, None, None]
    steps = torch.linspace(STEPS, 0, wipes + 1, device=dust.device)

    for step, next_step in zip(steps, steps[1:]):
        a = look(painter, dust, step, words)  # "girl with a pearl earring"
        b = look(painter, dust, step, fewer)  # "girl"
        pearl = a - b
        guess = b + loud * pearl
        dust = wipe(dust, guess, step, next_step)  # please don't run
        yield guess.clamp(-1, 1), dust


def handful(number):
    """A handful of dust: 128 x 128 dots with three random numbers each. The same number always gives the same dust."""
    return torch.randn((1, 3, SIZE, SIZE), generator=torch.Generator().manual_seed(number))


def without(words):
    """What he compares it with: only the first word. If there is just one word, then silence."""
    return words[:1] if len(words) > 1 else []


def switches(painter, words):
    """Every word he knows is a switch: 1 = somebody says it, 0 = nobody does."""
    for word in words:
        if word not in painter.words:
            raise SystemExit(f'He doesn\'t know the word "{word}". He knows: {", ".join(painter.words)}')
    return torch.tensor([[float(word in words) for word in painter.words]])


def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("words", nargs="*", help='for example: girl "pearl earring" headscarf')
    ask.add_argument("--loud", type=float, nargs="+", default=[2.0], help="0 = say nothing, 1 = say it, 2 = say it out loud, 30 = scream")
    ask.add_argument("--dust", type=int, default=DUST, help="number of the handful, for example 0, 1, 2 ...")
    ask.add_argument("--many", type=int, help="this many different handfuls")
    ask.add_argument("--wipes", type=int, default=50)
    ask.add_argument("--painter", type=Path, default=HERE / "painter.pt")
    ask.add_argument("--out", default="painting.png")
    o = ask.parse_args()

    device = computer()
    painter = load(o.painter, device)
    if o.many:
        dust, loud, names = torch.cat([handful(o.dust + i) for i in range(o.many)]), o.loud[:1] * o.many, None
    else:
        dust, loud = handful(o.dust).repeat(len(o.loud), 1, 1, 1), o.loud
        names = [f"{' + '.join(o.words[1:])} x {x:g}" for x in o.loud] if len(o.words) > 1 else None
    a, b = switches(painter, o.words).to(device), switches(painter, without(o.words)).to(device)

    done = []
    for i in range(0, len(dust), 40):  # forty at a time, so it fits on every computer
        some = dust[i : i + 40].to(device)
        for _, picture in paint(painter, some, a.expand(len(some), -1), b.expand(len(some), -1), loud[i : i + 40], o.wipes):
            pass
        done += [show(p, 128 if o.many else 384) for p in picture.cpu()]
    sheet(done, 10 if o.many else len(done), names).save(o.out)
    print("saved", o.out)


if __name__ == "__main__":
    main()
