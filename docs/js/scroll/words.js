// Scene 10, first part: how does he know that you want a pearl? The same dust on two TVs, and only one of them hears your wish.
// With the pearl, minus without it: the same sum as in scene 1, in the same place, and it's a pearl again.

import { make } from "../ui.js";
import { handful } from "../dust.js";
import { ease, mix, part, smooth, zoom } from "./time.js";
import { talk } from "./talk.js";
import { minus } from "./minus.js";
import { pearlOf } from "./where.js";
import { bring, ear } from "./vermeer.js";
import { twelve } from "./twelve.js";

const DUST = [0.3, 0.95], WISH = [1.2, 1.75], TWO = [2.1, 2.95], SEES = [4.0, 4.6], TEN = [4.6, 5.9]; // new dust, one TV becomes two, ten wipes
const HEARS = [6.6, 7.5], ON = [7.9, 9.1], INTO = [9.2, 10.4], BEFORE = [11.4, 11.9], AFTER = [12.9, 13.4], OUT = [13.3, 14.5], END = 14.9; // the pearl comes, one TV on top of the other, closer
const MUCH = 3; // the difference is shown this many times as strong
const TOP = 0.078, STUCK = 0.515; // where the two TVs begin, and how far below the middle of a TV its slip sticks
const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen"];
let spot = [0.68, 0.75];

