// "He gives you every pearl he's got." Pearls spill over the edge of the glass, jump, roll and lie in a heap on the lower edge of the window.
// How high the heap is only depends on where we are. The stream out of the TV follows the clock, so it goes on while somebody talks.

import { tool } from "./stage.js";
import { calm } from "../ui.js";
import { clamp, mix, part, smooth } from "./time.js";

// one real pearl: light goes a little way into it, comes back softly, and on top lies a small sharp window
const PEARL = `
vec4 pearl(vec2 q, vec4 kind, float px, float deep) { // q: -1 to 1. kind: three dice and how much it lies in the shade. px: how large it is on the screen
  float r = length(q), e = 1.6 / max(px, 2.), a = smoothstep(1. + e * .4, 1. - e, r); if (r > 1.35) return vec4(0.);
  vec2 s = q / max(r, 1.); float z = sqrt(max(0., 1. - dot(s, s))); vec3 n = vec3(s.x, -s.y, z), L = normalize(vec3(-.46, .72, .62));
  float d = dot(n, L), soft = clamp(d * .55 + .45, 0., 1.), rim = pow(1. - z, 2.4);
  vec3 body = mix(vec3(.93, .885, .81), kind.x < .5 ? vec3(.95, .84, .80) : vec3(.80, .85, .90), kind.y * .75); body = mix(body, vec3(.84, .72, .50), step(.88, kind.z) * .7);
  vec3 c = body * (.17 + .83 * soft * soft * (3. - 2. * soft));
  c += vec3(.95, .62, .66) * .10 * smoothstep(.35, .75, r) * smoothstep(1., .7, r) * soft + vec3(.55, .80, .72) * .055 * smoothstep(.1, .5, r) * smoothstep(.75, .45, r); // the shimmer
  c += vec3(.72, .40, .20) * .26 * clamp(-n.y * .8 + n.x * .25, 0., 1.) * (1. - z * .6); // the wood of the TV and the others shine back from below
  c *= 1. - .50 * rim; vec3 h = normalize(L + vec3(0., 0., 1.)); float k = max(dot(n, h), 0.);
  c += vec3(1., .98, .94) * (.20 * pow(k, 14.) + 1.05 * smoothstep(.9935, .9975, k)); // a soft light and a sharp one
  c *= mix(1., .36, kind.w) * mix(1., .62, deep * smoothstep(-.2, 1., -n.y));
  float shade = .55 * smoothstep(1.35, .85, length(q - vec2(0., .16))) * (1. - a);
  return vec4(c * a, a + shade * (1. - a));
}`;

const LIE = `#version 300 es
layout(location = 0) in vec2 p; layout(location = 1) in vec4 rest; layout(location = 2) in vec4 kind;
uniform vec2 window; uniform float thick, share, fall, drop, away, middle; out vec2 q; flat out vec4 k; flat out float px;
void main() {
  float t = clamp((share - rest.w) / fall, 0., 1.), r = rest.z, u = clamp(away * 1.45 - kind.z * .45, 0., 1.), way = rest.x < middle ? -1. : 1.;
  vec2 here = vec2(rest.x, rest.y - drop * (1. - t * t)); // it falls the last bit
  here.x += way * u * u * window.x * (1. + .3 * kind.x); here.y = mix(here.y, window.y - r * .8, smoothstep(0., .45, u)); // and when it's over they roll away, to both sides
  if (t <= 0. || u >= 1.) r = 0.;
  q = (p - .5) * 2.7; vec2 at = (here + q * r) / window; k = kind; k.w *= 1. - smoothstep(0., .3, u); px = r * thick; gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., 0., 1.);
}`;
const LOOK = `#version 300 es
precision highp float; in vec2 q; flat in vec4 k; flat in float px; out vec4 colour;${PEARL}
void main() { colour = pearl(q, k, px, 1.); }`;
tool("pearl", `#version 300 es
precision highp float; in vec2 at; out vec4 colour; uniform vec4 kind; uniform float px;${PEARL}
void main() { colour = pearl((at - .5) * 2.7, kind, px, 0.); }`);

const LEVELS = 14, SPOTS = 96; // the ground at a few heights of the heap, for the stream
const STREAM = 40, FLIGHT = 1500; // so many are in the air at the same time, and one trip takes so many milliseconds
let n = 1;
const dice = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;

