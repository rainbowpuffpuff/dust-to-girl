// "So he guesses a bit of everybody. That's a mist." (a part of scene 5)
// The wall of his school comes out of the dark. One portrait after the other gets light, takes off from its place, flies to the small TV and lays itself
// on the glass. What stands there is the real average of everybody who has arrived (make_crowd.py): one is a face, two are a strange person, and 348 are
// a mist. In the end it turns into his own mist, and that's almost the same picture.

import { make } from "../ui.js";
import { portraits } from "./portraits.js";
import { ease, mix, part } from "./time.js";

// in screens, counted from the beginning of his school
const UP = [13.4, 13.62], FIRST = 13.8, LAST = 14.7, OWN = [14.7, 14.8], DOWN = [14.6, 14.9];
const SINK = 0.07, BRIGHT = 0.2, DARK = [0.031, 0.051, 0.047]; // the first one needs this long to sink into the glass. How bright the wall is

const FLY = `#version 300 es
layout(location = 0) in vec2 p; layout(location = 1) in vec4 who; layout(location = 2) in vec4 kind; // who: how many places from the nail, its number, a dice. kind: more dice
uniform vec2 window; uniform float thick; uniform vec4 wall, tv, when; // wall: the nail, the size of one portrait, how bright it is. tv: its middle, the size of its glass, how many come. when: now, the first one is there, the last one is there, which way round they fly
out vec2 q; flat out vec2 place; flat out vec4 look;
float at(float n) { return when.y + (when.z - when.y) * log(max(n, 1.)) / log(tv.w); }
void main() {
  float k = who.z, lands = k < 1.5 ? when.y - ${SINK} : at(k - 1.), takes = mix(.24, .13, smoothstep(1., 60., k)), t = clamp((when.x - lands + takes) / takes, 0., 1.), u = clamp((when.x - lands) / max(at(k) - lands, .03), 0., 1.);
  float fly = smoothstep(.14, 1., t), arc = sin(3.14159 * fly), small = smoothstep(3., 13., k);
  vec2 a = wall.xy + who.xy * wall.z, b = tv.xy + (kind.xy - .5) * tv.z * .62 * small, way = b - a;
  float size = mix(wall.z, tv.z * mix(1., .24, small), fly) * (1. + .22 * arc), lean = (kind.z - .5) * 1.1 * arc;
  vec2 here = mix(a, b, fly) + vec2(-way.y, way.x) * (way.x < 0. ? when.w : 1.) * (.10 + .22 * kind.w) * arc;
  q = (p - .5) * 2.5; vec2 turned = mat2(cos(lean), sin(lean), -sin(lean), cos(lean)) * q; place = who.xy + vec2(12., 7.);
  look = vec4(mix(1., small > 0. ? 0. : 1. / k, smoothstep(.58, 1., t)) * (1. - u) * smoothstep(0., .12, t), mix(.004, .16, fly), size * thick, mix(wall.w, 1., smoothstep(0., .22, t)));
  if (t <= 0. || u >= 1. || wall.w <= 0.) size = 0.; vec2 to = (here + turned * size * .5) / window; gl_Position = vec4(to.x * 2. - 1., 1. - to.y * 2., 0., 1.);
}`;
const LOOK = `#version 300 es
precision highp float; in vec2 q; flat in vec2 place; flat in vec4 look; uniform sampler2D faces; out vec4 colour; // look: how much of it is there, how round its corners are, how large it is, how light
void main() {
  vec2 a = abs(q) - 1. + look.y; float d = length(max(a, 0.)) + min(max(a.x, a.y), 0.) - look.y, e = 1.5 / max(look.z, 2.), in_ = smoothstep(e, -e, d);
  vec3 c = mix(vec3(13., 19., 18.) / 255., texture(faces, (place + .5 + clamp(q, -.985, .985) * .5) / vec2(25., 15.)).rgb, look.w);
  colour = vec4(c * in_, in_ + (1. - in_) * .55 * smoothstep(.24, 0., d) * smoothstep(.3, .9, look.w)) * look.x;
}`;

