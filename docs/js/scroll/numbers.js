// The end: she is a picture, he is a file. The picture on the glass of the TV turns into numbers, real ones out of his file. From far away
// she is still there, because every number is as bright as the spot it stands on. From close up there are only numbers.
// In load(): await numbers.load(world). Then numbers.draw(stage, { x, y, wide, high, film, page, turned, near, ... })

import { calm } from "../ui.js";
import { tool } from "./stage.js";

const SIGNS = "0123456789.- ", CELL = [48, 88], DOWN = 104, ACROSS = 184; // a line is as high as 1/104 of the glass, a character 0.565 times as wide as high

tool("numbers", `#version 300 es
precision highp float; precision highp sampler2DArray; in vec2 at, whole; out vec4 colour;
uniform sampler2DArray film; uniform sampler2D glyphs, text;
uniform float page, turned, near, sheen, tall, strength, loose; uniform vec4 hush; // tall: how high a line is on the screen, in real dots. hush: here stand words, so it stays dark (middle and size, in windows)
const vec2 GRID = vec2(${ACROSS}., ${DOWN}.); const float SIGNS = ${SIGNS.length}., HIGH = ${CELL[1]}.;
vec4 curve(float x) { float a = x * x, b = a * x; return vec4(1. - 3. * x + 3. * a - b, 0, 0, 0) / 18. + vec4(0, 16. - 36. * a + 21. * b, 1. + 9. * x + 27. * a - 21. * b, -6. * a + 7. * b) / 18. + vec4(-6. * x + 12. * a - 6. * b, 0, 0, 0) / 18.; }
vec3 her(vec2 uv) {
  vec2 q = uv * 128. - .5, f = fract(q); ivec2 i = ivec2(floor(q)); vec4 cx = curve(f.x), cy = curve(f.y); vec3 sum = vec3(0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) sum += cx[x] * cy[y] * texelFetch(film, ivec3(clamp(i + ivec2(x - 1, y - 1), ivec2(0), ivec2(127)), int(page)), 0).rgb;
  return sum;
}
float dice(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
float round_(vec2 p, float half_, float r) { vec2 q = abs(p) - half_ + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main() {
  vec2 p = (at - .5) * .878; float glass = round_(p, .439, .054), px = fwidth(p.x) * .75, inside = loose > .5 ? 1. : clamp(.5 - glass / px, 0., 1.);
  vec2 q = at * GRID, cell = clamp(floor(q), vec2(0.), GRID - 1.), f = q - cell;
  int sign_ = int(texelFetch(text, ivec2(cell), 0).r * 255. / 16. + .5);
  float lod = max(0., log2(HIGH / tall)), ink = textureLod(glyphs, vec2((float(sign_) + clamp(f.x, .04, .96)) / SIGNS, clamp(f.y, .04, .96)), lod).a;
  ink = mix(ink, sign_ == 12 ? .06 : .27, smoothstep(5., 2.8, tall)); // smaller than that, single characters would only flicker
  vec3 c = her(mix(at, (cell + .5) / GRID, near)); float l = dot(c, vec3(.3, .59, .11));
  // from far away the paper carries part of the picture. From close up it is black, and even the darkest number can still be read
  vec3 letter = mix(c * 1.85 + .03, c * (1.15 + .22 / (l + .12)) + .05, near), paper = c * mix(.6, .05, near);
  float band = exp(-pow((mix(at.y, whole.y, near) - sheen) / mix(.09, .16, near), 2.));
  vec3 v = mix(paper, letter * (1. + .5 * band), ink) + c * band * .07;
  float r = (cell.y / GRID.y) * .74 + dice(cell) * .16, on = smoothstep(r, r + .02, turned), fresh = on * (1. - smoothstep(r + .02, r + .16, turned));
  v = mix(v, vec3(1., .97, .88) * ink + v * (1. - ink), fresh * .8); // just written: bright for a moment
  v *= 1. - .5 * exp(min(glass, 0.) / .016) * (1. - loose);
  vec2 s = (at - vec2(.22, -.08)) / vec2(1.3, .78); v += (1. - v) * .11 * clamp(1. - length(s) / .46, 0., 1.) * (1. - loose) * (1. - near);
  if (hush.z > 0.) v *= 1. - .955 * near * smoothstep(1.18, .72, length(pow(abs((whole - hush.xy) / hush.zw), vec2(1.5))));
  float a = on * inside * strength; colour = vec4(min(v, 1.) * a, a);
}`);

export async function load({ stage, man }) {
  if (stage.has("his numbers")) return;
  const [text] = await Promise.all([fetch("flipbook/" + man.file.numbers).then((a) => a.text()), document.fonts.load('500 80px Recursive', SIGNS).catch(() => 0)]);
  // the characters, white on nothing, each with some air around it
  const [w, h] = CELL, c = Object.assign(document.createElement("canvas"), { width: w * SIGNS.length, height: h }), g = c.getContext("2d");
  (g.font = `560 ${h * 0.86}px Recursive, monospace`), (g.fillStyle = "#fff"), (g.textAlign = "center"), (g.textBaseline = "alphabetic");
  [...SIGNS].forEach((sign, i) => g.fillText(sign, (i + 0.5) * w, h * 0.8));
  // the lines: whole numbers only, one after the other, as many as fit. What is left over at the end becomes a little more air between them
  const all = text.trim().split(/\s+/), page = new ImageData(ACROSS, DOWN), at = new Map([...SIGNS].map((sign, i) => [sign, i * 16]));
  for (let y = 0, n = 0; y < DOWN; y++) {
    const row = [];
    for (let long = 0; long + all[n % all.length].length <= ACROSS; n++) row.push(all[n % all.length]), (long += all[n % all.length].length + 1);
    const air = ACROSS - row.reduce((sum, v) => sum + v.length, 0), gaps = row.length - 1;
    const line = row.map((v, i) => v + " ".repeat(i < gaps ? Math.floor(((i + 1) * air) / gaps) - Math.floor((i * air) / gaps) : 0)).join("").padEnd(ACROSS);
    for (let x = 0; x < ACROSS; x++) page.data.set([at.get(line[x]), 0, 0, 255], (y * ACROSS + x) * 4);
  }
  const sheet = Object.assign(document.createElement("canvas"), { width: ACROSS, height: DOWN });
  sheet.getContext("2d").putImageData(page, 0, 0);
  stage.sheet("his signs", c), stage.sheet("his numbers", sheet);
}

// how large the glass has to be so that this many lines fit into the window from top to bottom
export const large = (high, lines) => (high / lines) * DOWN;

// x, y: the middle of the glass. turned: 0 = still her picture, 1 = only numbers. near: 0 = from far away, 1 = so close that there are only numbers
export function draw(stage, { x, y, wide, high = wide, film, page, turned = 1, near = 0, now = 0, loose = 0, strength = 1, hush = [0, 0, 0, 0] }) {
  if (turned <= 0 || strength <= 0) return;
  const sheen = calm() ? -1 : ((now / 5200) % 1) * 1.7 - 0.35; // the light of an old tube runs down over them
  stage.stroke("numbers", x - wide / 2, y - high / 2, wide, high, { film, page, glyphs: "his signs", text: "his numbers", turned: turned * 1.1, near, sheen, tall: (wide / DOWN) * stage.thick, strength, loose, hush });
}
