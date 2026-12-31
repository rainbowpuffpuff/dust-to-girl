// Scene 6: how he learns. One lesson: a portrait, dust, his guess, and red wherever he is wrong. Then the mistake walks back
// through his whole head, down to one single screw, and it turns a tiny bit. From there we go back until we see all of them:
// 31,667,340. One of them does nothing. Take many of them out, and she turns green. None of them can paint, all of them can.

import { make } from "../ui.js";
import { handful } from "../dust.js";
import { clamp, ease, mix, part, smooth, zoom } from "./time.js";
import { talk } from "./talk.js";
import { screwwall } from "./screwwall.js";
import { heap } from "./heap.js";

const DUST = [0.95, 1.6], GUESS = [1.7, 2.05], CLEAN = [2.6, 2.95], OVER = [2.95, 3.4], RED = [3.45, 4.0]; // the lesson
const CLOSER = [4.4, 5.05], WAVE = [5.7, 6.75], DIVE = [6.65, 8.65], TURN = [8.85, 9.3], AWAY = [9.6, 11.9]; // his head. First the map stands there for a moment (somebody says what screws are), then the light runs
const PICK = [12.35, 12.8], ROUND = [12.95, 14.15], BACK = [14.35, 14.7], OUT = [14.7, 17.9], HOME = [18.1, 19.1], END = 19.5; // the screws
const MOST = 0.475; // how many we take out. A tenth, a quarter, green, and then that
const SHARES = [[0, 0], [0.26, 0.097], [0.5, 0.103], [0.57, 0.135], [0.63, 0.243], [0.785, 0.254], [0.91, 0.35], [1, MOST]]; // where the scroll waits, in step with the voice: "a tenth of them: he doesn't notice" (there you really see nothing), "a quarter: still a girl" (battered, but there), "then she fades", "and then ... dust"
const along = (list, u) => {
  const i = Math.max(0, list.findLastIndex((p) => p[0] <= u)), a = list[i], b = list[i + 1] || a;
  return b === a ? a[1] : mix(a[1], b[1], (u - a[0]) / (b[0] - a[0]));
};
// dark = right, bright = wrong
const HEAT = [[12, 22, 22], [104, 36, 30], [214, 60, 34], [246, 170, 74], [255, 250, 236]];
const LESSON = 5e-4; // the most that one lesson can change a screw: "lr" in train.py
const FULL = 0.965, TURNED = 0.16; // the map fills this much of the glass. And how far we turn the screw in the picture (in fact it is far less)

