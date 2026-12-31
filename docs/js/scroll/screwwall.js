// The wall with all his 31,667,340 screws, for one long flight: sheets that lie inside each other (screwsheets.py has painted them
// out of his numbers), and right at the end the exact numbers of 256 x 256 screws. From those, the graphics card builds real metal:
// yellow ones say "more of this", blue ones "less of this", the dull ones say next to nothing. The slot shows where a screw stands.

import { tool } from "./stage.js";

const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 at, whole; out vec4 colour;
uniform vec2 window; uniform float thick, strength;
const vec3 WALL = vec3(.0510, .0745, .0706), PLATE = vec3(.066, .102, .098), BRASS = vec3(.98, .74, .30), STEEL = vec3(.30, .50, 1.), IRON = vec3(.29, .31, .30);

float dice(vec2 q) { q = fract(q * vec2(.1031, .1030)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
float cloud(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1, 1)), f.x), f.y); }
vec3 metal(float v) { return mix(IRON, v > 0. ? BRASS : STEEL, 1. - exp(-abs(v) * 1.15)); }
const float R = .40;

// the head of one screw, seen from the front. g: where we are, -.5 to .5. e: one dot of the screen. L: where the light comes from
vec4 head(vec2 g, vec2 id, float v, float turned, float e, vec3 L, float fine) {
  float q = length(g), a = smoothstep(R + e, R - e, q);
  if (a <= 0.) return vec4(0.);
  vec2 d = g / max(q, 1e-4), l = normalize(L.xy + 1e-4);
  vec3 T = vec3(-d.y, d.x, 0.), H = normalize(L + vec3(0, 0, 1)), N = normalize(vec3(g * 1.25 + d * 1.5 * smoothstep(.355, .40, q), 1.));
  float turns = fine * (cloud(vec2(q * 210., 1.)) - .5), light = max(0., dot(N, L)), along = dot(T, H);
  float fan = pow(max(0., 1. - along * along * 1.02), 38.) * smoothstep(.02, .16, q) * (1. - smoothstep(.35, .375, q)), rim = smoothstep(.350, .366, q) * smoothstep(.402, .385, q);
  vec3 m = metal(v) * (.90 + .2 * dice(id + 5.));
  vec3 h = m * (.16 + .74 * light) * (1. + .22 * turns) + m * fan * (.62 + .5 * turns) + vec3(1., .97, .9) * fan * fan * .20;
  h += (m * .7 + .16) * rim * pow(max(0., dot(d, l)), 1.6); h *= 1. - .5 * rim * max(0., dot(d, -l));
  h *= 1. - .10 * fine * smoothstep(.72, .80, cloud(vec2(dot(g, vec2(.8, .6)), dot(g, vec2(-.6, .8)) * 26.) * 9. + id * 7.));
  // the slot
  float k = turned; vec2 w = vec2(cos(k) * g.x + sin(k) * g.y, cos(k) * g.y - sin(k) * g.x), lw = vec2(cos(k) * l.x + sin(k) * l.y, cos(k) * l.y - sin(k) * l.x);
  float half_ = .050, in_ = smoothstep(half_ + e, half_ - e, abs(w.y)), wall = smoothstep(.45, 1., -sign(lw.y) * w.y / half_) * abs(lw.y);
  vec3 slot = m * (.045 + .5 * wall * wall) * (1. - .4 * smoothstep(.30, .40, q));
  h = mix(h, slot, in_);
  h += (m * .8 + .1) * smoothstep(.011 + e, .002, abs(w.y * sign(lw.y) - half_ - .008)) * abs(lw.y) * .55 * (1. - rim);
  return vec4(h, 1.) * a;
}`;

const PAINT = HEAD + `
uniform sampler2D far, mid, first, ask, near;
uniform vec4 farBox, midBox, firstBox, askBox;  // where the sheets lie, counted in screws from the one we fly to: left, top, wide, high
uniform vec2 spot, nearAt; uniform float side;  // spot: where the one stands on the page
uniform float cell;                             // how wide one screw is on the page
uniform float day, turn, tiny, wave, hot, dim, lamp, bare; uniform vec3 glass; uniform vec2 ghost; uniform vec3 melt; // melt: how far from the one its piece begins on the left, over how many dots it fades there, and how much
float inside(vec4 box, vec2 r, float soft) { vec2 u = (r - box.xy) / box.zw, e = min(u, 1. - u); return smoothstep(0., soft, min(e.x, e.y)); }
float round_(vec2 p, float half_, float r) { vec2 q = abs(p) - half_ + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
// a sheet that is larger than life: sharp little squares, with clean edges
vec3 squares(sampler2D s, vec4 box, vec2 r, float large) {
  vec2 size = vec2(textureSize(s, 0)), p = (r - box.xy) / box.zw * size;
  if (large <= 1.) return texture(s, p / size).rgb;
  vec2 i = floor(p), f = p - i; f = clamp(f * large, 0., .5) + clamp((f - 1.) * large + .5, 0., .5);
  return textureLod(s, (i + f) / size, 0.).rgb;
}
// one screw in its place on the plate. f: -.5 to .5
vec3 screw(vec2 f, vec2 id, float v, float turned, float e) {
  vec3 L = normalize(vec3(.22 - whole.x, .02 - whole.y, .62)); vec2 l = normalize(L.xy + 1e-4);
  float r = length(f), fine = smoothstep(.02, .004, e);
  // the plate, brushed from left to right, with a groove around every nine that belong together
  vec3 c = PLATE * (.92 + .16 * fine * cloud(vec2(id + f) * vec2(3., 90.)) + .10 * cloud((id + f) * .7));
  vec2 three = abs(fract((id + f + .5) / 3.) - .5) * 3.; float groove = 1.5 - max(three.x, three.y);
  c *= 1. - .55 * smoothstep(.030 + e, .008, groove); c += .035 * smoothstep(.012 + e, 0., abs(groove - .045));
  c *= 1. - .5 * smoothstep(.60, .40, r);
  c *= 1. - .62 * smoothstep(R + .05, R - .06, length(f + l * .02));
  vec4 h = head(f, id, v, turned, e, L, fine);
  return c * (1. - h.a) + h.rgb;
}

void main() {
  float a = 1., g_ = -1.;
  if (glass.z > 0.) {
    g_ = round_((whole * window - glass.xy) / glass.z, .439, .054);
    a = clamp(.5 - g_ * glass.z * thick / .75, 0., 1.);
    if (a <= 0.) discard;
  }
  vec2 r = (whole * window - spot) / cell;       // where this dot of the screen lies, counted in screws from the one
  float px = cell * thick;
  vec3 c = mix(WALL, texture(far, (r - farBox.xy) / farBox.zw).rgb, step(.0001, inside(farBox, r, .001)));
  if (day > 0.) c = mix(c, mix(WALL, texture(first, (r - firstBox.xy) / firstBox.zw).rgb, step(.0001, inside(firstBox, r, .001))), smoothstep(0., .06, day * 1.06 - dice(floor(r / 60.))));
  float m = smoothstep(.26, .52, px) * inside(midBox, r, .07);
  if (m > 0.) c = mix(c, squares(mid, midBox, r, px), m);
  float n = smoothstep(5., 11., px) * inside(vec4(nearAt, side, side), r, .06);
  if (n > 0.) {
    vec2 q = r - nearAt, id = floor(q), f = q - id - .5; vec3 v = texelFetch(near, ivec2(clamp(id, vec2(0), vec2(side - 1.))), 0).rgb;
    bool one = all(equal(id, -nearAt - .5));
    c = mix(c, screw(f, id, v.r, v.r * 1.047 + tiny * v.b * .1 + (one ? turn : 0.), 1. / px), n);
    // two marks at the rim: where the slot stood, and where it stands now
    if (one && ghost.x > 0.) for (int k = 0; k < 2; k++) {
      float w = v.r * 1.047 + (k == 0 ? 0. : turn); vec2 u = vec2(cos(w), sin(w)), t = vec2(abs(dot(f, u)), abs(dot(f, vec2(-u.y, u.x))));
      c = mix(c, k == 0 ? vec3(.62, .66, .64) : vec3(.93, .75, .26), ghost[k] * smoothstep(.006 + .7 / px, .006 - .7 / px, t.y) * smoothstep(.418, .422, t.x) * smoothstep(.482, .478, t.x));
    }
  }
  // the mistake walks back through his head, and everybody gets asked: a bright front, and behind it a red glow
  if (hot > 0.) {
    vec2 u = (r - askBox.xy) / askBox.zw, w = texture(ask, u).rg; float here = step(.0001, inside(askBox, r, .001)), d = wave - w.y, front = exp(-d * d * 420.), after = step(0., d) * exp(-max(d, 0.) * .9);
    c *= 1. - .62 * hot; vec2 o = max(max(-u, u - 1.), 0.); float out_ = exp(-length(o * askBox.zw) / 120.) * hot;
    c += hot * here * w.x * (vec3(1., .20, .09) * after * 1.25 + (vec3(1., .42, .18) * 1.5 + vec3(1., .85, .6) * w.x * 1.3) * front);
    // the glow around it, out of the small and soft versions of the same sheet
    for (int k = 4; k < 7; k++) { vec4 g = textureLod(ask, clamp(u, .001, .999), float(k)); float q = wave - g.y / max(g.b, .02); c += vec3(1., .26, .11) * g.x * exp(-q * q * 60.) * .5 * out_; }
  }
  if (melt.z > 0.) c = mix(c, WALL, melt.z * smoothstep(melt.y, 0., (r.x - melt.x) * cell));
  c *= (1. - dim) * mix(1., .10 + 1.02 * exp(-dot(r, r) * 1.9), lamp);
  if (g_ > -1.) {                                // the same glass as on every TV
    vec2 s = ((whole * window - glass.xy) / glass.z / .878 + .5 - vec2(.22, -.08)) / vec2(1.3, .78);
    c *= 1. - .5 * exp(min(g_, 0.) / .016) * (1. - bare); c += (1. - c) * .11 * clamp(1. - length(s) / .46, 0., 1.) * (1. - bare);
  }
  colour = vec4(c, 1.) * a * strength;
}`;

// one single screw that somebody has taken out of the wall, and its shadow
const SOLO = HEAD + `
uniform float value, turn, lift;
void main() {
  vec2 f = (at - .5) * 1.6; float e = fwidth(f.x);
  vec3 L = normalize(vec3(-.42, -.62, .72)); vec2 l = normalize(L.xy);
  vec4 h = head(f, vec2(3., 8.), value, value * 1.047 + turn, e, L, smoothstep(.02, .004, e));
  float away = length(f + l * .09 * lift), shade = .55 * smoothstep(R + .13 * lift + .01, R - .10 * lift - .01, away);
  colour = (h + vec4(0., 0., 0., shade) * (1. - h.a)) * strength;
}`;

const box = ({ left, top, wide, high }, one) => [left - one.x - 0.5, top - one.y - 0.5, wide, high];

tool("screws", PAINT), tool("one screw", SOLO); // made at the very start of the film, not in the middle of it

export const screwwall = {
  // everything is only fetched once, however often somebody asks
  load({ stage, man, image, kept }) {
    return (kept.screwwall ??= (async () => {
      const { sheets, ask, near } = man.map, at = (f) => image("flipbook/" + f); // the map of his first day (man.map.first) is painted, too, but no scene shows it, so nobody has to load it
      const [far, mid, asked, exact] = await Promise.all([at(sheets[0].file), at(sheets[1].file), at(ask.file), at(near.file)]);
      await Promise.all([stage.slowly("screws far", far), stage.slowly("screws mid", mid), stage.slowly("screws ask", asked)]); // in strips, so that nothing stumbles
      const dots = (img) => {
        const c = Object.assign(document.createElement("canvas"), { width: img.naturalWidth, height: img.naturalHeight }), g = c.getContext("2d", { willReadFrequently: true });
        g.drawImage(img, 0, 0);
        return g.getImageData(0, 0, c.width, c.height);
      };
      // the exact numbers lie in the three colours of a small picture: today, his first day, and how this one lesson pulls at them
      const n = near.side, { data } = dots(exact), numbers = new Float32Array(n * n * 3);
      for (let i = 0; i < n * n; i++) for (let k = 0; k < 3; k++) numbers[i + k * n * n] = ((data[i * 4 + k] - 128) / 127) * near.clip;
      stage.dust("screws near", numbers, n);
      this.value = numbers[(n / 2) * n + n / 2];
      // how many screws lie above and to the left of here? With that we can count them in any window
      const where = dots(asked), w = where.width, h = where.height, sums = new Float64Array((w + 1) * (h + 1));
      for (let y = 0; y < h; y++) for (let x = 0, row = 0; x < w; x++) (row += where.data[(y * w + x) * 4 + 2]), (sums[(y + 1) * (w + 1) + x + 1] = sums[y * (w + 1) + x + 1] + row);
      this.sums = { w, h, sums, many: ask.many, all: sums.at(-1) };
      stage.brush("screws", PAINT), stage.brush("one screw", SOLO);
    })());
  },
  // How many screws can you see? The one stands at x, y, every screw is "cell" wide, and the window goes from left, top to right, bottom
  count({ man }, cell, x, y, left, top, right, bottom) {
    if (!this.sums) return 0;
    const { one, numbers = 0 } = man.map, { w, h, sums, many, all } = this.sums, total = man.numbers || numbers;
    const at = (px, py) => {
      const u = Math.max(0, Math.min(w, ((px - x) / cell + one.x + 0.5) / many)), v = Math.max(0, Math.min(h, ((py - y) / cell + one.y + 0.5) / many)), i = Math.min(w - 1, Math.floor(u)), j = Math.min(h - 1, Math.floor(v));
      const row = (q) => sums[q * (w + 1) + i] * (1 - u + i) + sums[q * (w + 1) + i + 1] * (u - i);
      return row(j) * (1 - v + j) + row(j + 1) * (v - j);
    };
    const n = ((at(right, bottom) - at(left, bottom) - at(right, top) + at(left, top)) / all) * total;
    return Math.min(total, Math.max(1, Math.round(n)));
  },
  // cell: how wide one screw is. x, y: where the one we fly to stands. glass: the TV set we look into. All the rest: see the shader
  draw({ stage, man, wide, high }, cell, x, y, { glass = null, day = 0, turn = 0, tiny = 0, wave = -2, hot = 0, dim = 0, lamp = 0, ghost = [0, 0], soft = 0, strength = 1 } = {}) {
    const { one, sheets, first, near, ask } = man.map;
    if (!this.sums || strength <= 0) return;
    const far = !glass || glass.wide > wide * 2.4, half = glass ? glass.wide * 0.445 : 0;
    const [l, t, r, b] = far ? [0, 0, wide, high] : [Math.max(0, glass.x - half), Math.max(0, glass.y - half), Math.min(wide, glass.x + half), Math.min(high, glass.y + half)];
    stage.stroke("screws", l, t, r - l, b - t, {
      far: "screws far", mid: "screws mid", first: stage.has("screws first") ? "screws first" : "screws far", ask: "screws ask", near: "screws near",
      farBox: box(sheets[0], one), midBox: box(sheets[1], one), firstBox: box(first, one), askBox: box({ left: 0, top: 0, wide: ask.wide, high: ask.high }, one),
      nearAt: [near.left - one.x - 0.5, near.top - one.y - 0.5], side: near.side,
      window: [wide, high], thick: stage.thick, spot: [x, y], cell, day, turn, tiny, wave, hot, dim, lamp, ghost, strength,
      melt: [one.box[0] - one.x - 0.5, wide * 0.34, soft],
      glass: far ? [0, 0, 0] : [glass.x, glass.y, glass.wide], bare: far ? 1 : Math.max(0, Math.min(1, glass.wide / wide - 0.8)),
    });
  },
  // one screw in the hand: x, y is its middle, "wide" is how wide its place in the wall would be. lift: how far it floats above the ground
  solo({ stage, wide, high }, x, y, w, { turn = 0, lift = 1, strength = 1 } = {}) {
    stage.stroke("one screw", x - w * 0.8, y - w * 0.8, w * 1.6, w * 1.6, { window: [wide, high], thick: stage.thick, value: this.value || 1, turn, lift, strength });
  },
};
