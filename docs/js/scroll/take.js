// What to take home (scene 15, after "Only you know who you’d miss"). Three pictures of this film once more, and one thing to keep from each: the wall
// of portraits (people made them), the girl in the dust (he finds what he is asked for), the pearl (two touches of paint, and nobody stole it). Then the
// question for the next film: what if there is somebody in there? In the end the lamp shines on the empty nail again.
// All places are counted from nail.take, and they fit the words of film D in the voice that speaks it (30 Dec). The voice of the film says what stands here in short.

import { make, calm } from "../ui.js";
import { handful } from "../dust.js";
import { ease, mix, part, smooth, wiped, zoom } from "./time.js";
import { glide } from "./flight.js";
import { portraits } from "./portraits.js";
import { bring, camera, paint, slim } from "./vermeer.js";
import { you } from "./you.js";

const HANG = [0.55, 1.45], STEP = [1.4, 3.35], DIM = [4.5, 5.0]; // the portraits come around the nail, one step back, and the wall gets dark
const SHOWS = [4.6, 4.95], ASKED = [4.7, 5.1], FINDS = [4.95, 5.7], FALLS = [6.2, 6.7], DUST = [6.35, 7.0]; // the TV, the slip with the wish, the girl. The slip falls off, and she is gone
const AGAIN = [7.2, 7.8], LEAVES = [8.28, 8.55], PEARL = [8.43, 8.78], TOUCH = [9.45, 9.85], NONE = 10.9; // she looks at us, then the pearl, and the two touches lift off
const THERE = [10.75, 11.15], WHO = [11.15, 11.8], EARLY = 11.88, LATE = 12.8, TWO = 13.7; // the TV again, and somebody in it
const LANDS = [14.66, 15.3], ANT = [15.6, 15.85], BOTH = 15.9, RULE = 16.5; // "in America", "in China", and then the ant
const PERSON = 17.93, CHATGPT = 18.55, GOES = [19.0, 19.3], LAMP = [19.2, 19.55]; // what an AI gave a person and ChatGPT, and the TV goes off
export const TAKES = 19.8;
const DARK = [13, 19, 18];
let bare = null, touches = null;

// the ant: 128 dots wide, like everything on his TV
function ant() {
  const c = make("canvas", { width: 1280, height: 128 }), g = c.getContext("2d"), back = g.createRadialGradient(58, 48, 8, 64, 64, 92);
  back.addColorStop(0, "#d9b77c"), back.addColorStop(0.55, "#a97b45"), back.addColorStop(1, "#4b3320"), (g.fillStyle = back), g.fillRect(0, 0, 128, 128);
  (g.fillStyle = "rgb(40 22 10 / .35)"), g.beginPath(), g.ellipse(66, 92, 46, 7, 0, 0, 7), g.fill();
  (g.lineCap = g.lineJoin = "round"), (g.strokeStyle = "#2a130b");
  const leg = (w, ...p) => (g.lineWidth = w), limb = (w, [x, y], ...rest) => (leg(w), g.beginPath(), g.moveTo(x, y), rest.forEach(([a, b]) => g.lineTo(a, b)), g.stroke());
  limb(3, [58, 68], [47, 52], [36, 88], [31, 91]), limb(3, [63, 69], [61, 50], [59, 88], [55, 91]), limb(3, [68, 68], [80, 53], [87, 88], [92, 91]);
  limb(2.2, [60, 66], [51, 57], [44, 84]), limb(2.2, [66, 66], [70, 56], [73, 84]), limb(2.2, [70, 65], [88, 58], [99, 84]);
  limb(2, [34, 56], [24, 42], [12, 47]), limb(2, [38, 54], [32, 37], [20, 32]);
  const ball = (x, y, a, b, lean, light, dark) => {
    const f = g.createRadialGradient(x - a * 0.3, y - b * 0.5, 1, x, y, a * 1.1);
    f.addColorStop(0, light), f.addColorStop(1, dark), (g.fillStyle = f), g.beginPath(), g.ellipse(x, y, a, b, lean, 0, 7), g.fill();
  };
  ball(96, 60, 21, 15, 0.12, "#a5512c", "#2b110a"), ball(74, 65, 5, 5, 0, "#8f4425", "#33150c"), ball(61, 63, 13, 9, -0.1, "#a5512c", "#35160d"), ball(37, 62, 13, 11.5, 0.2, "#b65c33", "#35160d");
  ball(32, 58, 2.8, 3.4, 0, "#4a3a30", "#080403"), (g.fillStyle = "#fff2d8"), g.beginPath(), g.arc(31, 57, 0.9, 0, 7), g.fill();
  return c;
}

