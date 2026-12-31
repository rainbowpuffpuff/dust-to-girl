// The crack in the wall. Boards slide in front of the picture until only one crack is left, and we look through it.
// Mary Shelley, "Frankenstein" (1818), chapter 11: "a small and almost imperceptible chink through which the eye could just penetrate."
// The boards are all numbers, no photo: width, grain, knots and nails of every board come out of a dice that always falls the same way.

import { tool } from "./stage.js";
import { calm } from "../ui.js";

tool("boards", `#version 300 es
precision highp float; in vec2 whole; out vec4 colour;
uniform vec2 window; uniform vec4 slit; uniform float unit, shut, near, now, light, breath;
float dice(vec2 q) { q = fract(q * vec2(.1031, .1030)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
float noise(vec2 q) { vec2 i = floor(q), f = fract(q); f *= f * (3. - 2. * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + 1.), f.x), f.y); }
const vec3 WARM = vec3(1., .77, .5);
// half as wide as the crack is at this height, on the left (-1) or on the right (1). Wood breaks along its grain: long splinters, and here and there a step
float half_(float y, float side, float rough) {
  float h = y / slit.w, round_ = pow(max(0., 1. - h * h), .62);
  float wave = noise(vec2(y * .0095, side * 7.)), step_ = noise(vec2(y * .034, side * 11.)), chip = noise(vec2(y * .19, side * 5.));
  step_ = mix(step_, smoothstep(.42, .58, step_), .7 * rough);
  return slit.z * round_ * (.46 + .62 * wave + .36 * step_ + .1 * rough * chip) + .8 * noise(vec2(y * .013, 3.));
}
void main() {
  vec2 q = (whole * window - slit.xy) / near / unit; // the boards have their own measure: 1 = one dot of a window that is 810 high
  float side = q.x < 0. ? -1. : 1., x = abs(q.x), soft = (.7 + (near - 1.) * 5.) / near / unit;
  float hw = half_(q.y, side, 1.), even = half_(q.y, side, 0.), d = x - even, open = smoothstep(0., .5 * slit.z, even), reach = max(slit.x, window.x - slit.x) / unit;
  // ---- which board is here? From the crack outwards. The outer ones come first, and the last ones slide over them
  float a = 0., mine = -1., from_ = 0., wide = 0., gone = 1.;
  for (int i = 0; i < 12; i++) {
    float w = 88. + 74. * dice(vec2(float(i), side + 4.)), u = clamp((shut - .7 * max(0., 1. - a / reach) - (side > 0. ? .06 : 0.)) / .24, 0., 1.), off = pow(1. - u, 2.6) * (reach + 60. - a);
    if (u > 0. && x > a + off && x < a + w + off) { mine = float(i), from_ = a + off, wide = w; gone = u; break; }
    a += w;
  }
  float rim = mine == 0. ? hw * smoothstep(.3, 1., gone) + from_ : from_; // only the innermost boards are broken
  vec4 v = vec4(0.);
  float over = max(abs(q.y) - slit.w * .62, 0.), shine = (exp(-max(d, 0.) / 9.) * .34 * open + exp(-max(d, 0.) / 2.2) * .22 * (1. - open)) + exp(-length(vec2(max(d, 0.), over)) / 62.) * .2 + exp(-length(vec2(max(d, 0.), over)) / 240.) * .13;
  shine *= light;
  if (mine >= 0. && x > rim - 9.) {
    float id = mine * 2. + side, lx = x - from_, ly = q.y + 900. * dice(vec2(id, 9.)), edge = min(mine == 0. ? 99. : lx, wide - lx);
    vec2 knot = vec2(lx - wide * (.25 + .5 * dice(vec2(id, 21.))), mod(ly, 560.) - 280.); float k = length(knot / vec2(9., 17.));
    float bend = 2.4 * exp(-k * k * .09), g = noise(vec2(lx * .055 + id * 7., ly * .0052)), rings = .5 + .5 * sin(6.283 * (lx * .034 + 1.9 * g + bend * .8 + dice(vec2(id, 2.))));
    float fine = noise(vec2(lx * .62 + id * 3., ly * .019)), hair = noise(vec2(lx * 2.1, ly * .035 + id)), old = noise(vec2(lx * .02 + id, ly * .008 + 40.));
    float tone = .34 + .2 * rings + .34 * fine + .2 * hair + .22 * (old - .5);
    tone *= mix(1., .32, smoothstep(1.25, .5, k)) * (.78 + .44 * dice(vec2(id, 5.)));
    tone *= 1. - .75 * smoothstep(.62, .8, noise(vec2(lx * .5 + id * 5., ly * .0075))) * smoothstep(.5, .9, fine); // small splits along the grain
    // two nails in every board
    vec2 n = vec2(lx - wide * .5 - 9. * (dice(vec2(id, 31.)) - .5), abs(q.y) - 322. - 8. * dice(vec2(id, 33.))); float head = length(n);
    tone *= 1. - .55 * exp(-max(head - 3.6, 0.) / 2.4);
    vec3 wood = mix(vec3(.10, .078, .062), vec3(.46, .365, .28), clamp(tone, 0., 1.));
    wood = mix(wood, vec3(.2, .19, .18) * (.6 + .7 * smoothstep(3., -3., n.y + n.x)), smoothstep(3.9, 3.1, head));
    wood *= .16 + .84 * smoothstep(0., 3.2, edge); // the gap to the next board
    vec3 c = wood * vec3(.92, .97, 1.) * (.42 + .12 * noise(q * .004)) * (1. - .4 * smoothstep(160., 720., length(q * vec2(.6, 1.))));
    c += wood * WARM * shine * 3.4 + WARM * shine * .07;
    // a little light also gets through between the other boards
    c += WARM * light * .34 * exp(-edge / .8) * smoothstep(.62, .85, noise(vec2(id * 3. + side, q.y * .012))) * step(.5, mine);
    float in_ = smoothstep(rim - soft, rim + soft, x);
    v = vec4(c, 1.) * in_;
    // the broken edge itself is as thick as the board, and the light falls on it
    float thick = smoothstep(rim - 7.5 - soft, rim - 6. + soft, x) * (1. - in_) * (mine == 0. ? 1. : 0.) * smoothstep(.75, 1., gone);
    v += vec4((vec3(.40, .27, .17) + WARM * .62 * light * (.35 + .65 * noise(vec2(x * .7, q.y * .035)))) * smoothstep(rim - 9., rim, x) * mix(.45, 1., open), 1.) * thick * .94;
  }
  // ---- his breath on the wood
  vec2 m = (q - vec2(-14., 122.)) / vec2(118., 74.); float cloud = noise(q * .021 + vec2(now * .05, now * .16)) * .65 + noise(q * .055 + vec2(-now * .08, now * .22)) * .35;
  float mist = breath * exp(-dot(m, m)) * smoothstep(.12, .7, cloud) * smoothstep(.8, 1., shut) / near;
  v = v * (1. - mist) + vec4(vec3(.86, .82, .76) * (.3 + .6 * light), 1.) * mist;
  // ---- dust in the light. There always is
  if (shut > .7) for (float i = 0.; i < 16.; i++) {
    float r = dice(vec2(i, 51.)), t = dice(vec2(i, 52.)); vec2 at = vec2((r - .5) * 330. + 16. * sin(now * (.11 + .1 * t) + i), (fract(t - now * .009 * (.4 + r)) - .5) * 720.);
    float spot = exp(-dot(q - at, q - at) / (1.1 + 2.2 * dice(vec2(i, 53.)))); v.rgb += WARM * spot * light * .8 * exp(-abs(at.x) / 95.) * smoothstep(.7, 1., shut) / near;
  }
  colour = v;
}`);

export const crack = {
  // x, y: the middle of the crack on the screen. wide, high: how large it is. shut: how far the boards are (0 to 1).
  // near: how much closer we have come to the boards (1 = we stand in front of them)
  draw(stage, { x, y, wide, high, unit, shut, near = 1, now = 0, light = 1 }) {
    if (shut <= 0) return;
    const t = calm() ? 1 : now, p = (t / BREATH) % 1, breath = p < 0.3 ? smooth(p / 0.3) : (1 - smooth((p - 0.3) / 0.7)) ** 1.4; // out, and then it dries
    stage.stroke("boards", 0, 0, stage.wide, stage.high, { window: [stage.wide, stage.high], slit: [x, y, wide / 2 / unit, high / 2 / unit], unit, shut, near, now: t % 1000, light: light * (0.93 + 0.05 * Math.sin(t * 2.3) * Math.sin(t * 0.7) + 0.02 * Math.sin(t * 9.1)), breath: 0.62 * breath });
  },
};
export const BREATH = 4.6; // seconds from one breath to the next
const smooth = (u) => u * u * (3 - 2 * u);
