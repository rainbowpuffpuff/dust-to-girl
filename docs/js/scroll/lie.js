// Scene 11: does he believe everything we say? A picture that is half dust, and a slip of paper that says how much dust it is. First
// the truth, then two lies. Then the voice from the old story, and the question that leads to the wall.

import { make } from "../ui.js";
import { handful } from "../dust.js";
import { ease, mix, part, smooth } from "./time.js";
import { talk } from "./talk.js";
import { wiping } from "./wiping.js";

const MAN = [0.25, 0.85], ASIDE = [1.85, 2.6], SLIP = [2.5, 2.9], CLEAN = [2.95, 3.5]; // the dusty man, and what he makes of it
// The same picture again: dust falls on it, the slip comes closer (that’s what he is told), its number drops to almost nothing, and he only wipes a little
const LIE = 4.25, AGAIN = [4.28, 4.68], NOTE = [4.7, 4.95], LESS = [5.4, 5.65], STICK = [5.62, 5.78], LITTLE = [5.76, 6.1];
const BACK = [6.4, 6.85], NOTE2 = [6.82, 7.05], STICK2 = [7.95, 8.15], QUICK = 0.31; // then the other way round, wipe after wipe
const SCRUBS = [[7.15, 0.857], [7.55, 0.714], [7.95, 0.571], [8.35, 0.429], [8.72, 0.32], [9.06, 0.23], [9.38, 0.12], [9.9, 0.057], [10.22, 0]]; // [when, what we tell him then: 1 = the truth, 0 = nothing but dust]
const GONE = [8.75, 9.55, 10.5], EYES = 11.3, ECHO = 12.7, SHE = [14.0, 14.5], LATER = 0.26, HER = 15.4, QUIET = [16.9, 17.4], END = 17.6;

