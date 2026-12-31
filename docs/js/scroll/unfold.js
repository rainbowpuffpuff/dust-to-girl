// "That's why we built one ourselves": he comes apart. The TV steps aside, and out of it slide the 15 rooms of his head, exactly as many and
// exactly as large as in model/: in front stands how many spots the picture has in there (64, 32, 16, 8 and back), how deep a room is says how
// many numbers lie on every spot (64, 192, 384). On the fronts: what can really be read out of the rooms (insidehead.py). On the walls: his real
// numbers (map-1). The wires on top are his notes, from every room on the way down to the one on the way up.

import { make } from "../ui.js";
import { ease, mix, part, smooth } from "./time.js";

const COME = [0.5, 1.12], RUN = [0.95, 1.85], GO = [2.16, 2.56]; // screens since the frame opened: they slide out, the light runs through, they go back
const X = [0.84, -0.105], Z = [0.55, 0.17], TALL = 0.97; // the three directions: along the rooms, across a room, and up
const SPOT = 4.75, GAP = { 64: 106, 32: 66, 16: 40, 8: 30 }, STAIR = [0, 92, 150, 186], DEEP = (n) => 10 + n * 0.135; // measured in a drawing that is 1540 wide

export const unfold = {
  home: (q) => ease(q, 0.42, 0.95) * (1 - ease(q, GO[0] + 0.1, GO[1] + 0.04)), // how far the TV has stepped aside
  async load({ image, man }) {
    const who = man.inside.who[0];
    [this.fronts, this.walls] = await Promise.all([image("flipbook/" + who.film), image("flipbook/" + man.map.sheets[1].file)]);
    let along = 0;
    this.rooms = man.inside.rooms.map((r, i) => {
      const it = { ...r, i, x: along, a: r.spots * SPOT, d: DEEP(r.wide), y: STAIR[r.floor] };
      along += it.d + GAP[r.spots];
      return it;
    });
    this.long = along;
  },
  // tv: where the TV stands now
  draw({ stage, wide, high, tiny, spoken }, q, tv) {
    const there = q > COME[0] - 0.02 && q < GO[1] + 0.02;
    if (!this.rooms || !there) return;
    const c = (this.paper ??= make("canvas")), much = stage.thick || 1, g = c.getContext("2d");
    if (c.width !== Math.round(wide * much) || c.height !== Math.round(high * much)) (c.width = Math.round(wide * much)), (c.height = Math.round(high * much));
    g.setTransform(1, 0, 0, 1, 0, 0), g.clearRect(0, 0, c.width, c.height);
    // the room for the drawing: the whole width when somebody speaks, otherwise beside the words
    const left = tiny ? 14 : spoken ? wide * 0.182 : wide * 0.5, right = wide * 0.978, k = (right - left) / 1540, base = [left, (tiny ? tv.y : high * 0.5) + 150 * k];
    const run = part(q, ...RUN) * 17.5 - 1, all = smooth(part(q, RUN[1] - 0.12, RUN[1] + 0.12));
    const at = this.rooms.map((r) => {
      const u = ease(q, COME[0] + r.i * 0.016, COME[1] - (14 - r.i) * 0.012) * (1 - ease(q, GO[0] + (14 - r.i) * 0.006, GO[1] - r.i * 0.004)), z = k * mix(0.25, 1, u);
      const x = base[0] + r.x * X[0] * k, y = base[1] + (r.x * X[1] + r.y - r.a * TALL) * k; // the upper left corner of the front
      const from = [tv.x - (r.a * Z[0] * z) / 2, tv.y - (r.a * TALL * z) / 2];
      return { ...r, u, z, x: mix(from[0], x, u), y: mix(from[1], y, u) - Math.sin(u * Math.PI) * 30 * k, lit: smooth(Math.max(0, Math.min(1, run - r.i))), hot: Math.exp(-(((run - r.i - 0.6) / 0.9) ** 2)) };
    });
    for (const r of [...at].reverse()) if (r.u > 0.01) this.box(g, much, r, all);
    // his notes: they leave when the light has gone past, and they are read on the way up
    for (let i = 0; i < 7; i++) {
      const a = at[i], b = at[14 - i], u = Math.min(a.u, b.u), go = smooth(Math.max(0, Math.min(1, (run - i - 0.6) / (13.4 - 2 * i))));
      if (u < 0.6 || go <= 0) continue;
      const p = [a, b].map((r) => [r.x + (r.a * Z[0] * r.z) * 0.5 + (r.d * X[0] * r.z) * 0.5, r.y + (r.a * Z[1] * r.z) * 0.5 + (r.d * X[1] * r.z) * 0.5]), top = Math.min(p[0][1], p[1][1]) - (52 + (6 - i) * 25) * k, curve = [p[0], [p[0][0] + 24 * k, top], [p[1][0] - 24 * k, top], p[1]];
      this.wire(g, much, curve, go, (u - 0.6) / 0.4, k, all);
    }
    stage.live("unfold", c), stage.put("unfold", 0, 0, wide, high);
  },
  box(g, much, r, all) {
    const { a, d, z, x, y, lit, hot, u } = r, A = a * z, D = d * z, face = (from, one, two, w, h, paint) => {
      g.save(), g.setTransform(one[0] * much, one[1] * much, two[0] * much, two[1] * much, from[0] * much, from[1] * much), paint(w, h), g.restore();
    }, seen = smooth(Math.max(0, Math.min(1, (u - 0.05) * 3.2))), low = [x, y + A * TALL], near = [x + A * Z[0], y + A * Z[1]];
    g.globalAlpha = seen;
    const wall = (from, one, two, w, h, dark, shift) => face(from, one, two, w, h, () => {
      g.fillStyle = "#0b1513", g.fillRect(0, 0, w, h);
      g.globalAlpha = seen * (0.42 + 0.5 * Math.max(lit * 0.75, hot)) * dark, g.imageSmoothingEnabled = true;
      const m = 2.1 / z; g.drawImage(this.walls, 60 + ((r.i * 197 + shift) % 2400), 40 + ((r.i * 331 + shift) % 1500), w * m, h * m, 0, 0, w, h);
      g.globalAlpha = seen, g.fillStyle = `rgba(255, 196, 96, ${0.05 + 0.2 * hot})`, g.fillRect(0, 0, w, h);
    });
    wall([x, y], X, Z, D, A, 1, 0); // the roof
    wall(near, X, [0, TALL], D, A, 0.62, 500); // the side
    // the front: the picture as he has it in this room, spot by spot
    face([x, y], Z, [0, TALL], A, A, () => {
      g.fillStyle = "#101c19", g.fillRect(0, 0, A, A);
      g.globalAlpha = seen * (0.2 + 0.8 * lit), g.imageSmoothingEnabled = false;
      g.drawImage(this.fronts, (r.i % 8) * 64, (r.i >> 3) * 64, r.spots, r.spots, 0, 0, A, A);
      g.globalAlpha = seen;
      if (hot > 0.02) (g.fillStyle = `rgba(255, 226, 160, ${0.42 * hot})`), g.fillRect(0, 0, A, A);
      const one = A / r.spots; // the lines between the spots, where they are large enough to be seen
      if (one * much > 3.6) { g.strokeStyle = "rgba(6, 12, 11, .5)", g.lineWidth = Math.max(0.6, one * 0.09), g.beginPath(); for (let i = 1; i < r.spots; i++) g.moveTo(i * one, 0), g.lineTo(i * one, A), g.moveTo(0, i * one), g.lineTo(A, i * one); g.stroke(); }
    });
    // brass along all the edges
    g.setTransform(much, 0, 0, much, 0, 0), g.lineJoin = "round";
    const e = [D * X[0], D * X[1]], far = [near[0], near[1] + A * TALL], line = () => (g.beginPath(), g.moveTo(...low), g.lineTo(x, y), g.lineTo(x + e[0], y + e[1]), g.lineTo(near[0] + e[0], near[1] + e[1]), g.lineTo(far[0] + e[0], far[1] + e[1]), g.lineTo(...far), g.lineTo(...low), g.moveTo(x, y), g.lineTo(...near), g.lineTo(...far), g.moveTo(...near), g.lineTo(near[0] + e[0], near[1] + e[1]), g.stroke());
    if (hot > 0.03) g.strokeStyle = `rgba(255, 190, 80, ${0.3 * hot})`, g.lineWidth = 9 * z, line();
    g.strokeStyle = `rgba(${Math.round(mix(120, 250, Math.max(lit * 0.72, hot)))}, ${Math.round(mix(98, 203, Math.max(lit * 0.72, hot)))}, ${Math.round(mix(62, 118, Math.max(lit * 0.72, hot)))}, ${0.95})`, g.lineWidth = Math.max(1, 1.7 * z), line();
    g.globalAlpha = 1;
  },
  wire(g, much, [a, b, c, d], go, strength, k, all) {
    const at = (t) => { const m = 1 - t; return [0, 1].map((i) => m * m * m * a[i] + 3 * m * m * t * b[i] + 3 * m * t * t * c[i] + t * t * t * d[i]); };
    g.setTransform(much, 0, 0, much, 0, 0), g.lineCap = "round";
    const path = () => { g.beginPath(), g.moveTo(...a); for (let i = 1; i <= 60; i++) if (i / 60 <= go + 1e-6) g.lineTo(...at(i / 60)); g.lineTo(...at(go)), g.stroke(); };
    g.strokeStyle = `rgba(255, 196, 90, ${0.16 * strength})`, g.lineWidth = 8 * k, path(), (g.strokeStyle = `rgba(246, 200, 112, ${0.9 * strength})`), (g.lineWidth = Math.max(1, 1.9 * k)), path();
    if (go < 0.995) { const [x, y] = at(go), r = 15 * k, l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(255, 246, 214, ${strength})`), l.addColorStop(0.3, `rgba(255, 214, 120, ${0.75 * strength})`), l.addColorStop(1, "rgba(255, 190, 80, 0)"), (g.fillStyle = l), g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  },
};
