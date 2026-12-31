// The man who paints dragons (a part of scene 12). One frame in warm light. Then everybody types his name, 93,000 copies hang on the wall,
// and nobody finds his any more. (His is the one with the small crack in its frame.)
// The dragon is our own drawing, made by dragon/draw.py. It is nobody's picture and nobody's style.

import { make } from "../ui.js";
import { tool } from "./stage.js";
import { clamp, ease, mix, part, smooth, zoom } from "./time.js";

const ALL = 93000, LESS = 2000; // so often his name was typed, and Picasso's
const PAN = [0, 1.2], SLIP = [3.0, 3.7], MANY = [3.6, 7.4], BLUE = [7.45, 7.85], IN = [8.9, 10.9], LAMP = [10.3, 13.1], OUT = [13.1, 13.5], BACK = [13.5, 14.6];
export const DRAGONS = BACK[1]; // so many screens it takes
const WAY = [[2.3, 1.2], [1.2, -0.9], [-0.9, -0.7], [-2.3, 0.9], [-1.2, 1.5], [0.8, 0.9], [1.9, -0.2]]; // where the warm light looks for him, in frames

const CROWD = tool("dragons", `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; in vec2 whole; out vec4 colour;
uniform sampler2D pen, paint, order, slip; uniform vec4 field, lamp, blue, words; uniform vec2 window, grid, his, typed; uniform vec3 named; uniform float thick, count, day, hush, soft;
vec3 rnd(ivec2 c, int k) { // the same on every graphics card
  uvec3 v = uvec3(uint(c.x + 4096), uint(c.y + 4096), uint(k)) * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return vec3(v >> 8u) / 16777215.;
}
vec3 skin(float h) { return h < .24 ? vec3(.13, .24, .17) : h < .42 ? vec3(.10, .19, .30) : h < .58 ? vec3(.22, .13, .29) : h < .74 ? vec3(.33, .10, .07) : h < .87 ? vec3(.30, .28, .23) : vec3(.08, .27, .28); }
vec3 look(vec3 a, vec3 b, vec3 body, vec3 wing, vec3 moon, vec3 ink) {
  float l = a.g + a.b + b.r + b.g + b.b; vec3 c = vec3(.045, .058, .055) + a.g * body + a.b * wing + b.r * vec3(.52, .38, .17) + b.g * moon + b.b * vec3(.95, .48, .12);
  return mix(c, ink * (.55 + .45 * min(1., l * 1.7)), a.r * .88);
}
float box(vec2 v, vec2 h) { vec2 a = abs(v) - h; return length(max(a, 0.)) + min(max(a.x, a.y), 0.); }
// one slip of paper. row: which line of the sheet it carries, upto: so far it has been typed
vec3 note(vec2 st, float row, float upto, float ls) { vec4 word = textureLod(slip, vec2(st.x, (clamp(st.y, .04, .96) + row) * .5), ls); return mix(vec3(.86, .80, .67) * (1. - .10 * st.y), vec3(.075, .060, .050), word.r * step(st.x, upto)); }
void main() {
  vec2 p = whole * window, q = (p - field.xy) / field.zw, f = fract(q); ivec2 c = ivec2(floor(q)); float dot_ = 1. / (field.w * thick), big = field.w * thick;
  float d0 = length((p - lamp.xy) / lamp.z), fall = exp(-d0 * d0 * 1.25) * lamp.w; vec3 wall = vec3(13., 19., 18.) / 255., light = day * vec3(.93, .97, 1.) + fall * vec3(1.16, .97, .72), col = wall + fall * vec3(.150, .098, .046);
  bool in_ = all(greaterThanEqual(c, ivec2(0))) && all(lessThan(c, ivec2(grid)));
  vec3 lies = in_ ? floor(texelFetch(order, c, 0).rgb * 255. + .5) : vec3(0., 0., 255.); float rank = lies.x + 256. * (lies.y + 256. * lies.z), age = log2(count / (rank + 1.));
  if (in_ && age >= 0.) {
    bool me = rank < .5; float u = me ? 1. : clamp((age - .08) / .85, 0., 1.), born = me ? 1. : smoothstep(0., .22, age), odd = me ? 0. : clamp(log2(rank + 1.) / 7., .3, 1.), wide = field.z / field.w;
    vec3 r1 = rnd(c, 1), r2 = rnd(c, 2), r3 = rnd(c, 3), r4 = rnd(c, 4);
    vec2 v = vec2((f.x - .5) * wide, f.y - .45), P = vec2(.3275, .38), H = P + .04; // the middle of the frame is the middle of v. One unit: the height of a place
    P.x *= wide / .805; H.x = P.x + .04;
    // ---- the picture: his own, or one that came out of the dust: turned around, larger, smaller, bent, other colours
    vec2 w = (v + P) / (2. * P); if (!me) {
      if (r1.x > .5) w.x = 1. - w.x;
      w = (w - vec2(.5, .53)) / mix(1., mix(.94, 1.34, r1.y), odd) + vec2(.5, .53) + (r1.zy - .5) * .07 * odd;
      w += odd * vec2(.040 * sin(w.y * (4. + 4. * r2.x) + 6.28 * r2.y) + .013 * sin(w.y * 17. + 6.28 * r2.z), .030 * sin(w.x * (3.5 + 4. * r2.z) + 6.28 * r3.x));
    }
    float lod = max(0., log2(1740. / (2. * P.y * big))) + (me ? 0. : .5); vec2 in2 = smoothstep(vec2(-.02), vec2(.01), w) * (1. - smoothstep(vec2(.99), vec2(1.02), w));
    vec3 body = mix(vec3(.13, .24, .17), skin(r3.y), odd), wing = mix(vec3(.40, .13, .07), skin(r3.z) * 1.45, odd), moon = mix(vec3(.42, .33, .15), mix(vec3(.20, .30, .42), vec3(.52, .24, .12), r4.x), odd * step(.45, r4.y)), ink = mix(vec3(.96, .78, .42), r4.z < .5 ? vec3(.95, .66, .42) : vec3(.84, .86, .82), odd * abs(r4.z - .5) * 1.7);
    vec3 pic = look(textureLod(pen, w, lod).rgb * in2.x * in2.y, textureLod(paint, w, lod).rgb * in2.x * in2.y, body, wing, moon, ink) * (me ? 1. : mix(1., .8 + .5 * r2.y, odd));
    if (u < 1.) { // it comes out of the dust, dot by dot
      float n = clamp(floor(2. * P.y * big / 5.), 5., 44.); vec2 raw = (v + P) / (2. * P), g = floor(raw * vec2(n * .862, n)), m = (g + .5) / vec2(n * .862, n); vec3 s = rnd(ivec2(g) + c * 64, 7), h = rnd(ivec2(g) + c * 64, 8);
      vec2 mw = w + (m - raw) * vec2(r1.x > .5 && !me ? -1. : 1., 1.); vec3 rough = look(textureLod(pen, mw, log2(1740. / n)).rgb, textureLod(paint, mw, log2(1740. / n)).rgb, body, wing, moon, ink) * 1.5;
      pic = mix(mix(s * s * .95, rough, smoothstep(h.x * .7, h.x * .7 + .12, u)), pic, smoothstep(.7, 1., u));
    }
    // ---- its frame: four pieces of wood that meet in the corners, with a crack in his
    vec2 a = abs(v) - H; float out_ = max(a.x, a.y), frame = clamp(.5 - out_ / dot_, 0., 1.), inside = clamp(.5 - max(abs(v).x - P.x, abs(v).y - P.y) / dot_, 0., 1.), t = clamp(-out_ / .04, 0., 1.);
    vec2 side = a.x > a.y ? vec2(sign(v.x), 0.) : vec2(0., sign(v.y)); float slope = 1. - 2. * smoothstep(.30, .62, t), tilt = dot(side, vec2(-.42, -.9)) * slope;
    vec3 wood = mix(vec3(.62, .44, .19), r4.x < .3 ? vec3(.28, .17, .10) : r4.x < .5 ? vec3(.40, .38, .34) : vec3(.60, .41, .16), odd) * mix(.56 + .06 * dot(side, vec2(-.42, -.9)), .56 + .40 * tilt + .34 * exp(-pow((t - .46) / .10, 2.)) - .30 * smoothstep(.84, 1., t) - .25 * (1. - smoothstep(0., .1, t)), smoothstep(40., 110., big));
    wood *= .94 + .06 * smoothstep(120., 300., big) * sin((a.x > a.y ? v.y : v.x) * 190. + 9. * sin(t * 9. + (a.x > a.y ? v.x : v.y) * 30.));
    if (me) {
      float y = (v.y - P.y) / .04, x = v.x - .205, zig = .0052 * (abs(fract(y * 1.7 + .2) * 2. - 1.) * 2. - 1.) + .010 * (y - .5), w_ = max(.0021, 1.0 * dot_), on = step(0., y);
      float line = on * (1. - smoothstep(w_ * .5, w_ * 1.5, abs(x - zig))), chip = on * step(.62, y) * (1. - smoothstep(-.001, .001, abs(x - .004) - .017 * (y - .62) / .38)), arm = on * (1. - smoothstep(w_ * .4, w_ * 1.2, abs(x - .021 - (y - .45) * .034))) * step(.35, y) * step(y, .78);
      wood = mix(wood * (1. + .35 * on * exp(-pow((x - zig + .0055) / .003, 2.))), vec3(.035, .024, .016), max(line, arm * .8)); frame *= 1. - chip;
    }
    // ---- and a slip of paper with his name. On the first picture there are two of them: what somebody wants, and then his name. The name is what they typed 93,000 times, so all the others only carry that, and his too as soon as there are others
    vec2 S = vec2(.2, .0325), z = v - vec2(me ? -.012 : 0., me ? .4525 : .478), z2 = v - mix(vec2(.014, .5155), vec2(0., .478), named.z); float ls = max(0., log2(156. / (2. * S.y * big))), slip_ = clamp(.5 - box(z, S) / dot_, 0., 1.) * (me ? named.x * (1. - named.z) : u), slip2 = me ? clamp(.5 - box(z2, S) / dot_, 0., 1.) * named.y : 0.;
    vec3 paper = note(z / S * .5 + .5, me ? 0. : 1., me ? typed.x : 1., ls), paper2 = note(z2 / S * .5 + .5, 1., typed.y, ls);
    float shadow = (1. - smoothstep(-.012, .034, box(v - vec2(.012, .020), H))) * .62;
    vec3 all_ = mix(mix(col, col * (1. - shadow), min(1., big / 60.)), wood * light, frame); all_ = mix(all_, pic * light, inside); all_ = mix(all_, paper * light * .92, slip_); all_ = mix(all_, paper2 * light * .92, slip2);
    // ---- from far away: a dot of its middle colour
    float far = 1. - smoothstep(9., 20., big); if (far > 0.) {
      vec3 dot2 = look(textureLod(pen, vec2(.5), 20.).rgb, textureLod(paint, vec2(.5), 20.).rgb, body, wing, moon, ink) * mix(1., .55 + 1.1 * r2.y * r2.y, odd); dot2 += .10 * (r4 - .4) * odd; dot2 = mix(rnd(c, 9) * .8, dot2 * 2.15 + .02, u);
      vec2 W = field.zw * thick, e = f * W, m = vec2(.5), lit = clamp(min(e + .5, W - m) - max(e - .5, m), 0., 1.); all_ = mix(all_, mix(wall, max(dot2, 0.) * light * 1.25, lit.x * lit.y), far); // exactly the part of the pixel that it covers
    }
    // the 2,000 of the other one, for comparison
    if (blue.w > 0.) { vec2 k = vec2(c) - blue.xy; bool b_ = all(greaterThanEqual(k, vec2(0.))) && k.x < blue.z && k.y < ${LESS}. / blue.z; float lum = dot(all_, vec3(.3, .6, .1)); all_ = mix(all_, b_ ? vec3(.30, .62, 1.) * (.42 + 2.1 * lum) : all_ * .62, blue.w); }
    float seen = clamp(max(day, fall) * 4.5, 0., 1.), quiet = hush * (1. - smoothstep(-.35, 1., box(p - words.xy, words.zw) / soft)); col = mix(col, all_, seen * born * (1. - .93 * quiet)); // nothing loud behind the words
  }
  colour = vec4(col, 1.);
}`);

