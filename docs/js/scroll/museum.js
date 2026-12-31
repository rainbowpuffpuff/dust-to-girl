// Scene 4: she goes on a trip, and a girl out of a machine hangs in her place. What is known about that machine? Two answers
// come out from under the dust, and two stay dust. So we've built our own.

import { theirs } from "./theirs.js";
import { calm, make } from "../ui.js";
import { handful } from "../dust.js";
import { develop, flash } from "./flash.js";
import { ocean } from "./ocean.js";
import { theNail } from "./portraits.js";
import { unfold } from "./unfold.js";
import { clamp, ease, mix, part, smooth, zoom } from "./time.js";

const PAN = [0.1, 1.2], GO = [2.3, 3.3], BACK = [4.1, 5.9], FIVE = [6.5, 7.0], ANGRY = 7.75, EACH = 0.85, MANY = ANGRY + EACH, SHRUG = MANY + 2.3, POET = SHRUG + EACH, FLASH = POET + 0.84, IN = [POET + 2.85, POET + 4.55], TABLE = IN[1] + 1.2, ROW = 1.15, OWN = TABLE + 4 * ROW + 0.8, END = OWN + 2.6;
const COLS = 76, ROWS = 47, HOLE = [33, 18, 9, 10]; // the wall: see stage.js
const NARROW = [[44, 9], [31, 6], [46, 16], [29, 14], [38, 4]]; // on a phone, only the middle of the wall is in the picture
const LIT = [[52, 15], [24, 11], [19, 31], [47, 36], [60, 27]]; // five of the 3,482. The first one is the one we fly to
const ROWS4 = [
  ["What does it start with?", ["Dust. Its own handbook says so.", "“a field of visual noise, like television static”"]],
  ["And then?", ["It takes the dust away, bit by bit.", "“we use clip guided diffusion”, 2022"]],
  ["How is its head built?", null, "The company’s secret."],
  ["Which words made the girl?", null, "He hasn’t said, as far as we could find."],
];
const DOT = 4;
// One of the 3,482 isn't a girl. It hangs right beside the empty place, and for a moment it hangs on her nail: [where on the wall, there, and back again]
const GIRAFFE = { cell: [44, 25], in: [6.04, 6.17], back: [6.44, 6.58], size: [14, 12], lift: [0, 2.7] }; // size and lift: on a wide window, on a phone

// In a film that reports about it, the real picture comes out of the wall, large, with a plate that says whose it is: [there, and back again]
const GLOW = { in: [6.98, 7.2], back: [8.46, 8.59] };