export const crowd = {
  async load({ stage, image, man }) {
    const { file, pages, order } = await (await fetch("flipbook/crowd.json")).json();
    // the last page is his own mist, so that ours can turn into it
    const sheet = make("canvas", { width: 1280, height: 128 * Math.ceil((pages.length + 1) / 10) }), g = sheet.getContext("2d"), [ours, his] = await Promise.all([image("flipbook/" + file), image("flipbook/" + man.ruin.film)]);
    g.drawImage(ours, 0, 0), g.drawImage(his, 0, 0, 128, 128, (pages.length % 10) * 128, Math.floor(pages.length / 10) * 128, 128, 128);
    stage.film("crowd", sheet, pages.length + 1);
    this.pages = pages;
    this.all = order.length;
    let n = 5;
    const dice = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
    stage.swarm("crowd", FLY, LOOK, new Float32Array(order.map(([x, y], i) => [x, y, i + 1, dice(), dice(), dice(), dice(), dice()]).reverse().flat()), 8); // the first ones lie on top
  },
  on: (s) => s > UP[0] && s < DOWN[1],
  // how many are already in it. Between two whole numbers the next one is just sinking in
  count(s) { return s < FIRST ? part(s, FIRST - SINK, FIRST) : this.all ** part(s, FIRST, LAST); },
  // what stands under the small TV
  name(s) {
    const n = Math.round(this.count(s));
    return n < 1 ? ["What he still sees in it", "", "quiet middle"] : ["A bit of", n < 2 ? "1 face" : n < this.all ? n + " faces" : "everybody", "middle"];
  },
  // what is on the small TV. mist: what he sees himself
  glass(s, mist) {
    const n = this.count(s), { pages } = this, own = ease(s, ...OWN), i = Math.max(0, pages.findLastIndex((p) => p <= n)), j = Math.min(pages.length - 1, i + 1), [a, b] = [pages[i], pages[j]];
    const wb = n > a && b > a ? (b * (n - a)) / ((b - a) * n) : 0, ours = { ...mist, film: "crowd", ...(own > 0 ? { a: pages.length - 1, b: pages.length, wa: 1 - own, wb: own } : { a: i, b: j, wa: 1 - wb, wb }) };
    return n <= 0 ? [[1, mist]] : n < 1 ? [[1, mist], [n, ours]] : [[1, ours]];
  },
  size: ({ home, tiny }, s) => home.wide * (tiny ? 0.27 : 0.19) * (1 + 0.05 * part(s, UP[0], DOWN[1])),
  up: (s) => ease(s, ...UP) * (1 - ease(s, ...DOWN)),
  // the wall far back in the dark
  wall(world, s) {
    const { stage, home } = world;
    portraits.draw(stage, this.size(world, s), home.x, home.y, { nail: 0 });
    stage.veil([13, 19, 18], 1 - BRIGHT * this.up(s));
    this.dark(world, 1.9, 0.75 * this.up(s));
  },
  // a dark place around the small TV, "wide" times as large as it is
  dark({ stage, second: { x, y, wide } }, size, strength, down = 0, flat = 1) {
    const w = wide * size, h = w * flat;
    stage.put("light", x - w / 2, y + down * wide - h / 2, w, h, { strength, tint: DARK });
  },
  // everybody who is on the way. And behind the number it stays dark
  draw(world, s) {
    const { stage, home, second } = world;
    stage.scatter("crowd", this.all, { faces: "wall 2", wall: [home.x, home.y, this.size(world, s), BRIGHT * this.up(s)], tv: [second.x, second.y, second.wide * 0.878, this.all], when: [s, FIRST, LAST, world.words === "all" ? -0.8 : 1] });
    this.dark(world, 1.5, 0.95 * this.up(s), 0.585, 0.34);
    if (world.words !== "all") return;
    // words stand above the small TV, on a phone between the two. Behind them everybody stays dark, too
    const { wide, left, tiny } = world, top = tiny ? home.y + home.wide * 0.5 : 0, end = second.y - second.wide * 0.5, from = tiny ? 0 : left, to = tiny ? wide : home.x - home.wide * 0.5, w = (to - from) * 2.4, h = (end - top) * 2.3;
    stage.put("light", (from + to - w) / 2, (top + end * 0.96 - h) / 2, w, h, { strength: 0.96 * this.up(s), tint: DARK });
  },
};