export default {
  name: "What you want", long: END, keeps: [0, 1],
  scenes: [{ id: "words", name: "What you want", at: 0 }],

  build(layer, pen, { man }) {
    const { hears, clear, words } = man.pearl, late = hears - 1, unsaid = words.slice(1).join(", "), // what we only say later: model.py, "late"
      tell = talk(pen, layer), low = talk(pen, layer, "beside below"), { beat, line } = pen;
    tell("words.start", 0, TWO[0] + 0.15, "The girl on the TV turns to dust again, a new handful. A yellow slip of paper with a wish on it goes into the TV",
      [0, "But how does he know that you want a pearl?", [DUST[1] - 0.1, "New dust. And you whisper something to him."]]);
    const [first] = low("words.two", TWO[0] + 0.15, SEES[0], "One TV becomes two, with the same dust on both. Only on the left one there is the slip with the pearl",
      [TWO[1] - 0.1, "He looks twice.", [TWO[1] + 0.2, ["Once with your wish in his ear.", [TWO[1] + 0.6, " Once without it."]]]]);
    this.under = first.parentNode;
    low("words.late", SEES[0], HEARS[0], `What he sees in the dust, on both TVs, wipe after wipe. It is the same girl, up to wipe ${late}, because nobody has said “${unsaid}” yet`,
      [SEES[0] + 0.05, `For the first ${COUNT[late] ?? late} wipes, we don’t even say “${unsaid}”.`, [TEN[1] - 0.45, "First comes a girl. Everything else has to wait."]]);
    low("words.pearl", HEARS[0], ON[0] + 0.35, "On the left TV something shines at her ear. Not on the right one", [HEARS[0] + 0.1, "And then, on one of them, something shines."]);
    // the same place, the same pictures and the same words as in scene 1
    const rounds = [["with", "with the pearl"], ["without", "without it"], ["pearl", "the pearl"]].map(([kind, name]) => {
      const c = make("canvas", { width: 260, height: 260 }), old = make("canvas.once", { width: 260, height: 260 }), span = make("span", {}, name);
      return { kind, c, old, span, name, el: make("div.fly-round." + kind, {}, make("div.twice", {}, c, old), span) };
    });
    this.rounds = rounds;
    const turns = make("div.turns"), under = make("div.under"), sign = (t) => make("span.sign", {}, t), FROM = ON[0] + 0.85, TILL = OUT[0] + 0.3;
    line(FROM, TILL, make("div.fly-end.paint", {}, turns, make("div.fly-sum", { "aria-hidden": "true" }, rounds[0].el, sign("−"), rounds[1].el, sign("="), rounds[2].el), under));
    const texts = [[FROM, INTO[0] + 0.55, "The girl with the pearl, minus the girl without it."], [INTO[0] + 0.55, BEFORE[0], "What’s left is mostly a pearl."], [BEFORE[0], TILL, "You’ve seen that before."]];
    beat("words.minus", ON[0] + 0.35, OUT[0] + 0.3, "One TV slides on top of the other, and everything that is the same on both turns grey. What is left is a pearl. The three round pictures from scene 1 are there again", null);
    texts.forEach(([from, to, text], i) => {
      const p = make("p.fly-title", { data: { beat: "words.minus" + (i ? "+" + i : "") } }, text);
      turns.append(p), line(from, to, p);
    });
    for (const [from, to, text] of [[INTO[0] + 0.2, BEFORE[0], [make("span.more", {}, `What he sees after ${clear} wipes, once with your wish and once without it. `), `The difference is shown ${COUNT[MUCH]} times as strong`, make("span.more", {}, ", so that you can see it"), "."]], [BEFORE[0], TILL, "With the paint, minus without the paint. That was Vermeer’s pearl, and this one is his."]]) {
      const p = make("p.label.read", {}, ...[text].flat());
      under.append(p), line(from, to, p);
    }
    tell("words.her", OUT[0] + 0.3, END, "Back from the pearl, and there she is on the TV: a girl with a pearl earring", [OUT[1] - 0.25, "And there she is.", "A girl. With a pearl earring."]);
    // the two slips of paper with what he hears
    this.later = make("span", {}, ", " + words.slice(1).join(", ")); // stays pale on the slip until we say it
    this.slips = [make("div.wish", { "aria-hidden": "true" }, words[0], this.later), make("div.wish.blue", { "aria-hidden": "true" }, words[0])];
    layer.append(...this.slips);
    this.layer = layer;
  },

  // the girl with the pearl, finished
  leaves: ({ man }) => ({ film: "with and without", a: man.ab.length - 2, wa: 1 }),

  async load(world) {
    const { stage, man, image } = world, n = man.ab.length - 1, img = await image("flipbook/" + man.pearl.film);
    const both = await image("flipbook/" + man.pearl.both);
    await stage.filmSlowly("with and without", img, 3 * n);
    stage.film("one minus the other", both, 2);
    stage.dust("wish dust", handful(man.pearl.dust, man.dots), man.size);
    minus.load(stage);
    await twelve.load(world, this.layer);
    spot = await pearlOf(world);
    // the round pictures: her ear, with the pearl, without it, and one minus the other
    const c = make("canvas", { width: 128, height: 128 }), g = c.getContext("2d", { willReadFrequently: true }), page = (i) => (g.drawImage(both, i * 128, 0, 128, 128, 0, 0, 128, 128), g.getImageData(0, 0, 128, 128)), a = page(0), b = page(1), d = new ImageData(128, 128);
    d.data.forEach((_, i) => (d.data[i] = i % 4 === 3 ? 255 : 128 + (a.data[i] - b.data[i]) * MUCH));
    const side = 27, x = Math.max(0, Math.min(128 - side, spot[0] * 128 - side / 2)), y = Math.max(0, Math.min(128 - side, spot[1] * 128 - side / 2));
    [a, b, d].forEach((data, i) => {
      const q = this.rounds[i].c.getContext("2d");
      g.putImageData(data, 0, 0);
      q.imageSmoothingQuality = "high", q.drawImage(c, x, y, side, side, 0, 0, 260, 260);
    });
    this.there = true;
    // and for a moment the ones from scene 1
    await bring(world);
    this.rounds.forEach((r) => ear(r.kind, r.old));
  },

  // Two TVs, the slips of paper on their lower edges, and the words below the lowest slip. The words and the slips are measured,
  // the TVs get the room that is left. Gives back how wide a TV is. Once for every size of window
  fit({ wide, high, tiny, u }) {
    const size = [wide, high, u].join(" "), { under, slips } = this, [slip] = slips, LEAN = (2.5 * Math.PI) / 180;
    if (this.size === size) return this.tv;
    this.size = size;
    under.style.cssText = "";
    if (tiny) return (this.tv = wide * 0.455);
    const paper = (slip.offsetHeight * Math.cos(LEAN) + slip.offsetWidth * Math.sin(LEAN)) / 2, most = Math.min(high * 0.56, wide * 0.335, 580 * u), foot = high * 0.06, gap = 20 * u, top = high * TOP;
    under.style.width = Math.min(most * 2.2, wide * 0.92) + "px"; // as wide as both TVs together, if there is room for them
    this.tv = Math.max(90, Math.min(most, (high - top - paper - gap - under.offsetHeight - foot) / (0.5 + STUCK)));
    under.style.top = top + this.tv * (0.5 + STUCK) + paper + gap + "px";
    return this.tv;
  },

  draw(s, world, { now }) {
    const { stage, home, wide, high, tiny, man } = world, n = man.ab.length - 1, film = "with and without", { hears, clear } = man.pearl;
    stage.clear(13, 19, 18);
    const show = (el, on, x = 0, y = 0, lean = 0) => {
      el.style.opacity = on.toFixed(3);
      if (on > 0) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${lean.toFixed(2)}deg)`;
    };
    let moves = false; // the slips around the TV hang in the air
    if (twelve.slips && s >= twelve.when.meet[1] + 0.05) twelve.away();
    if (!this.there) {
      this.slips.forEach((el) => show(el, 0));
      return world.tv([[1, world.last]]);
    }
    const free = world.words !== "all" && !tiny; // no words under the TVs: then they are larger, and in the middle
    const w = free ? Math.min(wide * 0.4, high * 0.74) : this.fit(world), y = tiny ? home.y - high * 0.05 : free ? high * 0.465 : high * TOP + w / 2, step = tiny ? wide * 0.238 : w * 0.6;
    const pair = [-1, 1].map((side) => ({ x: wide / 2 + side * step, y, wide: w }));
    const between = (a, b, u) => ({ x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), wide: mix(a.wide, b.wide, u) });
    const dust = { dust: "wish dust", wd: 1 }, apart = ease(s, ...TWO), on = ease(s, ...ON);
    // ---- the number of the wipe
    const f = s < HEARS[0] ? mix(1, hears - 1, part(s, ...TEN)) : mix(hears - 1, clear, part(s, ...HEARS)), k = Math.max(0, Math.min(n - 1, Math.floor(f) - 1)), rest = Math.min(1, f - 1 - k);
    const sees = (which) => ({ film, a: which * n + k, b: which * n + Math.min(n - 1, k + 1), wa: 1 - rest, wb: rest }); // which: 1 = with the wish, 2 = without it

    // ---- the slips. The first one goes into the TV while there is only one
    const [yellow, blue] = this.slips, seen = ease(s, WISH[0] - 0.15, WISH[0] + 0.05), heard = ease(s, HEARS[0], HEARS[0] + 0.35);
    const stick = (tv) => [tv.x - tv.wide * 0.02, tv.y + tv.wide * STUCK], many = twelve.slips && !tiny; // many: the film speaks about all the words he knows, and the wish is made of two of them
    if (s < SEES[0] || on <= 0) {
      const tvs = pair.map((p) => between(home, p, apart)), [hx, hy] = stick(tvs[0]), go = ease(s, ...WISH), from = tiny ? [wide * 1.3, home.y + home.wide * 0.2] : [world.left + 150, high * 0.74];
      if (many) show(yellow, part(s, twelve.when.meet[1] - 0.02, twelve.when.meet[1] + 0.01), hx, hy, -2.5);
      else show(yellow, seen, mix(from[0], hx, go), mix(from[1], hy, go) - Math.sin(go * Math.PI) * 40, mix(-7, -2.5, go) - Math.sin(go * Math.PI) * 5);
      if (many) moves = twelve.draw(s, world, now, [hx, hy], yellow);
      const [bx, by] = stick(tvs[1]);
      show(blue, ease(s, TWO[1] + 0.35, TWO[1] + 0.7), bx, by, 2);
    } else show(yellow, 1 - part(on, 0, 0.25), ...stick(pair[0]), -2.5), show(blue, 1 - part(on, 0, 0.25), ...stick(pair[1]), 2);
    this.later.style.opacity = 1 - 0.7 * ease(s, SEES[0] - 0.1, SEES[0] + 0.25) * (1 - heard);
    const lit = ease(s, HEARS[0] + 0.06, HEARS[0] + 0.3); // it lights up when he begins to listen to it
    yellow.style.boxShadow = lit > 0 && s < ON[1] ? `0 0 0 3px rgb(255 243 196 / ${lit}), 0 0 34px 8px rgb(247 205 80 / ${0.55 * lit}), 0 9px 20px rgb(0 0 0 / .5), 0 1px 2px rgb(0 0 0 / .4)` : "";

    if (s < TWO[0]) {
      world.tv([[1, world.last], [ease(s, ...DUST), dust]]);
      world.number = [man.pearl.dust, ease(s, DUST[1] - 0.3, DUST[1]) * (1 - ease(s, WISH[0], WISH[0] + 0.3))];
    } else if (on <= 0) {
      // the right one comes out from behind the left one
      const u = ease(s, ...SEES), creep = 1 + 0.02 * part(s, TWO[1], ON[0]);
      [1, 0].forEach((i) => {
        const p = between(home, pair[i], apart);
        world.tv([[1, dust], [u, sees(i + 1)]], { ...p, wide: p.wide * creep, glow: i ? ease(apart, 0, 0.5) : 1 });
      });
      if (tiny || w > 300) world.sign(wide / 2, tiny ? y + w * 0.5 + 36 : y + w * STUCK - 12 * world.u, ease(s, SEES[1] - 0.2, SEES[1]) * (1 - ease(s, ON[0] - 0.3, ON[0])), "wipe", `${k + 1 + Math.round(rest)} of ${n}`, "middle");
    } else {
      // ---- one on top of the other, and into it, to the pearl. Then out again
      const out = ease(s, ...OUT), into = ease(s, ...INTO) * (1 - out);
      const lower = between({ ...pair[1], wide: pair[1].wide * 1.02 }, home, on), upper = between({ ...pair[0], wide: pair[0].wide * 1.02 }, home, on);
      // the pearl ends up where Vermeer's was in scene 1
      const [px, py] = spot, gx = tiny ? wide / 2 : wide * 0.63, gy = tiny ? high * 0.3 : high * 0.46, G = home.wide * 0.878;
      const far = Math.max((tiny ? 20 : 29) * (high / 900) * 128, gx / px, (wide - gx) / (1 - px), gy / py, (high - gy) / (1 - py)) * (1.04 + 0.09 * part(s, INTO[1], OUT[0])), g = zoom(G, far, into), way = (g - G) / (far - G);
      const hx = home.x + (px - 0.5) * G, hy = home.y + (py - 0.5) * G, cx = mix(hx, gx, way), cy = mix(hy, gy, way);
      const tv = into > 0 ? { x: cx + (0.5 - px) * g, y: cy + (0.5 - py) * g, wide: g / 0.878 } : null, back = ease(s, OUT[0], OUT[0] + 0.75), bare = Math.min(1, into * 3) * (1 - ease(s, OUT[0] + 0.3, OUT[0] + 0.75));
      if (back < 1) minus.draw(world, "one minus the other", tv || upper, tv || lower, 0, 1, { much: mix(1, MUCH, ease(s, ON[1] - 0.35, INTO[0] + 0.5)), grey: 1 - back, bare }); // later one TV is enough, two would glow twice
      if (back > 0) world.tv([[back >= 1 ? 1 : 0, { film, a: n + clear - 1, wa: 1 }], [ease(s, OUT[0] + 0.7, OUT[1]), { film, a: n - 1, wa: 1 }]], tv || home);
      world.shade = tiny ? [ease(s, INTO[0], INTO[0] + 0.5) * (1 - ease(s, OUT[0], OUT[0] + 0.5)), 0] : [0, ease(s, INTO[0] + 0.2, INTO[0] + 0.8) * (1 - ease(s, OUT[0], OUT[0] + 0.5))];
    }
    const once = ease(s, ...BEFORE) - ease(s, ...AFTER), names = once > 0.5 ? ["with the paint", "without it", "the pearl"] : this.rounds.map((r) => r.name);
    this.rounds.forEach((r, i) => ((r.old.style.opacity = once), (r.span.textContent = names[i])));
    return moves;
  },
};
