// THE TWELVE WORDS HE KNOWS. They only come in a film that speaks about them, and every film does it in its own way (rec/says.mjs finds the sentence):
//   says=words.twelve                  "He knows twelve words. A parrot knows more. 'Subscribe' isn't one of them."    somebody sticks a thirteenth word on him, and it slides off
//   says=words.school@1.56_1.65_1.73   "A few words hung next to almost every portrait. Girl. Hat. Pearl."             these three light up while they are said. The numbers are the places where that happens
//   says=words.truth@1.39_2.1_2.16_2.2 the same, and before that the rabbi in Prague writes "truth" on a forehead
// Each word on its own slip of paper, left and right of the TV. They are read out of his real head (model/manifest.json), so nobody can add one.
// In the end two of the twelve fly together and become the wish.

import { make } from "../ui.js";
import { ease, mix, part, smooth } from "./time.js";

const COME = [0.98, 1.5], FLY = 0.2; // the first one starts, the last one has arrived. How long one of them flies. All in screens since the beginning of the words
const RED = [1.57, 1.71], LOOSE = [1.82, 1.95], FALLS = [1.91, 2.08]; // the thirteenth flies onto the glass, comes loose, falls down to you
const GO = [2.02, 2.26], MEET = [2.1, 2.35]; // ten drift away, two fly together
const FIRST = 0.72, BEFORE = 0.12, LEAVE = [0.1, 0.36], JOIN = [0.15, 0.52]; // when the three words are said: the slips come from here on, and are there so long before "girl". So long after "pearl" the others leave, and the two fly together
const TRUTH = 0.24, SOON = 0.24; // the slip with "truth" needs so long to the forehead, and so long after it the twelve begin to come
const LEFT = ["girl", "man", "child", "old", "beard", "turned left"]; // these hang on the left, all others on the right
const LEAN = [-5, 3.5, -2, 5, -3.5, 2.5], ASIDE = [-0.5, 0.62, -0.2, 0.4, -0.7, 0.3]; // how crooked they hang, and how far from the middle of their side

const said = (girl, hat, pearl, first = FIRST) => ({ come: [first, girl - BEFORE], go: LEAVE.map((x) => pearl + x), meet: JOIN.map((x) => pearl + x), lit: { girl, hat, pearl } });
const WAYS = {
  "words.twelve": () => ({ come: COME, go: GO, meet: MEET, lit: {}, red: true }),
  "words.school": said,
  "words.truth": (truth, ...three) => ({ ...said(...three, truth + SOON), truth: [truth - TRUTH, truth] }),
};

