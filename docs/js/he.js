// The painter, as the page knows him. He lives in worker.js; here you can give him orders and get his pictures back.

import { handful } from "./dust.js";

export class Painter {
  constructor({ base = "model/", lib = "lib/ort/", force = null } = {}) {
    this.base = base;
    this.state = "asleep"; // asleep, loading, ready, cannot
    this.waiting = new Map();
    this.kept = new Map(); // finished pictures, so that nothing is painted twice
    this.count = 0;
    this.ears = new Set();
    this.start = () => {
      if (this.worker) return;
      this.state = "loading";
      this.worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
      this.worker.onmessage = ({ data }) => this.#hear(data);
      this.worker.onerror = (e) => this.#hear({ is: "cannot", text: e.message || "the worker did not start" });
      this.worker.postMessage({ do: "start", base: new URL(base, location.href).href, lib: new URL(lib, location.href).href, force });
      // He shares the graphics card with the screen. When you move something, he works more gently.
      let last = 0;
      const gently = (e) => {
        if (!this.waiting.size || e.timeStamp - last < 100) return;
        last = e.timeStamp;
        this.worker.postMessage({ do: "gently" });
      };
      for (const kind of ["scroll", "wheel", "pointermove", "touchmove"]) addEventListener(kind, gently, { passive: true, capture: true });
    };
    this.ready = new Promise((ok, no) => ((this.#ok = ok), (this.#no = no)));
    this.ready.catch(() => {});
    this.manifest = fetch(new URL(base + "manifest.json", location.href), { cache: "no-store" }).then((a) => a.json()).then((man) => this.#meet(man));
  }
  #ok; #no;

  // The plan of his head (docs/xray.py has written it down), or null.
  get plan() {
    return (this.map ??= fetch(new URL("../inside/inside.json", new URL(this.base, location.href)), { cache: "no-store" }).then((a) => (a.ok ? a.json() : null)).catch(() => null));
  }

  // How much of him is already here, and how much is there in all? In megabytes: his tools and he himself.
  #came = { tools: [0, 7.1e6], he: [0, 0] };
  get way() {
    const sum = (i) => (this.#came.tools[i] + this.#came.he[i]) / 1e6;
    return [sum(0), sum(1)];
  }

  // The manifest says how big his pictures are, which words he knows and how the wipes go.
  #meet(man) {
    if (this.man) return this.man;
    man.dots = man.channels * man.size * man.size;
    man.wipes = man.t.length - 1;
    this.man = man;
    return man;
  }
  on(ear) {
    this.ears.add(ear);
    return () => this.ears.delete(ear);
  }
  #tell(news) {
    for (const ear of this.ears) ear(news);
  }
  #hear(m) {
    const order = this.waiting.get(m.id);
    switch (m.is) {
      case "loading":
        this.news = m;
        if (this.#came[m.name]) this.#came[m.name] = [m.got, m.total || this.#came[m.name][1]];
        this.#tell(m);
        break;
      case "note": console.info("he:", m.text); break;
      case "ready":
        this.#meet(m.man);
        this.how = m.how;
        this.pace = m.pace;
        this.threads = m.threads;
        this.state = "ready";
        this.#ok(this.man);
        this.#tell(m);
        break;
      case "cannot":
        this.state = "cannot";
        this.why = m.text;
        this.#no(new Error(m.text));
        this.#tell(m);
        break;
      case "open": this.#lid[0](m.plan); break;
      case "shut": this.#lid[1](new Error(m.text)); break;
      case "loose": this.#map[0](m); break;
      case "stuck": this.#map[1](new Error(m.text)); break;
      case "number": order?.number(m.value), this.waiting.delete(m.id); break;
      case "inside": order?.inside?.(m); break;
      case "wiped": order?.wiped(m); break;
      case "seen": order?.seen(m); break;
      case "done": case "stopped": case "failed":
        this.waiting.delete(m.id);
        if (m.is === "failed") console.error("he:", m.text);
        order?.end(m);
    }
  }
  // Take the lid off. That needs a moment, because he has to be built a second time, with windows. Gives back the plan of his head.
  open() {
    return (this.lid ??= new Promise((ok, no) => {
      this.#lid = [ok, no];
      this.ready.then(() => this.worker.postMessage({ do: "open" }), no);
    }));
  }
  #lid;
  // Loosen all his screws, so that somebody can turn them (that's "tools" in paint). Gives back what the map needs: every single one
  // of them as a byte, and the places of the "many" biggest ones.
  loosen(many) {
    return new Promise((ok, no) => {
      this.#map = [ok, no];
      this.ready.then(() => this.worker.postMessage({ do: "loosen", many }), no);
    });
  }
  #map;
  // Where does this screw stand? (Exactly, the map only knows it roughly.)
  screw(piece, which) {
    const id = ++this.count;
    return new Promise((number) => {
      this.waiting.set(id, { number, end() {} });
      this.worker.postMessage({ do: "which", id, piece, which });
    });
  }
  get can() {
    return this.state !== "cannot";
  }

  // ["girl", "hat"] -> [1, 0, 0, 1, ...]
  switches(list) {
    return Float32Array.from(this.man.words, (w) => (list.includes(w) ? 1 : 0));
  }
  knows(list) {
    return list.filter((w) => this.man.words.includes(w));
  }

  // Which wipes? All of them, or only a few of them for a quick first answer. "from" = start later, with a picture that is only a little dusty.
  steps(many = this.fine, from = 0) {
    const last = this.man.wipes, n = Math.max(1, Math.min(many, last - from)), out = [];
    for (let i = 0; i <= n; i++) out.push(from + Math.round((i * (last - from)) / n));
    return out;
  }
  // How many wipes for a good picture, and how many for a rough one? That depends on how fast he is on this computer.
  get fine() {
    const all = this.man.wipes;
    return !this.pace || this.pace * all < 6000 ? all : Math.max(12, Math.round(5000 / this.pace));
  }
  get rough() {
    return Math.max(5, Math.min(12, Math.round(620 / (this.pace || 60))));
  }

  dust(number) {
    const key = "dust " + number;
    if (!this.kept.has(key)) this.#keep(key, handful(number, this.man.dots));
    return this.kept.get(key);
  }
  // Finished pictures stay here, the oldest ones go when there are too many (more than 200 MB of them).
  #keep(key, thing) {
    this.kept.delete(key);
    this.kept.set(key, thing);
    let sum = 0;
    for (const [k, v] of [...this.kept].reverse()) if ((sum += weigh(v)) > 2e8 && k !== key) this.kept.delete(k);
  }

  // Paint one or more pictures side by side.
  //   lane     the figure that asks. A new order in the same lane stops the old one
  //   runs     [{dust, words, loud}], if you like with your own "without", or with your own looks: [{dust, looks, start, sum}].
  //            With a picture under the dust: [{dust, picture, ...}]
  //   steps    from steps() above
  //   show     "all" = every wipe, "last" = only the finished picture, or a list of wipes
  //   give     "sum", "guess", "parts": what you want to see of it
  //   windows  with the lid off: {see: rooms, word: rooms, ...}, and a run can have "off": the switches that are off (docs/xray.py)
  //   tools    with all his screws loose: {out: 1000, first: "small", shake: 0.1, one: [[piece, which, number]]}
  // Gives back one Take per run. A Take grows while he works.
  paint({ lane, runs, steps = this.steps(), show = "all", give = "sum", windows, tools, urgent = 3, key = null, onWipe, onEnd }) {
    if (key && this.kept.has(key)) {
      const takes = this.kept.get(key);
      this.kept.delete(key);
      this.kept.set(key, takes);
      this.stop(lane);
      queueMicrotask(() => (onWipe?.(takes, 0, takes[0].steps.length - 2), onEnd?.(takes, { kept: true })));
      return takes;
    }
    const orders = runs.map((run) => (run.looks ? run : { ...this.five(run), off: run.off }));
    const takes = orders.map((run) => new Take(this.man, steps, run.dust, run.picture));
    const id = ++this.count;
    this.waiting.set(id, {
      inside: ({ at, see, word }) => ((takes.at(-1).see[at] = see), (takes.at(-1).word[at] = word)),
      wiped: (m) => {
        takes[m.run].add(m);
        if (m.run === takes.length - 1) onWipe?.(takes, m.run, m.at);
      },
      end: (m) => {
        const good = m.is === "done";
        for (const t of takes) (t.done = good), (t.ms = m.ms);
        if (good && key) this.#keep(key, takes);
        if (good) onEnd?.(takes, m);
      },
    });
    const send = () => this.waiting.has(id) && this.worker.postMessage({ do: "order", job: { id, lane, steps, show, give, windows, tools, urgent, runs: orders } });
    this.state === "ready" ? send() : this.ready.then(send, () => {});
    if (this.state !== "ready") this.#early(lane, id);
    return takes;
  }
  // Orders that came before he was awake: only the newest per lane counts.
  #early(lane, id) {
    this.early ??= new Map();
    const old = this.early.get(lane);
    if (old) this.waiting.delete(old);
    this.early.set(lane, id);
  }

  // The five lines from the film, as an order: a = with all the words, b = with the first one only, and then b + loud * (a - b).
  // The first word says who it is. The others are what you really want, and those get louder. (Same rule as in paint.py.)
  // With one word alone, b hears nothing.
  five({ dust, picture, words, without = this.first(words), loud = 2 }) {
    const a = this.switches(words), b = this.switches(without), run = { dust, picture };
    if (loud === 0 || a.every((v, i) => v === b[i])) return { ...run, looks: [b], start: 0, sum: [] };
    if (loud === 1) return { ...run, looks: [a], start: 0, sum: [] };
    return { ...run, looks: [b, a], start: 0, sum: [{ plus: 1, minus: 0, loud }] };
  }
  first(words) {
    return words.length > 1 ? words.slice(0, 1) : [];
  }

  // Look once, don't wipe. items: [{x, k, words}], k = how many wipes are already done. Gives back his guesses.
  // "told" = what we tell him about the dust, if that's not the truth.
  look(order) {
    return this.inside(order).then((m) => m && m.guesses);
  }
  // The same with the lid off: "windows" as above, and every item can have switches that are "off".
  inside({ lane, items, windows, tools, urgent = 2 }) {
    const id = ++this.count;
    return new Promise((ok) => {
      this.waiting.set(id, { seen: ok, end: (m) => m.is !== "done" && ok(null) });
      const job = { id, lane, urgent, windows, tools, items: items.map(({ words, ...item }) => ({ ...item, w: words instanceof Float32Array ? words : this.switches(words) })) };
      const send = () => this.waiting.has(id) && this.worker.postMessage({ do: "order", job });
      if (this.state === "ready") send();
      else this.ready.then(send, () => ok(null)), this.#early(lane, id);
    });
  }
  stop(lane) {
    this.worker?.postMessage({ do: "stop", lane });
  }
  // Throw dust on a picture: k = 0 is nothing but dust, k = the last wipe is the clean picture.
  dusty(picture, dust, k) {
    const a = Math.sqrt(this.man.ab[k]), b = Math.sqrt(1 - this.man.ab[k]), x = new Float32Array(picture.length);
    for (let i = 0; i < x.length; i++) x[i] = a * picture[i] + b * dust[i];
    return x;
  }
}

const weigh = (thing) => (Array.isArray(thing) ? thing.reduce((sum, t) => sum + weigh(t), 0) : thing instanceof Take ? weigh(thing.sums) + weigh(thing.guess) + weigh(thing.parts) + weigh(thing.see) + weigh(thing.word) : thing?.byteLength || 0);

// One painting from the first dot of dust to the last wipe. You can run it forwards and backwards.
//
// A dusty picture is always   clean + rest * dust.   We keep the clean part after every wipe, one byte per number;
// the dust is the same from the beginning to the end, there is only less and less of it.
export class Take {
  constructor(man, steps, dust, picture = null) {
    this.man = man;
    this.steps = steps;
    this.dust = dust;
    this.picture0 = picture; // a portrait that was under the dust from the start
    this.sums = []; // the clean part after the first wipe, after the second ...
    this.guess = []; // what he believed at every look
    this.parts = []; // every single look: b, a ...
    this.see = []; // with the lid off: what lights up in his rooms
    this.word = []; // and where the words make a difference in there
    this.done = false;
    const left = steps.map((k) => man.ab[k]);
    this.rest = [picture ? Math.sqrt(1 - left[0]) : 1]; // how much of the dust is left
    for (let i = 1; i < steps.length; i++) this.rest.push((this.rest[i - 1] * Math.sqrt(1 - left[i])) / (Math.sqrt(1 - left[i - 1]) || 1));
    this.start = Math.sqrt(left[0]);
    // which of his steps belongs to which wipe of the manifest?
    this.place = new Uint8Array(man.wipes + 2);
    for (let k = 0, i = 0; k < this.place.length; k++) {
      while (i < steps.length - 2 && k >= steps[i + 1]) i++;
      this.place[k] = i;
    }
  }
  add({ at, sum, guess, parts }) {
    if (sum) (this.sums[at] = sum), (this.last = sum);
    if (guess) this.guess[at] = guess;
    if (parts) this.parts[at] = parts;
    this.wiped = at + 1;
  }
  // How far he is, counted in the wipes of the manifest (0 to 50), even if he takes bigger steps.
  get ready() {
    return this.steps[this.sums.length];
  }
  get from() {
    return this.steps[0];
  }
  get finished() {
    return this.sums.length === this.steps.length - 1;
  }

