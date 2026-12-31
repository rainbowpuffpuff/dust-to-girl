// Scene 13: the bet. The handful of dust from scene 2, and nobody has touched it. Fifty wipes, and she looks at us. Then the same
// dust again, and we fly into it. The dots fall away, and behind them is the thick touch of paint from scene 1.

import { make, calm } from "../ui.js";
import { handful } from "../dust.js";
import { ease, mix, part, wiped, zoom } from "./time.js";
import { glide } from "./flight.js";
import { hands, quickly, wipe, wiping } from "./wiping.js";
import { bring, camera, ear, out, paint, slim } from "./vermeer.js";

const WISH = 1.7, ONE = [2.9, 4.6], EIGHT = [6.1, 7.7], HANDS = [[1, ...ONE], ...quickly(2, 7, ONE[1]), [8, ...EIGHT]]; // slowly, six times quickly, slowly again
const TWENTY = [7.8, 9.0, 10.2], COMES = [10.2, 13.6], CENTRE = [10.5, 14.0], ASIDE = [15.2, 16.4], EYES = 17.9; // she comes, alone in the middle, and then she makes room for words
const STICKS = [WISH + 0.1, WISH + 0.65]; // the slip with the wish comes from below and sticks on the frame, as in the scene with the words. When she is taken away, it falls off
const AWAY = [19.4, 22.6], ANYWAY = 23.1, DIVE = [26.6, 28.6], FALL = [27.9, 29.3], OUT = [28.6, 34.3], SAYS = 33.5, SUM = 35.9, END = 39.5;
// "No dust, no girl. No school, no machine, no word: no girl. And without you? Two touches of white, and no pearl." In the one film that says this, the sums lose what the voice takes away: [where, how much of it is left]
const FIVE = { dust: [[38.54, 0.05], [38.71, 1]], girl: [[38.62, 0.05], [38.71, 1], [38.94, 0.05], [39.0, 1]], him: [[38.72, 0.6], [38.8, 0.28], [38.87, 0.05], [39.0, 1]], you: [[39.05, 0.05]] }, ONLY = [39.1, 39.16], NONE = [39.23, 39.29];
// We picked her, and we say so. How many handfuls we went through until we took this number: 0 to 209, and 263 (flip_b/look/pre_0.json, look_test.jpg).
// Whoever takes another number has to count again. Until then the sign stays away
const TRIED = { 263: 211 };
const FACE = [0.14, 0.06, 0.82]; // the round pictures show this part of the TV: left, top, how wide. With dust 263 her scarf, both eyes and the pearl are in it

const cue = (says, id) => [...(says ?? [])].map((x) => x.split("@")).find(([name]) => name === id)?.[1].split("_").map(Number); // seconds that a film brings along (rec/says.mjs)

