// An ocean of frames. The dark wall of the museum has no end: we step back, look up along it, and the lights go on until the horizon.
// Under every frame there is a name plate, and all of them are empty. How many there are is nowhere said, and the pictures are
// nobody's: a formula paints them, in coarse dots, so that you see that there is something, but not what.

import { tool } from "./stage.js";
import { calm } from "../ui.js";

tool("ocean", `#version 300 es
precision highp float; in vec2 whole; out vec4 colour;
uniform vec2 window, middle; uniform vec4 eye; uniform float dot_, on, strength, now, sky; // eye: where we are over the wall (u, v, how high), and how far we have tilted our head
float dice(vec2 q) { q = fract(q * vec2(.1031, .1030)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
float noise(vec2 q) { vec2 i = floor(q), f = fract(q); f *= f * (3. - 2. * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + 1.), f.x), f.y); }
const vec3 LAMP = vec3(1., .80, .52);
float box(float x, float half_, float soft) { return clamp((half_ - abs(x)) / soft + .5, 0., 1.); }
// somebody's picture. a: -1 to 1, y points down
vec3 picture(vec2 a, vec2 id) {
  float k = dice(id + 7.), h = dice(id + 13.), g = dice(id + 29.), n = noise(a * 2.3 + id);
  vec3 one = .5 + .5 * cos(6.283 * (h + vec3(0., .33, .67))), two = .5 + .5 * cos(6.283 * (g + vec3(.1, .42, .71)));
  one = mix(vec3(dot(one, vec3(.33))), one, .4) * vec3(1., .94, .84); two = mix(vec3(dot(two, vec3(.33))), two, .36) * vec3(1., .92, .78); // old colours, nothing loud
  if (k < .36) { // somebody
    vec3 skin = mix(vec3(.93, .75, .62), vec3(.42, .27, .19), g); vec3 c = mix(mix(one, vec3(dot(one, vec3(.33))), .35) * .34, one * .55, a.y * .5 + .5);
    float head = length((a - vec2(0., -.22)) / vec2(.34, .44)), hair = length((a - vec2(.02, -.32)) / vec2(.47, .52)), body = length((a - vec2(0., 1.12)) / vec2(.86, .74));
    c = mix(c, two * .3, smoothstep(1.05, .95, hair)); c = mix(c, two * .75, smoothstep(1.04, .96, body)); return mix(c, skin * (1. - .28 * a.x), smoothstep(1.05, .95, head));
  }
  if (k < .6) { // a place
    float hill = .12 + .2 * sin(a.x * 2.6 + h * 9.) + .1 * sin(a.x * 6. + g * 7.), far_ = -.12 + .16 * sin(a.x * 1.9 + g * 11.);
    vec3 c = mix(mix(vec3(.36, .55, .80), one, .35), vec3(.97, .86, .70), smoothstep(-1., .2, a.y)); c = mix(c, vec3(1., .96, .82), smoothstep(.2, .15, length(a - vec2(g - .5, -.45)))); c = mix(c, vec3(.42, .52, .58), smoothstep(far_, far_ + .06, a.y));
    return mix(c, mix(vec3(.24, .38, .18), two * .55, .35) * (1.1 - .4 * a.y), smoothstep(hill, hill + .06, a.y));
  }
  if (k < .76) { // the sea
    float w = -.05 + .1 * h; vec3 c = a.y < w ? mix(vec3(.12, .16, .30), mix(vec3(.96, .62, .38), one, .3), smoothstep(-1., w, a.y)) : mix(vec3(.16, .30, .42), vec3(.05, .12, .20), a.y);
    return c + vec3(.7, .6, .4) * smoothstep(.22, 0., abs(a.x - .3)) * step(w, a.y) * step(.45, dice(floor(a * vec2(9., 16.)) + id));
  }
  if (k < .9) { vec2 c = floor(a * 1.7 + vec2(h, g) * 3.); float d = dice(c + id); return d < .28 ? one : d < .5 ? two : d < .62 ? vec3(.08) : d < .72 ? vec3(.68, .25, .17) : vec3(.86, .82, .72); } // only colours
  vec2 p = a * 2.2 + vec2(0., .6), i = floor(p), f = fract(p) - .5; float d = dice(i + id); // flowers
  vec3 c = mix(vec3(.13, .12, .10), vec3(.28, .20, .14), step(.55, a.y)); if (a.y < .5) c = mix(c, d < .5 ? one : two, smoothstep(.46, .36, length(f + .2 * (d - .5)))); return c;
}
void main() {
  vec2 p = (whole * window - middle) / window.y; float F = .85, c = cos(eye.w), s = sin(eye.w), w = F * c + p.y * s, edge = -F * c / max(s, 1e-4); // edge: the horizon
  float below = smoothstep(0., .0025, w), glow = sky * on;
  vec3 room = vec3(13., 19., 18.) / 255. + LAMP * vec3(.62, .52, .40) * glow * (.5 * exp(-max(edge - p.y, 0.) / .012) + .17 * exp(-max(edge - p.y, 0.) / .085));
  if (w <= 1e-4) { colour = vec4(room, 1.) * strength; return; }
  float t = eye.z / w; vec2 q = eye.xy + vec2(p.x * t, (F * s - p.y * c) * t);
  vec2 cell = floor(q), f = vec2(fract(q.x), 1. - fract(q.y)); float one_ = 1. / window.y / dot_, du = max((t + abs(p.x) * eye.z * s / (w * w)) * one_, .002), dv = max(eye.z * F / (w * w) * one_, .002);
  float r = dice(cell + 3.), away = length(q - eye.xy), lit = smoothstep(r * 1.5, r * 1.5 + .25, on * 13. - log2(1. + away / eye.z * 1.4)); // the lamps go on one after the other, from here to the horizon
  // the frame, the picture in it and the plate below
  vec2 half_ = r < .5 ? vec2(.30 + .05 * dice(cell + 9.), .355) : vec2(.385, .27 + .05 * dice(cell + 9.)); float rim = .034; vec2 a = vec2(f.x - .5 + .06 * (dice(cell + 17.) - .5), f.y - .43);
  float outer = box(a.x, half_.x, du) * box(a.y, half_.y, dv), inner = box(a.x, half_.x - rim, du) * box(a.y, half_.y - rim, dv);
  vec3 wood = r < .56 ? vec3(.66, .47, .21) : r < .76 ? vec3(.34, .21, .12) : r < .9 ? vec3(.17, .16, .16) : vec3(.84, .81, .74);
  float bow = min(half_.x - abs(a.x), half_.y - abs(a.y)) / rim; wood *= .72 + .5 * sin(clamp(bow, 0., 1.) * 3.1416) - .25 * sign(a.y) * step(half_.y - abs(a.y), half_.x - abs(a.x));
  float grain = 12., much = smoothstep(1. / grain * .55, 1. / grain * .2, max(du, dv)); vec2 b = a / (half_ - rim), m = (floor(b * grain * .5) + .5) / (grain * .5); // coarse dots
  vec3 pic = mix(picture(b * .6, cell), picture(m, cell) + .11 * (dice(m * 31. + cell) - .5), max(much, .0));
  vec3 wall = vec3(.105, .100, .088) * (.8 + .4 * noise(q * .7));
  float pool = exp(-dot((a - vec2(0., -.03)) * vec2(1.7, 1.45), (a - vec2(0., -.03)) * vec2(1.7, 1.45)) * 4.2);
  vec3 v = wall * (.35 + 2.9 * pool * LAMP); v *= 1. - .55 * box(a.x - .012, half_.x + .01, .05 + du) * box(a.y - .028, half_.y + .01, .05 + dv) * (1. - outer);
  v = mix(v, wood * LAMP * 1.02, outer); v = mix(v, pic * (.98 - .22 * b.y) * mix(vec3(1.), LAMP, .35), inner);
  // the plate: brass, two little screws, and no name
  vec2 l = vec2(f.x - .5, f.y - .895), at = l / vec2(.15, .036); float plate = box(l.x, .15, du) * box(l.y, .036, dv);
  vec3 brass = mix(vec3(.80, .62, .32), vec3(.52, .37, .16), clamp(at.y * .5 + .5 + .16 * sin(at.x * 2.4 + r * 9.), 0., 1.)) * (1. + .22 * smoothstep(.8, 1., -at.y)); brass += vec3(.35, .30, .2) * exp(-pow((at.x - (r - .5) * 1.4 - .3 * at.y) * 3.2, 2.));
  brass *= 1. - .7 * smoothstep(.55, .3, length((abs(at) - vec2(.88, 0.)) * vec2(4.2, 1.)));
  v = mix(v * (1. - .5 * box(l.x - .006, .158, .02 + du) * box(l.y - .012, .044, .02 + dv)), brass * mix(LAMP, vec3(1.), .4) * 1.12, plate);
  // too far away for single things: then every frame is a spot of light, and in the end only light
  vec2 lod = log2(max(vec2(du, dv) * 1.5, 1.)), k = floor(lod), h = lod - k; vec2 n0 = exp2(k), n1 = n0 * 2.;
  float spark = mix(mix(dice(floor(q / n0) + k), dice(floor(q / vec2(n1.x, n0.y)) + k + vec2(1., 0.)), h.x), mix(dice(floor(q / vec2(n0.x, n1.y)) + k + vec2(0., 1.)), dice(floor(q / n1) + k + 1.), h.x), h.y);
  float calm_ = smoothstep(.5, 5., lod.y); spark = mix(spark * spark * spark * 2.4, .34 + 1.3 * smoothstep(.95, 1., spark), calm_); // glitter, and farther out only a shimmer with a few sparks in it
  vec3 mean = mix(vec3(.31, .225, .14), .62 * picture(vec2(0., .1), floor(q / n0)), .55 * (1. - calm_)) * (.2 + .8 * spark) * (.85 + .3 * noise(q * .045));
  v = mix(v, mean, smoothstep(.13, .5, max(du * .8, dv * .75)));
  float swell = 1. + .20 * sin(q.y * .42 + now * .55 + 5. * noise(q * .055 + 3.)) * smoothstep(4., 30., away);
  v = v * mix(.055, 1.16 * swell, lit) + vec3(13., 19., 18.) / 255. * .92 * (1. - lit); // where no lamp is on, it is as dark as the room
  v += LAMP * vec3(.62, .46, .30) * lit * (.5 * exp(-(p.y - edge) / .012) + .14 * exp(-(p.y - edge) / .06)) * sky; // haze where it all comes together
  colour = vec4(mix(room, v, below), 1.) * strength;
}`);

export const ocean = {
  // u, v: which place of the wall lies in the middle of the picture (as long as we look straight at it). cell: how large one frame is there.
  // tilt: 0 = we stand in front of the wall, 1 = we look along it to the horizon. on: how far the light has come (0 to 1)
  draw(stage, { u, v, cell, tilt, on, strength = 1, now = 0, x, y, sky = 1 }) {
    if (strength <= 0) return;
    const window = [stage.wide, stage.high], high = (0.85 * stage.high) / cell;
    stage.stroke("ocean", 0, 0, stage.wide, stage.high, { window, middle: [x, y], dot_: stage.thick, eye: [u, v, high, tilt], on, strength, now: calm() ? 0 : now % 1000, sky });
  },
};
