// The place on the wall where she used to hang, and its nail. Scenes 13, 14 and 15 stand in front of it, and it is the same
// place as in scene 4.

import { calm } from "../ui.js";
import { ink } from "./ink.js";
import { mix } from "./time.js";

const HER = 1350 / 1599; // her painting: how wide it is, compared with its height

// near: how much closer the camera has gone to the nail (1 = as in scene 4)
export function spot(world, near = 1) {
  const { home, tiny } = world, h = home.wide * 1.04, w = h * HER, nail = [home.x, home.y - h / 2 + h * 0.09], r = Math.max(9, home.wide * 0.05) * 0.148;
  // the camera goes towards a point a little below the nail. In the film the place hangs in the middle and is larger, there the point is closer to the nail, so that the nail stays in the picture
  const to = [home.x, nail[1] + h * (tiny ? 0.2 : mix(0.26, 0.11, world.middle))], X = (x) => to[0] + (x - to[0]) * near, Y = (y) => to[1] + (y - to[1]) * near;
  return { place: [X(home.x), Y(home.y), w * near, h * near], nail: [X(nail[0]), Y(nail[1]), r * near * mix(1, 1.9, Math.min(1, (near - 1) * 2.4))], scale: near * world.u, moved: [to[0] * (1 - near), to[1] * (1 - near)], w, h };
}
// the corners of the empty place as a line, from the lower left corner once around. n points, evenly spaced
export function outline([x, y, w, h], n) {
  const p = [[x - w / 2, y + h / 2], [x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], sides = [h, w, h, w], all = 2 * (w + h);
  return Array.from({ length: n }, (_, i) => {
    let far = (i / (n - 1)) * all, k = 0;
    while (k < 3 && far > sides[k]) far -= sides[k++];
    const u = Math.min(1, far / sides[k]);
    return [mix(p[k][0], p[k + 1][0], u), mix(p[k][1], p[k + 1][1], u)];
  });
}
// An oil lamp is never quite still: -1 to 1. It only depends on the clock, so it can be recorded
export const flame = (now) => (calm() ? 0 : 0.5 * Math.sin(now * 0.00131) + 0.28 * Math.sin(now * 0.00317 + 1) + 0.22 * Math.sin(now * 0.00673 + 2.4) * Math.sin(now * 0.00041));
// x: so far to the right we have moved the wall. The lamp comes along with us
// light: 0 = the dark wall of scene 4, 1 = a lamp from the upper left
// closer: the whole wall this many times as large, and the point "still" stays where it is
export function room(world, { light = 0, bare = 1, hung = 1, near = 1, now = 0, x = 0, closer = 1, still = [0, 0] } = {}) {
  const s = spot(world, near), { wide, high, tiny } = world, f = light ? flame(now) : 0;
  const { nail: [left, top], place: [px, ...rest], moved } = s, there = { ...s, nail: [left + x, top, s.nail[2]], place: [px + x, ...rest], moved: [moved[0] + x, moved[1]] };
  const lamp = tiny ? [wide * (0.16 + 0.006 * f), high * 0.02, high * 0.6] : [left - wide * (0.19 + 0.004 * f), top - high * (0.17 - 0.006 * f), high * 1.02];
  if (closer !== 1) {
    const grow = ([p, q, ...sizes]) => [still[0] + (p - still[0]) * closer, still[1] + (q - still[1]) * closer, ...sizes.map((v) => v * closer)];
    Object.assign(there, { nail: grow(there.nail), place: grow(there.place), moved: grow(there.moved), scale: there.scale * closer }), lamp.splice(0, 3, ...grow(lamp));
  }
  ink(world.stage).room({ ...there, light: light * (1 + 0.03 * f), bare, hung, lamp });
  return there;
}