export const pearls = {
  // Where will everybody lie? A pearl comes down somewhere, rolls to the deepest place next to it, and the next one lies on top of it
  heap({ stage, wide, high, tiny, u, left, closer }, { x, wide: w }) {
    const tv = { x, wide: w / closer }, key = [wide, high, tv.x, tv.wide].map(Math.round).join();
    if (key === this.key) return;
    this.key = key;
    n = 77;
    const step = 2, all = Math.ceil(wide / step) + 1, ground = new Float32Array(all).fill(high + 2), data = [], unit = (tiny ? 0.72 : 1) * u, words = left + tv.wide * 0.6;
    const tall = (x) => (tiny ? 0.034 : 0.078 + 0.018 * Math.sin((x / wide) * 9 + 1) * smooth(part(x, words, wide)) + 0.137 * Math.exp(-(((x - tv.x) / (tv.wide * 0.43)) ** 2))) * high; // how high the heap may get: her necklace stays free
    this.levels = [];
    const keep = () => this.levels.push(Array.from({ length: SPOTS }, (_, k) => ground[Math.min(all - 1, Math.round((k / (SPOTS - 1)) * (all - 1)))]));
    keep();
    const wanted = Math.round((wide * high * (tiny ? 0.034 : 0.128)) / (Math.PI * 121 * unit * unit) * 2.1);
    for (let i = 0, misses = 0; i < wanted && misses < 900; ) {
      const r = unit * (7.5 + 7.5 * dice() ** 1.6 + (dice() < 0.05 ? 5 : 0)), reach = Math.round(r / step);
      const lies = (c) => { let y = 1e9; for (let q = Math.max(0, c - reach); q <= Math.min(all - 1, c + reach); q++) y = Math.min(y, ground[q] - Math.sqrt(Math.max(0, r * r - ((q - c) * step) ** 2))); return y; };
      // they come down where there is still something missing, so the heap grows evenly
      let c = 0, gap = -1e9;
      for (let k = 0; k < 3; k++) { const x = Math.floor(dice() * all), room = (ground[x] - (high - tall(x * step))) / tall(x * step) + 0.25 * dice(); if (room > gap) (gap = room), (c = x); }
      let y = lies(c);
      for (let tries = 0; tries < 60; tries++) {
        const l = c - 3 >= 0 ? lies(c - 3) : -1e9, r_ = c + 3 < all ? lies(c + 3) : -1e9;
        if (l <= y + 0.4 && r_ <= y + 0.4) break;
        l > r_ ? ((c -= 3), (y = l)) : ((c += 3), (y = r_));
      }
      if (y - r * 0.4 < high - tall(c * step)) { misses++; continue; }
      misses = 0;
      data.push([c * step, y, r, 0, dice(), dice(), dice(), clamp(0.72 - data.length / wanted * 0.72 + 0.1 * dice())]);
      for (let q = Math.max(0, c - reach); q <= Math.min(all - 1, c + reach); q++) ground[q] = Math.min(ground[q], y + r * 0.35 - 0.62 * Math.sqrt(Math.max(0, r * r - ((q - c) * step) ** 2))); // the next ones lie half in front of it
      if (++i % Math.ceil(wanted / LEVELS) === 0) keep();
    }
    keep();
    // who lies deeper down is in the shade of the others
    data.forEach((d, i) => { d[3] = (i + 0.5) / data.length; const top = this.under(d[0], 1); d[7] = clamp((d[1] - d[2] - top) / (95 * unit)) * 0.85; });
    this.many = data.length;
    stage.swarm("pearls", LIE, LOOK, new Float32Array(data.flat()), 8);
  },
  // how high the ground is at x, when so much of the heap lies there
  under(x, share) {
    const f = clamp(share) * (this.levels.length - 1), i = Math.min(this.levels.length - 2, Math.floor(f)), k = Math.max(0, Math.min(SPOTS - 1, Math.round((x / this.wide_) * (SPOTS - 1))));
    return mix(this.levels[i][k], this.levels[i + 1][k], f - i);
  },

  // share: how much of the heap lies there. stream: how strong it pours. away: 0 to 1, they roll out of the picture
  draw(world, tv, { share, stream = 0, away = 0 }, now) {
    this.wide_ = world.wide;
    this.heap(world, tv);
    const { stage, wide, high, tiny, u } = world, fall = 0.02, unit = (tiny ? 0.72 : 1) * u;
    if (share > 0 && away < 1) stage.scatter("pearls", this.many, { share: share * (1 + fall), fall, drop: 34 * u, away, middle: tv.x });
    if (stream <= 0 || calm()) return;
    const lip = tv.y + tv.wide * 0.405, w = tv.wide * 0.4;
    for (let i = 0; i < STREAM; i++) {
      const d = (k) => { const v = Math.sin(i * 91.7 + k * 47.3) * 9631.7; return v - Math.floor(v); };
      if (d(9) > stream) continue;
      const turn = now / FLIGHT + (i + d(1)) / STREAM, t = turn - Math.floor(turn), lap = Math.floor(turn), e = (k) => { const v = Math.sin(i * 12.9 + lap * 78.2 + k * 37.7) * 43758.5; return v - Math.floor(v); };
      const side = e(1) * 2 - 1, r = unit * (7.5 + 6.5 * e(2)), x0 = tv.x + (tiny ? Math.sign(side) * tv.wide * (0.475 + 0.02 * Math.abs(side)) : side * w), x1 = x0 + (tiny ? Math.sign(side) * tv.wide * (0.02 + 0.045 * e(3)) : side * tv.wide * (0.05 + 0.16 * e(3))), floor = this.under(Math.max(0, Math.min(wide, x1)), share) - r * 0.7;
      // out of the glass with a little hop, down, and one or two more hops where it lands
      const hop = tv.wide * (0.015 + 0.03 * e(4)), down = Math.max(20, floor - lip), T = 0.62, a = clamp(t / T), up = 0.24;
      let y, x = mix(x0, x1, Math.min(1, t / T)), there = 1;
      if (t < T) y = a < up ? lip - hop * (1 - (1 - a / up) ** 2) : lip - hop + (down + hop) * ((a - up) / (1 - up)) ** 2;
      else {
        const b = (t - T) / (1 - T), h = down * 0.16 * (0.5 + e(5)), one = 0.6;
        y = floor - (b < one ? h * 4 * (b / one) * (1 - b / one) : h * 0.22 * 4 * ((b - one) / (1 - one)) * (1 - (b - one) / (1 - one)));
        x += Math.sign(side) * b * tv.wide * 0.05;
        there = 1 - part(b, 0.86, 1);
      }
      const s = r * 1.35 * Math.min(1, part(t, 0, 0.05) + 0.2) * (0.6 + 0.4 * there) * (tiny ? 0.85 : 1);
      if (there > 0.02) stage.stroke("pearl", x - s, y - s, 2 * s, 2 * s, { kind: [e(6), e(7), e(8), 0.05], px: s * stage.thick });
    }
  },
};
