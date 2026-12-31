// Scene 12: the wall of scene 5 again. We go in through the pearl of the girl that he has painted, stand at the empty nail, and
// step back, once, for a long time. Then the question whether he only remembered her.

import { make } from "../ui.js";
import { handful } from "../dust.js";
import { clamp, ease, mix, part, smooth, zoom } from "./time.js";
import { DRAGONS, dragons } from "./dragons.js";
import { faces, hang } from "./face.js";
import { glide } from "./flight.js";
import { list } from "./list.js";
import { portraits } from "./portraits.js";
import { tool } from "./stage.js";
import { pearlOf } from "./where.js";

const DIVE = [0.3, 3.2], OPEN = [2.6, 9.5], BACK = [3.9, 10.7], HER = 10.0; // into the wall (OPEN: how large her dots are while they turn into portraits), and out again
const DIM = [12.6, 13.3], ON = [13.2, 13.8], ASK = [14.4, 16.0], COME = [16.4, 17.5], ROOM = 20.2, COMMON = [23.2, 24.0]; // the wall gets dark, then the TV comes on
const HIM = 24.7, WHO = HIM + DRAGONS - 0.2, DUST = [WHO + 1.2, WHO + 2.0], END = WHO + 2.7; // along the wall to the man who paints dragons, and back to the TV
const CURTAIN = [[17.6, 0], [18.4, 0.86], [19.3, 0.2], [19.9, 0.5], [ROOM, 0.5], [ROOM + 0.4, 0]]; // how much of the TV shows his girl
// A film without the man who paints dragons: the curtain opens until his girl is alone on the TV, the TV comes into the middle (alone), and she falls into the dust of the next scene
const SHORT = [...CURTAIN.slice(0, -1), [ROOM + 0.45, 1]], FALLS = [ROOM + 1.05, ROOM + 1.85];
let spot = [0.68, 0.75];

// The wall from far away, and how much everybody on it is like her. sweep: that far they have been compared already
const LIKES = tool("likes", `#version 300 es
precision highp float; in vec2 at; out vec4 colour;
uniform sampler2D wall, likes; uniform vec4 grid; uniform float dim, sweep, others, alone, strength;
void main() {
  ivec2 c = ivec2(floor(at * grid.xy)); float like = texelFetch(likes, c, 0).r, front = sweep - at.x, seen = smoothstep(0., .003, front);
  float now = seen * exp(-front * 30.) * step(sweep, 1.2), one = c == ivec2(grid.zw) ? seen * alone : 0.;
  vec3 p = texture(wall, at).rgb; float glow = max(like * seen * others, one);
  colour = vec4(p * (dim + 1.1 * now + 2.6 * glow) + vec3(.95, .72, .34) * glow * .5, 1.) * strength;
}`);

