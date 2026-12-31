// Scene 10, in the middle: the most famous version of "with the pearl, minus the pearl". The pearl on the TV opens like an iris,
// and we are at Cleopatra's ear. Along the table to Antony, back to her, and her pearl falls.

import { make } from "../ui.js";
import { ease, mix, part, smooth, zoom } from "./time.js";
import { cloud, flight } from "./flight.js";
import { tool } from "./stage.js";
import { pearlOf } from "./where.js";

const OPEN = [0.15, 1.5], NEAR = 1.7, TABLE = 4.3, EAR = 7.0, FALL = [7.75, 8.75], CLOSE = [10.2, 11.3], END = 11.6; // when what happens
let pieces = null, spot = [0.68, 0.75]; // spot: where the pearl is on the TV picture

// the painting on three sheets that lie inside each other, and on top of it her ear, with the pearl or without it. Her dress has
// slipped, so what is below her shoulder lies in the dark here
const PAINT = tool("cleo", `#version 300 es
precision highp float; in vec2 at; out vec4 colour;
uniform sampler2D all, table, head, ear;
uniform vec4 cam, onTable, onHead, onEar, pearl, iris; uniform vec3 fall; uniform vec2 screen, sharp;
float inside(vec2 q, float soft) { vec2 e = smoothstep(vec2(0), vec2(soft), q) * smoothstep(vec2(0), vec2(soft), 1. - q); return e.x * e.y; }
void main() {
  vec2 p = cam.xy + at * cam.zw, q; vec3 wall = vec3(13., 19., 18.) / 255., c = texture(all, p).rgb;
  q = (p - onTable.xy) / onTable.zw; c = mix(c, texture(table, q).rgb, inside(q, .09) * sharp.x);
  q = (p - onHead.xy) / onHead.zw; c = mix(c, texture(head, q).rgb, inside(q, .09) * sharp.y);
  q = clamp((p - onEar.xy) / onEar.zw, .004, .996); c = mix(c, texture(ear, vec2(.5 + .5 * q.x, q.y)).rgb, inside((p - onEar.xy) / onEar.zw, .16) * fall.z);
  q = (p - fall.xy - onEar.xy) / onEar.zw;
  if (fall.z > 0. && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) c = mix(c, texture(ear, vec2(.5 * q.x, q.y)).rgb, 1. - smoothstep(.62, .86, length((q - pearl.xy) / pearl.zw)));
  c = mix(wall, c, min(smoothstep(.55, 1.16, length((p - vec2(.712, .503)) / vec2(.108, .098))), 1. - smoothstep(.45, .55, p.y) * smoothstep(.61, .70, p.x)));
  c = mix(wall, c, inside(p, .012));
  float d = length((at - iris.xy) * screen), a = 1. - smoothstep(iris.z - 1.2, iris.z + .6, d), ring = smoothstep(iris.z - iris.w - 1., iris.z - iris.w, d) * step(.01, iris.w);
  colour = vec4(mix(c, vec3(.894, .871, .859), ring), 1.) * a;
}`);

