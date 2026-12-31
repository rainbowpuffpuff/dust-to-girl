// Scene 10, second part: and then he does more of the difference. A knob, and four times the same girl out of the same dust: he can't
// hear you, a whisper, out loud, a scream. Then other words, still the same dust: a beard, an old woman, a hat, a child.

import { make } from "../ui.js";
import { handful } from "../dust.js";
import { ease, mix, part, smooth, wiped, zoom } from "./time.js";
import { talk } from "./talk.js";
import { pearls } from "./pearls.js";

const KNOB = [0.35, 0.8], FIRST = 1.7, EACH = 1.65, TURN = 0.45; // the knob comes, then four stops
const OTHER = FIRST + 4 * EACH, FIVE = OTHER + 0.85, CYCLE = 1.3, WHO = FIVE + 4 * CYCLE, END = WHO + 2.6;
const SINK = WHO + 1.0, NEXT = 0.26; // in the end all five sink back into the dust they came from, one after the other
const STOPS = [2, 0, 0.5, 2, 30], WAY = [0.92, 1.28]; // how loud. And inside one cycle: the finished face leaves the large TV
const THIRTY = FIRST + 3 * EACH, POUR = [THIRTY + 0.3, OTHER - 0.05], ROLL = [OTHER - 0.02, OTHER + 0.55]; // every pearl he has got: they pour out, and roll away again
const nice = (v) => (v === 0.5 ? "½" : String(v));

const cue = (says, id) => [...(says ?? [])].map((x) => x.split("@")).find(([name]) => name === id)?.[1].split("_").map(Number); // seconds that a film brings along (rec/says.mjs)