export default {
  name: "The bet", long: END, alone: (s) => (s < FALL[1] ? 1 : 0), // until the last dot has fallen. The painting behind the dust has its own place
  scenes: [{ id: "bet", name: "The bet", at: 0 }],

  build(layer, { turns, line, beat }, { man, says }) {
    this.five = says.has("bet.five");
    const tried = TRIED[man.bet.number];
    if (tried) layer.append((this.tried = make("p.tried", { "aria-hidden": "true" }, "We gave him", make("br"), make("b", {}, `${tried} handfuls`), " of dust", make("br"), "and picked her."))); // in a film it stands beside the TV, on the page it is the small print under the words
    layer.append((this.slip = make("div.wish", { "aria-hidden": "true" }, man.bet.words.join(", "))));
    const say = turns(), wish = man.bet.words.map((w) => w[0].toUpperCase() + w.slice(1) + ".").join(" ");
    say("bet.dust", 0.1, WISH, "The dust from scene 2 on the old TV, with the same number", "The dust from the beginning.", "Nobody has touched it. There’s still no girl in it.");
    say("bet.wish", WISH, ONE[0] - 0.05, "The same dust", wish, "That’s all we tell him.");
    say("bet.one", ONE[0] - 0.05, ONE[1] + 0.05, "A hand wipes over the glass, once. For a moment there is a mist with a headscarf in it, then the dust falls back", "One wipe.", "It could still be anybody. So all he sees is a mist with a headscarf.");
    say("bet.spots", ONE[1] + 0.05, EIGHT[0], "Six more wipes, quickly. Two dark spots in the mist, and every time a little more", "Two dark spots.", "Eyes, maybe?");
    say("bet.eight", EIGHT[0], EIGHT[1] + 0.05, "Slowly again: a face, still blurred. The dust falls back", "Eight wipes.", "Somebody’s there.");
    say("bet.twenty", TWENTY[1] - 0.12, TWENTY[2], "Only the dust now. And in it, very faintly, a girl", "Twenty.", "Look at the dust. Can you see her?");
    beat("bet.comes", COMES[0], COMES[1] - 0.2, "The dust gets thinner and thinner, and out of it comes a girl with a headscarf");
    beat("bet.fifty", COMES[1] - 0.2, ASIDE[0], "She’s alone in the middle of the picture and looks at us. Nothing else");
    say("bet.nobody", ASIDE[0] + 0.8, EYES, "She makes a little room for the words, and still looks at us", "She was never born.", "Nobody has ever met her. She has no name.", ...(tried ? [make("p.label.page-only", {}, `We gave him ${tried} handfuls of dust and picked her.`)] : []));
    say("bet.eyes", EYES, AWAY[0] - 0.1, "She looks at us", "And you’ve just looked her in the eyes.");
    say("bet.away", AWAY[0] - 0.1, AWAY[1] + 0.05, "The dust comes back, all of it, until we see exactly the picture from scene 2", "And now the same dust again.");
    // three sentences, one after the other. Whoever looks at the bare dust now sees dust, but they saw her in it. The last one comes slowly (in draw)
    const know = make("p.big", { data: { beat: "bet.anyway+1" } }, "And you know that she isn’t there.");
    this.looking = make("p.big", { style: { opacity: 0, transition: "none" } }, "And you’re still looking for her.");
    say("bet.anyway", ANYWAY, DIVE[0] + 0.1, "Exactly the dust from scene 2, on the same TV, with the same number", "You saw her.", know, this.looking);
    line(ANYWAY + 0.75, DIVE[0] + 0.1, know);
    beat("bet.through", DIVE[0] + 0.1, OUT[0] + 2.3, "We fly into the dust until the dots are as large as dice. They fall away one after the other, and behind them is the thick touch of white paint from scene 1");
    beat("bet.vermeer", OUT[0] + 2.3, OUT[0] + 4.3, "Back from the pearl to her ear and her face, the same flight as in scene 1", "p.fly-line", "And her?");
    say("bet.tronie", SAYS, SUM - 0.05, "The whole painting hangs on our wall", null, this.quote = make("p.fly-title.quote.shown", {}, "“It is not a portrait, but a ‘tronie’ – a painting of an imaginary figure.”"), make("p.label", {}, "That’s what the museum says about her."));
    // two sums, made like the one in scene 1
    const round = (kind, name) => {
      const c = make("canvas", { width: 260, height: 260 });
      this.rounds[kind] = c;
      const two = this.five && kind === "pearl" ? make("div.twice", {}, c, (this.only = make("canvas.once", { width: 260, height: 260 }))) : c; // without us the pearl is two touches of white again
      return (this.parts[kind] = make("div.fly-round." + kind, {}, two, make("span", {}, name)));
    };
    this.rounds = {}, this.parts = {};
    const who = (name) => (this.parts[name] = make("div.fly-round.you", {}, make("i", {}, name), make("span", {}, "\u00a0"))), sign = (t) => make("span.sign", {}, t);
    const heads = make("div.turns"), sums = [["paint", "paint", "you", "pearl", "a pearl"], ["dust", "dust", "him", "girl", "a girl"]].map(([a, one, name, b, two]) => make("div.fly-sum", {}, round(a, one), sign("+"), who(name), sign("="), round(b, two)));
    line(SUM, END, make("div.fly-end.paint.both", {}, heads, ...sums));
    for (const [id, from, to, text, see] of [["bet.touches", SUM, SUM + 1.2, "You saw a pearl.", "The whole painting on our wall. The three round pictures from scene 1 again: two touches of white and you, that makes a pearl"], ["bet.handful", SUM + 1.2, SUM + 2.4, "He saw a girl.", "Under it the same kind of sum: a handful of dust and him, that makes a girl"], ["bet.you", SUM + 2.4, END, "Neither was there.", "Vermeer’s girl, and both sums"]]) {
      const p = make("p.fly-title", {}, text);
      heads.append(p);
      beat(id, from, to, see, p);
    }
    line(SUM + 1.2, END, sums[1]);
  },

  // Vermeer's girl hangs on our wall again, and the TV is gone
  leaves: () => null,

  async load(world) {
    const { stage, image, man } = world, n = man.size, numbers = handful(man.bet.number, man.dots), [film, sees] = await Promise.all([image("flipbook/" + man.bet.film), image("flipbook/" + man.bet.sees)]);
    await Promise.all([stage.filmSlowly("bet", film, 50), stage.filmSlowly("bet sees", sees, 50)]);
    if (!stage.has("bet dust")) stage.dust("bet dust", numbers, n);
    wiping(stage);
    await bring(world);
    // the round pictures
    const [left, top, side] = FACE, small = make("canvas", { width: n, height: n }), q = small.getContext("2d"), dots = new ImageData(n, n);
    const round = (kind, soft) => {
      const g = this.rounds[kind].getContext("2d");
      (g.imageSmoothingEnabled = soft), (g.imageSmoothingQuality = "high"), g.drawImage(small, left * n, top * n, side * n, side * n, 0, 0, 260, 260);
    };
    for (let i = 0; i < n * n; i++) for (let k = 0; k < 4; k++) dots.data[i * 4 + k] = k < 3 ? 127.5 + 127.5 * numbers[i + k * n * n] : 255;
    q.putImageData(dots, 0, 0), round("dust", false);
    q.drawImage(film, 9 * n, 4 * n, n, n, 0, 0, n, n), round("girl", true);
    ear("pearl", this.rounds.paint), ear("with", this.rounds.pearl);
    if (this.five) ear("pearl", this.only);
    this.ready = true;
  },

  // what is left of the two sums while the voice takes one thing after the other away
  without(s) {
    for (const [part_, all] of Object.entries(FIVE)) this.parts[part_].style.opacity = all.reduce((left, [at, to]) => mix(left, to, ease(s, at, at + 0.03)), 1).toFixed(3);
    const name = this.parts.pearl.lastChild, u = part(s, ...NONE);
    this.only.style.opacity = ease(s, ...ONLY).toFixed(3);
    if (name.textContent !== (u < 0.5 ? "a pearl" : "no pearl")) name.textContent = u < 0.5 ? "a pearl" : "no pearl";
    name.style.opacity = Math.abs(2 * u - 1).toFixed(3);
  },

  // how often he has wiped, after the first eight
  wipes(s) {
    if (s < TWENTY[1]) return mix(8, 19.4, ease(s, TWENTY[0], TWENTY[1]));
    if (s < COMES[0]) return mix(19.4, 21, part(s, TWENTY[1], TWENTY[2]));
    if (s < AWAY[0]) return mix(21, 50, 1 - (1 - part(s, ...COMES)) ** 1.5);
    return 50 * (1 - glide(s, ...AWAY, 0.5, 1.6));
  },

  draw(s, world, { now = 0 } = {}) {
    const { stage, home, side, wide, high, tiny, man } = world, dust = { dust: "bet dust", wd: 1 }, last = world.last;
    stage.clear(13, 19, 18);
    this.looking.style.opacity = ease(s, ANYWAY + 1.9, ANYWAY + 2.7).toFixed(3);
    this.slip.style.opacity = 0;
    if (this.tried) this.tried.style.opacity = 0;
    if (this.five) this.without(s);
    if (!this.ready) return void world.tv([[1, last || dust]]);
    const steps = (u, n) => (calm() ? Math.round(u * n) / n : u);
    // ---- Vermeer's painting. We are very close to the thick touch, still behind the dust, and then we fly back to all of it
    if (s > FALL[0]) {
      const v = steps(glide(s, ...OUT, 1.5, 2.6), 3), hush = (from, to) => ease(s, from - 0.15, from + 0.2) - ease(s, to - 0.2, to + 0.15);
      // (in a film the TV stands in the middle until the last dot has fallen. The flight begins there and has to keep that point to the end, otherwise it leaps to the side on the way)
      const m = world.middle;
      if (world.words !== "all") world.middle = 1;
      const begin = world.home;
      world.middle = m;
      paint(stage, camera({ wide, high, tiny, home: begin }, { x: side.x, y: side.y, wide: slim(side.wide * 1.04), ...out(world, slim(side.wide * 1.04), v, 0.74) }));
      world.shade = [hush(OUT[0] + 2.3, OUT[0] + 4.3), tiny ? ease(s, SAYS - 0.1, SAYS + 0.3) : 0];
    }
    // ---- the TV: the dust, his hand on the glass, and in the end she
    if (s < FALL[1]) {
      const hand = hands(HANDS, s), f = s < TWENTY[0] ? hand.f : this.wipes(s), centre = steps(ease(s, ...CENTRE), 1), aside = steps(ease(s, ...ASIDE), 1), home_ = steps(ease(s, AWAY[0], AWAY[1] - 0.4), 1), dive = steps(ease(s, ...DIVE), 1);
      // home, in the middle, a little aside, home again, and into the dust
      const large = tiny ? home.wide * 1.08 : Math.min(high * 0.92, wide * 0.8) * (1 + 0.03 * part(s, CENTRE[1] - 0.4, ASIDE[0])), // very slowly a little closer
         beside = tiny ? large : home.wide * 1.1, huge = (man.size * Math.max(46, wide / 22)) / 0.878;
      const near = home.wide * (1 + 0.03 * part(s, ANYWAY + 0.5, DIVE[0])), w = s > AWAY[1] ? zoom(near, huge, dive) : mix(mix(mix(home.wide, large, centre), beside, aside), home.wide, home_), x = tiny ? home.x : mix(mix(mix(home.x, wide / 2, centre), home.x + (beside - home.wide) * 0.1, aside), home.x, home_), place = { x, y: tiny ? 62 + w / 2 : mix(home.y, high * 0.497, centre * (1 - home_)), wide: w };
      if (dive) place.y = home.y;
      stage.set({ ...place, ...(dive ? { ...dust, some: 1 - 0.9999 * ease(s, ...FALL) } : { film: "bet", ...wiped(man, f), dust: "bet dust" }) });
      wipe(stage, place, hand, "bet sees", man.size);
      // what stands under it
      const y = place.y + w / 2 + 9, alone = ease(s, COMES[0] + 0.3, COMES[1] - 0.5) - ease(s, AWAY[0] + 0.2, AWAY[0] + 0.8), k = hand.list.at(-1)?.k ?? Math.round(f),
        room = tiny ? 1 : ease(high - y, 34 * world.u, 50 * world.u); // while the TV is so large that these words would hang over the lower edge, they wait
      if (!dive) world.sign(place.x - w * 0.445, y, (1 - alone) * room, "dust no.", man.bet.number);
      else if (dive < 0.02) world.sign(place.x - w * 0.445, y, 1 - dive * 50, "dust no.", man.bet.number);
      world.sign(place.x + w * 0.439, y, (ease(s, ONE[0], ONE[0] + 0.2) - ease(s, AWAY[1] - 0.15, AWAY[1] + 0.15)) * (1 - alone) * room, "wipe", `${k} of 50`, "right");
      const honest = this.tried && world.spoken ? ease(s, ASIDE[0] + 0.7, ASIDE[0] + 1) * (1 - ease(s, EYES - 0.3, EYES - 0.05)) : 0;
      if (honest > 0) (this.tried.style.opacity = honest.toFixed(3)), (this.tried.style.transform = `translate(${(place.x - w / 2 - 30 * world.u).toFixed(2)}px, ${(place.y + w * 0.4).toFixed(2)}px) translate(-100%, -100%)`);
      // the slip with what he was told
      const falls = part(s, AWAY[0] + 0.1, AWAY[0] + 0.7);
      if (s > STICKS[0] && falls < 1) {
        const on = ease(s, ...STICKS), rests = place.y + w * (tiny ? 0.455 : 0.462), under = (lean) => high + (this.slip.offsetWidth / 2) * Math.sin(lean / 57.3) + this.slip.offsetHeight / 2 + 4; // so far down that no corner of it looks out any more, however large its letters are
        this.slip.style.opacity = calm() ? on * (1 - falls) : 1;
        const [at, lean] = calm() ? [rests, -2] : [mix(under(9), rests, on) + falls * falls * (under(15) - rests), mix(-9, -2, on) + 17 * falls * falls];
        this.slip.style.transform = `translate(${(place.x + w * (0.032 - 0.13 * (calm() ? 0 : 1 - on))).toFixed(2)}px, ${at.toFixed(2)}px) translate(-50%, -50%) rotate(${lean.toFixed(3)}deg)`;
      }
    }
    const both = cue(world.says, "bet.hid"), t = now / 1000; // "She's the one I hid from him": in a film his girl comes and stands beside her
    if (both && s > SAYS) {
      const u = ease(t, both[0] - 0.45, both[0] + 0.35) * (1 - ease(t, both[1] + 0.25, both[1] + 0.9)), w = side.wide * 0.98;
      this.quote.parentNode.style.opacity = (1 - ease(t, both[0] - 0.7, both[0] - 0.3)).toFixed(3);
      if (u > 0) stage.set({ x: mix(-w, (side.x - side.wide / 2) * 0.5, u), y: side.y, wide: w, film: "bet", ...wiped(man, 50) });
      return u > 0 && u < 1;
    }
  },
};
