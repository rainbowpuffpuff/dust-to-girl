// The hand that wipes the dust off the glass of the TV, in a wide arc. Scenes 13 and 15.

import { tool } from "./stage.js";
import { clamp, ease, mix, part, smooth } from "./time.js";

const QUICK = 0.25; // a quick wipe takes so many screens

// Behind the hand you see what he sees at this moment, until the dust falls back on it.
// "way": from which side it comes, and whether the arc bends up or down. "hand": how far it is, and how much dust is back
const HAND = tool("hand", `#version 300 es
precision highp float; precision highp sampler2DArray; in vec2 at; out vec4 colour;
uniform sampler2DArray sees; uniform float page, size; uniform vec2 way, hand;
vec4 curve(float x) { float a = x * x, b = a * x; return vec4(1. - 3. * x + 3. * a - b, 0, 0, 0) / 18. + vec4(0, 16. - 36. * a + 21. * b, 1. + 9. * x + 27. * a - 21. * b, -6. * a + 7. * b) / 18. + vec4(-6. * x + 12. * a - 6. * b, 0, 0, 0) / 18.; }
vec3 smoothly(vec2 uv) {
  vec2 q = uv * size - .5, f = fract(q); ivec2 i = ivec2(floor(q)), m = ivec2(int(size) - 1); vec4 cx = curve(f.x), cy = curve(f.y); vec3 sum = vec3(0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) sum += cx[x] * cy[y] * texelFetch(sees, ivec3(clamp(i + ivec2(x - 1, y - 1), ivec2(0), m), int(page)), 0).rgb;
  return sum;
}
float dice(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
float bristles(float x) { float i = floor(x), f = fract(x); return mix(dice(vec2(i, 3.)), dice(vec2(i + 1., 3.)), f * f * (3. - 2. * f)); }
float round_(vec2 p, float half_, float r) { vec2 q = abs(p) - half_ + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main() {
  vec2 p = (at - .5) * 1.7; float px = fwidth(p.x) * .75, glass = round_(p, .439, .054);
  if (glass > px) discard;
  vec2 uv = p / .878 + .5, grain = floor(uv * size), q = (grain + .5) / size - .5; q *= way;
  float far = 1.5 - q.y, turn = atan(q.x, far) / .322 * .5 + .5, across = (length(vec2(q.x, far)) - 1.53) / .45, streak = bristles(across * 60. + page * 7.);
  float open = smoothstep(1., .93, abs(across) + .2 * streak * abs(across)) * smoothstep(0., .025, hand.x - turn - .05 * streak);
  float r = dice(grain + page) * .8 + turn * .2; open *= 1. - smoothstep(r, r + .06, hand.y * 1.06);
  vec3 v = smoothly(uv);
  v *= 1. - .5 * exp(min(glass, 0.) / .016); vec2 s = (uv - vec2(.22, -.08)) / vec2(1.3, .78); v += (1. - v) * .11 * clamp(1. - length(s) / .46, 0., 1.);
  float ahead = turn - hand.x, shade = .42 * step(0., ahead) * exp(-ahead * 13.) * smoothstep(1.1, .8, abs(across)) * (1. - open);
  colour = vec4(v * open, open + (1. - open) * shade) * clamp(.5 - glass / px, 0., 1.);
}`);

export const wiping = (stage) => stage.brush("hand", HAND);

// Which hands are on the glass at s? wipes: [[k, from, to]] = the kth wipe, slowly, [[k, from]] = quickly. When he is quick there
// are two of them at once, because the dust needs a moment to fall back. f: how often he has wiped by now
export function hands(wipes, s) {
  const list = [];
  let f = 0;
  for (const [k, from, to] of wipes) {
    const u = to ? part(s, from, to) : (s - from) / QUICK;
    if (u <= 0) break;
    f = k - 1 + (to ? ease(u, 0.1, 0.5) : smooth(clamp(u * 1.4)));
    // way: from the left or the right, and whether the arc bends up or down. at: how far the hand is. back: how much dust lies there again
    if (u < (to ? 1 : 1.9)) list.push({ k, way: [k % 2 ? 1 : -1, k % 4 < 2 ? 1 : -1], at: mix(-0.25, 1.35, to ? smooth(part(u, 0, 0.46)) : clamp(u)), back: to ? ease(u, 0.62, 0.98) : part(u, 0.75, 1.9) });
  }
  return { f, list };
}
// some quick wipes one after the other: the numbers from "first" to "last", starting at s
export const quickly = (first, last, s) => Array.from({ length: last - first + 1 }, (_, i) => [first + i, s + i * QUICK]);

// on the TV that stands at "place". sees: a film, page k - 1 is what he sees at the kth wipe
export function wipe(stage, { x, y, wide }, { list }, sees, size) {
  for (const hand of list) stage.stroke("hand", x - wide * 0.85, y - wide * 0.85, wide * 1.7, wide * 1.7, { sees, page: hand.k - 1, size, way: hand.way, hand: [hand.at, hand.back] });
}
