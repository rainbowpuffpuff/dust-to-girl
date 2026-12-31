// One flash, and in its afterglow a photograph develops as it does in a darkroom: white paper in red light, and the darkest places come first.

import { tool } from "./stage.js";
import { calm } from "../ui.js";
import { ease, part } from "./time.js";

tool("develop", `#version 300 es
precision highp float; in vec2 at; out vec4 colour;
uniform sampler2D photo; uniform float bath, red, strength; // bath: how long it has been in there (0 to 1). red: only the red lamp is on
void main() {
  float wave = (1. - bath) * (1. - bath); vec2 q = at + wave * .0045 * vec2(sin(at.y * 21. + bath * 17.) + .5 * sin(at.x * 13. - bath * 11.), sin(at.x * 17. + bath * 13.));
  vec3 p = texture(photo, clamp(q, .002, .998)).rgb, paper = vec3(.95, .925, .875); float l = dot(p, vec3(.3, .59, .11));
  float there = smoothstep(0., .42, bath * 1.32 - l * .9); // dark places first
  vec3 c = mix(paper, p, there); float grey = dot(c, vec3(.3, .59, .11));
  c = mix(c, vec3(1., .16, .07) * (.05 + .80 * grey), red);
  vec2 far = at - vec2(.5, .42); c *= 1. - red * .62 * smoothstep(.1, .62, dot(far, far) * 1.25); // the red lamp hangs in the middle
  colour = vec4(c, 1.) * strength;
}`);

// how white the whole picture is at place s. Up at once, and then it slowly leaves the eye. Who wants it calm only gets a soft glow
export const flash = (s, at) => (calm() ? 0.2 * ease(s, at - 0.12, at + 0.06) * (1 - ease(s, at + 0.06, at + 0.5)) : s < at ? 0 : s < at + 0.008 ? part(s, at, at + 0.008) : Math.exp(-(s - at - 0.008) / 0.13) * (1 - part(s, at + 0.45, at + 0.6)));

export const develop = (stage, x, y, w, h, { bath, red, strength }) => stage.stroke("develop", x, y, w, h, { photo: "poet", bath, red, strength });
