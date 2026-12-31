// The TV set. His real pictures appear on it, dot by dot as they are: 128 x 128 or whatever the manifest says.

import { make } from "./ui.js";
import { Screen } from "./screen.js";
import { handful } from "./dust.js";

export function tv(man, { panel = null, name = "", small = false, own = false } = {}) {
  const canvas = make("canvas", { width: man.size, height: man.size, role: "img", "aria-label": name });
  const wait = make("p.wait", {}, news), glass = make("div.glass", {}, canvas, make("div.shine", { "aria-hidden": "true" }), wait);
  const set = make("div.tv" + (small ? ".small" : "") + (panel ? ".with-panel" : ""), {}, make("div.glow", { "aria-hidden": "true" }), make("div.case", {}, make("div.bezel", {}, glass), panel && make("div.panel", {}, panel)));
  const screen = new Screen(canvas, man, own);
  new ResizeObserver(() => screen.fit()).observe(canvas);
  // no picture yet: static, like on every TV without a signal
  screen.draw((nothing ??= new Float32Array(man.dots)), (dust ??= handful(1, man.dots).map((v) => v * 0.45)));
  waiting.add(wait);
  return {
    el: set, glass, canvas, screen,
    draw(picture, dust, more) {
      if (waiting.delete(wait)) wait.remove();
      screen.draw(picture, dust, more);
      set.style.setProperty("--light", screen.average.join(" "));
    },
    say(text) {
      canvas.setAttribute("aria-label", text);
    },
  };
}

// Screens that wait for him say how far he is.
let news = "He’s on his way", dust = null, nothing = null;
const waiting = new Set();
export function follow(he) {
  const tell = (m) => {
    const [got, total] = he.way;
    news = m.is === "cannot" ? "He can’t work in this browser" : m.is === "ready" ? "He’s getting ready" : m.name === "waking" ? "He’s waking up" : `He’s on his way: ${got.toFixed(0)} of ${total.toFixed(0)} MB`;
    for (const w of waiting) w.textContent = news;
  };
  he.on(tell);
  if (he.state === "ready" || he.state === "cannot") tell({ is: he.state });
}
