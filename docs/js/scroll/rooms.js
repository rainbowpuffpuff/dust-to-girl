// The inside of his head as a staircase: on the way down every picture has half as many spots as the one before, on the way up
// twice as many. What you see in a room is what you can really read out of its numbers (insidehead.py). Here are the things that
// lie around in there: the pictures, his notes, and the threads between the spots that talk to each other.

import { make } from "../ui.js";
import { tool } from "./stage.js";

const PICTURE = `#version 300 es
precision highp float; in vec2 at; out vec4 colour;
uniform sampler2D rooms, mask; uniform vec3 a, b; uniform vec2 from; // a, b: where the picture of a room lies on the sheet, and how many spots it has
uniform float turn, some, wave, light, look, paper, strength, sweep;
float dice(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
// flat squares, but with clean edges at every size
vec3 spots(vec3 r, vec2 at) {
  vec2 q = at * r.z - .5, i = floor(q), px = fwidth(at) * r.z, f = clamp((fract(q) - .5) / max(px, vec2(1e-4)) + .5, 0., 1.); vec2 m = vec2(r.z - 1.);
  ivec2 o = ivec2(r.xy), A = o + ivec2(clamp(i, vec2(0), m)), B = o + ivec2(clamp(i + 1., vec2(0), m));
  return mix(mix(texelFetch(rooms, A, 0).rgb, texelFetch(rooms, ivec2(B.x, A.y), 0).rgb, f.x), mix(texelFetch(rooms, ivec2(A.x, B.y), 0).rgb, texelFetch(rooms, B, 0).rgb, f.x), f.y);
}
// every spot is a small lamp: a little brighter in the middle, with a dark line around it
float lamp(float n, vec2 at) {
  vec2 q = at * n, px = fwidth(at) * n, f = abs(fract(q) - .5); float big = smoothstep(.16, .04, px.x), line = .018;
  float rim = max(smoothstep(.5 - line - px.x, .5 - line + px.x * .2, f.x), smoothstep(.5 - line - px.y, .5 - line + px.y * .2, f.y));
  return mix(1., (1.045 - .34 * dot(f, f)) * (1. - .5 * rim), big);
}
void main() {
  if (paper > 0.) { // one of his notes: the same picture, in pencil
    vec2 in_ = (at - .5) / .84 + .5; vec3 sheet = vec3(.955, .93, .855) - .05 * (at.x + at.y);
    if (in_ == clamp(in_, 0., 1.)) { float grey = dot(spots(a, in_), vec3(.3, .59, .11)); sheet = mix(vec3(.17, .16, .2), sheet, smoothstep(.02, .74, grey)); }
    colour = vec4(sheet * light, 1.) * strength; return;
  }
  float n = min(a.z, b.z); vec2 cell = floor(at * n); float r = mix(dice(cell + 3.), distance((cell + .5) / n, from) / 1.42, wave) * .62, u = smoothstep(r, r + .38, turn);
  vec3 c = mix(spots(a, at) * lamp(a.z, at), spots(b, at) * lamp(b.z, at), u);
  if (look > 0.) c *= mix(1., .05 + 1.12 * texelFetch(mask, ivec2(min(at, vec2(.9999)) * 16.), 0).r, look);
  float here = (cell.x + cell.y * n) / (n * n); c *= 1. + .9 * exp(-pow((here - sweep) * n * 2.4, 2.));
  float q = dice(cell + 11.) * .9, seen = some >= 1. ? 1. : smoothstep(q, q + .1, some);
  colour = vec4(c * light, 1.) * seen * strength;
}`;

// a thread from one spot to another, with a light that runs along it: are you there? - yes
const THREAD = [`#version 300 es
in vec2 p; layout(location=1) in vec4 ends; layout(location=2) in vec4 how; // how: strength, when its turn comes, its own dice, 1 = the two eyes
uniform vec2 window; uniform vec4 box; uniform float wide; out vec2 q; flat out vec4 is; flat out vec2 size;
void main() {
  vec2 A = box.xy + ends.xy * box.zw, B = box.xy + ends.zw * box.zw, d = B - A; float len = max(1., length(d)); vec2 along = d / len, up = vec2(along.y, -along.x);
  if (how.w > .5 ? up.y > 0. : dot(up, box.xy + box.zw * .5 - (A + B) * .5) < 0.) up = -up; // they bow towards the middle, the one between the eyes upwards
  float bow = len * (how.w > .5 ? .42 : .24), pad = wide * (how.w > .5 ? 19. : 11.); // room for all of the glow, otherwise it ends at a straight edge
  q = vec2(mix(-pad, len + pad, p.x), mix(-pad, bow + pad, p.y)); is = how; size = vec2(len, bow);
  vec2 at = A + along * q.x + up * q.y; gl_Position = vec4(at.x / window.x * 2. - 1., 1. - at.y / window.y * 2., 0., 1.);
}`, `#version 300 es
precision highp float; in vec2 q; flat in vec4 is; flat in vec2 size; out vec4 colour; uniform float eyes, all, time, wide, strength; uniform vec4 box;
void main() {
  float two = is.w, grown = mix(smoothstep(is.y * .7, is.y * .7 + .3, all), eyes, two); if (grown <= 0.) discard;
  float x = clamp(q.x / size.x, 0., grown), high = 4. * size.y; // x: the place on the thread that lies nearest to this dot. It stops at both ends, so the light ends round
  for (int i = 0; i < 4; i++) { vec2 on = vec2(x * size.x, high * x * (1. - x)), way = vec2(size.x, high * (1. - 2. * x)); x = clamp(x + dot(q - on, way) / dot(way, way), 0., grown); }
  float far = length(q - vec2(x * size.x, high * x * (1. - x)));
  float w = wide * mix(.55 + .75 * is.x, 1.9, two), core = smoothstep(w, w * .35, far), glow = exp(-far * far / (w * w * 14.));
  float there = smoothstep(0., .06, grown), t = fract(time * mix(.23, .31, two) + is.z), run = grown < 1. ? grown : 1. - abs(2. * t - 1.);
  float spark = exp(-pow((x - run) * size.x / (wide * 9.), 2.));
  float a = (core * (.26 + .74 * is.x) + glow * (.05 + .2 * two)) * there * mix(.5, 1., two) + spark * exp(-far * far / (w * w * mix(9., 20., two))) * there * mix(.2 + .4 * is.x, .85, two);
  a *= strength; colour = vec4(vec3(1., .915, .62) * a, a * .35);
}`];