  // What the screen shows after "far" wipes (3.5 = between the third and the fourth), in two layers:
  // the picture so far, and the dust that still lies on it. far can also be a map: one number per dot.
  show(far, out) {
    const { man, steps, sums, rest, dust, place, picture0, start } = this, { dots } = man, side = man.size * man.size, most = this.ready, least = steps[0];
    const one = typeof far === "number", N = one ? 1 : side;
    for (let s = 0; s < N; s++) {
      const f = Math.max(least, Math.min(one ? far : far[s], most)), i = Math.min(place[Math.floor(f)], Math.max(0, sums.length - 1)), u = Math.min(1, (f - steps[i]) / (steps[i + 1] - steps[i]));
      const s0 = i ? sums[i - 1] : null, s1 = sums[i] || s0, r = sums[i] ? rest[i] + (rest[i + 1] - rest[i]) * u : rest[i];
      for (let j = s; j < dots; j += one ? 1 : side) {
        const p0 = s0 ? s0[j] / 127.5 - 1 : picture0 ? picture0[j] * start : 0, p1 = s1 ? s1[j] / 127.5 - 1 : p0;
        out.picture[j] = p0 + (p1 - p0) * u;
        out.dust[j] = r * dust[j];
      }
    }
    return out;
  }
  // The finished picture, from -1 to 1.
  get picture() {
    return Float32Array.from(this.last, (v) => v / 127.5 - 1);
  }
}

export const layers = (man) => ({ picture: new Float32Array(man.dots), dust: new Float32Array(man.dots) });
