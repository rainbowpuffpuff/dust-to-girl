// Somebody who flies over something very large: a wall with 95,000 portraits, or a map with 31 million screws.
// He only knows where he is (x and y in the middle of the window) and how large one thing looks from there (s, in dots of the page).

import { calm } from "./ui.js";

export class Flyer {
  constructor(canvas, across, down, margin = 0) {
    Object.assign(this, { canvas, across, down, margin, view: { x: across / 2, y: down / 2, s: 4 }, flying: null, glide: null });
  }
  fit() {
    const box = this.canvas.getBoundingClientRect();
    this.wide = box.width;
    this.high = box.height;
    this.thick = Math.min(window.devicePixelRatio || 1, 2, 3000 / (box.width || 1));
    const w = Math.max(1, Math.round(box.width * this.thick)), h = Math.max(1, Math.round(box.height * this.thick));
    if (this.canvas.width !== w || this.canvas.height !== h) (this.canvas.width = w), (this.canvas.height = h);
  }

  // ---- from the page to the wall and back
  place(px, py) {
    const { x, y, s } = this.view;
    return [x + (px - this.wide / 2) / s, y + (py - this.high / 2) / s];
  }
  spot(x, y) {
    const v = this.view;
    return [(x - v.x) * v.s + this.wide / 2, (y - v.y) * v.s + this.high / 2];
  }
  // so far back that you can see all of it
  get farthest() {
    return Math.min((this.wide - 2 * this.margin) / this.across, (this.high - 2 * this.margin) / this.down);
  }
  get closest() {
    return Math.min(300, Math.min(this.wide, this.high) * 0.62);
  }
  keepIn(v = this.view) {
    const { across, down } = this;
    v.s = Math.max(this.farthest, Math.min(this.closest, v.s));
    const w = (this.wide / 2 - this.margin) / v.s, h = (this.high / 2 - this.margin) / v.s;
    v.x = w * 2 > across ? across / 2 : Math.max(w, Math.min(across - w, v.x));
    v.y = h * 2 > down ? down / 2 : Math.max(h, Math.min(down - h, v.y));
    return v;
  }
  zoom(by, px = this.wide / 2, py = this.high / 2) {
    const [x, y] = this.place(px, py), v = this.view, s = Math.max(this.farthest, Math.min(this.closest, v.s * by));
    v.x = x - (px - this.wide / 2) / s;
    v.y = y - (py - this.high / 2) / s;
    v.s = s;
    this.keepIn();
  }

  // A flight from here to there. Far away places: first a few steps back, then over, then closer again.
  // (Jarke van Wijk and Wim Nuij, "Smooth and efficient zooming and panning", 2003)
  flight(to) {
    const from = this.view, bend = 1.3, b2 = bend * bend, w0 = this.wide / from.s, w1 = this.wide / to.s, dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy), start = { ...from };
    if (d < 1e-3 || d < Math.min(w0, w1) * 1e-3) {
      const long = Math.abs(Math.log(w1 / w0)) / bend;
      return { long, at: (u) => ({ x: start.x + dx * u, y: start.y + dy * u, s: this.wide / (w0 * (w1 / w0) ** u) }) };
    }
    const b0 = (w1 * w1 - w0 * w0 + b2 * b2 * d * d) / (2 * w0 * b2 * d), b1 = (w1 * w1 - w0 * w0 - b2 * b2 * d * d) / (2 * w1 * b2 * d), r = (b) => Math.log(Math.sqrt(b * b + 1) - b), r0 = r(b0), long = (r(b1) - r0) / bend;
    return { long, at: (u) => {
      const s = u * long, way = (w0 / (b2 * d)) * (Math.cosh(r0) * Math.tanh(bend * s + r0) - Math.sinh(r0));
      return { x: start.x + dx * way, y: start.y + dy * way, s: this.wide / ((w0 * Math.cosh(r0)) / Math.cosh(bend * s + r0)) };
    } };
  }
  fly(to, seconds, done) {
    const f = this.flight(this.keepIn({ ...to }));
    this.glide = null;
    this.flying = { ...f, u: 0, seconds: calm() ? 0.001 : (seconds ?? Math.max(0.5, Math.min(3.4, f.long * 0.62))), done };
  }
  stop() {
    this.flying = this.glide = null;
  }
  // A moment later. Gives back true as long as he's on his way.
  move(gone) {
    const { flying, glide, view } = this;
    if (flying) {
      const u = (flying.u = Math.min(1, flying.u + gone / flying.seconds));
      Object.assign(view, flying.at(u * u * u * (u * (u * 6 - 15) + 10)));
      if (u >= 1) (this.flying = null), flying.done?.();
    } else if (glide) {
      view.x -= (glide[0] * gone) / view.s;
      view.y -= (glide[1] * gone) / view.s;
      const less = Math.exp(-gone * 5);
      this.glide = Math.hypot(...glide) < 12 ? null : glide.map((v) => v * less);
      this.keepIn();
    }
    return !!(this.flying || this.glide);
  }
}