export const twelve = {
  async load({ says, man }, layer) {
    const [way, numbers = ""] = [...says].map((x) => x.split("@")).find(([id]) => WAYS[id]) || [];
    if (!way || this.slips) return;
    this.when = WAYS[way](...numbers.split("_").filter(Boolean).map(Number));
    const { words } = await (await fetch("model/manifest.json")).json(), left = words.filter((w) => LEFT.includes(w)), right = words.filter((w) => !LEFT.includes(w));
    this.red = make("div.wish.red", { "aria-hidden": "true" }, "subscribe");
    this.truth = make("div.wish.rabbi", { "aria-hidden": "true" }, "truth");
    this.slips = [left, right].flatMap((side, i) => side.map((word, row) => ({ word, i, row, of: side.length, wanted: man.pearl.words.indexOf(word), lit: this.when.lit[word.split(" ")[0]], el: make("div.wish.one", { "aria-hidden": "true" }, word) })));
    layer.append(...this.slips.map((l) => l.el), this.red, this.truth);
  },

  // Every slip out of the picture. After the wish draw() isn't called any more, so whoever jumps there from the middle (a film is recorded in pieces) would bring a slip along
  away() {
    for (const el of [...this.slips.map((l) => l.el), this.red, this.truth]) el.style.opacity = "0";
  },

  // to: where the wish sticks on the TV, [x, y]. wish: the slip with the whole wish, the two of them have to lie exactly on it in the end
  draw(s, { home, wide, high, u }, now, [tx, ty], wish) {
    const { slips, red, truth } = this;
    if (!slips) return false;
    const { come, go, meet, lit, ...more } = this.when;
    const show = (el, strength, x = 0, y = 0, lean = 0, big = 1) => {
      el.style.opacity = strength.toFixed(3);
      if (strength > 0) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${lean.toFixed(2)}deg) scale(${big.toFixed(4)})`;
    };
    if (s <= Math.min(come[0], more.truth?.[0] ?? 9) || s >= meet[1] + 0.05) return slips.forEach((l) => show(l.el, 0)), show(red, 0), show(truth, 0), false;
    const size = [wide, high, u].join();
    if (this.size !== size) (this.size = size), slips.forEach((l) => (l.wide = l.el.offsetWidth)), (this.long = wish.offsetWidth), (this.small = parseFloat(getComputedStyle(wish).fontSize) / parseFloat(getComputedStyle(slips[0].el).fontSize));
    const edge = [home.x - home.wide / 2, wide - home.x - home.wide / 2], wave = (k, slow) => Math.sin((now / 1000 / slow + k * 0.37) * 6.2832);
    for (const l of slips) {
      const k = l.row * 2 + l.i, a = come[0] + (k / (slips.length - 1)) * (come[1] - come[0] - FLY), way = part(s, a, a + FLY), fly = 1 - (1 - way) ** 3, side = l.i ? 1 : -1, free = edge[l.i], room = Math.max(0, (free - l.wide) / 2 - 12 * u);
      // where it hangs: a little crooked, and the air moves it
      const hx = (l.i ? wide - free / 2 : free / 2) + ASIDE[(l.row + l.i * 3) % 6] * room + wave(k, 5.3) * 2.5 * u, hy = high * (0.105 + (0.79 * l.row) / (l.of - 1)) + side * 0.012 * high + wave(k + 5, 4.1) * 3.5 * u, lean = LEAN[(l.row + l.i * 2) % 6] + wave(k + 9, 6.1) * 1.1;
      // it comes from below, like something that was thrown to him
      let x = mix(hx + side * 60 * u, hx, fly), y = mix(high + 70 * u, hy, fly), r = lean + (1 - fly) * side * 55 + Math.sin(way * 9) * 7 * (1 - way), strength = way > 0 ? 1 : 0, big = 1 + 0.25 * (1 - fly), lights = l.lit === undefined ? 0 : ease(s, l.lit - 0.015, l.lit + 0.035);
      if (l.wanted < 0) {
        const off = part(s, go[0] + k * 0.006, go[1] - (slips.length - k) * 0.004), out = off * off;
        (x += side * out * (free + l.wide)), (y += Math.sin(off * 5 + k) * 14 * u * off), (r += side * out * 40), (lights *= 1 - part(s, go[0], go[0] + 0.08));
      } else {
        // these two: together they are exactly as long as the slip with the wish
        const t = smooth(part(s, ...meet)), w = l.wide * this.small, at = (l.wanted ? 1 : -1) * (this.long / 2 - w / 2 + 6 * u), turn = (-2.5 * Math.PI) / 180;
        (lights = Math.max(lights, ease(s, go[0] - 0.06, go[0] + 0.05)) * (1 - ease(s, meet[1] - 0.06, meet[1])));
        (x = mix(x, tx + at * Math.cos(turn), t)), (y = mix(y, ty + at * Math.sin(turn), t) - Math.sin(t * Math.PI) * 46 * u), (r = mix(r, -2.5, t)), (big *= mix(1 + (l.lit === undefined ? 0 : 0.12 * lights), this.small, t));
        strength *= 1 - part(s, meet[1], meet[1] + 0.04);
      }
      if (l.lit !== undefined && l.wanted < 0) big *= 1 + 0.12 * lights;
      l.el.style.boxShadow = lights > 0 ? `0 0 0 3px rgb(255 243 196 / ${lights}), 0 0 34px 8px rgb(247 205 80 / ${0.55 * lights}), 0 9px 20px rgb(0 0 0 / .5), 0 1px 2px rgb(0 0 0 / .4)` : "";
      show(l.el, strength, x, y, r, big);
    }
    // the thirteenth. It hangs by one corner for a moment, and then there's nothing left that holds it
    if (more.red) {
      const up = part(s, ...RED), fly = 1 - (1 - up) ** 3, loose = smooth(part(s, ...LOOSE)), fall = part(s, ...FALLS);
      show(red, up > 0 && fall < 1 ? 1 : 0, home.x + mix(-90, 0, fly) * u + loose * 10 * u + Math.sin(fall * 5) * 34 * u, mix(high + 90 * u, home.y + home.wide * 0.03, fly) + loose * 26 * u + fall * fall * (high * 0.62 + 90 * u), mix(-32, -5, fly) + loose * 15 + fall * 38, 1 + 0.35 * (1 - fly) + 0.2 * fall);
    }
    // the word of the rabbi, on the forehead of the TV. It leaves with the others, this one needs his own words
    if (more.truth) {
      const up = part(s, ...more.truth), fly = 1 - (1 - up) ** 3, off = part(s, go[0], go[1]) ** 2;
      show(truth, up > 0 && off < 1 ? 1 : 0, home.x + mix(-wide * 0.34, 0, fly) - off * wide * 0.12, mix(-70 * u, home.y - home.wide * 0.44, fly) - Math.sin(fly * Math.PI) * 20 * u - off * high * 0.3, mix(-38, 2.5, fly) - off * 30, 1 + 0.3 * (1 - fly));
    }
    return true;
  },
};