export default {
  name: "All of them together", long: END, alone: (s) => ease(s, ROOM - 0.1, ROOM + 0.9),
  scenes: [{ id: "wall", name: "All of them together", at: 0 }],

  build(layer, { turns, line, beat }, { man, says }) {
    this.short = [...(says ?? [])].includes("wall.short");
    const say = turns(), has = man.alike, room = has && Math.round(man.numbers / has.school / 10) * 10;
    say("wall.all", 2.1, 4.3, "Into her pearl, and in there is the wall of his school. We stand in front of the empty nail again", "Here they are again. All 95,222.");
    say("wall.back", 4.5, 5.9, "Slowly back. More and more portraits, smaller and smaller", "Step back.");
    say("wall.none", 6.1, 7.7, "Thousands of portraits", "None of them is the girl with the pearl.");
    say("wall.her", HER, DIM[0], "The whole wall, and together the portraits are Vermeer’s Girl with a Pearl Earring. The empty nail is in the middle of her pearl", make("span", {}, "But all ", make("br.w"), "of them ", make("br.w"), "together ", make("br.w"), "are."));
    if (!has) return;
    say("wall.copy", ON[1] - 0.05, ASK[1] + 0.1, "The girl with the pearl that he has painted, on the TV. Behind her on the dark wall one portrait after the other lights up for a moment", "But maybe he copied one of them?", "So we’ve held his girl against everybody he has ever learned from.");
    say("wall.cousin", COME[1] - 0.15, ROOM - 0.1, "One portrait comes out of the wall and onto the TV, a woman. A curtain goes back and forth between her and his girl", "A cousin, maybe. Not her.", `Out of the ${has.school.toLocaleString("en")} he learned from, this one is the most like her.`, make("p.label.page-only", {}, has.by === "sight" ? "An AI that is good at looking has compared them for us, in the mirror, too. " : "", "Bigger AIs have been caught with copies, mostly of pictures that hung at their school again and again. Here, we threw the doubles out."));
    if (this.short) return void beat("wall.room", ROOM + 0.25, ROOM + 2.6, "His girl alone on the TV. Then she falls into dust");
    say("wall.room", ROOM + 0.25, COMMON[0] - 0.1, "The cousin on the TV gets coarser and coarser, until she is a few large squares", "He couldn’t keep them\u00a0all.", `A portrait is ${man.dots.toLocaleString("en")} numbers. His whole head has room for about ${room} numbers for each of them. That’s how much of her would be left.`);
    say("wall.common", COMMON[0] - 0.1, HIM + 0.1, "The squares turn into a mist with a face in it", "What did he keep?", "Mostly what they have in common.");
    dragons.words(say, line, HIM);
    say("wall.who", WHO, END, "His girl once more. Then she falls into dust", "Then who is she?");
  },

  // what hangs on the TV when this chapter is over
  leaves: () => ({ dust: "bet dust", wd: 1 }),

  async load(world) {
    const { stage, sheet, image, man } = world;
    spot = await pearlOf(world);
    await portraits.load(world, [0, 1, 2, 3]);
    const drawn = dragons.load(world);
    if (!man.alike) return;
    await stage.filmSlowly("alike", await image("flipbook/" + man.alike.film), 1 + man.alike.best.length + man.alike.coarse.length);
    await sheet("likes", "flipbook/" + man.alike.light);
    if (!stage.has("mist")) await stage.filmSlowly("mist", await image("flipbook/" + man.ruin.film), man.ruin.pages);
    if (!stage.has("bet dust")) stage.dust("bet dust", handful(man.bet.number, man.dots), man.size);
    stage.brush("likes", LIKES);
    faces(stage);
    await Promise.all([drawn, list.load(world)]);
  },

  // the wall when we have gone back all the way: how wide one portrait is, and where the wall begins
  far({ wide, high, tiny }) {
    const [across, down] = portraits.size, cell = tiny ? (high * 0.505) / down : Math.max(wide / across, high / down);
    return { cell, x: tiny ? wide / 2 - 0.47 * across * cell : 0, y: tiny ? 0 : (high - down * cell) / 2 };
  },

  draw(s, world) {
    const { stage, home, wide, high, man, tiny, u: U } = world, has = man.alike;
    stage.clear(13, 19, 18);
    if (!portraits.size) return void world.tv([[1, world.last]]);
    const [across, down] = portraits.size, gap = portraits.gap, far = this.far(world), tv = home.wide * 0.878;
    const dim = ease(s, ...DIM);
    // ---- one camera: from her pearl to the empty nail, and back until all of them are there
    if (dim < 1) {
      const c0 = tv / man.size, c1 = home.wide * (tiny ? 0.42 : 0.4), dive = glide(s, ...DIVE, 0.7, 0.9), back = glide(s, ...BACK, 1.2, 2.2), dot = spot.map((v) => Math.floor(v * man.size));
      const p0 = [home.x + (dot[0] + 0.5 - man.size / 2) * c0, home.y + (dot[1] + 0.5 - man.size / 2) * c0], p1 = tiny ? [wide * 0.56, home.y - home.wide * 0.03] : [home.x + home.wide * 0.11, home.y], p2 = [far.x + (gap[0] + 0.5) * far.cell, far.y + (gap[1] + 0.5) * far.cell];
      const cell = back > 0 ? zoom(c1, far.cell, back) : zoom(c0, c1, dive), way = back > 0 ? (cell - far.cell) / (c1 - far.cell) : (cell - c0) / (c1 - c0);
      const [x, y] = [0, 1].map((i) => (back > 0 ? mix(p2[i], p1[i], way) : mix(p0[i], p1[i], way)));
      const gone = back > 0 ? 1 : part(Math.log(cell / c0), ...OPEN.map(Math.log)); // each of her dots turns into a portrait
      if (gone < 1) world.tv([[1, world.last]], { x: x + (man.size / 2 - dot[0] - 0.5) * cell, y: y + (man.size / 2 - dot[1] - 0.5) * cell, wide: (cell * man.size) / 0.878 });
      if (gone > 0) portraits.draw(stage, cell, x, y, { some: gone });
      const hush = (from, to) => ease(s, from - 0.1, from + 0.3) - ease(s, to - 0.3, to + 0.1);
      world.shade = [tiny ? hush(2.1, 7.7) : 0, tiny ? 0 : hush(2.1, 4.4) + hush(4.4, 6) + hush(6, 7.7) + 0.72 * hush(HER, DIM[0])];
      const told = ease(s, 11.2, 11.6) * (1 - ease(s, DIM[0] - 0.3, DIM[0]));
      world.sign(Math.min(p2[0], wide - 104), p2[1] + 17 * U, told, "The empty nail", "", "tag middle");
    }
    if (!has || dim <= 0) return;
    // ---- did he only remember her? Everybody on the wall is held against his girl
    const best = has.best[0].at, asked = ease(s, ...ASK), rest = 1 - ease(s, ROOM - 0.6, ROOM + 0.3);
    if (rest > 0) stage.stroke("likes", far.x, far.y, across * far.cell, down * far.cell, { wall: "wall 0", likes: "likes", grid: [across, down, ...best], dim: mix(1, 0.13, dim), sweep: s < ASK[0] ? -1 : asked * 1.25, others: 1 - ease(s, ASK[1], COME[0]), alone: 1 - ease(s, COME[1] - 0.3, COME[1] + 0.1), strength: rest });
    if (!tiny) world.shade = [0, 0.85 * (ease(s, ASK[0] - 0.3, ASK[0] + 0.1) - ease(s, ASK[1] + 0.05, COME[0]))]; // gone before the cousin comes out of the wall
    const come = ease(s, ...COME), page = (a) => ({ film: "alike", a, wa: 1 }), from = [clamp((far.x + (best[0] + 0.5) * far.cell) / wide) * wide, far.y + (best[1] + 0.5) * far.cell];
    const glow = ease(s, ASK[1] - 0.2, ASK[1] + 0.1) * (1 - come);
    if (glow > 0) stage.put("light", from[0] - 60 * U, from[1] - 60 * U, 120 * U, 120 * U, { strength: 0.55 * glow, tint: [1, 0.78, 0.34] });
    // ---- further along the wall: the man who paints dragons
    const away = dragons.away(s - HIM, world) + (s > HIM + 3 ? list.aside(s, world) : 0); // it makes room for the list while nobody sees it
    dragons.draw(s - HIM, world);
    list.draw(s, world);
    // ---- the TV: his girl, then the curtain between her and the most similar portrait, and then only that one, coarser and coarser
    const first = 1 + has.best.length, coarse = has.coarse.map((_, i) => ease(s, ROOM + 0.95 + i * 0.45, ROOM + 1.2 + i * 0.45)), curtain = this.short ? SHORT : CURTAIN, i = curtain.findLastIndex(([t]) => s >= t), [t0, f0] = curtain[Math.max(0, i)], [t1, f1] = curtain[Math.min(curtain.length - 1, i + 1)], split = i < 0 ? 0 : mix(f0, f1, smooth(part(s, t0, t1)));
    if (this.short && s >= ROOM + 0.45) world.tv([[1, page(0)], [ease(s, ...FALLS), { dust: "bet dust", wd: 1 }]]);
    else if (s < ROOM + (this.short ? 0.45 : 0.4)) {
      world.tv([[1, { ...page(0), strength: ease(s, ...ON) }]]);
      if (come > 0 && come < 1) {
        const size = zoom(far.cell * 1.6, tv, come), u = (size - far.cell) / (tv - far.cell);
        hang(stage, mix(from[0], home.x, u), mix(from[1], home.y, u), size, size, { film: "alike", a: 1, frame: Math.min(3 * U, size * 0.08) });
      }
      if (come >= 1) {
        const x = home.x - tv / 2 + split * tv, k = stage.thick, { gl } = stage;
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(Math.round(x * k), Math.round((high - home.y - tv / 2) * k), Math.ceil((home.x + tv / 2 - x) * k), Math.ceil(tv * k));
        world.tv([[1, page(1)]]);
        gl.disable(gl.SCISSOR_TEST);
        if (split > 0.002 && split < 0.999) stage.put("white", x - 1.5 * U, home.y - tv / 2, 3 * U, tv, { tint: [0.93, 0.75, 0.26] });
      }
    } else world.tv([[1, page(1)], ...coarse.map((u, k) => [u, page(first + k)]), [ease(s, ...COMMON), { film: "mist", a: 0, wa: 1 }], [s > HIM + 3 ? 1 : 0, page(0)], [ease(s, ...DUST), { dust: "bet dust", wd: 1 }]], { ...home, x: home.x - away });
    // ---- what stands under it
    const both = ease(s, COME[1] + 0.1, COME[1] + 0.4) * (1 - ease(s, ROOM - 0.2, ROOM)), y = home.y + home.wide / 2 + 9;
    // (on a phone there is only room for one of the two at a time)
    world.sign(tiny ? home.x : home.x - tv * 0.26, y, both * smooth(tiny ? part(split, 0.52, 0.62) : part(split, 0.12, 0.3)), "He painted her", "", "quiet middle");
    world.sign(tiny ? home.x : home.x + tv * 0.26, y, both * smooth(tiny ? part(1 - split, 0.42, 0.52) : part(1 - split, 0.12, 0.3)), world.spoken ? "From his school" : has.best[0].mirrored ? "She hung at his school (in the mirror)" : "She hung at his school", "", "quiet middle");
    // so many numbers are one portrait, and so many he has got for each. Both stand there until the end, while she gets coarser and coarser
    const rooms = this.short ? 0 : ease(s, ROOM + 0.2, ROOM + 0.5) * (1 - ease(s, COMMON[0], COMMON[0] + 0.3)), few = part(s, ROOM + 0.95, ROOM + 1.2);
    const { spoken } = world, off = home.wide * (spoken ? 0.5 : 0.49) + (spoken ? 34 * U : 0), at = spoken ? home.y - 50 * U : y; // in a film they stand left and right of the TV, large
    world.sign(tiny ? home.x : home.x - off, at, rooms * (tiny ? 1 - part(few, 0, 0.5) : 1), "One portrait", `${man.dots.toLocaleString("en")} numbers`, tiny ? "tally middle" : spoken ? "tally aside right" : "tally");
    world.sign(tiny ? home.x : home.x + off, at, rooms * smooth(part(few, tiny ? 0.5 : 0, 1)), "His room for it", `${Math.round(man.numbers / has.school)} numbers`, tiny ? "tally middle" : spoken ? "tally aside" : "tally right");
    if (this.short && s > FALLS[0]) world.number = [man.bet.number, ease(s, FALLS[0] + 0.4, FALLS[1])];
    else if (s > DUST[0]) world.number = [man.bet.number, ease(s, DUST[0] + 0.4, DUST[1])];
    else if (s > ASK[0]) world.number = [Math.round(has.school * part(asked, 0, 0.8)), ease(s, ASK[0], ASK[0] + 0.2) * (1 - ease(s, ASK[1] + 0.2, ASK[1] + 0.4)), "compared"];
  },
};
