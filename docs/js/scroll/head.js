// Scene 9: what did he just do there? We go in and look. Down the stairs of his head, where the picture gets smaller and he gets
// smarter, to eight by eight spots that talk to each other. And up again, with the notes he left himself on the way down.

import { make } from "../ui.js";
import { handful } from "../dust.js";
import { ease, mix, part, smooth, wiped, zoom } from "./time.js";
import { talk } from "./talk.js";
import { rooms } from "./rooms.js";
import game from "./game.js";

const BACK = [0.35, 1.5], DIVE = [1.55, 3.1], ONE = [4.55, 5.4], TWO = [5.7, 6.5], THREE = [7.0, 7.75]; // in, and down the stairs
const LOOK = [3.72, 3.99, 4.2, 4.46]; // "no idea it's a face": back until we see her, "with your nose on the painting": in again
const NEAR = [8.75, 9.5], EYES = [9.5, 10.25], ALL = [10.45, 11.5], HEAD = [11.95, 12.75], FAR = [13.55, 15.0]; // at the bottom
const UP = [15.05, 15.95, 16.9], EACH = 1.0, OUT = [18.1, 19.1], REST = [19.0, 19.7]; // up again, and out of the TV
const STEAL = [20.1, 20.85], KNIT = [20.9, 21.5], GIVE = [22.75, 23.35], AGAIN = [23.35, 23.9], END = 24.4; // one note

// The stairs. One step = one picture. Everything is measured in spots, and a spot has the same size everywhere
const SIZE = [64, 32, 16, 8, 16, 32, 64], GROUND = [64, 96, 112, 120, 112, 96, 64], GAP = 3, LEFT = SIZE.map((_, i) => SIZE.slice(0, i).reduce((a, n) => a + n + GAP, 0)), WIDE = LEFT[6] + 64, HIGH = 120;
const DOWN = [1, 3, 5], NOTES = [1, 3, 5], RISE = [8, 10, 12, 14]; // which room of the painter stands on which step
const STOLEN = 1; // the note from the second step

