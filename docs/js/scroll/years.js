// Scene 7: his school years. 64 small TVs all over the wall, each with the same dust and the same wish every time, and the
// scroll is his clock: the first second, soup, ghosts, and after ten minutes somebody looks back.

import { make } from "../ui.js";
import { handful } from "../dust.js";
import { clamp, ease, mix, part, smooth, zoom } from "./time.js";
import { talk } from "./talk.js";

const STEP = [0.55, 1.6], SOUP = 1.75, GHOSTS = 2.75, LOOK = 3.75, HOUR = 5.05, NIGHT = 6.3, INTO = [7.55, 8.6], DUST = [8.55, 9.1], END = 9.2;
const GRID = [12, 7], HOLE = [0, 1, 5, 4], MINE = [5, 3]; // columns and rows, the empty place for the words, and where the TV hangs that we know
const SMALL = [8, 8], MINE_SMALL = [3, 3]; // the same on a phone, there the words stand below

// one small TV set, 64 times. The same wood and glass as the large one
const CORNERS = `#version 300 es
layout(location = 0) in vec2 p; layout(location = 1) in vec4 one; // one: column, row, which face, a dice
uniform vec2 window, focus, at; uniform float cell; out vec2 q; flat out vec2 tile; flat out float roll;
void main() {
  q = (p - .5) * 1.7; tile = vec2(mod(one.z, 8.), floor(one.z / 8.)); roll = one.w;
  vec2 here = (at + (one.xy + .5 - focus + q * .86) * cell) / window;
  gl_Position = vec4(here.x * 2. - 1., 1. - here.y * 2., 0., 1.);
}`;
const TV = `#version 300 es
precision highp float; in vec2 q; flat in vec2 tile; flat in float roll; out vec4 colour;
uniform sampler2D now, next; uniform float u, strength, cell, thick, side; uniform vec2 mine;
float dice(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
float round_(vec2 p, float half_, float r) { vec2 q = abs(p) - half_ + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec3 face(sampler2D s, vec2 uv, float in_) { return texture(s, (tile + clamp(uv, in_, 1. - in_)) / 8.).rgb; }
void main() {
  vec2 p = q; float px = .75 / (cell * .86 * thick), wood = round_(p, .5, .075), rim = round_(p, .464, .064), glass = round_(p, .439, .054);
  vec2 uv = p / .878 + .5; float f = smoothstep(0., 1., clamp(u * 1.4 - roll * .4, 0., 1.)), in_ = .6 / side;
  vec3 v = mix(face(now, uv, in_), face(next, uv, in_), f), light = mix(textureLod(now, (tile + .5) / 8., 5.5), textureLod(next, (tile + .5) / 8., 5.5), f).rgb;
  v *= 1. - .5 * exp(min(glass, 0.) / .016); vec2 s = (uv - vec2(.22, -.08)) / vec2(1.3, .78); v += (1. - v) * .11 * clamp(1. - length(s) / .46, 0., 1.);
  float t = dot(p, vec2(.208, .978)) + .5;
  vec3 w = t < .42 ? mix(vec3(.659, .408, .235), vec3(.514, .286, .165), t / .42) : mix(vec3(.514, .286, .165), vec3(.357, .184, .102), (t - .42) / .58);
  w *= (1. + .05 * (dice(vec2(floor(p.y * 260. + sin(p.x * 5.) * 5.), 1.)) - .5)) * (.86 + .22 * roll);
  w = mix(w, vec3(1., .933, .839), .3 * (1. - smoothstep(0., .09, p.y + .5))); w *= 1. - .34 * smoothstep(.38, .5, p.y);
  vec3 black = mix(vec3(.114, .102, .094), vec3(.043, .039, .039), p.y + .5) * (1. - .55 * exp(min(rim, 0.) / .008));
  float a = clamp(.5 - wood / px, 0., 1.), b = clamp(.5 - rim / px, 0., 1.), c = clamp(.5 - glass / px, 0., 1.), far = max(wood, 0.);
  vec3 set = mix(mix(w, black, b), v, c), glow = light * .2 * exp(-far * far * 60.) * smoothstep(.85, .6, max(abs(p.x), abs(p.y)));
  colour = vec4(mix(glow, set, a), mix(.5 * smoothstep(.1, -.03, round_(p - vec2(0., .035), .5, .075)), 1., a)) * strength;
}`;

