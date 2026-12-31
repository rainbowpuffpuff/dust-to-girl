// Scenes 1 to 3, in one flight: to her ear, two touches of paint off and on again, a sentence that somebody writes under them, and
// through the thick one into the dust.
// The flight is the one from figures/fly.js, only that it has more room here.

import { make, calm } from "../ui.js";
import { handful } from "../dust.js";
import { clamp, ease, mix, part, zoom } from "./time.js";
import { ink } from "./ink.js";
import { WHITE, bring, camera, ear, paint, slim } from "./vermeer.js";
import { code } from "./code.js"; // only in a film
import { intro } from "./intro.js"; // only in a film

const FLY = [0.6, 5.4], OFF = 6.1, SUM = 8.7, ON = 10.6, PIPE = [12.8, 15.2], IN = 17, BACK = 19.1, END = 23.9;
const COLLAR = [[0.5886, 0.5976], [0.6275, 0.5928], [0.6705, 0.5851]], INK = [52, 34, 26]; // along here somebody writes: on her white collar
let pieces = null, hand = null;

export default {
  name: "The pearl", long: END, keeps: [0, 1], alone: () => 1,
  scenes: [{ id: "fly", name: "The pearl", at: 0 }, { id: "dust", name: "Into the dust", at: BACK + 0.8 }],

  build(layer, { beat, line }, { man, recording }) {
    const at = (f) => FLY[0] + (FLY[1] - FLY[0]) * f;
    beat("fly.start", -1, 0.75, "Vermeer’s whole painting on a dark wall, with its museum label", make("div.opening", {}, make("h1", {}, "There’s no pearl in this picture."), make("p.big", {}, recording ? "You don’t believe that?" : "You don’t believe that? Scroll. It’s all you ever have to do here."), make("i.mouse", { "aria-hidden": "true" })));
    line(-1, 1.1, make("p.label.read.fly-card", {}, make("b.title", {}, "Girl with a Pearl Earring"), "Johannes Vermeer, around 1665. Mauritshuis, The Hague. Oil on canvas, not quite 45 centimetres tall."));
    beat("fly.famous", at(0.17), at(0.39), "We fly towards her ear", "p.fly-line", "Perhaps the most famous pearl in the world.");
    beat("fly.hook", at(0.46), at(0.68), "The ear and the pearl. There is no hook", "p.fly-line", "Closer. Do you see a hook? There isn’t one.");
    beat("fly.dabs", at(0.76), at(0.985), "The pearl fills half the screen: it is two touches of white paint", "p.fly-line", "A thick touch of white. A thin one. That’s all the paint there is.");
    // the little sum, and what is happening right now
    this.rounds = Object.fromEntries([["with", "with the paint"], ["without", "without it"], ["pearl", "the pearl"]].map(([kind, name]) => {
      const c = make("canvas", { width: 260, height: 260 });
      return [kind, { c, el: make("div.fly-round." + kind, {}, c, make("span", {}, name)) }];
    }));
    const { with: A, without: B, pearl: P } = this.rounds, turns = make("div.turns"), under = make("div.under");
    line(OFF - 0.35, PIPE[0] - 0.1, make("div.fly-end.paint", {}, turns, !recording && make("div.fly-sum", { "aria-hidden": "true" }, A.el, make("span.sign", {}, "−"), B.el, make("span.sign", {}, "="), P.el), under));
    for (const [id, from, to, text, see] of [
      ["fly.thick", OFF - 0.35, OFF + 0.75, "So let’s take the thick one off.", "The thick touch of paint lifts off the canvas"],
      ["fly.thin", OFF + 0.75, OFF + 1.45, "And the thin one.", "The thin touch lifts off, too"],
      ["fly.none", OFF + 1.45, SUM, "No pearl. Nobody stole it. It was never there.", "Her ear without a pearl (that part we have painted)"],
      ["fly.sum", SUM, ON - 0.5, "With the paint, minus\u00a0without\u00a0it. What’s\u00a0left is\u00a0a\u00a0pearl.", "Grey, and in it only the difference between the two pictures: the pearl"],
      ["fly.back", ON - 0.5, ON + 1.15, "And back with it. One touch. Two.", "The two touches are painted on again, first one, then the other"],
      ["fly.head", ON + 1.15, PIPE[0] - 0.1, "And your head does the rest.", "The pearl is back"],
      ["fly.pipe", PIPE[0] - 0.1, IN + 0.15, null, "Under the pearl, on her white collar, a hand writes: Ceci n’est pas une perle"],
    ]) {
      const p = text && make("p.fly-title", {}, text);
      if (p) turns.append(p);
      beat(id, from, to, see, p);
    }
    for (const [from, to, text] of [[OFF + 0.3, ON + 1.15, "Here we’ve painted over the two touches. Everything else is Vermeer."], [ON + 1.15, PIPE[0] - 0.1, "“The pearl is an illusion – translucent and opaque touches of white paint.” The museum where she hangs says so itself."]]) {
      const p = make("p.label.read", {}, text);
      under.append(p);
      line(from, to, p);
    }
    const not = make("p.fly-title.shown", {}, "This is not a pearl."), pipe = make("p.big", { data: { beat: "fly.pipe+1" } }, "A painter once wrote under a picture of a pipe: this is not a pipe. People complained. So he said: well, could\u00a0you\u00a0fill\u00a0it?");
    line(PIPE[1], IN + 0.15, make("div.fly-end.paint", {}, not, pipe)), line(PIPE[1] + 0.45, IN + 0.15, pipe);
    beat("dust.closer", IN + 0.35, IN + 1.35, "We fly on, into the thick touch, until everything is white", "p.fly-line", "Closer still.");
    beat("dust.dots", IN + 1.35, BACK + 1.7, "The white falls into dots, every dot is a dice. Then back, and it is dust on an old TV");
    const beside = make("div.beside"), girl = make("p.fly-title", {}, "And there’s no girl in this one."), dice = make("p.big", {}, `It’s only dust. A computer rolled a dice for every number, ${man.dots.toLocaleString("en")} times, and nobody hid anything in it.`), bet = make("p.big.bet", {}, "Here’s our bet. Before this is over, you’ll see a girl in this dust. And you’ll know that she isn’t there.");
    beside.append(girl, dice, bet);
    line(BACK + 1.7, END, beside);
    beat("dust.girl", BACK + 1.7, END, "Dust on the TV, and the number of this handful of dust", girl);
    beat("dust.dice", BACK + 2.2, END, "The same dust", dice);
    beat("dust.bet", BACK + 3.3, END, "The same dust: the bet", bet);
  },

  // what hangs on the TV when this chapter is over
  leaves: () => ({ dust: "bet dust", wd: 1 }),

  async load(world) {
    const { stage, man } = world;
    if (world.says?.size) code.hear(world.says), intro.hear(world.says), await code.load(world), await intro.load(world); // only in a film
    pieces = await bring(world);
    hand = await (await fetch("vermeer/hand.json")).json();
    for (const [kind, r] of Object.entries(this.rounds)) ear(kind, r.c);
    stage.dust("bet dust", handful(man.bet.number, man.dots), man.size);
  },

  // a hand writes on her collar. The painting moves, and the writing with it. u: how much of it stands there already
  write({ stage, tiny }, { x, y }, u, strength) {
    const pen = ink(stage), [a, b, c] = COLLAR.map(([p, q]) => [x(p), y(q)]), LIFT = 0.7, small = tiny ? 0.88 : 1, unit = (Math.hypot(c[0] - a[0], c[1] - a[1]) / hand.wide) * small;
    hand.long ??= hand.strokes.map((line) => line.reduce((sum, p, i) => sum + (i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0));
    let left = u * hand.long.reduce((sum, v) => sum + v + LIFT, 0);
    hand.strokes.forEach((line, i) => {
      const to = clamp(left / hand.long[i]);
      left -= hand.long[i] + LIFT;
      if (to <= 0) return;
      const points = line.map(([p, q, thick]) => {
        const t = (p / hand.wide) * small, along = [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * (2 * b[k] - (a[k] + c[k]) / 2) + t * t * c[k]), way = [0, 1].map((k) => 2 * (1 - t) * (2 * b[k] - (a[k] + c[k]) / 2 - a[k]) + 2 * t * (c[k] - 2 * b[k] + (a[k] + c[k]) / 2)), l = Math.hypot(...way);
        return [along[0] + (way[1] / l) * q * unit, along[1] - (way[0] / l) * q * unit, thick];
      });
      pen.line(points, { wide: unit * (tiny ? 0.24 : 0.19), colour: INK, strength: 0.92 * strength, to, rough: 0.12, soft: 0.5, taper: 0.004 });
    });
  },

  draw(s, world, { now = 0 } = {}) {
    const { stage, wide, high, tiny, home, man } = world;
    stage.clear(13, 19, 18);
    if (!pieces) return;
    // ---- the camera, as in figures/fly.js: from "all of it" to "the pearl is half as tall as the screen"
    let e = ease(s, ...FLY), deep = ease(s, IN, BACK);
    if (calm()) (e = Math.round(e * 3) / 3), (deep = Math.round(deep * 2) / 2); // in steps, for people who don't like flying
    const from = Math.min(slim(high * (tiny ? 0.6 : 0.88)), wide * 0.9), side = tiny ? 0 : aside(wide, from, world.u);
    this.layer.style.setProperty("--card", `${Math.round((wide + from) / 2 + side + 26)}px`);
    const view = camera(world, { x: wide / 2 + side, y: high / 2 - (tiny ? high * 0.12 : 0), wide: from, close: e, deep, rise: high * (tiny ? 0.02 : 0.1) * ease(s, ON + 1.3, PIPE[0] + 0.5) }), { place } = view;
    if (intro.on(now / 1000) && s < 0.6) return intro.draw(world, now / 1000, place(pieces.whole));
    const white = ease(deep, 0.72, 0.97), born = ease(s, BACK - 0.2, BACK + 1); // first the camera is in the white to the end, then the white falls into dots
    if (white < 1 || !calm()) paint(stage, view);
    if (s > PIPE[0] && deep < 1 && hand) this.write(world, view, part(s, ...PIPE), tiny ? 1 - part(s, IN + 0.1, IN + 0.45) : 1); // on a phone the next words come where the writing would be
    // ---- two touches of paint: off, held against grey, and on again
    if (s > OFF && s < IN + 0.1) {
      const big = pieces.pearl, small = pieces.bare, [bx, by, bw, bh] = place(small);
      const sum = +!world.spoken, grey = sum * (ease(s, SUM + 0.1, SUM + 0.7) - ease(s, ON - 0.55, ON - 0.05)), again = s > ON - 0.2;
      const lift = (from) => ease(s, from, from + 0.75) - sum * ease(s, SUM + 0.2, SUM + 0.8);
      const see = 1 - ease(s, ON - 0.6, ON - 0.2);
      const one = again ? [0, 0, part(s, ON, ON + 0.75), 1] : [lift(OFF + 0.1), -0.34 * lift(OFF + 0.1), 1, see], two = again ? [0, 0, part(s, ON + 0.75, ON + 1.6), 1] : [lift(OFF + 0.85), 0.36 * lift(OFF + 0.85), 1, see];
      stage.dabs({ x: bx, y: by, w: bw, h: bh, part: [(small.left - big.left) / big.width, (small.top - big.top) / big.height, small.width / big.width, small.height / big.height], one, two, grey });
    }
    // which of the three rounds we see right now: its ring gets thick, and that hangs on the place too, so that it's soft in a film
    const [a, b, c, d] = [OFF + 0.75, SUM + 0.4, ON - 0.3, ON + 0.6].map((at) => ease(s, at - 0.09, at + 0.09)), thick = { with: 1 - a + d, without: a - b + c - d, pearl: b - c };
    for (const [kind, r] of Object.entries(this.rounds)) (r.c.style.transition = "none"), (r.c.style.boxShadow = `0 0 0 3px #0b0a0a, 0 0 0 ${(5 + 5 * thick[kind]).toFixed(2)}px var(--frame), 0 8px 20px rgb(0 0 0 / .5)`);
    const hush = (from, to) => ease(s, from - 0.15, from + 0.1) - ease(s, to - 0.1, to + 0.15), at = (f) => FLY[0] + (FLY[1] - FLY[0]) * f;
    world.shade = [hush(at(0.17), at(0.39)) + hush(at(0.46), at(0.68)) + hush(at(0.76), at(0.985)) + hush(IN + 0.35, IN + 1.35) * (1 - white), hush(OFF - 0.35, IN + 0.15) - (tiny ? 0.55 : 0.3) * (ease(s, PIPE[0] - 0.1, PIPE[0] + 0.4) - ease(s, PIPE[1] - 0.3, PIPE[1] + 0.1))];
    // ---- the white falls into dots, and every dot is a dice. Then back, and there's a TV set around it
    if (white > 0) stage.veil(WHITE, white);
    if (born > 0) {
      let far = ease(s, BACK, BACK + 2.2);
      if (calm()) far = Math.round(far * 2) / 2;
      const huge = (man.size * Math.max(46, wide / 22)) / 0.878, w = zoom(huge, home.wide, far);
      if (w < Math.hypot(wide, high) * 1.3) stage.clear(13, 19, 18);
      const t = now / 1000, here = far >= 1 && code.moves(t), place = { x: home.x, y: home.y, wide: w * (here ? code.size(t) : 1) };
      if (here) code.behind(world, t);
      stage.set({ ...place, dust: "bet dust", wd: 1, born: [...WHITE, born] });
      if (here) code.glass(world, t, place);
      world.number = [man.bet.number, world.spoken ? code.label(t) : ease(s, BACK + 1.9, BACK + 2.3)]; // somebody speaks: it comes once, when the bet is about exactly this dust
      if (here) return true;
    }
  },
};
// on a wide screen the headline needs room on the left, so the painting hangs a little further right
const aside = (wide, from, u) => {
  const free = (wide - from) / 2, words = Math.max(24, wide / 2 - 640 * u) + Math.min(340 * u, wide * 0.27) + 44 * u;
  return Math.max(0, Math.min(words - free, free - 20));
};