const SPOTS = [64, 64, 32, 32, 16, 16, 8, 8, 8, 16, 16, 32, 32, 64, 64];
const room = (r) => [(r % 8) * 64, Math.floor(r / 8) * 64, SPOTS[r]];

tool("room", PICTURE);

export const rooms = {
  SPOTS,
  async load(world, who) {
    const { stage, image } = world;
    const img = await world.sheet("inside " + who.dust, "flipbook/" + who.film);
    stage.brush("room", PICTURE);
    // the light every picture throws on the stairs
    const c = make("canvas", { width: 512, height: 128 }), g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    this.glow = SPOTS.map((n, r) => {
      const [x, y] = room(r), { data } = g.getImageData(x, y, n, n), sum = [0, 0, 0];
      for (let i = 0; i < data.length; i++) if (i % 4 < 3) sum[i % 4] += data[i];
      return sum.map((v) => v / (n * n) / 255);
    });
    const heard = new ImageData(16, 16);
    who.heard.forEach((v, i) => heard.data.set([v, v, v, 255], i * 4));
    stage.sheet("heard " + who.dust, heard);
    // who talks to whom, at the very bottom
    const { links, from, to } = who.talks["8"], list = [[from, to, 1, 1], ...links.filter(([i, j]) => i !== from || j !== to).map(([i, j, v]) => [i, j, v, 0])], numbers = new Float32Array(list.length * 8);
    const at = (i) => [((i % 8) + 0.5) / 8, (Math.floor(i / 8) + 0.5) / 8], dice = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    list.forEach(([i, j, v, eyes], k) => numbers.set([...at(i), ...at(j), Math.min(1, v * 1.35), dice(k, 1), dice(k, 2), eyes], k * 8));
    stage.swarm("threads", ...THREAD, numbers, 8);
    (this.threads = list.length), (this.who = who);
  },
  // the picture of one room, or on its way from one room to the next. x, y: its upper left corner
  draw({ stage }, x, y, w, a, b = a, { turn = 0, some = 1, wave = 0, from = [0, 1], light = 1, look = 0, strength = 1, sweep = -9 } = {}) {
    stage.stroke("room", x, y, w, w, { rooms: "inside " + this.who.dust, mask: "heard " + this.who.dust, a: room(a), b: room(b), turn, some, wave, from, light, look, paper: 0, strength, sweep });
  },
  // a soft light around it, in its own colours
  shine({ stage }, x, y, w, r, strength) {
    stage.put("light", x - w * 0.42, y - w * 0.42, w * 1.84, w * 1.84, { strength, tint: this.glow[r] });
  },
  // one of his notes. x, y: the middle
  note({ stage }, x, y, w, r, { lean = 0, strength = 1, light = 1, high = 0.02 } = {}) {
    if (strength <= 0) return;
    stage.put("light", x - w * (0.72 - high), y - w * (0.7 - high * 2.5), w * 1.46, w * 1.5, { strength: 0.62 * strength, tint: [0, 0, 0] });
    stage.stroke("room", x - w / 2, y - w / 2, w, w, { rooms: "inside " + this.who.dust, mask: "heard " + this.who.dust, a: room(r), b: room(r), turn: 0, some: 1, wave: 0, from: [0, 1], light, look: 0, paper: 1, strength, sweep: -9 }, lean);
  },
  // the threads. eyes: how far the one between the two eyes has got. all: how many of the others are there
  web({ stage }, x, y, w, eyes, all, seconds, strength = 1) {
    stage.scatter("threads", this.threads, { box: [x, y, w, w], eyes, all, time: seconds, wide: Math.max(1.1, w * 0.0027), strength });
  },
};
