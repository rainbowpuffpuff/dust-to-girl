// Whoever sits in front of an old TV when it goes off sees themselves in the dark glass: a head and shoulders, nobody in
// particular (vermeer/you.webp). The last white dot of the TV hangs at an ear, like a pearl.
import { tool } from "./stage.js";
import { calm } from "../ui.js";

tool("you", `#version 300 es
precision highp float; in vec2 at; out vec4 colour;
uniform sampler2D body; uniform float strength, breath;
float dice(vec2 q) { q = fract(q * vec2(.1031, .1030)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
void main() {
  vec2 p = at - .5, q = (p - vec2(0., -.1)) / vec2(.4, .36);
  float light = exp(-dot(q, q)) * smoothstep(.49, .42, max(abs(p.x), abs(p.y))) * (1. - .97 * texture(body, at + vec2(0., breath * smoothstep(.69, .84, at.y))).r) * strength; // the room behind them is not quite dark
  colour = vec4(max(vec3(.262, .247, .218) * light + (dice(gl_FragCoord.xy) - .5) / 255. * smoothstep(0., .02, light), 0.), 0.);
}`);

export const you = {
  load: ({ sheet }) => sheet("you", "vermeer/you.webp"),
  // the middle of the glass, and how wide it is. Whoever sits there breathes: the shoulders go up and down a little, once in four seconds
  draw: (stage, x, y, tv, strength, now) => strength > 0.001 && stage.has("you") && stage.stroke("you", x - tv / 2, y - tv / 2, tv, tv, { body: "you", strength, breath: calm() ? 0 : 0.004 * Math.sin(now / 667) }),
};
