// A laboratory at night. Somebody very tall lies on a table, under a sheet. Then lightning strikes behind the window, and in its last flicker
// one finger isn't where it was before. All of it is a formula, there isn't a single photo in it. One = the height of the picture

import { tool } from "./stage.js";
import { calm } from "../ui.js";
import { ease, mix, part } from "./time.js";

// ---- the bolt: a line that is broken in the middle again and again, and every time the middle slips to the side. Four branches
const FORKS = 80, bolt = new Float32Array(FORKS * 4), force = new Float32Array(FORKS);
{
  let seed = 1818, n = 0;
  const dice = () => (seed = (seed * 48271) % 2147483647) / 2147483647 - 0.5;
  const crooked = (a, b, times, much) => {
    if (!times) return [a, b];
    const x = b[0] - a[0], y = b[1] - a[1], slip = dice() * much, m = [(a[0] + b[0]) / 2 - y * slip, (a[1] + b[1]) / 2 + x * slip * 0.6 + y * dice() * 0.12];
    return [...crooked(a, m, times - 1, much * 0.92).slice(0, -1), ...crooked(m, b, times - 1, much * 0.92)];
  };
  const add = (line, from, to) => line.slice(1).forEach((p, i) => (bolt.set([...line[i], ...p], n * 4), (force[n++] = mix(from, to, i / (line.length - 1)))));
  const trunk = crooked([-0.035, -0.03], [0.125, 0.66], 5, 0.62), left = crooked(trunk[7], [-0.27, 0.41], 4, 0.62);
  add(trunk, 1, 0.9);
  add(left, 0.55, 0.16), add(crooked(trunk[13], [0.31, 0.45], 4, 0.6), 0.5, 0.14), add(crooked(trunk[19], [-0.02, 0.56], 3, 0.6), 0.42, 0.12), add(crooked(left[8], [-0.17, 0.5], 3, 0.6), 0.26, 0.08);
}