export const take = {
  long: TAKES,
  words({ say, beat, line, layer, at, man }) {
    const t = (x) => at + x;
    layer.append((this.slip = make("div.wish", { "aria-hidden": "true" }, man.bet.words.join(", "))));
    say("nail.take", t(0), t(HANG[1] - 0.5), "The empty place and the nail in warm light. Nothing else", "What to take home:");
    say("nail.work", t(HANG[1] - 0.5), t(4.5), "Portraits come onto the wall, all around the nail. One step back, until all of them together are Vermeer’s girl. Only her pearl is missing", "None of this is magic.", `One computer, one night, and ${(man.alike?.school ?? 87604).toLocaleString("en")} pictures that people made. Whoever uses a machine like this uses their work.`);
    say("nail.truth", t(4.5), t(7.25), "Dust on the old TV, a slip with a wish on it, and the girl comes. The slip falls off, and there’s only dust", "He finds whatever you ask for.", "Even in dust. So if you want the truth, don’t tell a machine first what you’d like to hear.");
    beat("nail.pearl", t(7.25), t(9.35), "The girl looks at us once more. Then the pearl, as large as at the beginning");
    line(t(PEARL[0] - 0.05), t(9.45), "p.fly-line", "When it feels like somebody’s in there: remember the pearl.");
    beat("nail.off", t(9.35), t(NONE), "The two touches of paint lift off, first one, then the other. There’s no pearl");
    say("nail.two", t(NONE), t(TWO), "The old TV. Behind the dust somebody is sitting, only an outline, and they breathe", "But what if there is somebody?", "Believe it too early, and a machine can talk you into anything. Believe it too late, and we’ve been hurting somebody.");
    say("nail.much", t(TWO), t(RULE), "Dust on the TV, and on both sides a number, one from America and one from China. Then an ant, and the same number twice", "How conscious is an AI?", "Depends on where you ask. About an ant, both countries agree.", make("p.label.page-only", {}, "820 people in China and the USA, 2026: Ladak, Corvino, Moss, Saad, Sebo, Wilks and Caviola, a preprint. 0 to 100."));
    say("nail.rule", t(RULE), t(TAKES - 0.15), "The outline of whoever is looking, and two numbers. Then the TV goes off, and the lamp shines on the empty nail", "What does an AI say?", "It made its own rule: a person got 99 points, ChatGPT 16. That’s the next film.", make("p.label.page-only", {}, "Our own small test, December 2026: one AI wrote ten rules, and each rule was used once. These are the averages, 1 to 100."));
  },

  async load(world) {
    const { stage, image, man } = world;
    await portraits.load(world, [0, 1, 2, 3]);
    if (!stage.has("bet dust")) stage.dust("bet dust", handful(man.bet.number, man.dots), man.size);
    if (!stage.has("bet")) await stage.filmSlowly("bet", await image("flipbook/" + man.bet.film), 50);
    if (!stage.has("ant")) stage.film("ant", ant(), 1);
    const pieces = await bring(world);
    (bare = pieces.bare), (touches = pieces.pearl);
    await you.load(world);
    this.ready = true;
  },

  // here: the room that nail.js has just drawn (where the nail is, and the empty place). t: screens since nail.take. Gives back whether something moves by itself
  draw(t, world, here, now) {
    this.slip.style.opacity = 0;
    if (!this.ready || t < HANG[0] || t > TAKES) return false;
    const { stage, home, wide, high, tiny, man, u: U } = world, tv = home.wide * 0.878, calmly = (v, n) => (calm() ? Math.round(v * n) / n : v);
    // ---- the portraits, and one step back
    if (t < DIM[1]) {
      const [across, down] = portraits.size, gap = portraits.gap, some = part(t, ...HANG), back = calmly(glide(t, ...STEP, 1.2, 2), 3), cell0 = here.place[2] * 0.98;
      const far = tiny ? (high * 0.505) / down : Math.max(wide / across, high / down), left = tiny ? wide / 2 - 0.47 * across * far : 0, top = tiny ? 0 : (high - down * far) / 2;
      const cell = zoom(cell0, far, back), way = (cell - far) / (cell0 - far), from = [here.nail[0], here.nail[1] + cell0 * 0.31], to = [left + (gap[0] + 0.5) * far, top + (gap[1] + 0.5) * far], [x, y] = [0, 1].map((i) => mix(to[i], from[i], way));
      const own = ease(t, HANG[1] - 0.45, HANG[1]); // our clay wall behind the nail turns into the wall of his school
      if (some >= 1) stage.clear(...DARK);
      else if (own > 0) stage.put("white", x - cell / 2, y - cell / 2, cell, cell, { tint: DARK.map((v) => v / 255), strength: own });
      portraits.draw(stage, cell, x, y, { some: Math.min(some, 1), nail: own });
      world.shade = tiny ? [ease(t, HANG[0], HANG[0] + 0.4) * (1 - ease(t, ...DIM)), 0] : [0, ease(t, HANG[0], HANG[1]) * (1 - ease(t, ...DIM))];
      stage.veil(DARK, ease(t, ...DIM));
    } else if (t < LAMP[1]) stage.veil(DARK, 1 - ease(t, ...LAMP));
    // ---- the TV
    const dust = { dust: "bet dust", wd: 1 }, y = home.y + home.wide / 2 + 9;
    if (t > SHOWS[0] && t < LEAVES[1]) {
      const f = t < DUST[0] ? 50 * ease(t, ...FINDS) : t < AGAIN[0] ? 50 * (1 - ease(t, ...DUST)) : 50 * ease(t, ...AGAIN), here_ = ease(t, ...SHOWS) * (1 - ease(t, ...LEAVES));
      stage.set({ ...home, film: "bet", ...wiped(man, calmly(f, 5)), dust: "bet dust", strength: here_ });
      const falls = part(t, ...FALLS);
      if (t > ASKED[0] && falls < 1) {
        const on = ease(t, ...ASKED), w = home.wide, rests = home.y + w * (tiny ? 0.455 : 0.462), under = (lean) => high + (this.slip.offsetWidth / 2) * Math.sin(lean / 57.3) + this.slip.offsetHeight / 2 + 4;
        const [down, lean] = calm() ? [rests, -2] : [mix(under(9), rests, on) + falls * falls * (under(15) - rests), mix(-9, -2, on) + 17 * falls * falls];
        this.slip.style.opacity = calm() ? on * (1 - falls) : 1;
        this.slip.style.transform = `translate(${(home.x + w * 0.032).toFixed(2)}px, ${down.toFixed(2)}px) translate(-50%, -50%) rotate(${lean.toFixed(3)}deg)`;
      }
    }
    // ---- the pearl, as large as in the first scene. And off with it
    if (t > PEARL[0] && t < THERE[0]) {
      const from = Math.min(slim(high * (tiny ? 0.6 : 0.88)), wide * 0.9), view = camera(world, { x: wide / 2, y: high / 2 - (tiny ? high * 0.12 : 0), wide: from, close: calmly(mix(0.95, 1, part(t, PEARL[0], THERE[0])), 1) });
      paint(stage, view);
      const [bx, by, bw, bh] = view.place(bare), off = (a) => ease(t, a, a + 0.6), gone = (a) => 1 - ease(t, a + 0.35, a + 0.65);
      if (t > TOUCH[0]) stage.dabs({ x: bx, y: by, w: bw, h: bh, part: [(bare.left - touches.left) / touches.width, (bare.top - touches.top) / touches.height, bare.width / touches.width, bare.height / touches.height], one: [off(TOUCH[0]), -0.34 * off(TOUCH[0]), 1, gone(TOUCH[0])], two: [off(TOUCH[1]), 0.36 * off(TOUCH[1]), 1, gone(TOUCH[1])], grey: 0 });
      stage.veil(DARK, Math.max(1 - ease(t, ...PEARL), ease(t, THERE[0] - 0.3, THERE[0])));
      world.shade = [ease(t, PEARL[0], PEARL[1]) * (1 - ease(t, 9.3, 9.5)), 0];
    }
    // ---- what if there is somebody in there? The dust gets thinner, and an outline is behind it
    if (t > THERE[0] && t < GOES[1] + 0.3) {
      const on = ease(t, ...THERE), who = ease(t, ...WHO) * (1 - ease(t, TWO - 0.15, TWO + 0.15)), me = ease(t, RULE + 0.1, RULE + 0.6), any = Math.max(who, me), off = part(t, ...GOES);
      if (off <= 0) {
        const clear = ease(t, ...ANT) * (1 - ease(t, RULE - 0.1, RULE + 0.25)), some = { dust: "bet dust", wd: mix(1, 0.3, any), wa: 0 };
        world.tv([[1, { ...some, strength: on }], [clear, { film: "ant", a: 0, wa: 1 }]]);
        you.draw(stage, home.x, home.y, tv, any * 1.7, now);
      } else this.off(stage, home, tv, off, me, now);
    }
    // ---- two numbers, left and right of it
    const off = home.wide * (world.spoken ? 0.5 : 0.49) + (world.spoken ? 34 * U : 0), high_ = world.spoken ? home.y - 50 * U : y;
    const short = ([name, value]) => (tiny ? [name.replace(/^(AI|Ant), in America$/, "USA").replace(/^(AI|Ant), in /, ""), value.replace(" of 100", "")] : [name, value]);
    const pair = (from, to, a, b, first, second, size = "") => {
      const gone = 1 - ease(t, to - 0.15, to), [x1, x2] = tiny ? [home.x - home.wide * 0.42, home.x + home.wide * 0.42] : [home.x - off, home.x + off];
      world.sign(x1, high_, ease(t, first, first + 0.2) * gone, ...short(a), tiny || !world.spoken ? "tally" : "tally aside right" + size), world.sign(x2, high_, ease(t, second, second + 0.2) * gone, ...short(b), tiny || !world.spoken ? "tally right" : "tally aside" + size);
    };
    if (world.spoken) pair(TWO, TWO - 0.1, ["Too early", "We get fooled"], ["Too late", "We hurt somebody"], EARLY, LATE, " slimmer"); // long words: a little smaller, so that they keep away from the edge
    pair(TWO, ANT[0] + 0.1, ["AI, in America", "14 of 100"], ["AI, in China", "29 of 100"], LANDS[0], LANDS[1]);
    pair(ANT[0], RULE - 0.05, ["Ant, in America", "44 of 100"], ["Ant, in China", "44 of 100"], BOTH, BOTH + 0.15);
    pair(RULE, GOES[0] + 0.1, ["A person", "99 of 100"], ["ChatGPT", "16 of 100"], PERSON, CHATGPT);
    // where the numbers come from
    if (world.spoken) {
      world.sign(home.x, y, ease(t, LANDS[0] - 0.4, LANDS[0] - 0.1) * (1 - ease(t, RULE - 0.2, RULE - 0.05)), "820 people in China and the USA, 2026", "", "quiet middle");
      world.sign(home.x, y, ease(t, PERSON - 0.2, PERSON) * (1 - ease(t, GOES[0], GOES[0] + 0.1)), "Our own test: ten rules, the average", "", "quiet middle");
    }
    return !calm() && t > WHO[0] && t < GOES[1] && !(t > TWO + 0.15 && t < RULE + 0.1); // they breathe
  },

  // like in "A number and five lines": the picture falls together into a line, the line into a dot
  off(stage, { x, y, wide }, tv, u, there, now) {
    const flat = part(u, 0, 0.35), short = part(u, 0.35, 0.7), high = mix(1, 0.006, 1 - (1 - flat) ** 3), long = mix(1, 0.012, 1 - (1 - short) ** 2.4), after = 1 - part(u, 0.8, 1), r = tv * 0.017;
    stage.set({ x, y, wide, film: "nothing", wa: 1, strength: 1 - ease(u, 0.75, 1) });
    if (flat < 0.35) you.draw(stage, x, y, tv, 1.7 * there * (1 - flat / 0.35), now);
    stage.put("white", x - (tv * long) / 2, y - Math.max(1.2, (tv * high) / 2), tv * long, Math.max(2.4, tv * high), { strength: (flat < 1 ? 0.25 + 0.65 * flat ** 2 : 1) * smooth(part(u, 0, 0.06)) * (1 - part(u, 0.62, 0.74)), soft: 0.02 });
    const dot = part(u, 0.5, 0.7) * after;
    for (const k of [5, 1.9, 1.25, 1]) stage.put("light", x - r * k, y - r * k, 2 * r * k, 2 * r * k, { strength: dot * (k === 5 ? 0.4 : 1), tint: [0.99, 0.976, 0.933] });
  },
};
