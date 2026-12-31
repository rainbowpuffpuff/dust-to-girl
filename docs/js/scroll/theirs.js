// The one in the golden frame, and what they tell us about the machine that made it (a part of scene 4). It starts with dust. It gets wiped, and
// something hangs there: a blur, because the real picture isn't ours to show. How is its head built? The picture opens like a door, and behind it
// there is a safe, and it's locked. Which words made the girl? The paper with the words was only dust. Then a light goes on behind the frame, it
// opens once more, and there stands ours. Nothing is locked there.
//
// Everything here is a formula. The frame is the same one as on the wall (WALL in stage.js), so nobody sees that this one takes over.

import { tool } from "./stage.js";
import { ease, mix, part, smooth } from "./time.js";

// in screens, counted from TABLE in museum.js. Its four questions begin at 0, 1.15, 2.3 and 3.45
const FIRST = [1.26, 1.56], SECOND = [1.5, 1.8], CLEAN = [1.74, 2.12], OPEN = [2.36, 2.86], TRY = [2.92, 3.3], SHUT = [3.36, 3.64], CRUMBLE = [3.98, 4.6], DUSTY = [4.62, 5.2];
const WIDE = 1.92; // how far the picture opens, in radians (110 degrees)

const THEIRS = tool("theirs", `#version 300 es
precision highp float; precision highp int; in vec2 whole; out vec4 colour;
uniform vec2 window, id; // id: its place on the wall, less than nothing: there is no safe behind it
 uniform vec4 spot, wipe, lock; uniform float fine, drop, known; uniform sampler2D real; // known: a film that reports about the picture shows the real one instead of a blur. drop: how far the crumbs fall.  spot: the middle of the frame, the size of its place, how strong. wipe: the two hands, how clean, how crumbled. lock: the door, the dial, the handle, how much of the paper is there
const vec2 HALF = vec2(.355, .425), DIAL = vec2(-.045, -.03), GRIP = vec2(.125, -.03); const float RIM = .052, THICK = .045, EYE = 2.7;
float dice(vec2 q) { q = fract(q * vec2(.1031, .1030)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
vec3 dust(vec2 q) { return clamp(vec3(.42) + .3 * sqrt(-2. * log(1. - vec3(dice(q), dice(q + 41.), dice(q + 83.)) * .9999)) * cos(6.283 * vec3(dice(q + 11.), dice(q + 23.), dice(q + 57.))), 0., 1.); }
float bristles(float x) { float i = floor(x), f = fract(x); return mix(dice(vec2(i, 3.)), dice(vec2(i + 1., 3.)), f * f * (3. - 2. * f)); }
float box(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float in_(float d, float w) { return smoothstep(w, -w, d); }
// ---- the picture in the frame. Something light in front of something dark: that is all we may say
vec3 blur(vec2 uv) {
  vec2 q = (uv - .5) * vec2(1., 1.22); vec3 c = mix(vec3(.205, .195, .18), vec3(.10, .10, .105), smoothstep(-.1, 1., uv.y + .35 * abs(q.x)));
  float body = exp(-pow(length((q - vec2(.03, .66)) / vec2(.44, .34)), 3.2)), head = exp(-pow(length((q - vec2(-.01, -.05)) / vec2(.205, .275)), 2.8));
  c = mix(c, vec3(.37, .335, .30), .85 * body); return mix(c, vec3(.63, .56, .48), .86 * head);
}
float hand(vec2 q, vec2 way, float far_) { // one wipe in a wide arc, like the hand on our own TV
  q *= way; float far = 1.5 - q.y, turn = atan(q.x, far) / .322 * .5 + .5, across = (length(vec2(q.x, far)) - 1.53) / .47, streak = bristles(across * 60. + way.y * 7.);
  return smoothstep(1., .93, abs(across) + .2 * streak * abs(across)) * smoothstep(0., .025, far_ - turn - .05 * streak);
}
vec3 picture(vec2 uv) {
  vec2 dots = vec2(64., 78.), grain = floor(uv * dots), q = ((grain + .5) / dots - .5) * vec2(1., 1.22);
  float open = max(hand(q, vec2(1., 1.), wipe.x), hand(q, vec2(-1., -1.), wipe.y)); open = max(open, step(dice(grain + 5.) * .98 + .01, wipe.z));
  return mix(dust(grain + abs(id) * vec2(97., 131.) + 1.), known > .5 ? texture(real, clamp(uv, .001, .999)).rgb / 1.12 : blur(uv), clamp(open, 0., 1.));
}
vec4 golden(vec2 f, float soft) { // exactly like WALL in stage.js
  float out_ = max(abs(f.x) - HALF.x, abs(f.y) - HALF.y), rim = max(abs(f.x) - HALF.x + RIM, abs(f.y) - HALF.y + RIM), edge = abs(f.x) - HALF.x > abs(f.y) - HALF.y ? sign(f.x) * .5 : sign(f.y), deep = clamp(-out_ / RIM, 0., 1.);
  vec3 wood = vec3(.60, .44, .20) * (.70 + .55 * sin(deep * 3.1416)) * (1. - .22 * edge); wood *= 1. - .45 * smoothstep(.07, .0, abs(deep - .74)) * smoothstep(.004, .0012, fine); wood += vec3(.16, .13, .07) * smoothstep(.10, .0, abs(deep - .40)) * smoothstep(.02, .004, fine);
  vec2 inside = HALF - RIM; vec3 inner = picture((f + inside) / (2. * inside)) * (.55 + .45 * smoothstep(0., .03, -rim));
  return vec4(mix(inner, wood, smoothstep(-soft, soft, rim + soft * .5)) * 1.12, smoothstep(soft, -soft, out_));
}
vec4 behind(vec2 f, float soft) { // the back of a picture: canvas, four pieces of wood and one across
  float out_ = max(abs(f.x) - HALF.x, abs(f.y) - HALF.y), bar = max(-out_ - .075, 0.), mid = abs(f.y) - .032, w = min(min(bar, max(mid, 0.)), 1.);
  vec3 canvas = vec3(.40, .345, .255) * (.90 + .10 * dice(floor(f * 300.))), pine = vec3(.40, .285, .165) * (.86 + .14 * bristles((abs(f.x) > abs(f.y) - .07 ? f.x : f.y) * 190.));
  vec3 c = mix(pine, canvas, smoothstep(.0, .004, w)); c *= 1. - .45 * smoothstep(.022, .0, w) * step(.0005, w); return vec4(c * .8, smoothstep(soft, -soft, out_));
}
// ---- the paper with the words: they were never more than dust. What falls down has been paper and words
vec4 paper(vec2 f) {
  if (lock.w <= 0.) return vec4(0.);
  vec2 q = f - vec2(.0, .412), n = vec2(74., 17.), size = vec2(.40, .092), g = size / n; float a = .022; q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q; vec2 at = q + size * .5; float u = wipe.w;
  float col = floor(at.x / g.x); if (col < 0. || col >= n.x || at.y < 0. || at.y > size.y + .5) return vec4(0.);
  if (u <= 0.) { if (at.y > size.y) return vec4(0.); }
  for (float j = 0.; j < 17.; j++) {
    float when = .16 * (col / n.x) + .10 * (1. - j / n.y) + .30 * dice(vec2(col, j) + 9.), t = max(0., u - when) / (1. - .56), y = (j + .5) * g.y + drop * t * t * (.8 + .4 * dice(vec2(col, j) + 77.));
    if (abs(at.y - y) > g.y * (t > 0. ? .42 : .51)) continue; if (t > 0. && abs(fract(at.x / g.x) - .5) > .42) continue;
    vec2 c = vec2(col, j); float line = step(4.5, j) * step(j, 11.5), x = col - 7., word = line * step(0., x) * step(x, 59.) * (1. - step(13.5, x) * step(x, 17.5)) * (1. - step(34.5, x) * step(x, 38.5));
    vec3 v = mix(vec3(.90, .87, .79) * (.95 + .05 * dice(c + 31.)), dust(c + 400.) * .92, word); v *= 1. - .10 * step(j, .5) - .12 * step(15.5, j); return vec4(v, lock.w * (1. - smoothstep(.55, 1., t)));
  }
  return vec4(0.);
}
// ---- the safe
float high_(vec2 p) {
  float d = box(p, vec2(.218, .262), .016), h = .024 * in_(box(p, vec2(.262, .306), .020), .005) - .026 * in_(abs(d) - .0035, .0028) + .008 * in_(box(p, vec2(.190, .234), .012), .009);
  h += .016 * (in_(box(p - vec2(-.236, -.155), vec2(.0105, .042), .008), .0045) + in_(box(p - vec2(-.236, .155), vec2(.0105, .042), .008), .0045));
  vec2 q = p - DIAL; float r = length(q), a = atan(q.y, q.x) - lock.y; h += .010 * in_(r - .100, .004) + .024 * in_(r - .058 - .0020 * cos(a * 28.), .0055) + .006 * in_(r - .030, .006);
  float c = cos(lock.z), s = sin(lock.z); q = mat2(c, -s, s, c) * (p - GRIP); h += .020 * in_(length(q) - .025, .005) + .024 * in_(box(q - vec2(0., .052), vec2(.0105, .062), .0100), .006); return h;
}
vec4 safe(vec2 p, float light) {
  float all_ = box(p, vec2(.262, .306), .020); if (all_ > .02) return vec4(0.); float e = max(.0012, fine * .8), h = high_(p); vec3 n = normalize(vec3(high_(p - vec2(e, 0.)) - high_(p + vec2(e, 0.)), high_(p - vec2(0., e)) - high_(p + vec2(0., e)), 2. * e));
  vec2 q = p - DIAL; float r = length(q), a = atan(q.y, q.x) - lock.y, brush_ = bristles(p.y * 620. + 3. * sin(p.x * 9.)) * .6 + bristles(p.y * 211.) * .4;
  vec3 steel = vec3(.300, .345, .365) * (.86 + .22 * brush_); float dial = in_(r - .098, .0015), knob = in_(r - .058, .003), cap = in_(r - .029, .003);
  float k = a / 6.2832 * 50., tick = smoothstep(.16, .07, abs(fract(k + .5) - .5)) * step(mod(floor(k + .5), 5.) < .5 ? .071 : .081, r) * step(r, .092);
  vec3 body = mix(steel, vec3(.055, .060, .065), dial); body = mix(body, vec3(.80, .78, .70), tick * dial * (1. - knob)); body = mix(body, vec3(.42, .44, .45), knob); body = mix(body, vec3(.62, .46, .20), cap); body = mix(body, vec3(.93, .91, .84), in_(abs(cos(a)) * r - .0030, .0012) * step(sin(a), 0.) * step(.034, r) * step(r, .054));
  body = mix(body, vec3(.85, .30, .18), in_(max(abs(q.x) - .0045, abs(q.y + .1085) - .006), .0012)); float gap = in_(abs(box(p, vec2(.218, .262), .016)) - .0035, .0014); body *= 1. - .88 * gap;
  vec3 L = normalize(vec3(-.42, -.72, .60)); float d = max(dot(n, L), 0.), shine = pow(max(dot(reflect(-L, n), vec3(0., 0., 1.)), 0.), 16.), sky = .5 - .5 * n.y;
  vec3 c = body * (.20 + 1.00 * d + .35 * sky) + vec3(.95, .90, .78) * shine * mix(.30, .08, dial * (1. - knob)); c *= 1.05 - .55 * smoothstep(-.30, .34, p.y);
  return vec4(c * light, in_(all_, max(.0010, fine)));
}
// ---- the frame is a flat box that hangs on its right edge. We follow the look of our eye through one dot of the screen until it hits the box
vec4 door(vec2 f, vec2 eye, float th) {
  vec3 u = vec3(-cos(th), 0., sin(th)), n = vec3(sin(th), 0., cos(th)), from = vec3(eye, EYE) - vec3(HALF.x, 0., 0.), to = vec3(f - eye, -EYE), o = vec3(dot(from, u), from.y, dot(from, n)), d = vec3(dot(to, u), to.y, dot(to, n));
  d = mix(d, vec3(1e-5), lessThan(abs(d), vec3(1e-5))); vec3 a = (vec3(0., -HALF.y, -THICK) - o) / d, b = (vec3(2. * HALF.x, HALF.y, 0.) - o) / d, first = min(a, b), last = max(a, b); float hit = max(max(first.x, first.y), first.z), end_ = min(min(last.x, last.y), last.z); vec4 c = vec4(0.);
  if (hit < end_ && hit > 0.) {
    vec3 p = o + hit * d; vec2 g = vec2(HALF.x - p.x, p.y);
    if (hit == first.z) c = d.z < 0. ? vec4(golden(g, fine).rgb * mix(1., .62, sin(th)), 1.) : vec4(behind(g, fine).rgb * mix(.45, 1., smoothstep(1.571, 1.95, th)), 1.);
    else { float grain = bristles((hit == first.x ? p.y : p.x) * 260.), deep = -p.z / THICK; c = vec4(vec3(.40, .285, .125) * (.80 + .20 * grain) * (hit == first.x ? .85 : p.y < 0. ? 1.1 : .5) * (1. - .55 * smoothstep(.72, 1., deep)) * (1. + .5 * smoothstep(.12, 0., deep)), 1.); }
  }
  if (d.z < 0.) { vec3 p = o - o.z / d.z * d; vec4 w = paper(vec2(HALF.x - p.x, p.y)); c = c * (1. - w.a) + vec4(w.rgb * mix(1., .62, sin(th)) * w.a, w.a); }
  return c;
}
void main() {
  vec2 p = whole * window, f = (p - spot.xy) / spot.z, eye = (window * .5 - spot.xy) / spot.z; vec4 sum = vec4(0.); float th = lock.x;
  if (abs(f.x) > 1.7 || abs(f.y) > 1.1) discard;
  float shadow = .5 * smoothstep(.09, -.02, max(abs(f.x) - HALF.x, abs(f.y - .03) - HALF.y));
  if (th <= 0.) { // it hangs on the wall
    vec4 g = golden(f, fine); sum = vec4(g.rgb * g.a, g.a) + vec4(0., 0., 0., shadow) * (1. - g.a); vec4 w = paper(f); sum = sum * (1. - w.a) + vec4(w.rgb * w.a, w.a);
  } else {
    if (id.x >= 0.) { float light = .10 + .90 * smoothstep(.15, 1.1, th - .55 * (f.x + .30)), pit = .55 * smoothstep(.10, -.01, box(f - vec2(0., .012), vec2(.262, .306), .02)); vec4 v = safe(f, light); sum = vec4(v.rgb * v.a, v.a); sum += vec4(0., 0., 0., pit) * (1. - sum.a); }
    vec4 c = vec4(0.); for (int k = 0; k < 4; k++) c += door(f + fine * (vec2(k & 1, k >> 1) - .5 + .25 * vec2((k >> 1) * 2 - 1, 1 - (k & 1) * 2)), eye, th) * .25; // four looks for every dot, so that no edge has steps
    sum = sum * (1. - c.a) + c;
  }
  colour = sum * spot.w;
}`);

