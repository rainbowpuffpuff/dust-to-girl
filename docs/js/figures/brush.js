// Paint with words. Every word can count in one place only: he looks with and without it, and the difference
// is added just where you painted. The other brushes don't touch the picture at all, they push the dust.

import { make, button, slider, switches, volumeDial, onFrame, seen, list, seconds, calm, number } from "../ui.js";
import { tv } from "../tv.js";
import { tile } from "../screen.js";
import { state, onState, setState } from "../state.js";

const PAINT = ["#edc043", "#e2543c", "#4f86e8", "#43b581", "#f0903a", "#b06be0", "#f2ede0", "#42c0c8", "#e87fa8", "#a6c34a", "#c9925e", "#8f9cb8"];

export function hang(node, he, man) {
  const S = man.size, side = S * S, N = man.wipes;
  let base = [], tool = null, loud = 4, here = false, stale = true;
  let masks = new Map(); // word -> where it counts, 0 to 1
  let push = new Float32Array(man.dots), otherAt = new Uint8Array(side), others = [0]; // pushed dust, and pieces of other dust
  const past = [];
  const shown = new Float32Array(man.dots), goal = new Float32Array(man.dots);
  let fresh = true;
  const colour = new Map(man.words.map((w, i) => [w, PAINT[i % PAINT.length]]));

  // ---- the parts
  const set = tv(man, { own: true, name: "The painting you are working on" });
  const ring = make("div.brush-ring", { "aria-hidden": "true" });
  set.glass.append(ring);
  set.glass.classList.add("rubbing");
  const veil = make("canvas", { width: S, height: S }), vg = veil.getContext("2d");
  let veilUntil = 0;

  const wordBrushes = make("div.words.brushes", { role: "group", "aria-label": "Words as brushes" }, man.words.map((w) => make("button.word", { type: "button", data: { tool: w }, style: { "--paint": colour.get(w) }, onclick: () => pick(w) }, w)));
  const DUST = { lighter: "lighter dust", darker: "darker dust", warmer: "warmer dust", colder: "colder dust", other: "other dust", eraser: "rub it out" };
  const names = Object.keys(DUST).filter((t) => man.channels === 3 || (t !== "warmer" && t !== "colder"));
  const dustBrushes = make("div.words.brushes.dusts", { role: "group", "aria-label": "Brushes for the dust" }, names.map((t) => make("button.word", { type: "button", data: { tool: "~" + t }, style: { "--paint": { lighter: "#fffbe8", darker: "#4b5a5c", warmer: "#e8863a", colder: "#5b92e8", other: "#b9b3c4", eraser: "#7c8d89" }[t] }, onclick: () => pick("~" + t) }, DUST[t])));
  const sizes = slider({ label: "Brush", min: 0.05, max: 0.34, step: 0.005, value: 0.15, say: (v) => (v < 0.1 ? "fine" : v < 0.2 ? "medium" : "broad") });
  const dial = volumeDial({ value: loud, label: "Volume: how loud the brush says its word", oninput: (v) => { loud = v; dialText.textContent = `× ${number(v)}`; }, onchange: (v) => { loud = v; repaint(); } });
  const dialText = make("b", {}, `× ${number(loud)}`);
  const sitter = switches({ words: man.words, on: base, label: "Who is sitting for you?", onchange: (w) => { base = w; repaint(); } });
  const undo = button("Undo", back, { image: "back" });
  const clear = button("Start again", () => { remember(); wipeAll(); repaint(); }, { image: "bin" });
  const dice = button("Other dust", () => setState({ channel: 1 + Math.floor(Math.random() * 9999) }, "brush"), { image: "dice" });
  const save = button("", () => make("a", { href: set.canvas.toDataURL("image/png"), download: "painted-with-words.png" }).click(), { image: "save", quiet: true, title: "Save the painting" });
  const label = make("p.label", { "aria-live": "polite" });
  const dustTile = make("canvas", { width: S, height: S });

  node.append(make("figure.wide", {}, make("div.studio", {},
    make("div.studio-left", {}, set.el, make("div.row", { style: { marginTop: "18px" } }, undo, clear, dice, save), label),
    make("div.studio-right", {},
      make("div", {}, make("p.asking", {}, "Who is sitting for you?"), sitter),
      make("div", {}, make("p.asking", {}, make("b", {}, "Take a word"), " and paint with it on the screen"), wordBrushes),
      make("div", {}, make("p.asking", {}, make("b", {}, "Or push the dust"), " he starts with"), dustBrushes),
      make("div.studio-dials", {}, sizes, make("div.loudbox", {}, dial, make("div", {}, dialText, make("small", {}, "how loud the brush says its word")))),
      make("div.studio-dust", {}, dustTile, make("p.label", {}, make("b", {}, "The dust he starts with. "), "If you push it, you can hardly see it here. He can."))))));

  // ---- choosing a brush
  function pick(t) {
    tool = t;
    for (const b of node.querySelectorAll("[data-tool]")) b.setAttribute("aria-pressed", String(b.dataset.tool === t));
    ring.style.setProperty("--paint", t.startsWith("~") ? "#fff" : colour.get(t));
    if (!t.startsWith("~") && masks.has(t)) flashVeil(900);
  }

  // ---- strokes
  const remember = () => {
    past.push({ masks: new Map([...masks].map(([w, m]) => [w, m.slice()])), push: push.slice(), otherAt: otherAt.slice(), others: [...others] });
    if (past.length > 40) past.shift();
  };
  function back() {
    const before = past.pop();
    if (!before) return;
    ({ masks, push, otherAt, others } = before);
    flashVeil(500);
    repaint();
  }
  function wipeAll() {
    masks = new Map();
    push = new Float32Array(man.dots);
    otherAt = new Uint8Array(side);
    others = [0];
  }
  const dab = (x, y) => {
    const r = sizes.value * S, cx = x * S, cy = y * S, name = tool.slice(1);
    let mask = null;
    if (!tool.startsWith("~")) {
      if (!masks.has(tool)) masks.set(tool, new Float32Array(side));
      mask = masks.get(tool);
    }
    const warm = { warmer: [1, 0.15, -1], colder: [-1, 0, 1] }[name];
    for (let j = Math.max(0, Math.floor(cy - r)); j < Math.min(S, cy + r); j++)
      for (let i = Math.max(0, Math.floor(cx - r)); i < Math.min(S, cx + r); i++) {
        const d = ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2) / (r * r);
        if (d >= 1) continue;
        const soft = (1 - d) ** 0.7, at = j * S + i;
        if (mask) mask[at] = Math.max(mask[at], Math.min(1, soft * 1.5));
        else if (name === "eraser") {
          for (const m of masks.values()) m[at] *= 1 - soft;
          for (let c = 0; c < man.channels; c++) push[c * side + at] *= 1 - soft;
          if (d < 0.6) otherAt[at] = 0;
        } else if (name === "other") { if (d < 0.75) otherAt[at] = others.length - 1; }
        else for (let c = 0; c < man.channels; c++) {
          const to = c * side + at, by = warm ? warm[c] : name === "lighter" ? 1 : -1;
          push[to] = Math.max(-0.9, Math.min(0.9, push[to] + by * 0.1 * soft));
        }
      }
  };
  let held = false, lastAt = null;
  const place = (e) => {
    const b = set.canvas.getBoundingClientRect();
    return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height];
  };
  const follow = (e) => {
    const [x, y] = place(e), w = set.glass.clientWidth;
    ring.style.width = ring.style.height = `${sizes.value * 2 * w}px`;
    ring.style.transform = `translate(${x * w}px, ${y * w}px) translate(-50%, -50%)`;
    ring.classList.add("there");
  };
  set.glass.addEventListener("pointerdown", (e) => {
    if (!tool) pick(man.words.find((w) => !base.includes(w)));
    remember();
    if (tool === "~other") others.push(20000 + Math.floor(Math.random() * 1e6));
    held = true;
    set.glass.setPointerCapture(e.pointerId);
    lastAt = place(e);
    dab(...lastAt);
    follow(e);
    flashVeil(1e9);
    repaint(true);
  });
  set.glass.addEventListener("pointermove", (e) => {
    follow(e);
    if (!held) return;
    const [x, y] = place(e), [px, py] = lastAt, n = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / (sizes.value * 0.3)));
    for (let i = 1; i <= n; i++) dab(px + ((x - px) * i) / n, py + ((y - py) * i) / n);
    lastAt = [x, y];
    flashVeil(1e9);
    repaint(true);
  });
  for (const up of ["pointerup", "pointercancel"]) set.glass.addEventListener(up, (e) => {
    if (!held) return;
    held = false;
    flashVeil(700);
    repaint();
    if (e.pointerType !== "mouse") ring.classList.remove("there");
  });
  set.glass.addEventListener("pointerleave", () => ring.classList.remove("there"));

  // ---- the veil: where the words lie
  function flashVeil(ms) {
    veilUntil = performance.now() + ms;
    const image = vg.createImageData(S, S), d = image.data;
    const layers = [...masks].map(([w, m]) => [colour.get(w).match(/\w\w/g).map((h) => parseInt(h, 16)), m]);
    for (let i = 0; i < side; i++) {
      let r = 0, g = 0, b = 0, sum = 0;
      for (const [c, m] of layers) (r += c[0] * m[i]), (g += c[1] * m[i]), (b += c[2] * m[i]), (sum += m[i]);
      if (sum) (d[i * 4] = r / sum), (d[i * 4 + 1] = g / sum), (d[i * 4 + 2] = b / sum), (d[i * 4 + 3] = 150 * Math.min(1, sum));
    }
    vg.putImageData(image, 0, 0);
    set.screen.veil(veil);
    draw();
  }
  const draw = onFrame((gone) => {
    let moving = 0;
    const pace = calm() ? 1 : 1 - 0.7 ** (gone * 60);
    for (let i = 0; i < goal.length; i++) {
      const d = goal[i] - shown[i];
      if (d > 0.004 || d < -0.004) moving++;
      shown[i] += d * pace;
    }
    const veiled = performance.now() < veilUntil;
    if (!veiled && set.screen.tint) set.screen.veil(null);
    set.draw(shown);
    if (moving || veiled) draw();
  });

  // ---- painting. While you draw, he gives quick rough answers; when you let go, he does it properly
  const dustNow = () => {
    const x = he.dust(state.channel).slice(), more = others.map((n, i) => (i ? he.dust(n) : null));
    for (let i = 0; i < side; i++) if (otherAt[i]) for (let c = 0; c < man.channels; c++) x[c * side + i] = more[otherAt[i]][c * side + i];
    for (let i = 0; i < x.length; i++) x[i] += push[i];
    return x;
  };
  let busy = false, wanted = null;
  function repaint(rough = false) {
    stale = !here;
    if (!here || he.state !== "ready") return void (stale = true);
    if (busy && rough) return void (wanted ??= "rough");
    if (busy && !rough) wanted = null;
    busy = true;
    const x = dustNow(), used = [...masks].filter(([, m]) => m.some((v) => v > 0.02));
    tile(dustTile, x, man);
    // the first look hears nothing, the second hears who is sitting there, and every brush gets one more look
    const looks = [he.switches([]), he.switches(base), ...used.map(([w]) => he.switches([...base, w]))];
    const sum = base.length ? [{ plus: 1, minus: 0, loud: 2 }] : [];
    used.forEach(([, mask], i) => sum.push({ plus: i + 2, minus: 1, loud, mask }));
    const steps = he.steps(rough ? he.rough : he.fine);
    he.paint({
      lane: "brush", urgent: 6, steps, give: "guess", runs: [{ dust: x, looks, start: 0, sum }],
      onWipe: ([t], _, at) => {
        // the first guesses are only a mist. They would make your picture flicker, so we wait a moment
        const n = steps.length - 1;
        if (!fresh && at + 1 < n * (rough ? 0.55 : 0.5)) return;
        const g = t.guess[at] || t.last;
        for (let i = 0; i < goal.length; i++) goal[i] = g[i] / 127.5 - 1;
        if (fresh && at === 0) shown.set(goal);
        draw();
      },
      onEnd: (_, m) => {
        busy = false;
        if (!rough) fresh = false;
        const next = wanted;
        wanted = null;
        if (next) repaint(held);
        else tell(used, m.ms, rough);
      },
    });
  }
  function tell(used, ms, rough) {
    if (rough && held) return;
    const sat = base.length ? list(base) : "nobody in particular";
    label.replaceChildren(
      make("b", {}, `Dust number ${state.channel === "bet" ? "one" : state.channel}, ${sat}. `),
      used.length ? `You painted with ${list(used.map(([w]) => `“${w}”`))}. ` : "Take a word and paint. ",
      `He looked ${(2 + used.length) * he.fine} times${ms ? `, that took ${seconds(ms)}` : ""}.`,
    );
  }

  onState((s, who, change) => {
    if (change.channel !== undefined) (fresh = true), repaint();
  });
  const sit = he.knows(["girl"]);
  base = sit;
  sitter.value = base;
  pick(man.words.find((w) => !base.includes(w)) || man.words[0]);
  const favourite = he.knows(["pearl earring"])[0];
  if (favourite) pick(favourite);
  seen(node, (yes) => {
    here = yes;
    if (yes && stale) repaint();
  });
  he.ready.then(() => here && stale && repaint(), () => {});
}