// ---- who comes when: his first, then the three next to it, then in larger and larger circles. Every place gets its number, 0 to 92,999
const orders = {};
function order(cols, rows, [hx, hy]) {
  const n = cols * rows, key = new Uint16Array(n), many = new Uint32Array(65537), rank = new ImageData(cols, rows);
  let seed = 7;
  for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    const dx = x - hx, dy = y - hy, first = dy === 0 && (dx === 0 || dx === 1) ? dx : dy === 1 && (dx === 0 || dx === 1) ? 2 + dx : -1;
    key[i] = first >= 0 ? first : Math.min(65535, 10 + 130 * Math.hypot((dx - 0.5) * 0.805, dy - 0.5) * (0.84 + (0.32 * (seed >>> 8)) / 16777216));
    many[key[i] + 1]++;
  }
  for (let k = 1; k < many.length; k++) many[k] += many[k - 1];
  for (let i = 0; i < n; i++) {
    const r = many[key[i]]++;
    rank.data.set([r & 255, (r >> 8) & 255, r >> 16, 255], i * 4);
  }
  return rank;
}

const ends = [[], []]; // where every letter of the two slips ends, 0 to 1
function slip(font) {
  const c = Object.assign(document.createElement("canvas"), { width: 960, height: 312 }), q = c.getContext("2d"), letters = (text, x, row) => { for (let i = 1; i <= text.length; i++) ends[row].push((x + q.measureText(text.slice(0, i)).width + 3) / 960); };
  q.fillStyle = "#000", q.fillRect(0, 0, 960, 312), (q.fillStyle = "#fff"), (q.font = `500 88px ${font}`), (q.textBaseline = "alphabetic");
  const x = 90, by = x + q.measureText("by").width + 30, bar = 560;
  q.fillText("dragon", x, 106), letters("dragon", x, 0);
  q.fillText("by", x, 262), letters("by", x, 1);
  for (let i = 1; i <= 9; i++) ends[1].push((by + (bar * i) / 9) / 960); // the name: a black bar
  q.fillRect(by, 192, bar, 82);
  return c;
}
const LETTERS = 19; // so many strokes of the keys: dragon, a new slip, by, a space, and the name

