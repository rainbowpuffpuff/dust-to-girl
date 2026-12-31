// A calm flight over a painting, from station to station. Between two of them the camera takes the way that feels shortest when
// you can move and zoom at the same time (Van Wijk and Nuij, 2003), and at the stations all corners are rounded off.

import { calm } from "../ui.js";
import { clamp, mix, smooth } from "./time.js";

// A view is { x, y, w }: which place of the painting is in the middle of the screen, and how much of the painting fits across it.
// Everything is measured in widths of the painting.
function between(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), k = Math.log(b.w / a.w);
  if (d < 1e-9) return (u) => [a.x + dx * u, a.y + dy * u, Math.log(a.w) + k * u];
  const r = (s, w) => { const q = (b.w ** 2 - a.w ** 2 + s * 4 * d * d) / (4 * w * d); return Math.log(Math.hypot(q, 1) - q); };
  const r0 = r(1, a.w), r1 = r(-1, b.w), c = Math.cosh(r0), sh = Math.sinh(r0);
  return (u) => {
    const p = r0 + (r1 - r0) * u, far = ((a.w / (2 * d)) * (c * Math.tanh(p) - sh));
    return [a.x + dx * far, a.y + dy * far, Math.log((a.w * c) / Math.cosh(p))];
  };
}

// stations: [{ s, rest, x, y, w }], s = when the camera gets there, rest = how long it stays. Gives back (s) => the view
export function flight(stations, { round = 0.24, even = 0.25 } = {}) {
  const STEP = 0.01, from = stations[0].s - 1, last = stations.at(-1), n = Math.ceil((last.s + (last.rest || 0) + 1 - from) / STEP) + 1;
  const ways = stations.slice(1).map((b, i) => between(stations[i], b));
  const raw = Array.from({ length: n }, (_, j) => {
    const s = from + j * STEP, i = Math.max(0, stations.findLastIndex((q) => s >= q.s)), a = stations[i], b = stations[i + 1], leaves = a.s + (a.rest || 0);
    if (!b || s <= leaves) return [a.x, a.y, Math.log(a.w)];
    const u = clamp((s - leaves) / (b.s - leaves));
    return ways[i](mix(smooth(u), u, even));
  });
  const wide = Math.round((round * 3) / STEP), bell = Array.from({ length: 2 * wide + 1 }, (_, k) => Math.exp(-0.5 * (((k - wide) * STEP) / round) ** 2)), all = bell.reduce((a, v) => a + v, 0);
  const path = raw.map((_, j) => {
    const sum = [0, 0, 0];
    for (let k = -wide; k <= wide; k++) {
      const p = raw[Math.max(0, Math.min(n - 1, j + k))], v = bell[k + wide] / all;
      for (let c = 0; c < 3; c++) sum[c] += p[c] * v;
    }
    return sum;
  });
  return (s) => {
    if (calm()) { // for people who don't like flying: from station to station in one step
      const q = stations.findLast((q, i) => i === 0 || s >= (stations[i - 1].s + (stations[i - 1].rest || 0) + q.s) / 2);
      return { x: q.x, y: q.y, w: q.w };
    }
    const f = Math.max(0, Math.min(n - 1.001, (s - from) / STEP)), i = Math.floor(f), [x, y, w] = path[i].map((v, c) => mix(v, path[i + 1][c], f - i));
    return { x, y, w: Math.exp(w) };
  };
}

// A dark cloud behind words that stand over a painting (upper left, on a phone below)
export function cloud(world, strength) {
  const { stage, wide, high, tiny } = world;
  if (world.words !== "all") strength = 0; // no words, no cloud
  if (tiny) world.shade = [strength, 0];
  else if (strength > 0) stage.put("light", -wide * 0.16, -high * 0.42, wide * 0.78, high * 1.26, { strength: 0.86 * strength, tint: [0.031, 0.051, 0.047] });
}

// 0 to 1, for one long movement: "up" screens to get going, "down" screens to come to rest, and always the same speed in between
export function glide(s, from, to, up = 1, down = 1) {
  const all = to - from, fits = Math.min(1, all / (up + down)); // a short way has no room for a long start and a long stop
  (up *= fits), (down *= fits);
  const area = (x) => x ** 3 - x ** 4 / 2, t = clamp((s - from) / all) * all, rest = all - t;
  const far = t < up ? up * area(t / up) : up / 2 + Math.min(t - up, all - up - down) + (rest < down ? down * (0.5 - area(rest / down)) : 0);
  return far / (all - (up + down) / 2);
}