export default {
  name: "He believes you", long: END,
  scenes: [{ id: "lie", name: "He believes you", at: 0 }],

  build(layer, pen, { man, says }) {
    this.nods = [...(says ?? [])].map((x) => x.split("@")).find(([id]) => id === "lie.nods")?.[1].split("_").map(Number); // "they often agree with you": only in a film, in seconds
    this.once = [...(says ?? [])].includes("lie.once"); // a film with only the second lie. First the truth, and he wipes the man clean. Then the dust falls back, the number stays, and his next wipe is already the first one too many. So the film can jump over the first lie, and nobody sees it
    const ask = talk(pen, layer), tell = talk(pen, layer, "beside high"), lost = man.lie.lost ?? ["There goes the hat.", "There goes an ear.", "And there goes the man."];
    ask("lie.ask", 0, ASIDE[0] + 0.1, "A portrait of a man comes up on the TV, and half of what we see is dust", [0, "Does he believe everything we say?", [MAN[1], "Here’s a picture. Half of it is dust."]]);
    tell("lie.truth", ASIDE[0] + 0.1, LIE, "The dusty picture moves to a small TV on the left. On the large TV is what he makes of it. A slip of paper tells him how much dust it is, and he wipes the man clean",
      [ASIDE[1] - 0.05, "First, the truth.", [SLIP[1], "It’s half dust, we say. So he takes that much off."]]);
    tell("lie.less", LIE, BACK[0] - 0.1, "The dust falls back on the picture. The number on the slip goes down to almost nothing, he wipes a little, and nearly all of the dust stays",
      [LIE + 0.05, "The same picture again.", [AGAIN[1] - 0.1, "It’s still half dust."]], [LESS[0] - 0.05, "Now a lie: there’s hardly any dust.", [LITTLE[0] + 0.1, "So he leaves it lying there."]]);
    tell("lie.more", BACK[0] - 0.1, EYES, "The number goes up to 100 %. He wipes, and wipes, and wipes. The hat goes, then the ear, then everything, until only a ghost is left",
      [BACK[0] - 0.05, "Now: nothing but dust.", [SCRUBS[0][0], ["So he scrubs. And scrubs.", ...lost.map((t, i) => [GONE[i], " " + t])]]]);
    tell("lie.eyes", EYES, ECHO, "Left the dusty picture, in which everybody can see the man. Right the ghost", [EYES, "He believes us more than his own eyes."]);
    tell("lie.echo", ECHO, HER, "On the TV the girl with the pearl appears. Smaller and smaller TVs in a row repeat it, each one a little later",
      [ECHO, "And maybe he only repeats.", [ECHO + 0.6, "Like Echo, in the old story. She could only say what somebody else had just said."]]);
    tell("lie.her", HER, END, "The girl with the pearl, and her echoes. In the end they are gone and she is alone on the TV", [HER, "Then she’d be an echo, too.", [HER + 0.75, "Somebody he just remembers from school."]]);
    this.slip = make("div.wish", { "aria-hidden": "true" });
    layer.append(this.slip);
  },

  // the girl with the pearl. The wall will ask where he has her from
  leaves: ({ man }) => ({ film: "with and without", a: man.ab.length - 2, wa: 1 }),

  async load(world) {
    const { stage, man, image } = world, n = man.ab.length - 1;
    stage.film("lie answers", await image("flipbook/" + man.lie.film), n);
    stage.film("lie face", await image("school/examples/" + man.lie.face), 1);
    stage.dust("lie dust", handful(man.lie.dust, man.dots), man.size);
    wiping(stage);
    if (!stage.has("with and without")) await stage.filmSlowly("with and without", await image("flipbook/" + man.pearl.film), 3 * n);
    this.there = true;
  },

  draw(s, world, { now = 0 } = {}) {
    const { stage, second, man, wide, high, tiny } = world, nod = this.nods ? part(now / 1000, ...this.nods) : 0, n = man.ab.length - 1, truth = man.lie.step, ab = man.ab[truth];
    // nothing ever stands quite still while somebody talks: the large TV comes a little closer when the dust stays, the small one when it is about his eyes
    const near = this.once ? 1 : 1 + 0.035 * (part(s, AGAIN[1], BACK[0]) - ease(s, BACK[0], BACK[1] + 0.3)), home = { ...world.home, wide: world.home.wide * near, y: world.home.y + world.home.wide * 0.055 * Math.sin(2 * Math.PI * nod) ** 2 * (1 - 0.4 * nod) }, eyes = (tiny ? 0.07 : 0.2) * part(s, EYES, ECHO);
    stage.clear(13, 19, 18);
    if (!this.there) return world.tv([[1, world.last]]), (this.slip.style.opacity = 0), false;
    const dusty = { film: "lie face", wa: Math.sqrt(ab), dust: "lie dust", wd: Math.sqrt(1 - ab) }, film = "lie answers", girl = { film: "with and without", a: n - 1, wa: 1 };

    // ---- what we tell him: page "told" of the strip. 0 = nothing but dust, "truth" = the truth, the last one = hardly any
    const few = n - 1, page = (k) => ({ film, a: k, wa: 1 });
    let told = this.once ? truth : mix(mix(truth, few, ease(s, ...LESS)), truth, ease(s, ...BACK)), wipe = null;
    SCRUBS.forEach(([when, share], i) => {
      const u = part(s, when, when + QUICK), from = i ? SCRUBS[i - 1][1] : 1;
      if (u > 0) told = mix(from, share, smooth(u)) * truth;
      if (u > 0 && u < 1) wipe = { u, a: Math.round(from * truth), b: Math.round(share * truth), way: [i % 2 ? 1 : -1, i % 4 < 2 ? 1 : -1] };
    });
    const a = Math.max(0, Math.min(n - 2, Math.floor(told))), rest = Math.min(1, told - a), answer = { film, a, b: a + 1, wa: 1 - rest, wb: rest };

    // ---- the slip of paper under the TV
    const come = ease(s, ...SLIP), go = ease(s, ECHO - 0.2, ECHO + 0.1), foot = home.y + home.wide * 0.515, at = tiny ? [wide * 1.3, home.y] : [home.x - home.wide * 0.25, high * 1.08], i = Math.min(n, Math.floor(told)), dust = 100 * (1 - mix(man.ab[i], man.ab[Math.min(n, i + 1)], told - i));
    const up = this.once ? ease(s, SLIP[0], SLIP[1]) * (1 - ease(s, CLEAN[0] - 0.02, CLEAN[0] + 0.12)) + ease(s, ...NOTE) * (1 - ease(s, ...STICK2)) : ease(s, ...NOTE) * (1 - ease(s, ...STICK)) + 0.6 * ease(s, ...NOTE2) * (1 - ease(s, ...STICK2)); // while we tell him something, the slip comes closer
    const text = `“${dust > 99.5 ? 100 : dust < 1 ? 1 : Math.round(dust)}\u00a0% dust”`;
    if (this.slip.textContent !== text) this.slip.textContent = text;
    this.slip.style.opacity = (come * (1 - go)).toFixed(3);
    this.slip.style.transform = `translate(${mix(at[0], home.x, come).toFixed(1)}px, ${(mix(at[1], foot, come) - Math.sin(come * Math.PI) * 30 - home.wide * 0.045 * up).toFixed(1)}px) translate(-50%, -50%) rotate(${(mix(-8, -2, come) + 3 * up).toFixed(2)}deg) scale(${(1 + 0.75 * up).toFixed(3)})`;

    // ---- the echo: the same picture again and again, smaller, fainter and later
    const shows = (when) => [[1, { film, a: 0, wa: 1 }], [ease(when, ...SHE), girl]], echo = ease(s, ECHO + 0.1, ECHO + 0.7);
    if (echo > 0) this.row(world).forEach((p, k, all) => {
      const strength = part(echo, k / all.length, (k + 1) / all.length) * 0.82 ** (k + 1) * (1 - ease(s, QUIET[0] + (all.length - 1 - k) * 0.06, QUIET[1]));
      if (strength > 0) world.tv(shows(s - LATER * (k + 1)), { ...p, strength });
    });

    // ---- the large TV
    if (s < ASIDE[0]) return world.tv([[1, world.last], [ease(s, ...MAN), dusty]]), false;
    if (s >= ECHO) world.tv(shows(s));
    else {
      const u = part(s, ...CLEAN);
      if (u < 1) {
        world.tv([[1, dusty], [ease(u, 0.5, 1), answer]], home); // what his hand leaves at the edges falls off by itself
        this.hand(world, home, film, truth, u, [1, 1]);
      } else if (this.once && s > AGAIN[0] && s < SCRUBS[0][0] + QUICK) {
        const v = part(s, SCRUBS[0][0], SCRUBS[0][0] + QUICK), to = Math.round(SCRUBS[0][1] * truth);
        world.tv([[1, page(truth)], [ease(s, ...AGAIN), dusty], [ease(v, 0.5, 1), page(to)]], home);
        this.hand(world, home, film, to, v, [-1, 1]);
      } else if (s < LITTLE[1] && s > AGAIN[0]) {
        const v = part(s, ...LITTLE);
        world.tv([[1, page(truth)], [ease(s, ...AGAIN), dusty], [ease(v, 0.5, 1), page(few)]], home);
        this.hand(world, home, film, few, v, [-1, 1]);
      } else if (wipe) {
        const e = ease(wipe.u, 0.45, 1);
        stage.set({ ...home, film, a: wipe.a, b: wipe.b, wa: 1 - e, wb: e });
        this.hand(world, home, film, wipe.b, wipe.u, wipe.way);
      } else world.tv([[1, answer]], home);
    }
    // ---- and the small one: what he gets. It never changes
    const aside = ease(s, ...ASIDE), away = 1 - ease(s, ECHO - 0.1, ECHO + 0.25);
    if (aside > 0 && away > 0) {
      stage.set({ x: mix(home.x, second.x, aside), y: mix(home.y, second.y, aside), wide: mix(home.wide, second.wide, aside) * (1 + eyes), ...dusty, strength: away, glow: ease(aside, 0, 0.6) });
      world.sign(second.x, second.y + second.wide * 0.5 * (1 + eyes) + 8 * world.u, part(aside, 0.8, 1) * away, s < EYES ? "the picture he gets" : "what his own eyes see", "", "middle");
    }
    return false;
  },

  // his hand on the glass of the large TV. Where it has been you see page b
  hand({ stage, man }, home, sees, page, u, way) {
    if (u > 0) stage.stroke("hand", home.x - home.wide * 0.85, home.y - home.wide * 0.85, home.wide * 1.7, home.wide * 1.7, { sees, page, size: man.size, way, hand: [mix(-0.25, 1.35, u), 0] });
  },
  // where the echoes stand: from the TV away into the dark, always a little smaller
  row({ home, wide, high, tiny, left, u }) {
    const all = [];
    if (tiny) {
      let x = 22, w = wide * 0.27;
      for (let k = 0; k < 5; k++, x += w + 8, w *= 0.74) all.push({ x: x + w / 2, y: high - 46 - w / 2, wide: w });
      return all;
    }
    let x = home.x - home.wide / 2 - 26 * u, w = Math.min(high * 0.215, (x - left) * 0.37);
    for (let k = 0; k < 6; k++, x -= w + 10 * u, w *= 0.72) all.push({ x: x - w / 2, y: high * 0.86 - w / 2, wide: w });
    return all;
  },
};
