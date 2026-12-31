// One TV minus the other. Two TVs, and one slides on top of the other. Where the two glasses lie on each other you see the
// difference: everything that is the same on both is gone (grey), and only what is different is left. Like two slides on a lamp.

import { tool } from "./stage.js";
import { smooth } from "./time.js";

const MINUS = `#version 300 es
precision highp float; precision highp sampler2DArray; in vec2 at; out vec4 colour;
uniform sampler2DArray film; uniform float a, b, much, grey, bare; uniform vec4 under; // under: where the lower glass lies, measured in this one
vec4 curve(float x) { float a = x * x, b = a * x; return vec4(1. - 3. * x + 3. * a - b, 0, 0, 0) / 18. + vec4(0, 16. - 36. * a + 21. * b, 1. + 9. * x + 27. * a - 21. * b, -6. * a + 7. * b) / 18. + vec4(-6. * x + 12. * a - 6. * b, 0, 0, 0) / 18.; }
vec3 page(float n, vec2 uv) {
  vec2 q = uv * 128. - .5, f = fract(q); ivec2 i = ivec2(floor(q)); vec4 cx = curve(f.x), cy = curve(f.y); vec3 sum = vec3(0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) sum += cx[x] * cy[y] * texelFetch(film, ivec3(clamp(i + ivec2(x - 1, y - 1), ivec2(0), ivec2(127)), int(n)), 0).rgb;
  return sum;
}
float rim(vec2 uv) { vec2 q = abs((uv - .5) * .878) - .439 + .054; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .054; }
void main() {
  float glass = rim(at), px = fwidth(at.x) * .8; vec2 q = (at - under.xy) / under.zw; float both = smoothstep(px, -px, rim(q)) * grey;
  vec3 A = page(a, at), c = both > 0. ? mix(A, vec3(.502) + much * (A - page(b, q)), both) : A;
  c *= 1. - .5 * exp(min(glass, 0.) / .016) * (1. - bare);
  c += (1. - c) * .11 * clamp(1. - length((at - vec2(.22, -.08)) / vec2(1.3, .78)) / .46, 0., 1.) * (1. - bare);
  colour = vec4(clamp(c, 0., 1.), 1.) * smoothstep(px, -px, glass);
}`;

tool("minus", MINUS);

export const minus = {
  load: (stage) => stage.brush("minus", MINUS),
  // upper and lower: the places of two TVs { x, y, wide }. a: the page on the upper one, b: the page on the lower one
  draw(world, film, upper, lower, a, b, { much = 1, grey = 1, bare = 0 } = {}) {
    const { stage } = world, g = 0.878, w = upper.wide * g, l = lower.wide * g, light = stage.light({ film, a, wa: 1 }).map((v) => v + (0.5 - v) * grey * Math.max(0, 1 - Math.abs(upper.x - lower.x) / w));
    if (upper.x !== lower.x || upper.y !== lower.y) stage.set({ ...lower, film, a: b, wa: 1, glow: smooth(Math.abs(upper.x - lower.x) / w) }); // when they lie on top of each other, only one of them glows
    stage.set({ ...upper, film, a, wa: 1, light });
    stage.stroke("minus", upper.x - w / 2, upper.y - w / 2, w, w, { film, a, b, much, grey, bare, under: [(lower.x - l / 2 - upper.x + w / 2) / w, (lower.y - l / 2 - upper.y + w / 2) / w, l / w, l / w] });
  },
};