export default {
  name: "The empty nail", long: END, alone: (s) => (s < FIVE[0] ? 1 : 0), // until we see the whole wall, and there it makes no difference
  scenes: [{ id: "museum", name: "The empty nail", at: 0 }],

  build(layer, { turns, line, beat }, { says, recording }) {
    const say = turns();
    say("museum.already", PAN[0] + 0.7, GO[0] + 0.15, "Along the dark wall, from the TV to Vermeer’s painting", "One already has.", "It looked into dust and saw a girl with a pearl. A museum hung her up. In this girl’s own room.");
    say("museum.trip", GO[0] + 0.15, BACK[0] + 0.1, "The painting is taken off the wall. What stays is a nail", "In 2023, Vermeer’s girl went on a trip.", "And in The Hague, there was an empty place on her wall.");
    say("museum.call", BACK[0] + 0.1, FIVE[0], "We step back, and around the empty place 3,482 frames appear. One of them is a giraffe with a pearl earring, and for a moment it hangs on her nail", "So her museum asked everybody for a girl of their own.", "3,482 of them came. We’d have sent the giraffe.");
    say("museum.five", FIVE[0], ANGRY, "Five of the frames stay bright", "Five were hung in her room.", "And one of the five was made with an AI, by an artist from Berlin.");
    // the argument, in their own words. Who said it: in the sources
    say("museum.angry", ANGRY, ANGRY + EACH, "The wall gets dark, the one frame glows. The words of an angry artist", make("span.shown", {}, "“It’s an insult to the legacy of Vermeer.”"), make("p.big.shown", {}, "An artist, 2023. “Coming from a museum, it’s a real slap in the face.”"));
    beat("museum.millions", MANY, SHRUG, "We step back from the dark wall and look up along it. The lights go on, and there are frames until the horizon, an ocean of them. Under every one hangs an empty name plate");
    // the words wait until there is dark sky behind them
    const no = make("div", { data: { beat: "museum.millions" } }, make("p.fly-title", {}, make("span.shown", {}, "“No.”")), make("p.big.shown", {}, "The head of the company behind that AI, asked if they had the artists’ consent."), make("p.label", {}, "“There isn’t really a way to get a hundred million images and know where they’re coming from.” 2022"));
    layer.append(make("div.beside.sky.turning", {}, no));
    line(MANY + 0.86, SHRUG - 0.02, no);
    const told = !recording || says.has("museum.shrug") ? ".shown" : ""; // in a film these words only stand there when somebody says them, otherwise they fly past too fast to read
    say("museum.shrug", SHRUG, POET, "A little nearer. The answer of the museum", make(`span${told}`, {}, "“It’s such a difficult question. What is art, and what is not art?”"), make(`p.big${told}`, {}, "The museum."));
    say("museum.camera", POET, FLASH + 0.12, "The wall is dark. The words of a poet about another machine, and then one single flash", make("span.shown", {}, "“… art’s most mortal enemy.”"), make("p.big.shown", {}, "A poet, 1859. He meant the camera."));
    say("museum.poet", FLASH + 0.12, IN[0] - 0.12, "White paper in red light, and on it a photograph develops, the dark places first: that poet. The light goes on. He looks straight at us, and he isn’t happy", "A few years later, he sat for one.", "He doesn’t look happy about it.", make("p.label", {}, "Charles Baudelaire, by Etienne Carjat, around 1863. The Metropolitan Museum of Art, New York."));
    say("museum.one", IN[0] + 0.45, TABLE - 0.35, "We fly into that one frame. There is only dust in it, because the picture isn’t ours to show", "So how does a machine paint a girl?", "We’ve looked up everything that is known.", make("p.label.read", {}, "“A Girl With Glowing Earrings”, Julian van Dieken, 2023, made with Midjourney and Photoshop."));
    // the four questions
    this.rows = ROWS4.map(([question, answer, secret]) => {
      const canvas = make("canvas", { "aria-hidden": "true" }), still = secret && make("div.shut", {}, make("span", {}, make("b", {}, "Still dust. "), secret));
      return { canvas, still, secret, el: make("div", {}, make("p.q", {}, question), make("div.a", {}, answer && make("p", {}, answer[0], make("small", {}, answer[1])), canvas, still)) };
    });
    line(TABLE - 0.3, OWN, make("div.beside", {}, make("div.known", {}, ...this.rows.map((r) => r.el))));
    [["start", "What does it start with? The dust comes off: dust"], ["then", "And then? The dust comes off: it wipes, and something hangs there, very blurred"], ["head", "How is its head built? The picture opens like a door, and behind it is a safe. It’s locked"], ["words", "Which words made the girl? The paper with the words crumbles into dust"]].forEach(([id, see], i) => beat("museum." + id, TABLE + i * ROW, TABLE + (i + 1) * ROW, see));
    say("museum.own", OWN, END, "A light goes on behind the golden frame. It opens once more, and this time nothing is locked: there stands our old TV, with the dust from the beginning", "Two answers stay dust.", "So we’ve built one ourselves. A small one, and you may take him apart.");
  },

  leaves: () => ({ dust: "bet dust", wd: 1 }),

  async load({ stage, sheet, image, man, says }) {
    if (says?.has("museum.real") && !theirs.real) {
      await sheet("glowing", "film/glowing.webp"), (theirs.real = "glowing");
      await Promise.all(["600 58px Literata", "italic 46px Literata", "34px Literata"].map((f) => document.fonts.load(f)));
      const c = make("canvas", { width: 1000, height: 200 }), g = c.getContext("2d");
      (g.fillStyle = "#efe9da"), g.fillRect(0, 0, 1000, 200), (g.fillStyle = "#1d2321"), (g.textAlign = "center"), (g.textBaseline = "middle");
      (g.font = "600 58px Literata, Georgia, serif"), g.fillText("Julian van Dieken", 500, 58), (g.font = "italic 46px Literata, Georgia, serif"), g.fillText("A Girl With Glowing Earrings", 500, 112), (g.font = "34px Literata, Georgia, serif"), g.fillText("2023, made with Midjourney and Photoshop", 500, 162);
      stage.sheet("plate", c);
    }
    const [giraffe] = await Promise.all([image("flipbook/giraffe.webp"), sheet("whole", "vermeer/whole.webp"), sheet("poet", "vermeer/poet.webp"), sheet("girls", "flipbook/girls.webp")]);
    if (!stage.has("small giraffe")) {
      const c = make("canvas", { width: 260, height: 320 });
      c.getContext("2d").drawImage(giraffe, 512, 0, 416, 512, 0, 0, 260, 320), stage.sheet("small giraffe", c);
    }
    if (!stage.has("bet dust")) stage.dust("bet dust", handful(man.bet.number, man.dots), man.size);
    await unfold.load({ image, man });
    theNail(stage);
  },

  draw(s, world, { now }) {
    const { stage, home, wide, high, tiny } = world;
    const lit = tiny ? NARROW : LIT;
    stage.clear(13, 19, 18);
    const tall = home.wide * 1.04, her = tall * (1350 / 1599); // the painting, as large as the TV
    // ---- along the wall: the TV leaves to the left, she comes in from the right
    const pan = ease(s, ...PAN), way = wide * 0.5 + home.wide * 0.6 + (wide - home.x) * 0.6, x = home.x + (1 - pan) * way;
    if (pan < 1 && world.last) world.tv([[1, world.last]], { ...home, x: home.x - pan * (home.x + home.wide) });
    // ---- the wall: one cell of it is as large as this
    const back = ease(s, ...BACK), into = ease(s, ...IN), start = tall / HOLE[3], far = (tiny ? high / ROWS : Math.max(wide / COLS, high / ROWS)) * 1.0, close = tall / 0.85;
    const near = far * (1 + 0.45 * part(s, FIVE[1], IN[0])); // while they argue, we come a little nearer
    const cell = into > 0 ? zoom(near, close, into) : back < 1 ? zoom(start, far, back) : near;
    const hole = [HOLE[0] + HOLE[2] / 2, HOLE[1] + HOLE[3] / 2], one = [lit[0][0] + 0.5, lit[0][1] + 0.5], middle = [COLS / 2, ROWS / 2];
    // which place of the wall do we look at, and where on the screen does it stand?
    const screen = [wide / 2, high / 2], stand = [home.x, home.y];
    let look, at;
    if (into > 0) {
      const from = [0, 1].map((i) => screen[i] + (one[i] - middle[i]) * near);
      (look = one), (at = [0, 1].map((i) => mix(from[i], stand[i], into)));
    } else {
      const to = [0, 1].map((i) => screen[i] + (hole[i] - middle[i]) * (back < 1 ? far : near));
      (look = hole), (at = [0, 1].map((i) => mix(i ? stand[1] : x, to[i], back)));
    }
    const X = (c) => at[0] + (c - look[0]) * cell, Y = (r) => at[1] + (r - look[1]) * cell;
    const gone = ease(s, ...GO), own = ease(s, OWN - 0.1, OWN + 1);
    if (back > 0 && own < 1) {
      const poet = ease(s, FLASH, FLASH + 0.01) * (1 - ease(s, IN[0] - 0.3, IN[0] + 0.2));
      const dim = ease(s, ...FIVE), alone = ease(s, IN[1] - 0.75, IN[1] - 0.05);
      stage.wall({ x: X(0), y: Y(0), w: COLS * cell, h: ROWS * cell, open: 4 + 48 * part(s, BACK[0] + 0.15, BACK[1] + 0.2) ** 1.4, dim, alone, five: into > 0.6 ? lit.map(() => lit[0]) : lit, strength: theirs.on(s - TABLE) ? 0 : (1 - own) * (1 - 0.86 * poet) });
      if (theirs.on(s - TABLE) && s < OWN - 0.1) theirs.draw(stage, { x: X(one[0]), y: Y(one[1]), size: cell, id: lit[0], tiny }, s - TABLE);
      if (theirs.real && !theirs.on(s - TABLE)) theirs.show(stage, { x: X(one[0]), y: Y(one[1]), size: cell, id: lit[0], strength: dim * (1 - 0.86 * poet) });
      const shine = dim * (1 - ease(into, 0.1, 0.7)), r = cell * 2.6;
      const only = smooth(part(s, ANGRY - 0.3, ANGRY + 0.4));
      for (const [i, [c, row]] of lit.entries()) stage.put("light", X(c + 0.5) - r, Y(row + 0.5) - r, 2 * r, 2 * r, { strength: (i ? 0.42 - 0.34 * only : 0.42 + 0.25 * only) * shine * (1 - 0.9 * poet), tint: [1, 0.82, 0.42] });
    }
    // ---- the wall has no end. We step back from it, look up along it, and fly low over the frames. Then the lights go off again
    const many = part(s, MANY - 0.12, SHRUG + 0.12);
    if (many > 0 && many < 1) {
      const y = s - MANY, step = ease(y, -0.12, 1.0), tilt = ease(y, 0.05, 1.0) * 1.37, low = ease(y, 0.55, 2.25), out = part(y, 1.66, 2.32), on = ease(y, -0.05, 1.3) * (out < 0.26 ? mix(1, 0.42, out / 0.26) : mix(0.42, 0.09, part(out, 0.26, 1))), there = ease(y, -0.12, 0.2) * (1 - ease(y, 2.28, 2.42)); // the lamps go out again from the horizon to us
      const size = zoom(zoom(cell, high * 0.052, step), high * (tiny ? 0.5 : 0.98), low);
      ocean.draw(stage, { u: look[0] + (wide / 2 - at[0]) / cell, v: 40 + smooth(part(y, 0.2, 2.6)) * 7.4, cell: size, tilt, on, strength: there, now: now / 1000, x: wide / 2, y: high * mix(0.5, tiny ? 0.62 : 0.555, tilt / 1.37) });
    }
    if (back > 0 && s < MANY && into <= 0) this.guest(s, world, X, Y, cell, hole, lit[0]);
    if (theirs.real && s > GLOW.in[0] && s < GLOW.back[1]) { // the real one, large
      const go = ease(s, ...GLOW.in) * (1 - ease(s, ...GLOW.back)), k = zoom(cell, (high * 0.79) / 0.85, go), gx = mix(X(one[0]), home.x, go), gy = mix(Y(one[1]), high * 0.445, go), w = k * 0.6;
      stage.veil([13, 19, 18], 0.8 * go);
      stage.put("light", gx - k, gy - k, 2 * k, 2 * k, { strength: 0.4 * go, tint: [1, 0.82, 0.42] });
      theirs.show(stage, { x: gx, y: gy, size: k, id: lit[0] });
      stage.put("plate", gx - w / 2, gy + k * 0.425 + high * 0.022, w, w * 0.2, { strength: part(go, 0.8, 1) });
    }
    // ---- the poet in front of the camera
    const shot = part(s, FLASH, FLASH + 0.008) * (1 - ease(s, IN[0] - 0.35, IN[0] + 0.1));
    // ---- her empty place: a little lighter than the wall, and a nail
    const here = 1 - ease(s, MANY - 0.12, MANY + 0.1) * (1 - ease(s, SHRUG - 0.05, SHRUG + 0.15));
    if (gone > 0 && into < 1 && shot < 1 && here > 0) {
      const w = her * (cell / start), h = tall * (cell / start), cx = X(hole[0]), cy = Y(hole[1]);
      stage.put("white", cx - w / 2, cy - h / 2, w, h, { strength: 0.045 * Math.min(1, gone * 3) * (1 - shot) * here, soft: 0.02 });
      const n = Math.max(9, home.wide * 0.05 * Math.sqrt(cell / start));
      stage.put("nail", cx - n / 2, cy - h / 2 + h * 0.09 - n / 2, n, n, { strength: Math.min(1, gone * 3) * (1 - shot) * here });
    }
    if (gone < 1) {
      const up = smooth(part(s, GO[0], GO[0] + 0.3)), off = smooth(part(s, GO[0] + 0.2, GO[1])), fit = 1;
      stage.put("whole", x - her / 2 + off * (wide - x + her), home.y - tall / 2 - up * tall * 0.03, her * fit, tall * fit, { lean: 0.035 * off });
    }
    if (shot > 0) {
      const t = home.wide * (1.06 + 0.05 * part(s, FLASH, IN[0])), w = t * 0.8, glow = home.wide * 1.9, bath = part(s, FLASH + 0.2, FLASH + 1.15), red = ease(s, FLASH + 0.02, FLASH + 0.26) * (1 - ease(s, FLASH + 1.0, FLASH + 1.35));
      stage.put("light", home.x - glow / 2, home.y - glow / 2, glow, glow, { strength: mix(0.2, 0.34, red) * shot, tint: [1, mix(0.86, 0.13, red), mix(0.7, 0.06, red)] });
      if (bath < 1 || red > 0) develop(stage, home.x - w / 2, home.y - t / 2, w, t, { bath, red, strength: shot });
      else stage.put("poet", home.x - w / 2, home.y - t / 2, w, t, { strength: shot });
    }
    const white = flash(s, FLASH);
    if (white > 0.003) stage.veil([255, 252, 244], white);
    // ---- a light goes on behind the golden frame, it opens once more, and there stands our TV
    if (own > 0) {
      const { strength, near } = theirs.ours(s - OWN);
      const aside = unfold.home(s - OWN), tv = { x: mix(home.x, world.spoken ? wide * 0.083 : home.x, aside), y: mix(home.y, world.spoken ? high * 0.5 : home.y, aside), wide: mix(home.wide * near, world.spoken ? wide * 0.135 : home.wide * 0.4, aside) };
      world.tv([[1, { dust: "bet dust", wd: 1, strength }]], tv);
      unfold.draw(world, s - OWN, tv); // he has no secrets: his whole head slides out, and back in again
      theirs.leave(stage, { x: X(one[0]), y: Y(one[1]), size: cell, id: lit[0] }, s - OWN);
    }
    // ---- the four answers
    if (s > TABLE - 0.4 && s < OWN + 0.2) this.rows.forEach((r, i) => this.wipe(r, s - TABLE - i * ROW));
    const words = ease(s, BACK[0] + 0.4, BACK[1]) - ease(s, IN[0] + 0.6, IN[1]);
    const over = ease(s, MANY - 0.1, MANY + 0.3) * (1 - ease(s, SHRUG - 0.3, SHRUG + 0.1));
    world.shade = [0, words * (1 - 0.9 * over) * (1 - Math.min(1, white * 1.6))];
    return many > 0 && many < 1 && !calm();
  },

  // the giraffe in its golden frame: small in the crowd, and for one sentence on her nail
  guest(s, { stage, tiny }, X, Y, cell, hole, gold) {
    const { cell: [c, r], in: in_, back, size, lift } = GIRAFFE, go = ease(s, ...in_) * (1 - ease(s, ...back)), k = zoom(cell, cell * size[+tiny], go), up = (Math.sin(Math.PI * go) * 2.5 + lift[+tiny] * go) * cell;
    const x = mix(X(c + 0.5), X(hole[0]), go), y = mix(Y(r + 0.5), Y(hole[1]), go) - up, dim = 0.86 * ease(s, ...FIVE) * (1 - go), strength = part(s, BACK[0] + 0.5, BACK[0] + 0.9) * (1 - dim), glow = k * 1.1;
    if (go > 0) stage.put("light", x - glow, y - glow, 2 * glow, 2 * glow, { strength: 0.55 * go, tint: [1, 0.82, 0.42] });
    stage.wall({ x: x - (gold[0] + 0.5) * k, y: y - (gold[1] + 0.5) * k, w: COLS * k, h: ROWS * k, alone: 1, five: [gold, gold, gold, gold, gold], strength });
    stage.put("small giraffe", x - 0.303 * k, y - 0.373 * k, 0.606 * k, 0.746 * k, { strength });
  },

  // the dust on one answer. y: screens since its turn came
  wipe(r, y) {
    const { canvas, still, secret } = r, w = Math.ceil(canvas.clientWidth / DOT), h = Math.ceil(canvas.clientHeight / DOT);
    if (!w) return;
    if (canvas.width !== w || canvas.height !== h || !r.dots) {
      (canvas.width = w), (canvas.height = h), (r.dots = canvas.getContext("2d").createImageData(w, h));
      for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) r.dots.data[i * 4 + k] = 104 + 62 * Math.sqrt(-2 * Math.log(1 - dice(i, k))) * Math.cos(6.283 * dice(i, k + 9));
      r.was = null;
    }
    // a hand goes over it once from left to right. On the secrets, the dust closes again behind it
    const hand = clamp(y / 0.62) * 1.5 - 0.1, shut = secret ? smooth(part(y, 0.12, 0.85)) * 1.7 - 0.1 : -1, key = hand + "|" + shut;
    if (still) still.style.opacity = ease(y, 0.75, 0.95); // before the next line: the words are only there a little after the dust has closed
    if (key === r.was) return;
    r.was = key;
    const { data } = r.dots;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const p = i / w, d = dice(j * w + i, 5), off = clamp((hand - p - d * 0.35) / 0.06), on = clamp((shut - p - d * 0.35) / 0.06);
      data[(j * w + i) * 4 + 3] = 255 * Math.max(1 - off, on);
    }
    canvas.getContext("2d").putImageData(r.dots, 0, 0);
  },
};
const dice = (i, k) => {
  let h = Math.imul(i + 1, 374761393) ^ Math.imul(k + 7, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (((h ^ (h >>> 16)) >>> 0) % 999983) / 999983;
};
