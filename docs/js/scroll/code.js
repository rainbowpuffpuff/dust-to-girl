// The first minute of the film, while somebody says where he comes from (rec/says.mjs brings the seconds along, the page itself doesn't show it):
// "old portraits": the real wall opens behind the TV. "All his code is on GitHub": all of it runs past behind him, every line whole,
// and on his glass the lesson is typed, in short, as it stands at the top of train.py. "But I'm on a budget": and then he's a very small TV.

import { make } from "../ui.js";
import { ease, part, smooth, zoom } from "./time.js";
import { portraits } from "./portraits.js";

const COLUMNS = 6, LINE = 17, LETTERS = 42, MONO = '"DejaVu Sans Mono", "Liberation Mono", ui-monospace, monospace';
const WORD = /\b(def|class|return|for|in|while|if|else|not|with|import|from|and|or|lambda|None|True|False)\b/g;

// the text in rows of at most 42 letters, so that nothing is cut off. A longer line goes on below, a bit further in. Every row: [text, the letter where a remark begins]
function rows(all) {
  let inside = false; // between two """
  return all.flatMap((l) => {
    const name = l.startsWith("### "), was = inside, found = l.search(/(^|\s)#|"""/), out = [];
    if ((l.match(/"""/g) || []).length % 2) inside = !inside;
    const at = name ? 1e9 : was ? 0 : found < 0 ? 1e9 : found, lead = l.search(/\S|$/);
    let from = 0, pad = 0;
    while (l.length - from > LETTERS - pad) {
      const some = l.slice(from, from + LETTERS - pad + 1), least = from ? 8 : lead + 8;
      let cut = some.lastIndexOf(" ");
      if (cut < least) cut = Math.max(...[..."([,.="].map((c) => some.slice(0, -1).lastIndexOf(c) + 1));
      if (cut < least) cut = some.length - 1;
      out.push([" ".repeat(pad) + l.slice(from, from + cut), at - from + pad]), (from += cut), (pad = Math.min(lead + 4, 20));
      while (l[from] === " ") from++;
    }
    out.push([" ".repeat(pad) + l.slice(from), at - from + pad]);
    return out;
  });
}

// one row of code: remarks quiet, the words of the language yellow, everything else like chalk
function line(g, [text, at], x, y, wide) {
  const code = text.slice(0, Math.max(0, at)), rest = text.slice(Math.max(0, at));
  let i = 0, from = 0;
  const say = (t, colour) => { if (t) (g.fillStyle = colour), g.fillText(t, x + i * wide, y), (i += t.length); };
  if (text.startsWith("### ")) return say(text.slice(4), "#ffd24a");
  for (const m of code.matchAll(WORD)) say(code.slice(from, m.index), "#e9ecdf"), say(m[0], "#f4c84d"), (from = m.index + m[0].length);
  say(code.slice(from), "#e9ecdf"), say(rest, "#7fa08f");
}

export const code = {
  // says: "dust.school@44.7_49.3", "dust.code@50.1_52_55_57.6" (from, "with more time", "but I'm on a budget", to), in seconds
  hear(says) {
    const at = (id) => [...(says ?? [])].map((x) => x.split("@")).find(([name]) => name === id)?.[1].split("_").map(Number);
    (this.school = at("dust.school")), (this.code = at("dust.code"));
  },
  async load(world) {
    if (this.school) await portraits.load(world, [0, 1, 2, 3]);
    if (!this.code || this.sheet) return;
    const text = (await (await fetch("flipbook/code.txt")).text()).split("\n"), all = rows(text), many = Math.ceil(all.length / COLUMNS), high = many * LINE + 20;
    this.sheet = Array.from({ length: COLUMNS }, (_, c) => {
      const k = 1.5, sheet = make("canvas", { width: 330 * k, height: high * k }), g = sheet.getContext("2d");
      g.scale(k, k), (g.font = `12px ${MONO}`), (g.textBaseline = "top");
      const wide = g.measureText("0".repeat(100)).width / 100;
      all.slice(c * many, (c + 1) * many).forEach((r, i) => line(g, r, 0, i * LINE, wide));
      return sheet;
    });
    const from = text.findIndex((l) => l.trim() === "while hours < 9:"), to = text.findIndex((l, i) => i > from && l.includes("teacher.step()"));
    this.lesson = text.slice(from, to + 1).map((l) => l.slice(4)); // 4: it stands a bit further in there
  },
  // the TV grows small when the money runs out, and comes back
  size(t) {
    if (!this.code) return 1;
    const [, , poor, to] = this.code, u = part(t, poor + 0.1, poor + 0.55), spring = u < 1 ? 1 - Math.exp(-5 * u) * Math.cos(9 * u) : 1;
    return zoom(1, 0.3, spring * (1 - smooth(part(t, to + 0.05, to + 0.6))));
  },
  // behind the TV. Says if something moves
  behind({ stage, home, wide, high }, t) {
    if (this.school && portraits.size) {
      const [a, b] = this.school, u = ease(t, a - 0.1, a + 1.2) * (1 - ease(t, b - 0.1, b + 0.35));
      if (u > 0) portraits.draw(stage, zoom(high / 4.6, high / 24, smooth(part(t, a, b + 0.3))), home.x, home.y, { strength: 1, nail: 0, some: u < 1 && t < b - 0.2 ? u : 1 }), t > b - 0.2 && stage.veil([13, 19, 18], 1 - u);
    }
    if (this.code && this.sheet) {
      const [a, , poor, to] = this.code, u = ease(t, a, a + 0.5) * (1 - 0.86 * ease(t, poor, poor + 0.35)) * (1 - ease(t, to, to + 0.4));
      if (u > 0) {
        const c = (this.paper ??= make("canvas")), much = stage.thick || 1, g = c.getContext("2d"), way = part(t, a - 0.3, to + 0.4);
        if (c.width !== Math.round(wide * much) || c.height !== Math.round(high * much)) (c.width = Math.round(wide * much)), (c.height = Math.round(high * much));
        g.setTransform(much, 0, 0, much, 0, 0), g.clearRect(0, 0, wide, high);
        const step = wide / COLUMNS, k = step / 330;
        this.sheet.forEach((s, i) => {
          // every column goes a different piece of its way, one down and the next one up, slowly enough to read along
          const w = (s.width / 1.5) * k, h = (s.height / 1.5) * k, free = Math.max(0, h - high), run = Math.min(free, high * 0.6);
          g.drawImage(s, i * step + 10 * k, -(free - run) * ((i * 0.37) % 1) - run * (i % 2 ? 1 - way : way), w, h);
        });
        stage.live("all his code", c), stage.put("all his code", 0, 0, wide, high, { strength: 0.5 * u });
      }
    }
  },
  // on his glass: the lesson in short, large enough to read along. It covers the dust to the very edge (his glass is 0.878 of him wide)
  glass({ stage }, t, place) {
    if (!this.code || !this.lesson) return;
    const [a, , , to] = this.code, u = ease(t, a + 0.1, a + 0.45) * (1 - ease(t, to + 0.1, to + 0.5));
    if (u <= 0) return;
    const c = (this.screen ??= make("canvas", { width: 1000, height: 1000 })), g = c.getContext("2d"), size = 40, high = 84, top = 500 - (this.lesson.length * high) / 2 + (high - size) / 2;
    g.setTransform(1, 0, 0, 1, 0, 0), g.clearRect(0, 0, 1000, 1000), g.save(), g.beginPath(), g.roundRect(0, 0, 1000, 1000, 58), g.clip();
    g.fillStyle = "#06120d", g.fillRect(0, 0, 1000, 1000), (g.font = `${size}px ${MONO}`), (g.textBaseline = "top");
    const wide = g.measureText("0".repeat(100)).width / 100, from = 500 - (Math.max(...this.lesson.map((l) => l.length)) * wide) / 2;
    let left = (t - a - 0.25) * 105; // so many letters are typed
    this.lesson.forEach((l, i) => {
      if (left > 0) line(g, [l.slice(0, Math.ceil(left)), 1e9], from, top + i * high, wide);
      left -= l.trim().length + 2;
    });
    const shine = g.createRadialGradient(500, 460, 120, 500, 500, 760);
    shine.addColorStop(0, "rgba(120, 255, 190, .07)"), shine.addColorStop(1, "rgba(0, 0, 0, .55)"), (g.fillStyle = shine), g.fillRect(0, 0, 1000, 1000), g.restore();
    const w = place.wide * 0.884;
    stage.live("on his glass", c), stage.put("on his glass", place.x - w / 2, place.y - w / 2, w, w, { strength: u });
  },
  // the number of the dust, under the TV: only when all that is over
  label(t) {
    const end = (this.code ?? this.school)?.at(-1);
    return end === undefined ? 1 : ease(t, end + 0.9, end + 1.4);
  },
  moves(t) {
    return [this.school, this.code].some((q) => q && t > q[0] - 0.3 && t < q.at(-1) + 0.8);
  },
};