export default {
  name: "Louder", long: END,
  scenes: [{ id: "loud", name: "A whisper, a scream", at: 0 }, { id: "other", name: "Other words", at: OTHER }],

  build(layer, pen, { man }) {
    const { dial, marks } = man.loud, tell = talk(pen, layer, "beside high"), at = (i) => FIRST + i * EACH;
    this.stops = STOPS.map((v) => dial.indexOf(v));
    tell("words.more", 0, FIRST, "The girl with the pearl on the TV. A golden knob with numbers from 0 to 30 appears, and under the TV two slips of paper with what he hears",
      [0, "And then he does more of the difference.", [KNOB[1] - 0.1, "How much more? That’s how loud you say it."]]);
    tell("words.loud", FIRST, OTHER, "The knob turns: at 0 her ear is empty, at one half something shines, at 2 there is the pearl, at 30 she is covered in jewellery. The slip with the wish gets larger and larger, and in the end it trembles",
      [at(0), "Zero. He can’t hear you.", [at(0) + TURN + 0.2, "So there’s no pearl."]],
      [at(1), "Half. A whisper.", [at(1) + TURN + 0.2, "There’s something shiny."]],
      [at(2), "Two. You say it out loud.", [at(2) + TURN + 0.2, "There she is."]],
      [at(3), "Thirty. You scream.", [at(3) + TURN + 0.2, "He’s so scared, he gives you every pearl he’s got."]]);
    const told = man.say.films.slice(1).map((f) => f.words.join(", "));
    tell("words.other", OTHER, END, `The same dust four more times, each time with other words: ${told.join("; ")}. Everybody who has come out of it moves to a small TV on the left. In the end the large TV shows the dust again, untouched`,
      [OTHER, "Same dust. Other words.", [OTHER + 0.45, "Every grain lies in the same place."]],
      [WHO, "So what was in there?", [WHO + 0.35, "A girl? An old man?"], [WHO + 1.0, "It was only ever a question of what you’re looking for."]]);
    // ---- the knob, the same as on the other page
    this.knob = make("i");
    this.dial = make("div.dial.loudness", { "aria-hidden": "true" }, make("div.ring", {}, ...marks.map((v, i) => make("span", { style: { "--angle": -135 + (270 * i) / (marks.length - 1) + "deg" } }, make("b", {}, nice(v))))), make("div.knob", {}, this.knob));
    const [first, second] = man.loud.words;
    this.girl = make("div.wish.blue", { "aria-hidden": "true" }, first), (this.pearl = make("div.wish", { "aria-hidden": "true" }, second));
    this.others = told.map((t) => make("div.wish", { "aria-hidden": "true" }, t));
    layer.append(this.dial, this.girl, this.pearl, ...this.others);
  },

  leaves: () => ({ dust: "wish dust", wd: 1 }),

  async load(world) {
    const { stage, image, man } = world, n = man.ab.length - 1;
    stage.film("louder", await image("flipbook/" + man.loud.film), man.loud.dial.length);
    for (const [i, f] of man.say.films.entries()) if (i) stage.film("other " + i, await image("flipbook/" + f.film), n);
    if (!stage.has("with and without")) await stage.filmSlowly("with and without", await image("flipbook/" + man.pearl.film), 3 * n); // somebody has jumped right in here
    if (!stage.has("wish dust")) stage.dust("wish dust", handful(man.say.dust, man.dots), man.size);
    this.there = true;
  },

  draw(s, world, { now }) {
    const { stage, home, second, wide, high, tiny, man } = world, last = man.ab.length - 1, dust = { dust: "wish dust", wd: 1 };
    stage.clear(13, 19, 18);
    const show = (el, on, x = 0, y = 0, lean = 0, size = 1) => {
      el.style.opacity = on.toFixed(3);
      if (on > 0) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${lean.toFixed(2)}deg) scale(${size.toFixed(3)})`;
    };
    // ---- how loud
    const { dial } = man.loud, at = (i) => FIRST + i * EACH;
    let index = this.stops[0];
    for (let i = 0; i < 4; i++) index = mix(index, this.stops[i + 1], ease(s, at(i) + 0.03, at(i) + TURN + 0.03));
    index = Math.max(0, Math.min(dial.length - 1, index));
    const i = Math.min(dial.length - 2, Math.floor(index)), rest = index - i, loud = mix(dial[i], dial[i + 1], rest);
    const knob = ease(s, ...KNOB) * (1 - ease(s, OTHER, OTHER + 0.3)), foot = home.y + home.wide * 0.515;
    const spot = tiny ? [wide / 2, high - 96] : world.spoken ? [(home.x - home.wide / 2) * 0.49, high * 0.5] : [world.left + home.wide * 0.21, high * 0.715];
    this.dial.style.opacity = knob.toFixed(3);
    this.dial.style.setProperty("--dial", (tiny ? 84 : home.wide * (world.spoken ? 0.34 : 0.225)).toFixed(1) + "px");
    this.dial.style.transform = `translate(${spot[0].toFixed(1)}px, ${(spot[1] + (1 - knob) * 24 * world.u).toFixed(1)}px) translate(-50%, -50%)`;
    this.knob.style.transform = `rotate(${(-135 + (270 * index) / (dial.length - 1)).toFixed(2)}deg)`;
    // ---- and the wish gets as large as it is loud
    const size = (loud > 0 ? (loud / 2) ** 0.36 : 0) * (tiny && loud > 2 ? mix(1, 0.74, part(loud, 2, 30)) : world.spoken && loud > 2 ? mix(1, 0.8, part(loud, 2, 30)) : 1), scared = part(loud, 6, 30), t = now / 1000, shake = (a, b) => scared * (Math.sin(t * a) + Math.sin(t * b) * 0.6);
    show(this.girl, knob, home.x - home.wide * 0.3, foot, 2.5);
    show(this.pearl, knob * smooth(loud / 0.2), home.x + home.wide * (tiny ? 0.1 - 0.05 * part(size, 1, 2.6) : world.spoken ? 0.1 + 0.07 * part(size, 1, 2.1) : 0.1) + shake(61, 47) * 2.2, foot + shake(53, 71) * 1.8 + (size - 1) * (tiny ? 0 : 10 * world.u), -2 + shake(43, 59) * 0.7, size);

    // ---- the large TV
    const girl = { film: "louder", a: i, b: i + 1, wa: 1 - rest, wb: rest }, back = ease(s, OTHER + 0.2, OTHER + 0.75);
    if (!this.there) return world.tv([[1, world.last]]);
    const free = (from) => (s < from ? 1 : smooth(part(s, from, from + 0.42) * 1.6)); // while a small TV comes out of the large one, only one of the two glows
    if (s < FIVE) world.tv([[ease(s, 0, 0.25) < 1 ? 1 : 0, world.last], [ease(s, 0, 0.25), girl], [ease(s, OTHER - 0.15, OTHER + 0.2), { film: "louder", a: this.stops[3], wa: 1 }], [back, dust]], { ...home, glow: free(FIVE - 0.65) }); // he calms down first
    // ---- "every pearl he's got"
    if (s > POUR[0] - 0.05 && s < ROLL[1]) pearls.draw(world, home, { share: part(s, ...POUR) ** 0.85, stream: ease(s, POUR[0] - 0.05, POUR[0] + 0.12) * (1 - ease(s, OTHER - 0.12, OTHER)), away: part(s, ...ROLL) }, now);
    // ---- the small ones: everybody who has come out of this dust
    const places = this.small(world), out = [], names = [], n = man.say.films.length;
    const mover = (from, k, what, name) => {
      const u = ease(s, from, from + 0.42);
      if (u <= 0) return;
      const p = places[k], w = zoom(home.wide, p.wide, u), way = (w - home.wide) / (p.wide - home.wide), sink = ease(s, SINK + k * NEXT, SINK + k * NEXT + 0.5);
      if (sink >= 1) return;
      if (tiny && sink > 0) out.push([{ ...p, wide: w * mix(1, 0.7, sink), strength: 1 - part(sink, 0.1, 0.9) }, what]); // on a phone the words are in the way, so there they go out in their places
      else out.push([{ x: mix(mix(home.x, p.x, way), home.x, sink), y: mix(mix(home.y, p.y, way), home.y, sink) - Math.sin(sink * Math.PI) * home.wide * 0.05 + (tiny ? 0 : Math.sin(u * Math.PI) * home.wide * 0.15), wide: w * mix(1, 0.5, sink), strength: 1 - part(sink, 0.55, 1) }, what]);
      names.push([out.at(-1)[0], p.x, p.y + p.wide * 0.5 + (tiny ? 3 : 5 * world.u), part(u, 0.8, 1) * (1 - part(sink, 0, 0.12)), name]);
    };
    if (s >= FIVE - 0.65) mover(FIVE - 0.65, 0, { film: "louder", a: this.stops[3], wa: 1 }, man.loud.words.join(", "));
    const c = Math.floor((s - FIVE) / CYCLE); let scared_ = false;
    if (s >= FIVE) {
      const k = Math.min(n - 2, c), y = s - FIVE - k * CYCLE, film = "other " + (k + 1), f = mix(0, last, ease(y, 0.22, 0.78)), gone = part(y, ...WAY);
      if (c < n - 1 && gone <= 0) world.tv([[1, { film, dust: "wish dust", ...wiped(man, f) }]]);
      else {
        const q = cue(world.says, "other.who"), t = now / 1000; // "A girl? An old man?" In a film they look out of the same dust once more, large
        world.tv([[1, dust], ...(q ? [[ease(t, q[0], q[0] + 0.45), { film: "louder", a: this.stops[3], wa: 1 }], [ease(t, q[1], q[1] + 0.45), { film: "other 2", a: last - 1, wa: 1 }], [ease(t, q[2], q[2] + 0.7), dust]] : [])], { ...home, glow: free(FIVE + k * CYCLE + WAY[0]) });
        if (q && t > q[0] - 0.1 && t < q[2] + 0.8) scared_ = true;
      }
    }
    for (let k = 0; k < n - 1; k++) {
      const from = FIVE + k * CYCLE;
      if (s >= from + WAY[0]) mover(from + WAY[0], k + 1, { film: "other " + (k + 1), a: last - 1, wa: 1 }, man.say.films[k + 1].words.join(", "));
      // the wish sticks to its picture and flies along with it, until the name stands under the small TV
      const come = ease(s, from - 0.12, from + 0.2), u = ease(s, from + WAY[0], from + WAY[0] + 0.42), p = places[k + 1], w = zoom(home.wide, p.wide, u), way = (w - home.wide) / (p.wide - home.wide), start = tiny ? [wide * 1.3, home.y] : [home.x - home.wide * 0.25, high * 1.08]; // it comes from below, so it never flies over the small TVs
      show(this.others[k], come * (1 - part(u, 0.45, 0.8)), mix(start[0], mix(home.x, p.x, way), come), mix(start[1], mix(home.y, p.y, way) + (tiny ? 0 : Math.sin(u * Math.PI) * home.wide * 0.15) + ((foot - home.y) * w) / home.wide, come) - Math.sin(come * Math.PI) * 30, mix(-8, -2, come), w / home.wide);
    }
    // a name goes out for a moment while another TV flies over it
    const [half, flat] = world.spoken ? [78, 18] : [48, 9]; // half as wide and half as tall as a name
    const alone = (own, x, y) => Math.min(1, ...out.map(([tv]) => (tv === own ? 1 : part(Math.max(Math.abs(x - tv.x) - tv.wide * 0.55 - half * world.u, Math.abs(y + flat * world.u - tv.y) - tv.wide * 0.55 - flat * world.u), -4 * world.u, 16 * world.u))));
    for (const [own, x, y, strength, name] of names) world.sign(x, y, strength * (tiny ? 1 : alone(own, x, y)), "", world.spoken && name.length > 14 ? name.replace(", ", ",\n") : name, tiny ? "quiet middle tight" : "quiet middle name");
    out.forEach(([place, what]) => stage.set({ ...place, ...what }));
    world.number = [man.say.dust, ease(s, OTHER + 0.6, OTHER + 0.8) * (1 - ease(s, FIVE - 0.12, FIVE)) + ease(s, WHO, WHO + 0.3)];
    return scared > 0 || scared_;
  },

  // five small TVs under the words
  small({ home, wide, high, tiny, left, u, spoken }) {
    if (tiny) {
      const w = (wide - 44 - 4 * 5) / 5;
      return [0, 1, 2, 3, 4].map((k) => ({ x: 22 + w / 2 + k * (w + 5), y: high - 40 - w / 2, wide: w }));
    }
    if (spoken) { // no words above them: they are larger and fill the free half
      const from = 46 * u, room = home.x - home.wide / 2 - 46 * u - from, w = Math.min(room / 3 - 26 * u, high * 0.25), step = (room - w) / 2, top = high * 0.5 - w - 60 * u;
      return [0, 1, 2, 3, 4].map((k) => ({ x: from + w / 2 + (k % 3) * step, y: top + w / 2 + Math.floor(k / 3) * (w + 106 * u), wide: w }));
    }
    const room = home.x - home.wide / 2 - 44 * u - left, w = Math.min(room / 3 - 10 * u, high * 0.172), top = high * 0.5, step = (room - w) / 2; // as far apart as the words under them need
    return [0, 1, 2, 3, 4].map((k) => ({ x: left + w / 2 + (k % 3) * step, y: top + w / 2 + Math.floor(k / 3) * (w + 46 * u), wide: w }));
  },
};