// Mouse, fingers, wheel and keys. Up and down a finger scrolls the page as always, two fingers zoom.
//   view    the window: it gets the wheel and the keys       draw   something has moved
//   tap     (x, y) somebody has tapped on it                 moved  somebody has zoomed
//   key     (event) other keys. Gives back true if it knew the key
export function hands(flyer, { view, draw, tap, moved, key, hint }) {
  const { canvas } = flyer, fingers = new Map();
  let far = 0, wide = 0, last = null, active = false, hinting;
  const at = (e) => {
    const b = canvas.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };
  const zoomBy = (by, px, py) => {
    flyer.stop();
    flyer.zoom(by, px, py);
    moved?.();
    draw();
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, at(e));
    if (fingers.size === 1) far = 0;
    wide = 0;
    flyer.stop();
    active = true;
    last = null;
    canvas.classList.add("held");
  });
  canvas.addEventListener("pointermove", (e) => {
    const before = fingers.get(e.pointerId);
    if (!before) return;
    const now = at(e), many = fingers.size, dx = (now[0] - before[0]) / many, dy = (now[1] - before[1]) / many;
    fingers.set(e.pointerId, now);
    far += Math.hypot(dx, dy);
    flyer.view.x -= dx / flyer.view.s;
    flyer.view.y -= dy / flyer.view.s;
    if (many > 1) {
      const [a, b] = [...fingers.values()], w = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (wide) flyer.zoom(w / wide, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      wide = w;
      moved?.();
    }
    const t = e.timeStamp;
    if (last && t > last.t) last = { t, v: [0, 1].map((i) => last.v[i] * 0.6 + (0.4 * [dx, dy][i] * 1000) / (t - last.t)) };
    else last = { t, v: [0, 0] };
    flyer.keepIn();
    draw();
  });
  for (const kind of ["pointerup", "pointercancel"]) canvas.addEventListener(kind, (e) => {
    if (!fingers.delete(e.pointerId)) return;
    wide = 0;
    if (fingers.size) return;
    canvas.classList.remove("held");
    if (kind === "pointerup" && far < 6) return tap(...at(e));
    if (kind === "pointerup" && last && e.timeStamp - last.t < 60 && !calm()) flyer.glide = last.v;
    draw();
  });
  view.addEventListener("wheel", (e) => {
    if (!e.ctrlKey && !active) {
      hint?.classList.add("there");
      clearTimeout(hinting);
      hinting = setTimeout(() => hint?.classList.remove("there"), 1500);
      return;
    }
    // at the far end the wheel belongs to the page again
    if (!e.ctrlKey && e.deltaY > 0 && flyer.view.s <= flyer.farthest * 1.001) return;
    e.preventDefault();
    zoomBy(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : e.ctrlKey ? 0.01 : 0.0022)), ...at(e));
  }, { passive: false });
  view.addEventListener("pointerleave", () => (active = false));
  view.addEventListener("keydown", (e) => {
    if (e.target !== view || e.altKey || e.metaKey) return;
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], v = flyer.view;
    if (key?.(e, step)) {
    } else if (step) flyer.fly({ ...v, x: v.x + (step[0] * flyer.wide * 0.3) / v.s, y: v.y + (step[1] * flyer.high * 0.3) / v.s }, 0.35), draw();
    else if (e.key === "+" || e.key === "=") zoomBy(1.4);
    else if (e.key === "-") zoomBy(1 / 1.4);
    else return;
    e.preventDefault();
  });
  return zoomBy;
}