tool("lab", `#version 300 es
precision highp float; in vec2 whole; out vec4 colour;
uniform vec2 window, eye; uniform vec4 bolt[${FORKS}], force[${FORKS / 4}]; uniform float unit, near, thick, now, flash, strike, grip, strength;
const vec3 COLD = vec3(.44, .67, 1.), WARM = vec3(1., .56, .22);
const float TOP = .60, FLOOR = .84, FAR = .52; // the table, where the wall ends, and the horizon of the floor
float px;
float sq(float x) { return x * x; }
float dice(vec2 q) { q = fract(q * vec2(.1031, .1030)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
float noise(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(dice(i), dice(i + vec2(1., 0.)), f.x), mix(dice(i + vec2(0., 1.)), dice(i + 1.), f.x), f.y); }
float cloudy(vec2 q) { float a = .5, v = 0.; for (int i = 0; i < 6; i++) { v += a * noise(q + 17.); q = mat2(1.6, 1.2, -1.2, 1.6) * q; a *= .5; } return v; }
float inside(float d) { return clamp(.5 - d / px, 0., 1.); }
float box(vec2 p, vec2 half_, float r) { vec2 q = abs(p) - half_ + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float stick(vec2 p, vec2 a, vec2 b, float ra, float rb) { vec2 v = b - a; float u = clamp(dot(p - a, v) / dot(v, v), 0., 1.); return length(p - a - v * u) - mix(ra, rb, u); }
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
// ---- the window: a pointed arch with bars
float arch(vec2 p) { return p.y < .60 ? max(length(p - vec2(-.18, .60)), length(p - vec2(.18, .60))) - .60 : max(abs(p.x) - .42, p.y - .80); }
float bars(vec2 p) {
  float x = abs(p.x), a = min(abs(x - .14) - .0062, min(x, abs(x - .28)) - .0030), y = min(abs(p.y - .38) - .0062, abs(fract((p.y - .10) / .14 + .5) - .5) * .14 - .0030);
  return min(a, y);
}
float pane(vec2 p, float soft) { return smoothstep(soft, -soft, arch(p)) * smoothstep(-soft, soft, bars(p)); }
// ---- somebody under a sheet: how high he is at every place. Head, chest, belly, knees, feet
float up(float x, float c, float w, float e) { return exp(-pow(abs((x - c) / w), e)); }
float lies(float x) {
  float a = .106 * up(x, -.298, .050, 4.2) + .005 * up(x, -.292, .014, 2.), b = .128 * up(x, -.135, .118, 2.8), c = .104 * up(x, .02, .13, 3.), d = .086 * up(x, .175, .075, 2.4), e = .064 * up(x, .25, .12, 3.), f = .114 * up(x, .336, .032, 4.) + .006 * up(x, .350, .014, 2.);
  float h = pow(pow(a, 6.) + pow(b, 6.) + pow(c, 6.) + pow(d, 6.) + pow(e, 6.) + pow(f, 6.) + 1e-9, 1. / 6.);
  float s = min(abs(x + .135), min(abs(x - .040), abs(x - .235))); h -= .0075 * exp(-s * s / .00016); // the straps press it down
  return max(h, .012) * smoothstep(-.385, -.365, x) * smoothstep(.392, .372, x);
}
float hem(float x) { return .668 + .007 * sin(x * 21. + 1.) + .005 * sin(x * 57.) + .003 * noise(vec2(x * 90., 3.)); }
float sheet(vec2 p) { float h = lies(p.x), k = (lies(p.x + .002) - lies(p.x - .002)) / .004; return max(max((TOP - h - p.y) / sqrt(1. + k * k), p.y - hem(p.x)), abs(p.x - .002) - .383 - .003 * sin(p.y * 60.)); }
float gear(vec2 p) {
  p -= vec2(.245, .738); float r = length(p), a = atan(p.y, p.x) + .1, tooth = smoothstep(-.35, .35, cos(a * 16.)) * .0085, ring_ = max(r - .052 - tooth, .040 - r);
  float s = abs(fract(a / 1.2566 + .5) - .5) * 1.2566 * r - .0042; return min(min(ring_, max(s, r - .045)), r - .013);
}
float table(vec2 p) {
  vec2 m = vec2(abs(p.x), p.y); float d = box(p - vec2(0., TOP + .011), vec2(.425, .011), .003);
  d = min(d, box(m - vec2(.362, .77), vec2(.0125, .155), .002)); d = min(d, box(m - vec2(.362, .925), vec2(.021, .010), .004)); d = min(d, box(m - vec2(.318, .76), vec2(.008, .138), .002));
  d = min(d, box(p - vec2(0., .868), vec2(.36, .0065), .001)); return min(d, box(p - vec2(.245, .69), vec2(.006, .06), .001));
}
// ---- his hand hangs down. grip: one finger lifts itself
float hand(vec2 p) {
  p -= vec2(-.232, .0); float d = stick(p, vec2(-.004, .63), vec2(.0, .712), .0205, .0138); d = melt(d, stick(p, vec2(.0015, .728), vec2(.004, .752), .0165, .0185), .012);
  float thumb = stick(p, vec2(.013, .727), vec2(.0265 + .003 * grip, .752), .0080, .0066); thumb = min(thumb, stick(p, vec2(.0265 + .003 * grip, .752), vec2(.0275 + .007 * grip, .774), .0066, .0050)); d = melt(d, thumb, .008);
  for (int i = 0; i < 4; i++) {
    float k = float(i), up_ = i == 3 ? grip : .16 * grip; vec2 at = vec2(-.0098 + .0092 * k, .762 + .003 * sin(k * 1.05)); float a = -.10 + .085 * k + 1.02 * up_, bend = .17 - .10 * up_, l = .0205 + .0034 * sin(k * 1.05), r = .0062;
    float f = 1.; for (int j = 0; j < 3; j++) { vec2 to = at + l * vec2(sin(a), cos(a)); f = min(f, stick(p, at, to, r, r * .92)); at = to; a += bend; l *= .80; r *= .92; }
    d = melt(d, f, .0035);
  }
  return d;
}
float solid(vec2 p) { return min(min(sheet(p), table(p)), min(gear(p), hand(p))); } // what throws a shadow
float bricks(vec2 p, out float one) { vec2 q = p / vec2(.150, .070); q.x += .5 * mod(floor(q.y), 2.); vec2 f = abs(fract(q) - .5); one = dice(floor(q) + 40.); return max((f.x - .487) * .150, (f.y - .474) * .070); }

void over(inout vec3 c, vec3 what, float a) { c = mix(c, what, a); }
void main() {
  vec2 q = (whole - .5) * window / unit, p = q / near + eye; px = 1. / (unit * near * thick);
  // ---- behind the glass: clouds, and the light in them
  float way = 9., core = 0., glow = 0.;
  if (flash > .001 || strike > .001) for (int i = 0; i < ${FORKS}; i++) {
    float f = force[i / 4][i % 4], d = stick(p, bolt[i].xy, bolt[i].zw, 0., 0.); way = min(way, d + .10 * (1. - f));
    core = max(core, smoothstep(.0009 + .0036 * f + px, .0009 + .0036 * f - px, d) * (.35 + .65 * f)); glow = max(glow, f * f * (exp(-d * 120.) * .8 + exp(-d * 26.) * .16));
  }
  vec2 far = p * vec2(2.3, 4.4) + vec2(-now * .014, now * .002); float c1 = cloudy(far + 1.4 * cloudy(far * .7 + 5.)), c2 = smoothstep(.28, .74, c1), hole = exp(-dot((p - vec2(-.20, .27)) * vec2(1., 1.35), (p - vec2(-.20, .27)) * vec2(1., 1.35)) * 11.);
  vec3 sky = mix(vec3(.010, .024, .036), vec3(.060, .118, .158), c2) * (.62 + 1.25 * hole + .35 * p.y);
  sky += flash * COLD * (.05 + .80 * c2 * c2 + .14 * c2) * (.42 + .95 * exp(-way * 5.));
  sky += strike * (COLD * glow * 1.5 + vec3(.86, .94, 1.) * core * 12.);
  float hill = .762 - .045 * exp(-sq((p.x - .26) / .15)) - .03 * noise(vec2(p.x * 7., 1.)) - .006 * noise(vec2(p.x * 70., 2.)); over(sky, vec3(.003, .007, .009) + flash * vec3(.002, .004, .008), inside(hill - p.y));
  vec2 cell = floor((p + vec2(.0, -.10)) / .14 + .5); sky *= .90 + .20 * dice(cell + 9.);
  // ---- the wall around it, and its thick edge
  float d = arch(p), one, joint = bricks(p, one), grain = .72 + .5 * noise(p * vec2(60., 90.)) * noise(p * 14.) + .16 * one;
  vec2 lamp = p - vec2(.700, .372); float warm = 1. / (1. + 34. * dot(lamp, lamp)); // a small lamp on the wall
  vec3 stone = vec3(.115, .165, .150) * grain * mix(1., .62, smoothstep(-.0026, .0006, joint)), c;
  vec3 light = vec3(.030, .046, .046) + vec3(.06, .11, .14) * exp(-d * 8.) * .75 + WARM * warm * .50 + flash * COLD * (.030 + .80 * exp(-d * 17.));
  c = stone * light * mix(.55, 1., smoothstep(0., .03, abs(p.y - FLOOR)));
  float edge = inside(d - .036), wide_ = clamp(d / .036, 0., 1.); over(c, vec3(.17, .22, .22) * (.75 + .35 * grain) * (vec3(.085, .16, .21) * (1.15 - .75 * wide_) + flash * COLD * (2.1 - 1.7 * wide_)), edge); c *= 1. - .55 * exp(-sq((d - .038) / .004));
  float glass = inside(d) * (1. - inside(bars(p))); over(c, vec3(.005, .009, .010) + flash * COLD * .012, inside(d)); over(c, sky, glass);
  c += strike * COLD * glow * .12 * inside(d) + flash * COLD * .035 * exp(-max(d, 0.) * 7.); // it dazzles a little
  // ---- the floor. The light comes through the window and lies down on it, with everything that stands in its way
  if (p.y > FLOOR - px) {
    float z = 1. / (p.y - FAR), x = p.x * z, b = 3.125 - z, t = 2.44 - z; vec2 w = vec2((x + b * .24) / 3.125, FAR + (1. - b * 1.55) / 3.125), s = vec2((x + t * .24) / 2.44, FAR + (1. - t * 1.55) / 2.44);
    float lit = pane(w, .004), shade = t > 0. ? smoothstep(-.002, .003, solid(s)) : 1., plank = abs(fract(x / .30) - .5) * .30, id = floor(x / .30);
    vec3 wood = vec3(.135, .115, .090) * (.62 + .45 * dice(vec2(id, 8.)) + .40 * noise(vec2(x * 46., z * 5. + id * 9.))) * mix(.35, 1., smoothstep(.0, .010, .15 - plank));
    float mirror = pane(vec2(p.x + .006 * noise(vec2(x * 30., z * 9.)), FLOOR - (p.y - FLOOR) * 1.5 - .03), .022), foot = 1. - .55 * exp(-sq((p.y - .925) / .035)) * smoothstep(.47, .33, abs(p.x));
    vec3 g = wood * (vec3(.040, .062, .066) + WARM * .20 / (1. + 9. * dot(p - vec2(.70, .84), p - vec2(.70, .84))) + flash * COLD * (.06 + 1.75 * lit * shade)) + mirror * (vec3(.012, .024, .032) + flash * COLD * .06);
    over(c, g * foot, inside(FLOOR - p.y));
  }
  // ---- a shelf with three glasses, and the lamp
  vec2 j = p - vec2(-.700, .430); float jars = min(box(j - vec2(-.052, -.036), vec2(.020, .034), .008), min(length(j - vec2(.010, -.024)) - .024, box(j - vec2(.010, -.060), vec2(.007, .022), .002))); jars = min(jars, box(j - vec2(.066, -.026), vec2(.015, .024), .005));
  over(c, vec3(.016, .030, .032) + (vec3(.05, .09, .10) + flash * COLD * .8) * exp(min(jars, 0.) * 230.) * .72, inside(jars)); float board = box(j - vec2(0., .007), vec2(.112, .006), .001);
  over(c, vec3(.030, .024, .018) + flash * COLD * .05 + vec3(.02, .035, .04) * smoothstep(.004, .0, j.y - .001), inside(board));
  float iron = min(box(lamp - vec2(0., -.040), vec2(.021, .005), .002), min(box(lamp - vec2(0., .034), vec2(.021, .006), .002), box(lamp - vec2(0., -.056), vec2(.009, .012), .004))); iron = min(iron, abs(length(lamp - vec2(0., -.074)) - .010) - .0016); iron = min(iron, box(vec2(abs(lamp.x) - .0185, lamp.y), vec2(.0014, .036), 0.));
  vec2 fl = (lamp - vec2(0., .012)) * vec2(1., .55); float burn = .93 + .05 * sin(now * 7.3) * sin(now * 2.9); c += WARM * burn * (.85 * exp(-dot(fl, fl) * 14000.) * 3.2 + .16 * inside(box(lamp, vec2(.0185, .036), .002)) + .055 * exp(-length(lamp) * 13.)); over(c, vec3(.020, .013, .007), inside(iron));
  // ---- two poles of brass, with a coil around each
  for (float side = -1.; side < 2.; side += 2.) {
    vec2 m = p - vec2(.530 * side, 0.); float rod = box(m - vec2(0., .62), vec2(.0078, .29), .0), ball = length(m - vec2(0., .318)) - .0300, coil = box(m - vec2(0., .585), vec2(.0235, .088), .004), base = min(box(m - vec2(0., .915), vec2(.050, .013), .003), box(m - vec2(0., .893), vec2(.030, .011), .003)), cap = min(box(m - vec2(0., .490), vec2(.031, .0065), .002), box(m - vec2(0., .680), vec2(.031, .0065), .002));
    vec2 l = vec2(m.x * side, m.y); float a = inside(min(min(rod, ball), min(coil, min(base, cap)))), r = ball < px ? .030 : coil < px ? .0235 : cap < px ? .031 : base < px ? .05 : .0078, n = clamp(m.x / r, -1., 1.), turn = coil < px ? .35 + .65 * pow(abs(sin((m.y + m.x * .12) * 330.)), .7) : 1.;
    float spot = ball < px ? exp(-dot(m - vec2(.010, .308), m - vec2(.010, .308)) * 9000.) : exp(-sq((n - .42) / .20)), rim = ball < px ? smoothstep(-.012, 0., ball) * smoothstep(.2, -.8, n * side) : smoothstep(-.35, -.95, n * side);
    vec3 brass = vec3(.78, .47, .17) * (vec3(.045, .052, .050) + WARM * spot * (side > 0. ? .62 : .26) + vec3(.05, .09, .12) * (.4 + 2.2 * rim) + flash * COLD * (.10 + 3.2 * rim)) * turn; over(c, brass, a);
    c += flash * COLD * .22 * exp(-max(ball, 0.) * 55.) * (1. - a);
    float u = clamp((.500 - l.x - side * 0. - .0) / .10, 0., 1.), rope = 1.; vec2 e = vec2(p.x * side, p.y); u = clamp((.522 - e.x) / (.522 - .420), 0., 1.); rope = abs(e.y - (.348 + (TOP + .004 - .348) * u + .30 * u * (1. - u))) / sqrt(1. + 14. * (1.2 - u) * (1.2 - u)) - .0019; // a wire down to the table
    if (e.x > .418 && e.x < .524) over(c, vec3(.010, .011, .010) + flash * COLD * .03, inside(rope));
  }
  // ---- the table
  d = table(p); vec2 m = vec2(abs(p.x), p.y); float wood = .7 + .5 * noise(p * vec2(20., 160.)), rim = smoothstep(-.0045, 0., d);
  over(c, vec3(.085, .058, .038) * wood * (vec3(.09, .12, .13) + WARM * warm * .55 + flash * COLD * .10) + rim * (vec3(.006, .011, .014) + flash * COLD * .10) + smoothstep(.0035, .0, p.y - TOP) * inside(p.y - TOP - .004) * (vec3(.03, .055, .07) + flash * COLD * 1.1), inside(d));
  d = gear(p); over(c, vec3(.55, .34, .13) * (vec3(.030, .038, .040) + WARM * warm * .20 + smoothstep(-.004, 0., d) * (vec3(.045, .075, .09) + flash * COLD * .55)), inside(d));
  // ---- his hand. Somebody has sewn it on
  d = hand(p); if (d < .01) {
    float edge_ = exp(d * 210.), seam = p.y - .703 - 30. * sq(p.x + .232), st = abs(fract((p.x + .232) / .0056) - .5) * .0056; vec3 skin = vec3(.40, .45, .33) * (.85 + .3 * noise(p * 300.));
    skin *= 1. - .72 * max(smoothstep(.0011 + px, .0011 - px, abs(seam)), smoothstep(.0008 + px, .0008 - px, st) * smoothstep(.0052, .0044, abs(seam)));
    c = mix(c, skin * (vec3(.050, .078, .086) + vec3(.12, .20, .24) * edge_ + flash * COLD * (.05 + 1.5 * edge_ * edge_)) * smoothstep(.655, .70, p.y), inside(d));
  }
  // ---- the sheet, and the straps over it
  d = sheet(p); if (d < .01) {
    float h = lies(p.x), top = TOP - h, slope = (lies(p.x + .004) - lies(p.x - .004)) / .008, v = clamp((p.y - top) / max(h, .02), 0., 1.), down = smoothstep(TOP - .012, TOP + .012, p.y);
    vec2 a = vec2(p.x * 34. + 7. * noise(p * vec2(14., 22.)), p.y * 9.), b = vec2(p.x * 15. + p.y * 24. * clamp((p.x + .04) * 9., -1., 1.), p.y * 30. - p.x * 9.); float e = .10;
    float fold = mix(noise(b) - noise(b + e), noise(a) - noise(a + vec2(e, 0.)), down) / e, soft = mix(noise(b), noise(a), down);
    float back = pow(1. - v, 3.2) * (1. - down), front = .5 + .5 * clamp(-slope * .55 * (1. - v) + fold * .80, -1., 1.); // back: the light of the window comes over him. front: what the room gives back, from the right
    vec3 cloth = vec3(.66, .70, .68) * (.95 + .05 * noise(p * vec2(420., 420.)));
    vec3 l = vec3(.020, .034, .040) * (.5 + 1.1 * front) + vec3(.16, .27, .33) * back * (.75 + .5 * front) + WARM * warm * .26 * front * front + flash * COLD * (.012 + .055 * front * front + 1.5 * back * back + down * .13 * soft * front);
    l *= 1. - .45 * exp(-sq((p.y - TOP - .001) / .0035)) ; l += exp(d * 420.) * (vec3(.05, .085, .10) + flash * COLD * 1.6) * (1. - down);
    vec3 s = cloth * l; float near_ = 9., at = 0.;
    for (int i = 0; i < 3; i++) { float x = (i == 0 ? -.135 : i == 1 ? .040 : .235) + .006 * sin(v * 3.), k = abs(p.x - x); if (k < near_) near_ = k, at = p.x - x; }
    s *= 1. - .5 * exp(-sq(max(near_ - .011, 0.) / .005)) * smoothstep(.64, .62, p.y);
    float strap = inside(max(near_ - .0110, p.y - .640)); s = mix(s, vec3(.050, .030, .018) * (vec3(.10, .13, .14) + WARM * warm * .9 + flash * COLD * .25) + (vec3(.020, .034, .042) + flash * COLD * .16) * back + vec3(.004, .005, .005) * smoothstep(.0080, .0095, near_), strap);
    vec2 k = vec2(at, p.y - .572); float buckle = abs(box(k, vec2(.0135, .0095), .002)) - .0019; buckle = min(buckle, box(k, vec2(.0012, .009), 0.)); s = mix(s, vec3(.85, .55, .22) * (vec3(.07, .08, .075) + WARM * (.16 + .5 * smoothstep(.004, -.009, k.y)) * (.35 + warm) + flash * COLD * .30), inside(buckle));
    over(c, s, inside(d));
  }
  c *= 1. - .62 * smoothstep(.42, 1.12, length(q * vec2(.92, 1.12)));
  c = pow(1. - exp(-c * 1.55), vec3(1. / 2.2)); c += (dice(gl_FragCoord.xy) - .5) / 255.;
  colour = vec4(max(c, 0.), 1.) * strength;
}`);

