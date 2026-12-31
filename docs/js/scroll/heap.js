// Screws that fall out of the TV and lie in a heap. One of them stands for many thousands, and each has its real size:
// the ones we take out first are hardly more than dust. Where everybody will lie is worked out once, so nothing depends on time.

import { mix } from "./time.js";

const FALL = `#version 300 es
layout(location = 0) in vec2 p; layout(location = 1) in vec4 rest; layout(location = 2) in vec4 way;
uniform vec2 window; uniform float thick, share, fall, back, moved; uniform vec3 from; // from: the lower edge of the TV, x, y and half its width. moved: so far the heap has moved with the TV
out vec2 q; flat out vec4 look; flat out vec2 light;
void main() {
  float t = clamp((share - way.x) / fall, 0., 1.), size = rest.w;       // t: 0 = still in the TV, 1 = lies on the heap
  float up = clamp(back * 1.7 - way.w * .7, 0., 1.); up = up * up * (3. - 2. * up);
  vec2 start = vec2(from.x + way.y * from.z, from.y - size * .6), here = vec2(mix(start.x, rest.x + moved, t), mix(start.y, rest.y, t * t));
  here = mix(here, vec2(from.x + way.y * from.z * .7, from.y - 20.), up) + vec2(sin(up * 3.14) * (way.w - .5) * 260., 0.);
  float a = rest.z + (1. - t) * (3. + 5. * way.w) * sign(way.y) + up * 7. * (way.w - .4), c = cos(a), s = sin(a);
  if (t <= 0. || up >= 1.) size = 0.;
  q = (p - .5) * 1.5; vec2 d = q * size; d = vec2(c * d.x - s * d.y, s * d.x + c * d.y);
  light = vec2(c * -.5 + s * -.86, -s * -.5 + c * -.86); look = vec4(way.z, size * thick, way.w, t);
  vec2 at = (here + d) / window; gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., 0., 1.);
}`;

// a screw from the side: head, thread and tip
const SCREW = `#version 300 es
precision highp float; in vec2 q; flat in vec4 look; flat in vec2 light; out vec4 colour; uniform float strength;
const vec3 BRASS = vec3(.98, .74, .30), STEEL = vec3(.30, .50, 1.), IRON = vec3(.34, .36, .35);
void main() {
  float e = 1. / max(look.y, 1.), u = q.x, w = q.y, turns = sin(u * 74. + w * 9.);
  float half_ = u < -.33 ? mix(.215, .095, smoothstep(-.44, -.33, u)) * sqrt(max(0., 1. - pow(max(0., (-.42 - u) / .08), 2.))) : u < .34 ? .078 + .014 * turns : .078 * max(0., (.5 - u) / .16);
  float a = smoothstep(half_ + e, half_ - e, abs(w)) * smoothstep(-.5 - e, -.5 + e, u) * smoothstep(.5 + e, .5 - e, u);
  float n = clamp(w / max(half_, .02), -1., 1.), lit = max(0., n * light.y + sqrt(1. - n * n) * .55);
  vec3 m = mix(IRON, look.x > 0. ? BRASS : STEEL, 1. - exp(-abs(look.x))) * (.75 + .4 * look.z);
  vec3 c = m * (.14 + .95 * lit) + vec3(1., .96, .88) * pow(lit, 9.) * .45;
  if (u > -.33 && u < .36) c *= 1. - .34 * smoothstep(-.2, -.9, turns);
  c *= 1. - .55 * smoothstep(.030 + e, .012, abs(w)) * smoothstep(-.44, -.47, u);
  float shade = .42 * smoothstep(.13, -.02, max(abs(w + .03) - .1, abs(u) - .46)) * look.w;
  colour = (vec4(c, 1.) * a + vec4(0., 0., 0., shade) * (1. - a)) * strength;
}`;

export const heap = {
  per: 25000,
  // where will everybody lie? man.screws knows how small the smallest 5, 10, 15 ... percent are. The heap is made once, under the TV where it stands on the page
  pile({ stage, man, wide, high, tiny, side, closer }) {
    const { x } = side, w = side.wide / closer, key = [wide, high, x, w].map(Math.round).join();
    if (key === this.key) return;
    this.key = key;
    const { shares, borders, all } = man.screws, largest = borders.at(-1), top = shares.at(-1), scale = tiny ? 0.62 : Math.min(1.25, Math.max(0.8, high / 900));
    let n = 29;
    const dice = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
    this.per = tiny ? 40000 : 25000;
    const many = Math.floor((top * all) / this.per), step = 4, ground = new Float32Array(Math.ceil(wide / step) + 2).fill(high + 3), data = new Float32Array(many * 8), slope = tiny ? 0.24 : 0.17;
    for (let i = 0; i < many; i++) {
      const share = ((i + 0.5) * this.per) / all, k = Math.min(shares.length - 2, Math.floor((share / top) * (shares.length - 1))), border = mix(borders[k], borders[k + 1], (share - shares[k]) / (shares[k + 1] - shares[k])) / largest;
      const size = (4 + 50 * border) * scale * (0.85 + 0.3 * dice()), start = (dice() * 2 - 1) * 0.92;
      // it lands, and rolls down for as long as there is a deeper place next to it
      let at = Math.round((x + (start * 0.75 * w) / 2) / step), reach = Math.max(1, Math.round((size * 0.5) / step)), way = dice() < 0.5 ? -1 : 1;
      at = Math.max(0, Math.min(ground.length - 1, at));
      for (let tries = 0; tries < 600; tries++) {
        const l = at - reach, r = at + reach, left = l < 0 ? -1e9 : ground[l] - ground[at], right = r >= ground.length ? -1e9 : ground[r] - ground[at], limit = slope * reach * step * (0.6 + 0.8 * dice());
        if (left < limit && right < limit) break;
        at = left > right || (left === right && way < 0) ? l : r;
      }
      const l = Math.max(0, at - reach), r = Math.min(ground.length - 1, at + reach), lean = Math.atan2(ground[r] - ground[l], Math.max(1, (r - l) * step)), px = (at + dice() - 0.5) * step;
      const thick = size * 0.2;
      data.set([px, Math.min(ground[l], ground[r], ground[at]) - thick * 0.5, lean + (dice() - 0.5) * 1.5 + (dice() < 0.5 ? Math.PI : 0), size, share, start, (dice() < 0.5 ? -1 : 1) * (0.25 + 1.5 * border), dice()], i * 8);
      for (let q = l; q <= r; q++) ground[q] -= (thick * 1.45 * (1 - 0.4 * Math.abs(q - at) / reach)) / 1;
    }
    this.many = many;
    stage.swarm("heap", FALL, SCREW, data, 8);
  },
  // share: how many of his screws are out (0 to 1). back: how many of them have already flown back in (0 to 1)
  draw(world, tv, share, back = 0, strength = 1) {
    this.pile(world);
    const { man, stage } = world, fall = 0.03;
    if (share <= 0 || back >= 1) return;
    stage.scatter("heap", Math.ceil(((share + 0.0001) * man.screws.all) / this.per), { share: share + fall * 0.999 * Math.min(1, share / 0.02), fall, back, strength, moved: tv.x - world.side.x, from: [tv.x, tv.y + tv.wide * 0.5, tv.wide / 2] });
  },
};