export const dragons = {
  counter: null,
  // from: where on the chapter's way it begins
  words(say, line, from) {
    this.counter = make("span.shown.counter", {}, "2");
    say("wall.dragon", from + 0.9, from + SLIP[0] + 0.1, "Further along the dark wall one frame hangs in warm light. In it there is a dragon, drawn with a fine golden pen", "A man in Poland paints dragons.", "His pictures were in the school of the big ones, too.");
    say("wall.dragons", from + MANY[0] + 0.72, from + IN[0] + 0.1, "Somebody types “dragon”, and then his name. Next to the frame a second dragon comes out of the dust, then four, then hundreds, then 93,000. From far away they look like dust themselves", make("span", {}, this.counter, " times his name."), line(from + BLUE[0], from + IN[0] + 0.1, make("div", { data: { beat: "wall.dragons+1" } }, make("p.big", {}, `Picasso got ${LESS.toLocaleString("en")}.`), make("p.label.aside", {}, `That’s how often their names were typed in the first weeks of one of the big ones, 2022. Picasso’s ${LESS.toLocaleString("en")} times or less.`))));
    say("wall.asked", from + IN[1] - 0.35, from + OUT[1] + 0.05, "We go back in and look for his. A warm light wanders over hundreds of dragons, and then it goes out", "Which one is his?", line(from + LAMP[0] + 1.5, from + OUT[1] + 0.05, make("p.big", { data: { beat: "wall.asked+1" } }, "Nobody ever asked him.")));
  },
  async load(world) {
    const { stage, sheet } = world;
    if (stage.has("dragon order")) return;
    await Promise.all([sheet("dragon pen", "dragon/pen.avif"), sheet("dragon paint", "dragon/paint.avif"), document.fonts.load('500 84px "Recursive"', "dragon by")]);
    stage.sheet("dragon slip", slip('"Recursive", "Trebuchet MS", sans-serif'));
    for (const [name, cols, rows, his] of [["dragon order", 465, 200, [249, 97]], ["dragon order tiny", 310, 300, [171, 142]]]) {
      stage.sheet(name, order(cols, rows, his));
      orders[name] = { cols, rows, his };
    }
    stage.brush("dragons", CROWD);
  },
  // how high the number stands (in a film the words next to it are not to be seen, so it has to be measured)
  level({ wide, high, words }) {
    const key = [wide, high, words].join(), r = key === this.key ? null : this.counter.getBoundingClientRect();
    if (r?.height) (this.key = key), (this.at = r.top + r.height * 0.52);
    return this.key === key ? this.at : high * 0.3;
  },
  // how far the camera has gone away from the TV, in dots
  away: (s, { home }) => (ease(s, ...PAN) - ease(s, ...BACK)) * (home.x + home.wide * 0.68),
  draw(s, world) {
    const { stage, home, wide, high, tiny, u: U } = world, name = tiny ? "dragon order tiny" : "dragon order", { cols, rows, his } = orders[name] || {}, away = this.away(s, world), gone = home.x + home.wide * 0.68 - away;
    if (!cols || s <= 0 || s >= DRAGONS) return;
    // ---- how large a place is: his frame as high as the TV, then so small that all 93,000 fit, then near enough to look for him
    const t = part(s, ...MANY), out = 0.62 * t ** 1.55 + 0.38 * smooth(t), back = ease(s, ...IN), dots = Math.min((wide * 0.975 * stage.thick) / cols, (high * (tiny ? 0.56 : 0.945) * stage.thick) / rows / 1.25), w1 = (dots >= 2 ? Math.floor(dots) : dots) / stage.thick, h1 = (dots >= 2 ? Math.round(Math.floor(dots) * 1.25) : dots * 1.25) / stage.thick;
    const c0 = tiny ? home.wide / 0.84 : Math.min((home.wide * 1.02) / 0.84 / world.closer, high * 0.925) * world.closer, c2 = home.wide * (tiny ? 0.36 : 0.27), then = zoom(c0, h1, out), h = back > 0 ? zoom(h1, c2, back) : then, w = h * mix(w1 / h1, 0.805, smooth(Math.log(h / h1) / Math.log(9)));
    // ---- where his frame hangs: next to the TV, then somewhere in the crowd
    const round = (v) => Math.round(v * stage.thick) / stage.thick, x1 = round(wide / 2 - (cols * w1) / 2) + (his[0] + 0.5) * w1, y1 = round((tiny ? high * 0.38 : high / 2) - (rows * h1) / 2) + (his[1] + 0.45) * h1, k = back > 0 ? (h - h1) / (c2 - h1) : (h - h1) / (c0 - h1);
    const near = back > 0 ? [home.x + gone - (tiny ? 1.2 : 2.5) * c2 * 0.805, home.y + (tiny ? 0.75 : 0.9) * c2] : [home.x + gone, home.y], x = mix(x1, near[0], k), y = mix(y1, near[1], k);
    // ---- how many there are. 1, 2, 4, and at the end all of them
    const count = Math.max(1, ALL * (h1 / then) ** 2 * mix(0.2, 2.05, t ** 1.5)), typing = Math.floor(part(s, ...SLIP) * LETTERS + 1e-6), typed = [ends[0][Math.min(6, typing) - 1] ?? 0, ends[1][typing < 10 ? Math.min(typing - 7, 2) - 1 : typing - 9] ?? 0], next = SLIP[0] + ((SLIP[1] - SLIP[0]) * 6) / LETTERS;
    this.counter.textContent = Math.max(2, Math.min(ALL, Math.floor(count))).toLocaleString("en");
    // ---- light: his lamp, then the cold light of all the others, then a warm light that looks for him, and then it is out
    const search = part(s, ...LAMP) * (WAY.length - 1), i = Math.min(WAY.length - 2, Math.floor(search)), g = search - i, at = [0, 1].map((a) => { const [p, q, r, o] = [i - 1, i, i + 1, i + 2].map((j) => WAY[Math.max(0, Math.min(WAY.length - 1, j))][a]); return 0.5 * (2 * q + (r - p) * g + (2 * p - 5 * q + 4 * r - o) * g * g + (3 * q - p - 3 * r + o) * g ** 3); });
    const looks = ease(s, IN[1] - 1.2, IN[1] - 0.2), dark = 1 - ease(s, ...OUT), day = mix(ease(s, MANY[0], MANY[0] + 1.1) * 0.95, 0.10, looks) * dark, own = ease(s, PAN[0] + 0.5, PAN[1] + 0.1) * (1 - 0.55 * ease(s, MANY[0], MANY[0] + 1.1)) * (1 - ease(s, MANY[0] + 0.5, MANY[0] + 2.4));
    const lamp = looks > 0 ? [home.x + gone + at[0] * c2 * 0.805 * (tiny ? 0.6 : 1), home.y + at[1] * c2 * (tiny ? 0.8 : 1), c2 * 1.35, 1.05 * looks * (1 - part(s, ...OUT)) ** 0.7] : [x, y - 0.1 * h, h * 0.64, 1.30 * own];
    const blue = ease(s, ...BLUE) * (1 - ease(s, IN[0] - 0.15, IN[0] + 0.25)), bx = Math.round(cols * (tiny ? 0.65 : 0.79)), by = Math.round(rows * (tiny ? 0.36 : 0.60));
    // the crowd is quiet where words stand (when somebody speaks, it's only the number)
    const lines = ease(s, MANY[0] + 0.5, MANY[0] + 0.9) - ease(s, IN[0] - 0.1, IN[0] + 0.4), hush = world.words === "off" ? 0 : Math.max(lines, world.words === "all" ? ease(s, IN[1] - 0.6, IN[1] - 0.2) - ease(s, ...OUT) : 0);
    const all = world.words === "all", talk = tiny ? [wide / 2, high * (all ? 0.80 : 0.64)] : [world.left + (all ? 172 : 110) * U, all ? high * 0.5 : this.level(world)], reach = tiny ? [wide * 0.6, high * (all ? 0.2 : 0.04)] : all ? [182 * U, 132 * U] : [120 * U, 34 * U];
    stage.stroke("dragons", 0, 0, wide, high, { pen: "dragon pen", paint: "dragon paint", order: name, slip: "dragon slip", window: [wide, high], field: [x - (his[0] + 0.5) * w, y - (his[1] + 0.45) * h, w, h], grid: [cols, rows], his, thick: stage.thick, count, typed, named: [ease(s, SLIP[0] - 0.45, SLIP[0] - 0.05), ease(s, next, next + 0.06), ease(s, MANY[0] + 0.45, MANY[0] + 0.8)], day, lamp, blue: [bx, by, 50, blue], words: [...talk, ...reach], hush, soft: (tiny ? 60 : 88) * U });
    world.sign(x1 + (bx + 25 - his[0] - 0.5) * w1, y1 + (by + LESS / 50 - his[1] - 0.45) * h1 + 10 * U, blue, "Picasso", LESS, "tag middle");
    if (tiny) world.shade = [0.9 * hush, 0];
  },
};