const hit = (s, at, stay, gone) => (s < at ? 0 : part(s, at, at + 0.003) * Math.exp(-Math.max(0, s - at - stay) / gone) * (1 - part(s, at + stay + gone * 3, at + stay + gone * 4))); // there at once, and then it slowly leaves the eye

export const lab = {
  // from, to: when we are in there. at: the bolt. again: it flickers once more. now: in seconds
  draw({ stage, wide, high }, s, { from, to, at, again }, now) {
    const quiet = calm(), strength = ease(s, from, from + 0.3) * (1 - ease(s, again + 0.050, to));
    if (strength <= 0) return;
    const closer = ease(s, at + 0.035, again + 0.01), near = (0.955 + 0.045 * part(s, from, at)) * mix(1, 1.85, closer), unit = Math.max(high, Math.min(wide / 1.7778, high * 1.2)) * (wide < high ? 0.8 : 1);
    stage.stroke("lab", 0, 0, wide, high, {
      window: [wide, high], unit, near, eye: [mix(0, -0.150, closer), mix(0.49, 0.645, closer)], thick: stage.thick, bolt, force, now: quiet ? 1 : now % 3000, strength,
      flash: quiet ? 0.12 * ease(s, at - 0.1, at) * (1 - ease(s, at, at + 0.2)) : hit(s, at, 0.018, 0.022) + 0.55 * hit(s, again, 0.034, 0.016), strike: quiet ? 0 : hit(s, at, 0.045, 0.012), grip: ease(s, again + 0.006, again + 0.036),
    });
  },
};
