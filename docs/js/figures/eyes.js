// Who looks at whom? On the lower steps every square may ask every other square. Point at one and see whom it asks.

import { make, onFrame, seen, list, calm } from "../ui.js";
import { tv } from "../tv.js";
import { tile } from "../screen.js";
import { layers } from "../he.js";
import { state, onState } from "../state.js";
import { examples } from "../examples.js";

export async function hang(node, he, man) {
  const plan = await he.plan;
  if (!plan?.eyes.length) return node.append(make("p.label", {}, "The lid is stuck. (python docs/xray.py would help.)"));
  const rooms = plan.eyes.map((r) => ({ ...plan.rooms[r], r })), heads = rooms[0].heads, pairs = rooms.length * heads;
  for (const span of document.querySelectorAll('[data-value="pairs"]')) span.textContent = pairs;
  const K = Math.round(man.wipes * 0.72); // so many wipes are done: a face, but not a finished one

  let picture = null, eyes = null, spot = [0.4, 0.49], chosen = null, here = false, touched = false, source = "dust", portrait = null, stale = true;

  const set = tv(man, { small: true, name: "The picture he is looking at" }), over = make("canvas.over", { width: 640, height: 640 });
  set.glass.append(over);
  set.glass.tabIndex = 0;
  set.glass.setAttribute("role", "application");
  set.glass.setAttribute("aria-label", "Point at a square of the picture, or use the arrow keys");
  const label = make("p.label", { "aria-live": "polite" });
  const cells = rooms.map((room, c) => Array.from({ length: heads }, (_, h) => {
    const canvas = make("canvas", { width: 64, height: 64 }), name = `${place(room, c)}, pair ${h + 1}`;
    return { room, c, h, canvas, name, el: make("button.pair", { type: "button", "aria-pressed": "false", title: name, "aria-label": name, onclick: () => { chosen = chosen?.c === c && chosen.h === h ? null : cells[c][h]; draw(); } }, canvas) };
  }));
  function place(room, c) {
    const same = rooms.filter((q) => q.floor === room.floor && q.side === room.side), n = same.indexOf(room);
    return `step ${room.spots}, ${room.side === "middle" ? "at the turn" : room.side === "up" ? "going up" : "going down"}${same.length > 1 ? (n ? ", again" : "") : ""}`;
  }
  const table = make("div.pairs", { style: { "--columns": rooms.length } }, rooms.map((r) => make("span", {}, String(r.spots), make("br"), { down: "↓", middle: "•", up: "↑" }[r.side])), ...Array.from({ length: heads }, (_, h) => cells.map((c) => c[h].el)));
  const strip = make("div.strip", { role: "group", "aria-label": "Which picture?" });
  node.append(make("figure.wide.eyes", {}, make("div", {}, set.el, label), make("div", {}, table, make("p.small.asking", {}, `From left to right: the ${rooms.length} rooms, in the order in which he walks through them. From top to bottom: the ${heads} pairs of eyes in every room.`), strip)));

  // ---- from one square to all the others: how strongly does it look at them? (a whole row of the table he makes)
  const row = (c, h, at = spot) => {
    const n = rooms[c].spots, N = n * n, q = Math.min(n - 1, Math.floor(at[1] * n)) * n + Math.min(n - 1, Math.floor(at[0] * n));
    return eyes[c].subarray((h * N + q) * N, (h * N + q + 1) * N);
  };
  let small = null; // his picture with a few dots, for the little tiles
  const night = make("canvas");
  function light(g, size, weights, n, base) {
    let most = 0, least = 1e9;
    for (const v of weights) (most = Math.max(most, v)), (least = Math.min(least, v));
    night.width = night.height = n;
    const ng = night.getContext("2d"), image = ng.createImageData(n, n);
    for (let i = 0; i < n * n; i++) {
      const v = ((weights[i] - least) / (most - least || 1)) ** 1.35;
      image.data.set([10 + 220 * v, 14 + 165 * v, 14 + 30 * v, 232 - 190 * Math.sqrt(v)], i * 4);
    }
    ng.putImageData(image, 0, 0);
    if (base) g.imageSmoothingEnabled = true, g.drawImage(base, 0, 0, size, size);
    else g.clearRect(0, 0, size, size);
    g.imageSmoothingEnabled = false;
    g.drawImage(night, 0, 0, size, size);
  }

  const draw = onFrame(() => {
    if (!eyes || !picture) return;
    set.draw(picture);
    for (const col of cells) for (const cell of col) light(cell.canvas.getContext("2d"), 64, row(cell.c, cell.h), cell.room.spots, small), cell.el.setAttribute("aria-pressed", String(chosen === cell));
    // the big one: one pair of eyes, or all of them together
    const g = over.getContext("2d"), S = over.width;
    let n = Math.max(...rooms.map((r) => r.spots)), sum;
    if (chosen) (n = chosen.room.spots), (sum = row(chosen.c, chosen.h));
    else {
      sum = new Float32Array(n * n);
      for (const col of cells) for (const { c, h, room } of col) {
        const w = row(c, h), f = n / room.spots;
        let most = 0;
        for (const v of w) most = Math.max(most, v);
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) sum[y * n + x] += w[Math.floor(y / f) * room.spots + Math.floor(x / f)] / most;
      }
    }
    light(g, S, sum, n);
    const q = [Math.min(n - 1, Math.floor(spot[0] * n)), Math.min(n - 1, Math.floor(spot[1] * n))], u = S / n, [cx, cy] = [(q[0] + 0.5) * u, (q[1] + 0.5) * u];
    // lines to those he looks at most
    const best = [...sum.keys()].filter((i) => i !== q[1] * n + q[0]).sort((a, b) => sum[b] - sum[a]).slice(0, 7), most = sum[best[0]];
    g.lineCap = "round";
    for (const i of best) {
      const x = ((i % n) + 0.5) * u, y = (Math.floor(i / n) + 0.5) * u, v = sum[i] / most, bend = Math.hypot(x - cx, y - cy) * 0.18;
      g.beginPath();
      g.moveTo(cx, cy);
      g.quadraticCurveTo((x + cx) / 2, (y + cy) / 2 - bend, x, y);
      g.strokeStyle = `rgb(255 236 170 / ${0.25 + 0.6 * v})`;
      g.lineWidth = 1.5 + 4 * v;
      g.stroke();
    }
    g.lineWidth = 5;
    g.strokeStyle = "#0b0a0a";
    g.strokeRect(q[0] * u, q[1] * u, u, u);
    g.lineWidth = 3;
    g.strokeStyle = "#fff";
    g.strokeRect(q[0] * u, q[1] * u, u, u);
    label.replaceChildren(make("b", {}, chosen ? `${chosen.name[0].toUpperCase()}${chosen.name.slice(1)}. ` : `All ${pairs} pairs of eyes together. `), chosen ? "This pair alone. Tap it again to see all of them together." : "The white square asks, the bright ones answer. The small pictures show every pair by itself. Tap one to make it large.");
  });

  // ---- pointing
  const point = (e) => {
    const b = set.glass.getBoundingClientRect();
    touched = true;
    spot = [Math.max(0, Math.min(0.999, (e.clientX - b.left) / b.width)), Math.max(0, Math.min(0.999, (e.clientY - b.top) / b.height))];
    draw();
  };
  set.glass.addEventListener("pointermove", point);
  set.glass.addEventListener("pointerdown", point);
  set.glass.addEventListener("keydown", (e) => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!by) return;
    e.preventDefault();
    touched = true;
    spot = spot.map((v, i) => Math.max(0.01, Math.min(0.99, v + by[i] / 16)));
    draw();
  });
  // until somebody points at something, the square wanders through her face by itself
  const walk = [[0.4, 0.49], [0.6, 0.49], [0.5, 0.71], [0.27, 0.62]];
  let stop = 0;
  setInterval(() => {
    if (touched || !here || !eyes || calm() || document.hidden) return;
    spot = walk[++stop % walk.length];
    draw();
  }, 2200);

  // ---- a picture, and one look with the lid off
  let asked = 0;
  async function load() {
    if (!here || !stale) return;
    stale = false;
    const me = ++asked;
    try {
      await he.open();
    } catch (error) {
      return label.replaceChildren(make("b", {}, "We can’t open his head right now: "), error.message + ".");
    }
    let x, words, k = K;
    const dust = he.dust(state.channel);
    if (source === "dust") {
      words = [...state.words];
      const steps = he.steps(he.rough), [take] = await new Promise((ok) => he.paint({ lane: "eyes", urgent: 3, runs: [{ dust, words, loud: state.volume }], steps, onEnd: ok }));
      k = steps[Math.max(1, steps.findLastIndex((q) => q <= K))];
      const out = take.show(k, layers(man));
      x = out.picture.map((v, i) => v + out.dust[i]);
    } else (words = portrait.words), (x = he.dusty(portrait.picture, dust, k));
    const answer = await he.inside({ lane: "eyes", urgent: 3, windows: { eyes: plan.eyes }, items: [{ x, k, words }] });
    if (!answer || me !== asked) return;
    picture = answer.guesses[0];
    ({ eyes } = answer);
    small = tile(make("canvas"), picture, man);
    draw();
  }
  const choose = (what, b) => {
    for (const q of strip.children) q.setAttribute("aria-pressed", String(q === b));
    source = what === "dust" ? "dust" : "portrait";
    portrait = what === "dust" ? null : what;
    stale = true;
    load();
  };
  const own = make("button.own", { type: "button", title: "The girl from the top of the page", "aria-pressed": "true", onclick: () => choose("dust", own) }, make("span", {}, "The girl from the top"));
  strip.append(own);
  onState((s, who, change) => {
    if (source !== "dust" || (change.channel === undefined && change.words === undefined)) return;
    stale = true;
    load();
  });
  examples(he, man).then((all) => strip.append(...all.slice(0, 7).map((p) => {
    const b = make("button", { type: "button", title: p.title || list(p.words), "aria-label": p.title || list(p.words), "aria-pressed": "false", onclick: () => choose(p, b) }, tile(make("canvas"), p.picture, man));
    return b;
  })));
  label.textContent = "He’s still waking up.";
  seen(node, (yes) => ((here = yes), yes && load()));
}