export default {
  name: "Inside his head", long: END,
  scenes: [{ id: "head", name: "Inside his head", at: 0 }, { id: "eyes", name: "Eight by eight spots", at: NEAR[0] }, { id: "notes", name: "His notes", at: FAR[0] }],

  build(layer, pen, { man }) {
    const { dust } = game.rounds.at(-1), who = (this.who = man.inside.who.find((w) => w.dust === dust)), { from, to, strong } = who.talks["8"];
    const tell = talk(pen, layer), thin = talk(pen, layer, "beside narrow"), over = talk(pen, layer, "beside valley"), high = talk(pen, layer, "beside high");
    const trips = man.ab.length - 1 - man.inside.step; // how often he still goes down and up after we have looked in
    tell("head.in", 0, DIVE[0] + 0.4, "The face that nobody was. The film runs back to the middle of the painting, and we fly into the TV",
      [0, "What did he just do there?", [0.85, "Let’s go in and look."]]);
    tell("head.top", DIVE[1] - 0.35, ONE[0] + 0.1, "So close that we only see coloured squares: the first room in his head, 64 by 64 spots",
      [DIVE[1] - 0.35, "The top step.", "So close that he has no idea it’s a face.", [LOOK[2] - 0.08, "That’s you with your nose on the painting."]]);
    tell("head.down", ONE[0] + 0.1, THREE[0], "The picture gets smaller, from step to step: 64, 32, 16 spots",
      [ONE[0] + 0.1, ["One step back.", [TWO[0] - 0.1, " And another."]], [TWO[0] + 0.3, "The picture gets smaller, and he gets smarter."]]);
    tell("head.bottom", THREE[0], NEAR[0] + 0.1, "At the bottom of the stairs: a tiny picture with eight by eight spots",
      [THREE[0] + 0.2, "At the bottom, the whole girl is eight by eight spots.", [THREE[1] + 0.3, "An emoji has more."]]);
    thin("eyes.talk", NEAR[0] + 0.1, HEAD[0] - 0.05, "A thread of light from one eye to the other, then threads between all 64 spots",
      [NEAR[0] + 0.25, "But the spots talk to each other.", [EYES[0], [from % 8 > to % 8 ? "Left eye to right eye:" : "Right eye to left eye:", make("br"), "are you there?"]], strong > 0.5 && [EYES[1] + 0.05, make("p.big.shown", {}, `That’s real. This spot is all ears: ${Math.round(strong * 100)}\u00a0% of its attention goes to the other eye.`)]]);
    thin("eyes.head", HEAD[0] - 0.05, FAR[0] + 0.15, "Whom do eyes, nose and mouth listen to? A head lights up, everything else goes dark",
      [HEAD[0] - 0.05, "Two eyes? Then that’s a head.", [HEAD[0] + 0.6, "Now he knows what he’s looking for. Just like you with the giraffe."]]);
    over("head.up", FAR[0] + 0.15, OUT[0] + 0.5, "The whole staircase of his head: down on the left, up on the right. On every step a slip of paper flies across",
      [FAR[1] - 0.6, "So back up again.", [FAR[1] - 0.1, "On every step lies a note he left himself on the way down: where every dot was."]], [OUT[0] + 0.1, null]);
    high("head.sweater", OUT[1] - 0.2, END, "We pull one of his notes out of the TV, and the girl turns into a sweater. The note goes back in, and she is back",
      [OUT[1] - 0.1, "That’s how he found her.", `${trips} more trips down and up, and she’s done.`], [STEAL[0] - 0.1, ["We stole one of the notes.", [KNIT[1] - 0.15, " She turned into a sweater."]]], [GIVE[0] - 0.05, "Here’s your note back. Sorry!"]);
  },

  // the same girl as before
  leaves: ({ man }) => ({ film: "round 3", a: man.ab.length - 2, wa: 1 }),

  async load(world) {
    const { stage, image, man } = world, { who } = this;
    await rooms.load(world, who);
    if (!stage.has("round 3")) { // somebody has jumped right in here
      const { film, dust } = game.rounds.at(-1);
      stage.film("round 3", await image("flipbook/" + film), man.ab.length - 1);
      stage.dust("dust 3", handful(dust, man.dots), man.size);
    }
    stage.film("his guess", await image("flipbook/" + who.answer), 1);
    if (who.sweater) stage.film("sweater", await image("flipbook/" + who.sweater), 5);
    this.there = true;
  },

  draw(s, world, { now }) {
    const { stage, home, second, man, wide, high, tiny, u: large } = world, glass = home.wide * 0.878, z0 = glass / 64, last = man.ab.length - 1, look = man.inside.step; // look: after so many wipes we look in
    stage.clear(13, 19, 18);
    const girl = { film: "round 3", dust: "dust 3" };
    if (!this.there) return world.tv([[1, world.last]]), true;

    // ---- the camera: which place of the stairs stands where the TV is, and how large one spot is there
    const { eyes } = this.who, middle = [0.5, 0.5], face = [(eyes[0][0] + eyes[1][0]) / 2, (eyes[0][1] + eyes[1][1]) / 2 + 0.02], S = glass * (tiny ? 0.098 : 0.094);
    const stand = (i, p, z, at = home) => ({ x: at.x - (LEFT[i] + p[0] * SIZE[i]) * z, y: at.y - (GROUND[i] - SIZE[i] + p[1] * SIZE[i]) * z, z });
    const half = [mix(face[0], 0.5, 0.6), mix(face[1], 0.5, 0.6)], ways = [face, half, middle, middle], S2 = Math.min(S, Math.min(high - 84 * large, (wide - home.x) * 1.93) / 16.8);
    const zAll = tiny ? (wide - 22) / WIDE : Math.min((wide - 76 * large) / WIDE, (high - 130 * large) / HIGH), near = tiny ? (wide * 0.94) / 8 : Math.min(high * 0.83, (wide - home.x) * 1.86) / 8;
    const whole = { x: (wide - WIDE * zAll) / 2, y: tiny ? home.y - HIGH * zAll * 0.52 : (high - HIGH * zAll) * 0.47, z: zAll };
    let cam = stand(0, middle, z0), focus = home;
    for (const [[from, to], next] of [[DIVE, stand(0, face, S * 1.62)], [ONE, stand(1, half, S)], [TWO, stand(2, middle, tiny ? S : S2)], [THREE, stand(3, middle, S)], [NEAR, stand(3, middle, near)], [FAR, whole], [OUT, stand(6, middle, z0)]]) {
      const e = ease(s, from, to);
      if (e > 0) cam = travel(cam, next, e);
    }
    // standing still is never quite still
    const creep = 1 + 0.05 * [[DIVE[1], ONE], [ONE[1], TWO], [TWO[1], THREE], [THREE[1], NEAR], [NEAR[1], FAR]].reduce((a, [from, [to, end]]) => a + part(s, from, to) - ease(s, to, end), 0);
    cam = { x: focus.x + (cam.x - focus.x) * creep, y: focus.y + (cam.y - focus.y) * creep, z: cam.z * creep };
    // how close are we? Back, until the whole picture is there, and in again. A thin frame stays where we have just been
    const back = ease(s, LOOK[0], LOOK[1]) - ease(s, LOOK[2], LOOK[3]), closeUp = cam.z;
    if (back > 0) cam.z = zoom(cam.z, Math.min(high * (tiny ? 0.5 : 0.86), wide * 0.94) / 64, back);
    const place = (i) => [cam.x + LEFT[i] * cam.z, cam.y + (GROUND[i] - SIZE[i]) * cam.z, SIZE[i] * cam.z];

    // ---- the words
    const hush = (from, to, soft = 0.3) => ease(s, from - soft, from) - ease(s, to, to + soft), dark = hush(DIVE[0] + 0.5, NEAR[0] + 0.3, 0.6);
    world.shade = tiny ? [hush(DIVE[0] + 0.55, FAR[0] + 0.5, 0.35), 0] : [0, dark * (1 - 0.4 * ease(s, ...THREE))];
    const many = (n) => `${n} × ${n}`;

    // ---- before and after: the TV
    const inside = ease(s, DIVE[0] + 0.55, DIVE[0] + 1.2), outside = ease(s, OUT[0] + 0.45, OUT[1] - 0.05);
    if (inside < 1) {
      const f = mix(last, look, ease(s, ...BACK)), [x, y, w] = place(0);
      world.tv([[1, { ...girl, ...wiped(man, f) }]], { x: x + w / 2, y: y + w / 2, wide: w / 0.878 });
      world.sign(home.x - home.wide * 0.445, home.y + home.wide * 0.5 + 9 * large, ease(s, BACK[0] + 0.1, BACK[0] + 0.4) * (1 - ease(s, DIVE[0], DIVE[0] + 0.3)), "wipe", `${Math.round(f)} of ${last}`);
      if (inside <= 0) return false;
    }

    // ---- the stairs themselves
    const built = ease(s, ONE[0], ONE[1]) * (1 - outside);
    if (built > 0) SIZE.forEach((n, i) => {
      const [x, , w] = place(i), y = cam.y + GROUND[i] * cam.z, l = i ? x - (GAP * cam.z) / 2 : -2, all = (i < 6 ? x + w + (GAP * cam.z) / 2 : wide + 2) - l;
      if (y > high || l > wide || all <= 0 || l + all < 0) return;
      stage.put("white", l, y, all, high - y + 2, { strength: built, tint: [0.072, 0.103, 0.099] });
      stage.put("white", l, y, all, Math.max(1.2, cam.z * 0.25), { strength: 0.8 * built, tint: [0.21, 0.28, 0.27] });
    });

    // ---- down: what he has already seen stays on its step, and a smaller copy goes on
    const steps = [ONE, TWO, THREE].map((w) => ease(s, ...w)), at = steps.filter((e) => e >= 1).length, e = steps[at] ?? 0;
    const leaves = (i) => mix(1, 0.42, steps[i]) * (1 - outside), overview = ease(s, FAR[0] + 0.2, FAR[1]);
    for (let i = 0; i <= Math.min(at, 2); i++) {
      if (i === at && e <= 0) break;
      const [x, y, w] = place(i), light = mix(leaves(i), 0.8, overview) * (1 - outside);
      rooms.shine(world, x, y, w, DOWN[i], 0.32 * light * smooth(part(steps[i], 0, 0.3)));
      rooms.draw(world, x, y, w, DOWN[i], DOWN[i], { light, strength: 1 - outside });
    }
    const spread = ease(s, FAR[0] - 0.05, FAR[0] + 0.45), talks = ease(s, ...HEAD) * (1 - spread);
    if (at < 3) {
      const p = [0, 1].map((k) => mix(mix(ways[at][k], ways[at + 1][k], e), 0.5, back)), w = (SIZE[at] * 0.5 ** e) * cam.z, mid = world.spoken ? mix(home.x, wide / 2, back) : home.x, x = mid - p[0] * w, y = mix(home.y, high / 2, world.spoken ? back : 0) - p[1] * w; // in the film nobody needs the room for words
      if (at > 0 || e > 0) rooms.shine(world, x, y, w, DOWN[at], 0.4 * (at > 0 ? 1 : smooth(part(e, 0, 0.3)))); // its light comes softly on the first step, and stays
      // room 0 on the way in. After that always the second room of a step, that's the one he takes his notes in
      const first = at === 0 ? part(s, DIVE[1] + 0.2, ONE[0]) : 1;
      if (e <= 0) rooms.draw(world, x, y, w, at === 0 ? 0 : DOWN[at], DOWN[at], { turn: first, some: at === 0 ? inside : 1, sweep: at === 0 ? mix(-0.2, 1.3, part(s, DIVE[1] - 0.3, ONE[0] + 0.2)) : -9 });
      else rooms.draw(world, x, y, w, DOWN[at], [3, 5, 6][at], { turn: part(e, 0.35, 0.98) });
      if (back > 0.02 && at === 0) {
        const f = cam.z / closeUp, l = x + (face[0] * SIZE[0] - home.x / closeUp) * cam.z, o = y + (face[1] * SIZE[0] - home.y / closeUp) * cam.z, line = 3 * large, ink = { strength: smooth(back * 1.6), tint: [1, 0.86, 0.36] };
        for (const box of [[l, o, wide * f, line], [l, o + high * f - line, wide * f, line], [l, o, line, high * f], [l + wide * f - line, o, line, high * f]]) stage.put("white", ...box, ink);
      }
      world.sign(mid, tiny ? home.y + home.wide * 0.5 - 34 : Math.min(y + w + 10 * large, high - 44 * large), hush(DIVE[1] - 0.2, THREE[0] + 0.3, 0.25), "spots", many(e > 0.6 ? SIZE[at + 1] : SIZE[at]), "middle plate");
    } else {
      // ---- the bottom
      const [x, y, w] = place(3), light = mix(1, 0.85, overview) * (1 - outside);
      rooms.shine(world, x, y, w, 6, 0.4 * light);
      if (talks > 0) rooms.draw(world, x, y, w, 6, 9, { turn: part(talks, 0, 0.7), look: talks, light });
      else rooms.draw(world, x, y, w, 6, 6, { light, strength: 1 - outside });
      const threads = (1 - ease(s, HEAD[0], HEAD[0] + 0.5)), eyes_ = ease(s, ...EYES), all = part(s, ...ALL);
      if (eyes_ > 0 && threads > 0) rooms.web(world, x, y, w, eyes_, all, now / 1000, threads);
      world.sign(x + w / 2, y + w + cam.z * 0.25 + 9 * large, hush(THREE[1] - 0.1, tiny ? NEAR[0] : HEAD[0], 0.3), "spots", many(8), "middle");
    }

    // ---- up again. A copy of the picture goes up one step and gets twice as large, then the note comes flying from the other side
    if (s > FAR[0]) {
      const slip = tiny ? 0.5 : 0.34;
      for (let k = 0; k < 3; k++) {
        const i = 4 + k, from = UP[k], go = ease(s, from, from + 0.42), fly = ease(s, from + 0.3, from + 0.72), fits = part(s, from + 0.66, from + EACH);
        if (go > 0) {
          const [x0, y0, w0] = place(i - 1), [x1, y1, w1] = place(i), w = zoom(w0, w1, go), way = (w - w0) / (w1 - w0), x = mix(x0, x1, way), y = mix(y0, y1, way);
          const strength = k === 2 ? 1 - ease(s, OUT[1] - 0.45, OUT[1] - 0.05) : 1 - outside, light = (k < 2 ? mix(1, 0.8, ease(s, UP[k + 1], UP[k + 1] + 0.5)) : 1);
          rooms.shine(world, x, y, w, RISE[k + 1], 0.42 * strength * smooth(part(go, 0, 0.3)));
          rooms.draw(world, x, y, w, RISE[k], RISE[k + 1], { turn: fits, wave: 0.75, from: [0, 1], light: light, strength });
        }
      }
      for (let k = 2; k >= 0; k--) {
        const from = UP[2 - k], fly = ease(s, from + 0.3, from + 0.72), [x0, y0, w] = place(k), [x1, y1] = place(6 - k), n = w * slip;
        const there = (1 - ease(s, from + 0.7, from + 0.95)) * ease(s, FAR[0], FAR[0] + 0.4);
        rooms.note(world, mix(x0 + w * 0.93, x1 + w * 0.07, fly), mix(y0, y1, fly) + w * 0.97 - n / 2 + Math.sin(fly * Math.PI) * w * 0.05, n, NOTES[k], { lean: mix(0.09, -0.05, fly) + 0.1 * Math.sin(fly * Math.PI), strength: there });
      }
      // how many spots, under every step
      if (!tiny) [0, 1, 2, 3].forEach((i) => {
        const [x, y, w] = place(i);
        world.sign(x + w / 2, y + w + 10 * large, overview * (1 - ease(s, OUT[0] - 0.1, OUT[0] + 0.2)), "", String(SIZE[i]), "quiet middle");
      });
    }

    // ---- and out: the picture on the top step is the one on the TV
    if (outside > 0) {
      const done = ease(s, ...REST), note = this.who.sweater && s > STEAL[0] ? ease(s, ...STEAL) - ease(s, ...GIVE) : 0, knit = ease(s, ...KNIT) - ease(s, ...AGAIN), [x, y, w] = place(6), tv = { x: x + w / 2, y: y + w / 2, wide: w / 0.878 };
      if (outside < 1) stage.set({ ...tv, film: "his guess", wa: 1, strength: outside });
      else {
        const f = mix(look, last, done), a = Math.max(0, Math.min(last - 1, Math.floor(f) - 1));
        if (note > 0) rooms.note(world, mix(home.x - home.wide * 0.3, second.x, note), mix(home.y + home.wide * 0.2, second.y, note), second.wide * 0.72, NOTES[STOLEN], { lean: mix(0.05, -0.07, note), high: 0.05 });
        world.tv([[1, { film: "his guess", wa: 1 }], [done > 0 ? Math.min(1, done * 4) : 0, { film: "round 3", a, b: a + 1, wa: 1 - (f % 1), wb: f % 1 }], [knit, { film: "sweater", a: STOLEN + 1, wa: 1 }]]);
        world.sign(second.x, second.y + second.wide * 0.36 + 16 * large, part(note, 0.8, 1), world.spoken ? "his note from\nthe second step" : "his note from the second step", "", world.spoken ? "middle name" : "middle");
      }
    }
    return s > EYES[0] && s < HEAD[0] + 0.5;
  },
};

// from one view to the next, always around the same point, so that it feels like walking and not like sliding
function travel(a, b, e) {
  const z = zoom(a.z, b.z, e), way = Math.abs(b.z / a.z - 1) < 0.02 ? e : (z - a.z) / (b.z - a.z);
  return { x: mix(a.x, b.x, way), y: mix(a.y, b.y, way), z };
}
