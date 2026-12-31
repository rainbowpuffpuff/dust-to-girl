// One of his pictures (128 x 128 dots) anywhere on the screen, without a TV around it. It comes, goes and changes dot by dot.
// First in load(): faces(stage). Then hang(stage, x, y, w, h, { film, a, b, u }) = page a turns into page b, -1 = nothing.

import { tool } from "./stage.js";

const FACE = tool("face", `#version 300 es
precision highp float; precision highp sampler2DArray; in vec2 at; out vec4 colour;
uniform sampler2DArray film; uniform float a, b, u, bright; uniform vec2 part;
vec4 curve(float x) { float a = x * x, b = a * x; return vec4(1. - 3. * x + 3. * a - b, 0, 0, 0) / 18. + vec4(0, 16. - 36. * a + 21. * b, 1. + 9. * x + 27. * a - 21. * b, -6. * a + 7. * b) / 18. + vec4(-6. * x + 12. * a - 6. * b, 0, 0, 0) / 18.; }
vec4 page(float n, vec2 uv) {
  if (n < 0.) return vec4(0);
  vec2 q = uv * 128. - .5, f = fract(q); ivec2 i = ivec2(floor(q)); vec4 cx = curve(f.x), cy = curve(f.y); vec3 sum = vec3(0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) sum += cx[x] * cy[y] * texelFetch(film, ivec3(clamp(i + ivec2(x - 1, y - 1), ivec2(0), ivec2(127)), int(n)), 0).rgb;
  return vec4(sum, 1.);
}
float dice(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 uv = vec2(.5 + (at.x - .5) * part.x, at.y * part.y), rim = smoothstep(vec2(0), vec2(.012), at) * smoothstep(vec2(0), vec2(.012), 1. - at);
  float r = dice(floor(uv * 128.)) * .86; vec4 c = mix(page(a, uv), page(b, uv), smoothstep(r, r + .14, u));
  colour = vec4(c.rgb * bright, c.a) * rim.x * rim.y;
}`);

export const faces = (stage) => stage.brush("face", FACE);
// frame: this many dots of gold around it. whole: squeeze all of the picture in, otherwise its edges are cut off
export function hang(stage, x, y, w, h, { film, a = -1, b = a, u = 0, bright = 1, frame = 0, whole = false }) {
  if (frame) stage.put("white", x - w / 2 - frame, y - h / 2 - frame, w + 2 * frame, h + 2 * frame, { tint: [0.93, 0.75, 0.26] });
  stage.stroke("face", x - w / 2, y - h / 2, w, h, { film, a, b, u, bright, part: whole ? [1, 1] : w < h ? [w / h, 1] : [1, h / w] });
}