const say = (seconds) => {
  if (seconds < 60) return `${Math.floor(seconds)} second${Math.floor(seconds) === 1 ? "" : "s"}`;
  if (seconds < 3570) return `${Math.floor(seconds / 60 + 0.02)} minute${seconds < 118 ? "" : "s"}`;
  const hours = Math.floor(seconds / 3600 + 0.02), more = Math.floor(seconds / 60 + 0.5) - hours * 60;
  return `${hours} hour${hours === 1 ? "" : "s"}` + (more > 4 ? ` ${more} min` : "");
};

export default {
  name: "His school years", long: END,
  scenes: [{ id: "years", name: "One night at school", at: 0 }],

  build(layer, pen, { man, says }) {
    const tell = talk(pen, layer, "beside at-school"), shots = man.years, last = shots.at(-1), night = last.seconds > 3 * 3600, millions = last.seen / 1e6, many = millions % 1 > 0.75 ? `Almost ${Math.ceil(millions)}` : `${Math.floor(millions)}`;
    tell("years.first", 0.05, SOUP, "The girl dissolves into dust, and we step back: 64 small TVs all over the wall, and nothing but dust on all of them", [0.05, "Before the training.", [0.5, "Nobody has turned a single screw yet."], [1.05, "This is the best he can do."]]);
    tell("years.soup", SOUP, GHOSTS, "Bright and dark spots on all 64 TVs", [SOUP, "After one minute: soup."]);
    tell("years.ghosts", GHOSTS, LOOK, "Something like heads, blurred and spooky", [GHOSTS, "Two minutes: ghosts."]);
    tell("years.back", LOOK, HOUR, "Faces with eyes, and many of them look at us", [LOOK, "Ten minutes: and somebody looks back."]);
    tell("years.hour", HOUR, NIGHT, "64 painted portraits", [HOUR, "After an hour, he can paint."]);
    tell("years.night", NIGHT, END, "The faces get finer and finer. Then the camera flies into one of the TVs, and dust falls on it",
      night ? [NIGHT, "So he goes on for a whole night.", `${many} million tries. And he was wrong every time. Just a tiny bit less.`] : [NIGHT, "And every single time, he was wrong.", "Just a tiny bit less every time."],
      [INTO[1] - 0.45, "So how good is he now?"]);
    // the clock on the wall, and what it has cost so far
    this.hands = ["hour", "minute"].map((h) => make("i." + h));
    this.time = make("b"), (this.seen = make("span")), (this.power = make("span"));
    this.clock = pen.line(STEP[0] + 0.4, INTO[0] + 0.2, make("div.school-clock", {}, make("div.wall-clock", { "aria-hidden": "true" }, Array.from({ length: 12 }, (_, i) => make("s", { style: { transform: `rotate(${i * 30}deg)` } })), this.hands), make("p", {}, this.time, this.seen, this.power)));
    // What it took, line by line, exactly when somebody says it (rec/says.mjs brings the seconds along)
    const seconds = [...(says ?? [])].map((x) => x.split("@")).find(([id]) => id === "years.specs")?.[1];
    this.when = null;
    if (seconds && !this.specs) {
      this.seconds = seconds.split("_").map(Number);
      this.specs = [["RTX 5070 Ti", "one graphics card"], [`${Math.round(last.seconds / 3600)} hours`, "of training"], ["< 6 GB", "of its memory"], [`${(last.kwh ?? 2.4).toFixed(1)} kWh`, "of electricity"]].map(([large, small]) => make("div", {}, make("b", {}, large), make("span", {}, small)));
      layer.append(make("div.specs", { "aria-hidden": "true" }, this.specs));
    }
    // where we are in his life: [place, seconds]. In between the hands get faster and faster
    const at = (v) => Math.min(v, last.seconds);
    this.life = [[0, 0.01], [STEP[1], 1], [SOUP, 14], [SOUP + 0.45, 60], [GHOSTS - 0.05, 72], [GHOSTS + 0.45, 120], [LOOK - 0.05, 170], [LOOK + 0.6, 600], [HOUR - 0.05, 800], [HOUR + 0.65, 3600], [NIGHT, at(3700)], [INTO[0], last.seconds], [END, last.seconds]];
  },

  // she has got dusty, and the game can begin
  leaves: () => ({ dust: "bet dust", wd: 1 }),

  play(plan) {
    if (!this.specs) return;
    const place = (sec) => { const k = plan.findIndex(([t]) => t >= sec * 1000), [t1, s1] = plan[k] ?? plan.at(-1), [t0, s0] = plan[k - 1] ?? [t1, s1]; return t1 > t0 ? s0 + ((s1 - s0) * (sec * 1000 - t0)) / (t1 - t0) : s1; };
    this.when = this.seconds.slice(0, -1).map((t) => [place(t - 0.12), place(t + 0.3)]), (this.goes = [place(this.seconds.at(-1)), place(this.seconds.at(-1) + 0.4)]), (this.hangs = [place(this.seconds.at(-1) + 0.42), place(this.seconds.at(-1) + 0.9)]);
  },

  async load({ stage, image, man }) {
    const { years, grow } = man;
    stage.film("grown", await image("flipbook/" + grow.film), years.length);
    if (!stage.has("bet dust")) stage.dust("bet dust", handful(man.bet.number, man.dots), man.size);
    for (const [i, p] of years.entries()) stage.sheet("year " + i, (this.sheet = await image("flipbook/" + p.file)));
    this.key = "";
  },

  // who hangs where. The TV that we fly to is one of them, so nobody is there twice
  hang({ stage, tiny, man }) {
    const key = String(tiny);
    if (this.key === key) return;
    this.key = key;
    const [columns, rows] = tiny ? SMALL : GRID, mine = tiny ? MINE_SMALL : MINE, free = [], data = new Float32Array(64 * 4), { which } = man.grow;
    for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) if (tiny || x < HOLE[0] || x >= HOLE[0] + HOLE[2] || y < HOLE[1] || y >= HOLE[1] + HOLE[3]) free.push([x, y]);
    const mineAt = free.findIndex(([x, y]) => x === mine[0] && y === mine[1]), faces = free.map((_, i) => i);
    [faces[mineAt], faces[which]] = [which, faces[which] === which ? mineAt : faces[mineAt]];
    free.forEach(([x, y], i) => data.set([x, y, faces[i], ((i * 7919) % 97) / 97], i * 4));
    stage.swarm("school years", CORNERS, TV, data, 4);
  },

  draw(s, world) {
    const { stage, home, man, wide, high, tiny } = world, { years } = man, last = years.findIndex((p) => p.seconds >= years.at(-1).seconds); // his last page can be there twice, and between two pages with the same time there is nothing to divide
    stage.clear(13, 19, 18);
    this.hang(world);
    if (this.when) {
      const off = ease(s, ...this.goes);
      this.specs.forEach((el, i) => { const on = ease(s, ...this.when[i]); (el.style.opacity = (on * (1 - off)).toFixed(3)), (el.style.transform = `translateX(${((on - 1) * 26).toFixed(1)}px)`); });
      this.clock.style.filter = `opacity(${ease(s, ...this.hangs).toFixed(3)})`; // the clock only hangs there when the list has gone
    }
    // ---- his clock
    const { life } = this, i = Math.min(life.length - 2, Math.max(0, life.findLastIndex((p) => p[0] <= s))), [a, b] = [life[i], life[i + 1]], seconds = zoom(a[1], b[1], part(s, a[0], b[0]));
    const k = Math.max(0, Math.min(last - 1, years.findLastIndex((p) => p.seconds <= seconds))), from = years[k], to = years[k + 1], u = part(Math.log(seconds + 0.3), Math.log(from.seconds + 0.3), Math.log(to.seconds + 0.3)), even = part(seconds, from.seconds, to.seconds);
    const go = +(s >= SOUP); // before the training his clock stands still
    this.tell(go * seconds, go * mix(from.seen, to.seen, even), go * mix(from.kwh || 0, to.kwh || 0, even), from.kwh !== undefined);
    // ---- the camera: from the one TV back to the whole wall, and at the end into the same one again
    const [columns, rows] = tiny ? SMALL : GRID, mine = tiny ? MINE_SMALL : MINE, cell = tiny ? Math.min((wide * 0.97) / columns, (high * 0.47) / rows) : Math.min(wide / columns, high / rows);
    const near = home.wide / (0.86 * cell), back = ease(s, ...STEP), into = ease(s, ...INTO), drift = 1 + 0.05 * part(s, HOUR, INTO[0]), scale = zoom(near, 1, back) * zoom(drift, near, into), // drift: the wall already comes a little closer while the clock runs
      way = clamp((scale - 1) / (near - 1));
    const small = [wide / 2 + (mine[0] + 0.5 - columns / 2) * cell, (tiny ? 62 + (rows * cell) / 2 : high / 2) + (mine[1] + 0.5 - rows / 2) * cell], at = [mix(small[0], home.x, way), mix(small[1], home.y, way)];
    if (scale < near * 0.999) stage.scatter("school years", 64, { at, focus: [mine[0] + 0.5, mine[1] + 0.5], cell: cell * scale, now: "year " + k, next: "year " + (k + 1), u, side: this.sheet ? this.sheet.naturalWidth / 8 : 96, strength: ease(way, 1, 0.55) });
    world.shade = [0, tiny ? ease(scale, 1, 1.5) * (1 - ease(way, 0.8, 1)) : 0]; // on a phone the wall flies past behind the words
    // the one we know, in full size
    if (way > 0.02) {
      const place = { x: at[0], y: at[1], wide: cell * scale * 0.86 }, girl = part(s, 0.02, 0.5), dusty = ease(s, ...DUST), f = smooth(clamp(u * 1.4 - 0.2)), him = { film: "grown", a: k, b: k + 1, wa: 1 - f, wb: f };
      if (s < 0.5) world.tv([[1, world.last], [girl, him]], place);
      else stage.set({ ...place, ...him, wa: him.wa * Math.sqrt(1 - dusty), wb: him.wb * Math.sqrt(1 - dusty), dust: "bet dust", wd: Math.sqrt(dusty), strength: ease(way, 0.02, 0.1) });
    }
  },

  tell(seconds, seen, kwh, known) {
    this.hands[0].style.transform = `rotate(${(seconds / 43200) * 360}deg)`;
    this.hands[1].style.transform = `rotate(${(seconds / 3600) * 360}deg)`;
    const n = seen > 2e6 ? `${(seen / 1e6).toFixed(1)} million` : Math.round(seen / (seen > 1e5 ? 1000 : seen > 1e4 ? 100 : 1)) * (seen > 1e5 ? 1000 : seen > 1e4 ? 100 : 1);
    for (const [el, text] of [[this.time, say(seconds)], [this.seen, `${typeof n === "number" ? n.toLocaleString("en") : n} portraits`], [this.power, known ? `${kwh < 0.095 ? kwh.toFixed(3) : kwh.toFixed(kwh < 1 ? 2 : 1)} kWh of electricity` : ""]]) if (el.textContent !== text) el.textContent = text;
  },
};