export default {
  name: "How he learns", long: END, keeps: [0, 1],
  scenes: [{ id: "lesson", name: "One lesson", at: 0 }, { id: "screws", name: "Almost 32 million screws", at: AWAY[0] - 0.1 }],

  build(layer, pen, { man }) {
    // 60 degrees are the usual size of the numbers in this screw’s piece (screwsheets.py), so we know how far one lesson turns it
    const far = (LESSON / man.map.one.usual) * 60, degrees = far > 0.4 && far <= 0.5 ? "half a degree" : `${far.toFixed(far < 1 ? 2 : 1)} degrees`;
    const all = man.numbers.toLocaleString("en"), high = talk(pen, layer, "beside high"), say = talk(pen, layer);
    high("lesson.1", 0.05, CLEAN[0], "A portrait on the TV, dust falls on it. On the small TV: his guess, soft and blurred", [0.05, "One lesson goes like this.", [0.62, "A portrait. We throw dust on it."]], [GUESS[0] - 0.1, "And he guesses.", "It’s a bit of a mush."]);
    high("lesson.3", CLEAN[0], CLOSER[0], "His guess slides over the real portrait. Red comes up wherever the two are different", [CLEAN[0], "Now we hold it against the real one."], [RED[0], "Red is where he’s wrong."]);
    say("lesson.4", CLOSER[0], AWAY[0] - 0.1, "The mistake shrinks into the way out of his head, and a red light walks backwards through all his screws. We fly down to one of them, and it turns a tiny bit",
      [CLOSER[0], "And now the best line of code I know.", [WAVE[0] - 0.1, make("p.best-line", {}, "wrong.backward()")], [WAVE[0] + 0.1, "It walks back through his whole head …"]],
      [DIVE[0] + 0.1, null], [DIVE[0] + 0.95, null, "It asks every single screw:", make("p.fly-title", {}, "How much of this mistake was you?")],
      [TURN[0] - 0.15, "And the screw turns. A tiny bit.", make("p.label.read", {}, `In fact it’s ${degrees} at most. Here it’s drawn larger`, make("span.more", {}, ", so that you can see it"), ".")]);
    this.count = make("p.all-screws", {}, "1");
    say("screws.all", AWAY[0] - 0.1, PICK[0], "We go back and back, and the counter runs: all the screws of his head, and in the end they are inside the old TV", [AWAY[0] - 0.1, "These are all his screws.", this.count]);
    high("screws.one", PICK[0], BACK[0] + 0.1, "One screw has come out of the TV. It turns right round, and on the TV nothing changes", [PICK[0], "And this is one of them."], [ROUND[0], "Turn it, and nothing happens.", "It has no idea what an ear is."]);
    const [ten, more, quarter, green, that] = [0.094, 0.108, 0.236, 0.27, 0.385].map((v) => OUT[0] + (OUT[1] - OUT[0]) * SHARES.reduce((at, p, i) => (i && p[1] >= v && SHARES[i - 1][1] < v ? mix(SHARES[i - 1][0], p[0], (v - SHARES[i - 1][1]) / (p[1] - SHARES[i - 1][1])) : at), 0));
    const turns = !(man.screws.green < 14); // measured while painting: does she turn green before she falls apart?
    high("screws.out", BACK[0] + 0.1, HOME[0], `Screws fall out of the TV, the smallest first. She stays, she ${turns ? "turns green, and then she is a monster" : "fades, and then she is dust"}`, [BACK[0] + 0.1, "So let’s take some out.", "The smallest ones first."], [ten, "A tenth of them.", "He doesn’t notice."], [more, "And some more."], [quarter, "A quarter.", "Still a girl."], [green, turns ? "Now she’s green." : "Now she fades."], [that, turns ? "And then … that." : "And then … dust."]);
    high("screws.end", HOME[0], END, "All the screws fly back into the TV, and the girl is back", [HOME[0], [make("span.shown", {}, "None of them can paint. "), [HOME[1] - 0.25, make("span.shown", {}, "All of them together can.")]]]);
    // how many are out, under the words
    this.gone = make("b");
    pen.line(OUT[0] + 0.03, HOME[1] - 0.25, make("p.taken-out", {}, this.gone, " screws taken out"));
    this.all = all;
  },

  // the girl with the pearl earrings, painted with all his screws
  leaves: () => ({ film: "screws out", a: 0, wa: 1 }),

  async load(world) {
    const { stage, image, man } = world, { face, dust, film } = man.lesson, [real, guess, out, turned] = await Promise.all([image("school/examples/" + face), image("flipbook/" + film), image("flipbook/" + man.screws.film), image("flipbook/" + man.map.one.film)]);
    stage.film("lesson", real, 1), stage.film("lesson guess", guess, 1), stage.dust("lesson dust", handful(dust, man.dots), man.size);
    stage.film("screws out", out, man.screws.shares.length), stage.film("one turned", turned, man.map.one.turns.length);
    // the mistake, dot by dot: how far is his guess away from the real one? Behind it a shadow of the portrait
    const n = man.size, read = (img) => {
      const g = Object.assign(document.createElement("canvas"), { width: n, height: n }).getContext("2d", { willReadFrequently: true });
      g.drawImage(img, 0, 0, n, n);
      return g.getImageData(0, 0, n, n);
    };
    const a = read(real), b = read(guess), red = new ImageData(n, n), sheet = Object.assign(document.createElement("canvas"), { width: n, height: n });
    for (let i = 0; i < n * n; i++) {
      let far = 0, light = 0;
      for (let k = 0; k < 3; k++) (far += ((a.data[i * 4 + k] - b.data[i * 4 + k]) / 127.5) ** 2 / 3), (light += a.data[i * 4 + k] / 3);
      const f = Math.min(0.9999, Math.sqrt(far) / 0.62) * (HEAT.length - 1), h = Math.floor(f);
      for (let k = 0; k < 3; k++) red.data[i * 4 + k] = HEAT[h][k] + (HEAT[h + 1][k] - HEAT[h][k]) * (f - h) + light * 0.13;
      red.data[i * 4 + 3] = 255;
    }
    sheet.getContext("2d").putImageData(red, 0, 0);
    stage.film("lesson red", sheet, 1);
    await screwwall.load(world);
    heap.pile(world, world.home);
  },

  // the TV while we look into his head: a bit closer, and next to the words
  near({ wide, high, left, home, tiny, u }) {
    if (tiny) return home;
    const w = Math.min(high * 0.94, wide - left - 474 * u);
    return { x: Math.min(wide - w / 2 - 12 * u, home.x + 40 * u), y: high * 0.5, wide: w };
  },

  draw(s, world) {
    const { stage, home, second, man, tiny } = world, { one, across, down } = man.map, N = man.ab.length - 1;
    stage.clear(13, 19, 18);
    if (s < CLOSER[1]) this.lesson(s, world, N);
    if (s >= CLOSER[0] && s < PICK[1]) this.head(s, world, one, across, down);
    if (s < PICK[0]) return;

    // ---- one screw in the hand. It has come out of the TV, turns right round, and goes back in
    const taken = ease(s, ...PICK), back = ease(s, ...BACK), held = taken * (1 - back), round = part(s, ...ROUND), turns = one.turns.length - 1, p = round * turns, page = Math.min(turns - 1, Math.floor(p));
    const share = s < OUT[0] ? 0 : s < HOME[0] ? along(SHARES, part(s, ...OUT)) : MOST, gone = part(s, ...HOME), left = s < HOME[0] ? share : MOST * (1 - ease(s, HOME[0] + 0.15, HOME[1] - 0.05));
    if (share > 0) heap.draw(world, home, share, gone);
    const f = clamp(left / man.screws.shares.at(-1)) * (man.screws.shares.length - 1), i = Math.min(man.screws.shares.length - 2, Math.floor(f));
    if (s >= PICK[1]) world.tv([[1, s < BACK[1] ? { film: "one turned", a: page, b: page + 1, wa: 1 - p + page, wb: p - page } : { film: "screws out", a: i, b: i + 1, wa: i + 1 - f, wb: f - i }]]);
    if (held > 0) {
      const c = (home.wide * 0.878 * FULL) / across, x = home.x + (one.x - across / 2) * c, y = home.y + (one.y - down / 2) * c, u = held, w = zoom(3, second.wide * 1.02, u);
      screwwall.solo(world, mix(x, second.x, smooth(u)), mix(y, second.y - second.wide * 0.02, smooth(u)) - Math.sin(u * Math.PI) * home.wide * 0.05, w, { turn: round * 2 * Math.PI, lift: 0.5 + 0.5 * u, strength: Math.min(1, held * 4) });
      world.sign(second.x, second.y + second.wide * 0.44, ease(s, PICK[1] - 0.1, PICK[1] + 0.1) * (1 - back), "screw no.", one.number, "quiet middle");
    }
    this.gone.textContent = Math.round(left * man.screws.all).toLocaleString("en");
  },

  lesson(s, world, N) {
    const { man, home, second, stage } = world, { step } = man.lesson, near = this.near(world), closer = ease(s, ...CLOSER);
    const k = mix(N, step, part(s, ...DUST)), i = Math.min(N - 1, Math.floor(k)), ab = s < CLEAN[0] ? mix(man.ab[i], man.ab[i + 1], k - i) : 1, wash = ease(s, ...CLEAN);
    const mine = Math.min(1, mix(man.ab[step], 1, wash)), u = s < CLEAN[0] ? ab : mine;
    const there = smooth(part(s, 0.05, 0.6)), over = ease(s, ...OVER), red = part(s, ...RED);
    const bye = 1 - ease(s, 0, 0.32); // the small TV and the number from the scene before leave softly
    if (bye > 0 && stage.has("old man")) {
      stage.set({ ...second, film: "old man", wa: 1, strength: bye }); // once, like the scene before: there is only one light around it
      world.sign(second.x, second.y + second.wide / 2 + 9, bye, "This is who it was", "", "quiet middle");
    }
    if (closer <= 0) {
      const plain = { film: "lesson", wa: Math.sqrt(u), dust: "lesson dust", wd: Math.sqrt(1 - u) };
      if (over < 1) world.tv([[1, world.last], [there, plain]]);
      else {
        // his guess lies on top of the real one, half and half. Then the mistake comes up, dot by dot
        stage.set({ ...home, ...plain, light: stage.light(plain).map((v, k) => mix(v, stage.light({ film: "lesson red", wa: 1 })[k], red)) });
        stage.set({ ...home, film: "lesson guess", wa: 1, some: 0.9999, strength: 0.5 * (1 - red) });
        if (red > 0) stage.set({ ...home, film: "lesson red", wa: 1, some: Math.min(0.9999, red) });
      }
      world.number = [`${Math.round((1 - u) * 1000) / 10} %`.replace(".0", ""), Math.max(bye, ease(s, DUST[0] - 0.1, DUST[0] + 0.15) * (1 - ease(s, CLEAN[1] - 0.1, CLEAN[1]))), "dust"];
      // the small TV with his guess. It flies over and lies down on the real one
      const small = ease(s, ...GUESS);
      if (small > 0 && over < 1) {
        const at = smooth(over), place = { x: mix(second.x, home.x, at), y: mix(second.y, home.y, at) - Math.sin(at * Math.PI) * home.wide * 0.06, wide: mix(second.wide, home.wide, at) };
        if (over > 0) stage.set({ ...second, film: "lesson guess", wa: 1, strength: 1 - ease(over, 0, 0.35) });
        stage.set({ ...place, film: "lesson guess", wa: 1, strength: small * (over > 0 ? mix(1, 0.5, over) : 1), some: over > 0 ? 0.9999 : 1 });
        world.sign(second.x, second.y + second.wide / 2 + 9 * world.u, small * (1 - ease(over, 0, 0.3)), "His guess", "", "quiet middle");
      }
    }
  },

  // ---- into the TV: the map of all his screws, down to one of them and back
  head(s, world, one, across, down) {
    const { stage, home, wide, high, tiny } = world, near = this.near(world), closer = ease(s, ...CLOSER), away = ease(s, ...AWAY), dive = s < AWAY[0] ? ease(s, ...DIVE) : 1 - away;
    const fit = (tv) => (tv.wide * 0.878 * FULL) / across, first = s < AWAY[0] ? { x: mix(home.x, near.x, closer), y: mix(home.y, near.y, closer), wide: mix(home.wide, near.wide, closer) } : home;
    const c0 = fit(first), c1 = home.wide * 0.58, cell = zoom(c0, c1, dive) * (1 + 0.03 * dive * part(s, DIVE[1] - 0.4, AWAY[0])), way = clamp((cell - c0) / (c1 - c0));
    const p0 = [first.x + (one.x + 0.5 - across / 2) * c0, first.y + (one.y + 0.5 - down / 2) * c0], x = mix(p0[0], home.x, way), y = mix(p0[1], home.y, way);
    const tv = { x: x - (one.x + 0.5 - across / 2) * cell, y: y - (one.y + 0.5 - down / 2) * cell, wide: (cell / fit({ wide: 1 })) };
    const deep = tv.wide * 0.42, inside = tv.x - deep < 0 && tv.x + deep > wide && tv.y - deep < 0 && tv.y + deep > high;
    // the light in the room: red from the mistake, then the cool light of the screws, then the girl's
    const girl = part(s, ...PICK), from = stage.light({ film: "lesson red", wa: 1 }), to = stage.light({ film: "one turned", wa: 1 });
    if (!inside) stage.set({ ...tv, light: [0.24, 0.3, 0.29].map((v, k) => mix(mix(from[k], v, closer), to[k], girl)) });
    // the mistake is a small red picture now. It hangs at the way out of his head, and that's where the light starts to walk
    const wave = mix(-0.12, 1.5, part(s, ...WAVE)), hot = ease(s, WAVE[0] - 0.3, WAVE[0] + 0.05) * (1 - ease(s, DIVE[0] + 0.1, DIVE[0] + 1.3)), gone = 1 - ease(s, DIVE[0], DIVE[0] + 0.5);
    // when only one piece fills the window, its left edge would stand right behind the words. There it fades softly into the dark
    const soft = tiny ? 0 : smooth(part(Math.log(cell), Math.log(0.12), Math.log(0.45)));
    const turned = TURNED * ease(s, ...TURN), marks = ease(s, TURN[0] - 0.2, TURN[0]) * (1 - ease(s, AWAY[0], AWAY[0] + 0.25));
    screwwall.draw(world, cell, x, y, { glass: inside ? null : tv, wave, hot, turn: turned, tiny: turned * 0.9, ghost: [marks, marks * part(s, TURN[0], TURN[0] + 0.05)], lamp: 0.55 * ease(s, DIVE[1] - 0.5, DIVE[1]) * (1 - ease(s, AWAY[0], AWAY[0] + 0.5)), soft });
    const shrink = ease(s, CLOSER[0], CLOSER[1]);
    if (s < DIVE[0] + 0.5) {
      const w = mix(first.wide, tv.wide * 0.085, shrink), at = [tv.x + (across * 0.448) * cell, tv.y - down * 0.575 * cell];
      stage.set({ x: mix(first.x, at[0], shrink), y: mix(first.y, at[1], shrink), wide: w, film: "lesson red", wa: 1, some: 0.9999, strength: gone });
    }
    // the glass becomes the TV again, with the girl on it
    if (girl > 0) stage.set({ ...home, film: "one turned", wa: 1, some: Math.min(0.9999, girl) });
    world.shade = [0, inside || s > AWAY[0] || s > DIVE[0] ? ease(s, DIVE[0] + 0.2, DIVE[0] + 0.7) * (1 - ease(s, AWAY[1] - 0.45, AWAY[1] - 0.1)) : 0];
    if (s >= AWAY[0] - 0.1) this.count.textContent = screwwall.count(world, cell, x, y, 0, 0, wide, high).toLocaleString("en");
  },
};
