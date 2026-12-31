// Four in the morning. The coat on your chair has a face, until somebody switches on the lamp. And then two kinds of heads: a lump of
// coal and a little heap of sand, and what their shadows are. Both pictures are made of formulas (dev/coat/), nobody has photographed them.

import { tool } from "./stage.js";
import { calm } from "../ui.js";
import { clamp, mix, smooth } from "./time.js";

const WIDE = 16 / 9; // the shape of both pictures
// the dust in the light: where every grain floats, and where it belongs in a face. One face in every head
const FACES = [[0.576, 0.385, 0.0275], [0.8621, 0.4014, 0.036]], EACH = 54; // the middle and the size, in parts of the picture
const MOTES = Array.from({ length: 2 * EACH }, (_, i) => {
  const dice = (k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, [x, y, r] = FACES[i % 2], n = i >> 1;
  const [a, b] = n < 14 ? [(n % 2 ? 0.38 : -0.38) + 0.075 * Math.cos(n * 2.4), -0.26 + 0.11 * Math.sin(n * 2.4)] // the eyes
    : n < 30 ? [0.60 * Math.cos(0.42 + ((n - 14) / 15) * 2.3), 0.02 + 0.56 * Math.sin(0.42 + ((n - 14) / 15) * 2.3)] // the mouth
      : [Math.cos(((n - 30) / 24) * 6.2832), Math.sin(((n - 30) / 24) * 6.2832)]; // and all around
  return { from: [0.44 + 0.53 * dice(1), 0.05 + 0.66 * dice(2)], to: [x + a * r, y + b * r * WIDE], size: 2 + 2.6 * dice(3) ** 2, way: dice(4), light: 0.35 + 0.6 * dice(5), rim: n >= 30 };
});
const EYES = [0.584, 0.2389, 0.6136, 0.2383], CLOCK = [0.806, 0.62]; // where they are in the picture

tool("bedroom", `#version 300 es
precision highp float; in vec2 at; out vec4 colour;
uniform sampler2D night, inhale, day; uniform vec4 eyes; uniform vec2 dial; uniform float awake, lid, breath, lamp, strength, low;
float spot(vec2 p, vec2 c, float r) { vec2 d = (p - c) * vec2(1.7778, 1.); return smoothstep(r, r * .45, length(d)); }
void main() {
  vec3 a = texture(night, at).rgb, dark = mix(a, texture(inhale, at).rgb, breath), wool = texture(night, at + vec2(0., .034)).rgb;
  float look = max(spot(at, eyes.xy, .030), spot(at, eyes.zw, .030)), shut = smoothstep(lid * .026 + .001, lid * .026 - .004, abs(at.y - eyes.y - .002)); // the lids come from above and from below
  dark = mix(dark, min(dark, wool * 1.15), look * (1. - shut));
  float shines = max(look, spot(at, dial, .075)); // what you see before your eyes have got used to the dark
  dark *= mix(vec3(shines), vec3(1.), awake * mix(vec3(.75, .85, 1.), vec3(1.), awake));
  vec3 c = mix(dark, texture(day, at).rgb, lamp);
  c *= mix(1., smoothstep(1., .74, at.y) * smoothstep(.0, .10, at.y), low);
  colour = vec4(c, 1.) * strength;
}`);

export const bedroom = {
  load: (world) => Promise.all([["bed night", "night"], ["bed inhale", "inhale"], ["bed day", "day"], ["two heads", "heads"]].map(([name, file]) => world.sheet(name, `bedroom/${file}.webp`))),

  // where a page-filling picture lies: as large as the window. On a phone it lies above the words, and mid (0 to 1 of its width) is in the middle.
  // near and to: the camera goes closer, and to which place of the picture. cut: how much of what does not fit goes away on the left
  box({ wide, high, tiny, home }, near, to, mid, cut) {
    const h0 = tiny ? home.y + home.wide * 0.5 + 8 : Math.max(high, wide / WIDE), h = h0 * near, w = h * WIDE, x0 = tiny ? wide / 2 - mid * h0 * WIDE : (wide - h0 * WIDE) * cut, y0 = tiny ? 34 : (high - h0) / 2;
    return [x0 + to[0] * (h0 * WIDE - w), y0 + to[1] * (h0 - h), w, h];
  },

  // awake: how much your eyes have got used to the dark. lid: how far its eyes are open. lamp: 0 or 1
  coat(world, { near = 1, awake = 1, lid = 1, lamp = 0, strength = 1 }, now) {
    const still = calm() ? 0 : 0.5 - 0.5 * Math.cos((now / 4600) * 6.2832), blink = calm() ? 1 : 1 - 0.96 * Math.max(0, 1 - Math.abs(((now + 2100) % 4600) - 2300) / 95); // it breathes in and out in 4.6 seconds. And sometimes it blinks
    world.stage.stroke("bedroom", ...this.box(world, near, [0.6, 0.3], 0.69, 0.3), { night: "bed night", inhale: "bed inhale", day: "bed day", eyes: EYES, dial: CLOCK, awake, lid: lid * blink, breath: still, lamp, strength, low: world.tiny ? 1 : 0 });
  },

  heads(world, { near = 1, strength = 1 }) {
    world.stage.put("two heads", ...this.box(world, near, [0.72, 0.42], 0.722, 0.8), { strength, soft: world.tiny ? 0.1 : 0 });
  },

  // Dust is dancing in the light of the lamp, and then it is a face in both of them: two eyes and a mouth. smile: 0 to 1
  dust(world, { near = 1, strength = 1, smile = 0 }, now) {
    const [x, y, w, h] = this.box(world, near, [0.72, 0.42], 0.722, 0.8), { stage, u, tiny } = world, t = calm() ? 0 : now / 1000;
    for (const { from, to, size, way, light, rim } of MOTES) {
      const e = smooth(clamp(smile * 1.5 - way * 0.5)), p = [0, 1].map((k) => mix(from[k] + 0.018 * Math.sin(t * (0.21 + 0.13 * way) + way * 40 + k * 1.9) + 0.007 * Math.sin(t * 0.77 + way * 90 + k), to[k] + 0.0011 * Math.sin(t * 1.3 + way * 70 + k * 2), e));
      const r = size * u * (tiny ? 0.62 : 1) * mix(1, rim ? 1.05 : 1.55, e), px = x + p[0] * w, py = y + p[1] * h;
      stage.put("light", px - r, py - r, 2 * r, 2 * r, { strength: strength * mix(light, rim ? 0.6 : 1, e), tint: [1, 0.84, 0.56] });
    }
  },
};