export default {
  name: "Cleopatra’s bet", long: END,
  scenes: [{ id: "cleo", name: "Cleopatra’s bet", at: 0 }],

  build(layer, { beat }) {
    const words = (title, ...small) => make("p.fly-line.up", {}, title, ...small.map((t) => make("small", {}, t)));
    beat("cleo.bet", 1.2, NEAR + 1.35, "The pearl on the TV opens, and it’s another one: Cleopatra’s, in a painting. Her hand is already at her ear", words("The most famous version of this sum is two thousand years old.", "Gerard de Lairesse, Cleopatra’s Banquet, around 1675 to 1680. Rijksmuseum, Amsterdam."));
    beat("cleo.table", TABLE - 0.55, TABLE + 1.45, "Along the table: a silver chair, a bowl of fruit, and Antony", words("Cleopatra bets she can eat a fortune in one dinner. Antony laughs.", "Ten million sesterces, says Pliny."));
    beat("cleo.ear", EAR - 0.55, FALL[1] + 0.1, "Back to her hand and her ear. The pearl comes off and falls out of the picture", words("She takes off one pearl, drops it in vinegar and drinks it."));
    beat("cleo.minus", FALL[1] + 0.25, CLOSE[0] + 0.35, "Her ear, and no pearl", words("A girl with a pearl, minus the pearl.", "That’s how Pliny tells it, a hundred years later. The falling pearl is our doing."));
  },

  async load(world) {
    const { stage, sheet } = world;
    pieces = await (await fetch("cleo/pieces.json")).json();
    await Promise.all([...pieces.sheets.map((p) => p.name), "ear"].map((n) => sheet("cleo " + n, `cleo/${n}.webp`)));
    stage.brush("cleo", PAINT);
    spot = await pearlOf(world);
    this.key = null;
  },

  way({ wide, high, tiny, home }) {
    const key = [wide, high, ...spot].join();
    if (key === this.key) return;
    this.key = key;
    const { ratio, ear } = pieces, tall = high / wide, P = [ear.left + ear.pearl[0] * ear.width, ear.top + ear.pearl[1] * ear.height];
    const view = (s, rest, [x, y], w, gx, gy) => ({ s, rest, x: x - gx * w, y: y / ratio - gy * tall * w, w });
    this.tv = [home.x + (spot[0] - 0.5) * 0.878 * home.wide, home.y + (spot[1] - 0.5) * 0.878 * home.wide]; // the pearl on the TV
    const first = view(0, 0.5, P, tiny ? 0.075 : 0.105, this.tv[0] / wide - 0.5, this.tv[1] / high - 0.5);
    this.at = flight(tiny
      ? [first, view(NEAR, 0.9, P, 0.115, 0.13, -0.14), view(3.45, 0, [0.56, 0.335], 0.2, 0, -0.18), view(TABLE, 0.95, [0.335, 0.5], 0.36, 0, -0.16), view(6.1, 0, [0.56, 0.335], 0.2, 0, -0.18), view(EAR, 2.6, P, 0.1, 0.1, -0.14), { ...first, s: CLOSE[1] - 0.3, rest: 9 }]
      : [first, view(NEAR, 0.9, P, 0.165, 0.15, 0.21), view(3.4, 0, [0.58, 0.32], 0.25, 0, 0), view(TABLE, 0.95, [0.3, 0.62], 0.56, 0, 0), view(6.1, 0, [0.58, 0.32], 0.25, 0, 0), view(EAR, 2.6, P, 0.135, 0.17, 0.2), { ...first, s: CLOSE[1] - 0.3, rest: 9 }]);
  },

  draw(s, world) {
    const { stage, wide, high, tiny } = world;
    stage.clear(13, 19, 18);
    if (!pieces) return;
    this.way(world);
    const { at, tv } = this, { ratio, sheets, ear } = pieces, v = at(s), tall = high / wide;
    const opened = part(s, ...OPEN), closed = part(s, ...CLOSE), far = Math.hypot(wide, high) * 1.02;
    // ---- under it: what was on the TV before
    if (opened < 1 || closed > 0) world.tv([[1, world.last]]);
    if (s < OPEN[0] || closed >= 1) return;
    const size = wide / v.w, left = v.x - v.w / 2, top = (v.y - (v.w * tall) / 2) * ratio;
    // ---- the iris: it opens around the pearl on the TV, and closes there again
    const small = tiny ? 15 : 24 * world.u, u = smooth(closed ? 1 - closed : opened), r = zoom(small, far, u) * smooth(part(closed ? 1 - closed : opened, 0, 0.12)), mid = [mix(tv[0], wide / 2, u * u), mix(tv[1], high / 2, u * u)];
    // ---- the pearl falls. First it hangs a moment, then it is gone quickly
    const f = part(s, ...FALL), t = Math.max(0, f - 0.12) / 0.88, down = (0.62 * t * t * (high / size)) * ratio, sheet = (n) => sheets.find((p) => p.name === n), box = (p) => [p.left, p.top, p.width, p.height], dots = (p) => p.size[0] / p.width;
    const sharp = (p, before) => Math.max(0, Math.min(1, (size * stage.thick) / dots(before) - 0.6));
    stage.stroke("cleo", 0, 0, wide, high, {
      all: "cleo whole", table: "cleo table", head: "cleo head", ear: "cleo ear",
      cam: [left, top, v.w, v.w * tall * ratio], onTable: box(sheet("table")), onHead: box(sheet("head")), onEar: box(ear), pearl: [...ear.pearl, ...ear.round],
      fall: [-0.0016 * smooth(f * 3), down, f > 0 ? 1 : 0], sharp: [sharp(sheet("table"), sheet("whole")), sharp(sheet("head"), sheet("whole"))],
      screen: [wide, high], iris: [mid[0] / wide, mid[1] / high, r, u > 0.75 ? 0 : 3 * (1 - part(u, 0.45, 0.75))],
    });
    // ---- and a dark cloud behind the words
    const hush = (from, to) => ease(s, from - 0.1, from + 0.25) - ease(s, to - 0.25, to + 0.1);
    cloud(world, hush(1.2, NEAR + 1.35) * 0.7 + hush(TABLE - 0.95, TABLE + 1.7) + hush(EAR - 0.55, CLOSE[0] + 0.35) * 0.7);
  },
};