const TODUST = [0.84, 1.16]; // in a film she hangs there first. "It starts with dust": she falls to dust, and the wipe brings her back

export const theirs = {
  real: null, // the name of the real picture (only in a film, see museum.js)
  // the frame with the real picture in it, on the wall or in front of it
  show(stage, { x, y, size, id, strength = 1 }) {
    if (this.real && strength > 0) stage.stroke("theirs", 0, 0, stage.wide, stage.high, { window: [stage.wide, stage.high], id, spot: [x, y, size, strength], fine: 1 / (size * stage.thick), drop: 0, wipe: [-1, -1, 1, 0], lock: [0, 0, 0, 0], known: 1, real: this.real });
  },
  // s: counted from TABLE. x, y: the middle of the frame. size: how large one place of the wall is. id: which place it is (its dust)
  on: (s) => s > -0.2,
  draw(stage, { x, y, size, id, tiny }, s) {
    const swing = (u) => 1 - (1 - u) ** 2.2, way = part(s, ...TRY), hold = Math.sin(way * Math.PI); // the dial goes right and left, the handle only gives a little
    const open = s < SHUT[0] ? WIDE * swing(smooth(part(s, ...OPEN))) : WIDE * (1 - ease(s, ...SHUT) ** 1.5), back = ease(s, ...DUSTY);
    const far = ([a, b]) => -0.4 + 1.75 * smooth(part(s, a, b)), // at -0.4 the hand is still outside of the picture
      clean = Math.max(part(s, ...CLEAN), this.real ? 1 - part(s, ...TODUST) : 0) * (1 - back);
    stage.stroke("theirs", 0, 0, stage.wide, stage.high, {
      window: [stage.wide, stage.high], id, spot: [x, y, size, 1], fine: 1 / (size * stage.thick), drop: tiny ? 0.2 : 0.62, known: this.real ? 1 : 0, real: this.real || "white",
      wipe: [back > 0 ? -1 : far(FIRST), back > 0 ? -1 : far(SECOND), clean, part(s, ...CRUMBLE)],
      lock: [open < 0.002 ? 0 : open, 2.4 * Math.sin(way * Math.PI * 2) * hold, 0.2 * Math.max(0, Math.sin(way * Math.PI * 4)) * hold, ease(s, -0.18, 0.12)],
    });
  },
  // our own turn, s counted from OWN: how far our TV is there (its light first, it still stands behind the frame), how near it is, and the frame that swings open
  ours: (s) => ({ strength: ease(s, -0.1, 0.22), near: mix(0.8, 1, ease(s, 0.2, 1)) }),
  leave(stage, { x, y, size, id }, s) {
    const open = 2.3 * smooth(part(s, 0.16, 0.86)), off = ease(s, 0.45, 1) * (stage.wide - x + size);
    if (off < stage.wide - x + size) stage.stroke("theirs", 0, 0, stage.wide, stage.high, { window: [stage.wide, stage.high], id: [-id[0], id[1]], spot: [x + off, y, size, 1], fine: 1 / (size * stage.thick), known: 0, real: "white", wipe: [-1, -1, 0, 1], lock: [open < 0.002 ? 0 : open, 0, 0, 0] });
  },
};
