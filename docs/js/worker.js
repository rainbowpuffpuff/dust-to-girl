// The room where he works. It runs next to the page, so the page never gets stuck while he is looking.
//
// Two kinds of orders come in:
//   paint   start with dust and wipe, step by step. After every wipe the page gets the new picture.
//   look    look once at some dusty pictures and say what could be under the dust.
// Every order belongs to a "lane" (one per figure). A new order in the same lane throws away the old one,
// so when you drag a slider, he never finishes a picture that nobody wants any more.
//
// He shares the graphics card with your screen. So while you scroll or drag something, he looks at one picture
// at a time and takes a short breath after each, and orders that can wait have to wait.

import * as ort from "../lib/ort/ort.webgpu.min.mjs";
import { HIGHEST, border, decode, encode, shaken, which } from "./half.js";

const say = (message, move) => postMessage(message, move || []);
const now = () => performance.now();

let man, size, channels, dots, words; // from the manifest
let how = ""; // "webgpu" or "wasm"
let gpu = null; // the graphics card
let head = null; // his head
let most = 8; // how many pictures he looks at in one go
let home = "", kept = null; // where his files are, and he himself as a file

// ---------------------------------------------------------------- loading

// one file, or several that belong together. When the line breaks, he tries again
async function download(urls, name, total = 0) {
  const parts = [];
  let got = 0, last = 0;
  for (const url of [urls].flat())
    for (let again = 1; ; again++) {
      const had = parts.length, before = got;
      try {
        const answer = await fetch(url);
        if (!answer.ok) throw Object.assign(new Error(`${name} is missing (${answer.status})`), { gone: true });
        total ||= +answer.headers.get("Content-Length") || 0;
        for (const reader = answer.body.getReader(); ; ) {
          const { done, value } = await reader.read();
          if (done) break;
          parts.push(value);
          got += value.length;
          if (now() - last > 60) say({ is: "loading", name, got, total }), (last = now());
        }
        break;
      } catch (error) {
        if (error.gone || again > 3) throw error;
        (parts.length = had), (got = before); // the line broke: this file once more
        await new Promise((ok) => setTimeout(ok, 700 * again));
      }
    }
  say({ is: "loading", name, got, total: got });
  const all = new Uint8Array(got);
  let at = 0;
  for (const p of parts) all.set(p, at), (at += p.length);
  return all.buffer;
}

// He is a big file. After the first visit he stays in the browser's cupboard, until there is a newer one of him.
async function fetchHim(base) {
  const url = new URL(base + "painter.onnx", self.location.href).href;
  let stamp = `v${man.version}`;
  if (man.pieces) stamp += "-" + man.stamp; // on the internet he comes in pieces (website.py), and the list says which ones
  else try {
    const head = await fetch(url, { method: "HEAD" });
    if (head.ok) stamp += `-${head.headers.get("Content-Length")}-${Date.parse(head.headers.get("Last-Modified")) || 0}`;
  } catch {} // offline: the version number has to do
  let cupboard = null;
  try {
    cupboard = await caches.open("the-painter");
    for (const key of await cupboard.keys()) {
      const same = key.url.startsWith(url) && key.url.includes(`?v${man.version}`);
      if (same && (key.url.endsWith("?" + stamp) || stamp === `v${man.version}`)) {
        const kept = await (await cupboard.match(key)).arrayBuffer();
        say({ is: "loading", name: "he", got: kept.byteLength, total: kept.byteLength, kept: true });
        return kept;
      }
    }
  } catch {}
  const fresh = await download(man.pieces?.map((p) => new URL(base + p, self.location.href).href) ?? url, "he", man.bytes);
  try {
    for (const key of await cupboard.keys()) if (key.url.startsWith(url)) await cupboard.delete(key);
    await cupboard.put(`${url}?${stamp}`, new Response(fresh.slice(0)));
  } catch {} // no room in the cupboard, or a private window: next time he has to come again
  return fresh;
}

async function start({ base, force, lib }) {
  home = base;
  man = await (await fetch(new URL(base + "manifest.json", self.location.href), { cache: "no-store" })).json();
  size = man.size;
  channels = man.channels;
  dots = channels * size * size;
  words = man.words.length;

  let adapter = null;
  if (force !== "wasm" && navigator.gpu) {
    try {
      adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
      if (adapter && man.half !== false && !adapter.features.has("shader-f16") && !man.standin) adapter = null;
    } catch {}
  }

  const folder = new URL(lib, self.location.href).href;
  const [packed, him] = await Promise.all([download(folder + "ort-wasm-simd-threaded.asyncify.wasm.gz", "tools"), fetchHim(base)]);
  kept = new Blob([him]); // for later, when somebody wants to take the lid off
  ort.env.logLevel = "error";
  ort.env.wasm.wasmPaths = { mjs: folder + "ort-wasm-simd-threaded.asyncify.mjs" };
  ort.env.wasm.wasmBinary = await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const cores = navigator.hardwareConcurrency || 4;
  ort.env.wasm.numThreads = adapter || !self.crossOriginIsolated ? 1 : Math.max(2, Math.min(8, cores >> 1));

  say({ is: "loading", name: "waking" });
  if (adapter) {
    try {
      how = "webgpu";
      await wake(him);
    } catch (error) {
      say({ is: "note", text: "The graphics card said no: " + error.message });
      how = "";
    }
  }
  if (!how) {
    how = "wasm";
    most = 1; // on the processor, one after the other is faster
    await wake(him);
  }
  say({ is: "ready", man, how, pace, threads: ort.env.wasm.numThreads });
}

let pace = 0; // milliseconds for one wipe (two looks), measured
async function wake(him) {
  head = await ort.InferenceSession.create(him, { executionProviders: [how], graphOptimizationLevel: "all", logSeverityLevel: 3 });
  if (how === "webgpu") {
    gpu = await ort.env.webgpu.device;
    await listen();
  }
  const nothing = { x: new Float32Array(dots), t: man.t[0], w: new Float32Array(words) };
  await look([nothing, nothing]); // the first time is slow, so do it now
  const t = now();
  await look([nothing, nothing]);
  pace = now() - t;
}

// ---------------------------------------------------------------- one look

let movingUntil = 0;
const moving = () => now() < movingUntil;
const breathe = (ms) => new Promise((go) => setTimeout(go, ms));

// items: [{x: dusty picture, t: how dusty, w: words}]   ->   what he believes is under the dust, for each of them
async function look(items, hurry = false, tools = null) {
  const out = [], loose = tools && (await unfasten()), him = loose ? loose.session : head;
  if (loose) turn(loose, tools);
  for (let at = 0; at < items.length; ) {
    const gently = !hurry && how === "webgpu" && moving();
    const here = items.slice(at, at + (gently ? 1 : most)), n = here.length;
    const x = new Float32Array(n * dots), t = new Float32Array(n), w = new Float32Array(n * words);
    here.forEach((item, i) => (x.set(item.x, i * dots), (t[i] = item.t), w.set(item.w, i * words)));
    poke(true);
    try {
      const answer = await him.run({ ...loose?.numbers, x: new ort.Tensor("float32", x, [n, channels, size, size]), t: new ort.Tensor("float32", t, [n]), w: new ort.Tensor("float32", w, [n, words]) });
      const guess = await answer[him.outputNames[0]].getData();
      for (let i = 0; i < n; i++) out.push(guess.slice(i * dots, (i + 1) * dots));
    } finally {
      poke(false);
    }
    at += n;
    if (gently) await breathe(8);
  }
  return out;
}

// Some browsers look for finished work on the graphics card only ten times a second. That would make every wipe
// take a tenth of a second. But they also look whenever new work comes in. So while we wait, we hand in nothing, very often.
let sleepy = false, poking = null;
async function listen() {
  const box = gpu.createBuffer({ size: 16, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  let slowest = 0;
  for (let i = 0; i < 2; i++) {
    gpu.queue.writeBuffer(box, 0, new Uint8Array(16));
    const t = now();
    await box.mapAsync(GPUMapMode.READ);
    slowest = Math.max(slowest, now() - t);
    box.unmap();
  }
  box.destroy();
  sleepy = slowest > 25;
}
function poke(on) {
  clearInterval(poking);
  poking = on && sleepy ? setInterval(() => gpu.queue.submit([]), 2) : null;
}

// ---------------------------------------------------------------- with all his screws loose

// The same head a third time (docs/xray.py has made it, too). This time his numbers aren't built in, they lie next to him,
// so we can turn them while he works.
let workbench = null;
const unfasten = () => (workbench ??= (async () => {
  const get = (name) => fetch(new URL("../inside/" + name, new URL(home, self.location.href)), { cache: "no-store" });
  const { screws, bytes } = await (await get("inside.json")).json(), him = await kept.arrayBuffer();
  if (!screws || bytes !== him.byteLength) throw new Error("these screws belong to another painter");
  const session = await ort.InferenceSession.create(await (await get("loose.onnx")).arrayBuffer(), { executionProviders: [how], graphOptimizationLevel: "all", logSeverityLevel: 3 });
  const numbers = {}, count = new Uint32Array(HIGHEST + 1);
  let n = 0;
  const pieces = screws.map(([name, dims, from, long]) => {
    const as = new Uint16Array(him.slice(from, from + long)), piece = { as, n: as.length, start: n, usual: 1, box: null, now: null, turned: false };
    n += as.length;
    let sum = 0;
    for (const h of as) count[h & 0x7fff]++, (sum += decode[h] ** 2);
    piece.usual = Math.sqrt(sum / as.length) || 1;
    if (how === "webgpu") {
      piece.box = gpu.createBuffer({ size: Math.ceil(long / 16) * 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC });
      gpu.queue.writeBuffer(piece.box, 0, filled(room(piece), as));
      numbers[name] = ort.Tensor.fromGpuBuffer(piece.box, { dataType: "float16", dims });
    } else {
      piece.now = as.slice();
      numbers[name] = new ort.Tensor("float16", self.Float16Array ? new Float16Array(piece.now.buffer) : piece.now, dims);
    }
    return piece;
  });
  return { session, numbers, pieces, count, n, done: "" };
})());
const filled = (list, as) => (list.set(as), list);
// a sheet of paper for one piece. The graphics card only takes whole boxes of 16 bytes
let paper = new Uint16Array(0);
const room = ({ n }) => {
  const long = Math.ceil(n / 8) * 8;
  if (paper.length < long) paper = new Uint16Array(long);
  return paper.subarray(0, long);
};

// tools: {out: how many screws are taken out, first: "small" or "big", shake: how hard, one: [[piece, which, new number], ...]}
function turn(bench, { out = 0, first = "small", shake = 0, one = [] }) {
  const wish = JSON.stringify([out, out && first, shake, one]);
  if (bench.done === wish) return;
  bench.done = wish;
  const line = out ? border(bench.count, first === "small" ? out : bench.n - out) : 0;
  bench.pieces.forEach((p, k) => {
    const mine = one.filter(([q]) => q === k), touch = out > 0 || shake > 0 || mine.length > 0;
    if (!touch && !p.turned) return;
    const { as, n } = p, now = filled(p.now || room(p), as);
    if (out && first === "small") for (let i = 0; i < n; i++) (as[i] & 0x7fff) < line && (now[i] = 0);
    else if (out) for (let i = 0; i < n; i++) (as[i] & 0x7fff) >= line && (now[i] = 0);
    if (shake) for (let i = 0, much = shake * p.usual; i < n; i++) now[i] = encode(decode[now[i]] + much * shaken[which(i)]);
    for (const [, i, v] of mine) now[i] = encode(v);
    if (p.box) gpu.queue.writeBuffer(p.box, 0, now, 0, now.length);
    p.turned = touch;
  });
}

// For the map on the page: all of them in one long row, a byte each (127 = four times as much as is usual in this piece),
// how many there are of every size, and where the biggest ones are.
async function layOut(job) {
  lanes.delete(job.lane);
  try {
    const { pieces, count, n } = await unfasten(), all = new Int8Array(Math.ceil(n / 2 ** 22) * 2 ** 22), line = border(count, n - job.many), most = [];
    for (const { as, start, usual } of pieces) {
      const f = 127 / 4 / usual;
      for (let i = 0; i < as.length; i++) {
        const v = decode[as[i]] * f;
        all[start + i] = v > 127 ? 127 : v < -127 ? -127 : v;
        if ((as[i] & 0x7fff) >= line) most.push([as[i] & 0x7fff, start + i]);
      }
    }
    most.sort((a, b) => b[0] - a[0]);
    say({ is: "loose", all, count, usual: pieces.map((p) => p.usual), biggest: Uint32Array.from(most, (m) => m[1]) }, [all.buffer]);
  } catch (error) {
    say({ is: "stuck", text: String(error?.message || error) });
  }
}

// ---------------------------------------------------------------- with the lid off

// The same head once more, but with windows and switches (docs/xray.py has made it). Only the plan is a file of its own.
// His millions of numbers are already here, so we take them from there.
let lid = null;
const open = () => (lid ??= (async () => {
  const get = async (name) => {
    const answer = await fetch(new URL("../inside/" + name, new URL(home, self.location.href)), { cache: "no-store" });
    if (!answer.ok) throw new Error(name + " is missing");
    return answer;
  };
  const plan = await (await get("inside.json")).json(), him = await kept.arrayBuffer();
  const print = self.crypto?.subtle && [...new Uint8Array(await crypto.subtle.digest("SHA-256", him))].map((v) => v.toString(16).padStart(2, "0")).join("");
  if (plan.bytes !== him.byteLength || (print && print !== plan.print)) throw new Error("this X-ray belongs to an older painter");
  const numbers = new Uint8Array(plan.size), all = new Uint8Array(him);
  for (const [from, to, long] of plan.where) numbers.set(all.subarray(from, from + long), to);
  const session = await ort.InferenceSession.create(await (await get("inside.onnx")).arrayBuffer(), { executionProviders: [how], graphOptimizationLevel: "all", logSeverityLevel: 3, externalData: [{ path: "numbers.bin", data: numbers }] });
  return { plan, session };
})());

// One thing after the other: he can't paint while somebody works on his head. So this is an order like all the others.
async function unscrew(job) {
  lanes.delete(job.lane);
  try {
    say({ is: "open", plan: (await open()).plan });
  } catch (error) {
    say({ is: "shut", text: String(error?.message || error) });
  }
}

// items like above, and each may have "off": the switches that are off (rooms, looking around, notes).
// windows says what we want to see of the last item: {see: rooms, word: rooms, all: rooms, eyes: rooms}
//   see    three colours per spot          word   how much the last item differs from the first one, at every spot
//   all    everything he knows there       eyes   who looks at whom: heads x spots x spots
async function lookInside(items, windows) {
  const { plan, session } = await open(), n = items.length;
  const x = new Float32Array(n * dots), t = new Float32Array(n), w = new Float32Array(n * words), on = new Float32Array(n * plan.switches).fill(1);
  items.forEach((item, i) => {
    x.set(item.x, i * dots), (t[i] = item.t), w.set(item.w, i * words);
    for (const s of item.off || []) on[i * plan.switches + s] = 0;
  });
  const names = ["view", ...(windows.eyes ? ["eyes"] : []), ...(windows.all || []).map((r) => "all" + r)], out = {};
  poke(true);
  try {
    const answer = await session.run({ x: new ort.Tensor("float32", x, [n, channels, size, size]), t: new ort.Tensor("float32", t, [n]), w: new ort.Tensor("float32", w, [n, words]), on: new ort.Tensor("float32", on, [n, plan.switches]) }, names);
    const got = Object.fromEntries(await Promise.all(names.map(async (name) => [name, await answer[name].getData()])));
    const mine = (name, i = n - 1) => got[name].subarray((got[name].length / n) * i, (got[name].length / n) * (i + 1));
    out.guesses = items.map((_, i) => mine("view", i).slice(0, dots));
    // where in the parcel is which room? First his answer, then the colours, then what the words change
    const spots = plan.rooms.map((r) => r.spots ** 2), before = (r) => spots.slice(0, r).reduce((a, b) => a + b, 0), view = mine("view");
    if (windows.see) out.see = windows.see.map((r) => colours(view.subarray(dots + 3 * before(r), dots + 3 * (before(r) + spots[r]))));
    if (windows.word) out.word = windows.word.map((r) => view.slice(dots + 3 * before(99) + before(r), dots + 3 * before(99) + before(r) + spots[r]));
    if (windows.all) out.all = windows.all.map((r) => everything(mine("all" + r), plan.rooms[r]));
    if (windows.eyes) {
      const long = (r) => plan.rooms[r].heads * spots[r] ** 2, start = (r) => plan.eyes.slice(0, plan.eyes.indexOf(r)).reduce((a, q) => a + long(q), 0);
      out.eyes = windows.eyes.map((r) => mine("eyes").slice(start(r), start(r) + long(r)));
    }
  } finally {
    poke(false);
  }
  return out;
}
// The three numbers mean light, yellow or blue, red or green. The screen wants red, green, blue.
function colours(v) {
  const side = v.length / 3, out = new Uint8ClampedArray(side * 4);
  for (let i = 0; i < side; i++) {
    const light = 127 + v[i] * 46, warm = v[side + i] * 46, red = v[2 * side + i] * 46;
    out[i * 4] = light + warm * 0.35 + red * 0.5;
    out[i * 4 + 1] = light + warm * 0.35 - red * 0.5;
    out[i * 4 + 2] = light - warm * 0.7;
    out[i * 4 + 3] = 255;
  }
  return out;
}
function everything(v, room) {
  const side = v.length / room.wide, out = new Uint8ClampedArray(v.length);
  for (let c = 0; c < room.wide; c++) {
    const one = v.subarray(c * side, (c + 1) * side);
    let sum = 0;
    for (const q of one) sum += q;
    for (let i = 0; i < side; i++) out[c * side + i] = 127 + (one[i] - sum / side) * 66;
  }
  return out;
}
const things = (o) => [o.see, o.word, o.all, o.eyes].flat().filter(Boolean);

// ---------------------------------------------------------------- the five lines

// An order to paint: {runs, steps, show, give}
//   steps   which wipes, as places in the manifest's list: [0, 1, 2 ... last]. Fewer = faster and rougher
//   show    after which of them he shows you something: "all", "last", or a list like [5, 10, 25]
//   give    what he shows: "sum" (the picture without the dust that is still on it), "guess", "parts" (every single look)
//   runs    one or more pictures that are wiped side by side. Each has
//             dust     the handful of dust
//             picture  a portrait under the dust, if there is one (then he doesn't start at the first wipe)
//             looks    the words he hears at every look: one list of 0 and 1 per look
//             start    which look the guess starts with (this is "b")
//             sum      what is added: loud * (looks[plus] - looks[minus]), everywhere or only where the mask says so
//             off      with the lid off: these switches are off
//   windows  with the lid off: what we want to see of the last look (see above)
//   tools    with all his screws loose: which ones we turn before he looks (see above)
//
// A dusty picture is always   clean + rest * dust.   In the beginning clean is empty and rest is 1. With every wipe
// the clean part grows and the rest gets smaller, but it is the same dust until the end. Nobody ever throws in new dust.
function begin(job) {
  const left = man.ab[job.steps[0]];
  for (const run of job.runs) {
    run.clean = run.picture ? run.picture.map((v) => Math.sqrt(left) * v) : new Float32Array(dots);
    run.rest = run.picture ? Math.sqrt(1 - left) : 1;
  }
}
const small = (list) => {
  const s = new Uint8Array(dots);
  for (let i = 0; i < dots; i++) s[i] = (Math.max(-1, Math.min(1, list[i])) + 1) * 127.5 + 0.5;
  return s;
};

async function wipe(job) {
  if (job.at === 0) begin(job);
  const k = job.steps[job.at], left = man.ab[k], leftNext = man.ab[job.steps[job.at + 1]];
  const items = [];
  for (const run of job.runs) {
    const x = new Float32Array(dots);
    for (let i = 0; i < dots; i++) x[i] = run.clean[i] + run.rest * run.dust[i];
    for (const w of run.looks) items.push({ x, t: man.t[k], w, off: run.off });
  }
  const lidOff = job.windows && (await lookInside(items, job.windows));
  const seen = lidOff ? lidOff.guesses : await look(items, job.urgent > 5, job.tools);
  if (job.stopped) return;

  let first = 0;
  const last = job.at + 1 === job.steps.length - 1;
  const show = last || job.show === "all" || job.show.includes?.(job.at + 1);
  const give = (what) => job.give.includes(what);
  const picture = Math.sqrt(left), pictureNext = Math.sqrt(leftNext), less = Math.sqrt(1 - leftNext) / (Math.sqrt(1 - left) || 1);
  job.runs.forEach((run, r) => {
    const mine = seen.slice(first, (first += run.looks.length));
    const guess = Float32Array.from(mine[run.start]);
    for (const { plus, minus, loud, mask } of run.sum) {
      const a = mine[plus], b = mine[minus];
      if (mask) for (let c = 0, i = 0; c < channels; c++) for (let j = 0; j < mask.length; j++, i++) guess[i] += loud * mask[j] * (a[i] - b[i]);
      else for (let i = 0; i < dots; i++) guess[i] += loud * (a[i] - b[i]);
    }
    // the wipe: a bit less dust, a bit more of what he believes
    const much = pictureNext - less * picture, { clean } = run;
    for (let i = 0; i < dots; i++) {
      const g = guess[i] < -1 ? -1 : guess[i] > 1 ? 1 : guess[i];
      guess[i] = g;
      clean[i] = much * g + less * clean[i];
    }
    run.rest *= less;
    if (!show) return;
    if (lidOff && r === job.runs.length - 1) {
      const { guesses, ...windows } = lidOff;
      say({ is: "inside", id: job.id, at: job.at, ...windows }, things(windows).map((l) => l.buffer));
    }
    const message = { is: "wiped", id: job.id, run: r, at: job.at, sum: give("sum") || last ? small(clean) : null, guess: give("guess") ? small(guess) : null, parts: give("parts") ? mine.map(small) : null };
    say(message, [message.sum, message.guess, ...(message.parts || [])].filter(Boolean).map((l) => l.buffer));
  });
  job.at++;
  if (last) finish(job);
}

async function glance(job) {
  const items = job.items.map(({ x, k, told = k, w, off }) => ({ x, t: man.t[told], w, off }));
  const { guesses, ...windows } = job.windows ? await lookInside(items, job.windows) : { guesses: await look(items, true, job.tools) };
  if (job.stopped) return;
  say({ is: "seen", id: job.id, guesses, ...windows }, [...guesses, ...things(windows)].map((l) => l.buffer));
  finish(job);
}

// ---------------------------------------------------------------- one thing after the other

const lanes = new Map();
let busy = false, count = 0;

function finish(job) {
  if (lanes.get(job.lane) === job) lanes.delete(job.lane);
  say({ is: "done", id: job.id, ms: now() - job.since });
}
function stop(lane) {
  const old = lanes.get(lane);
  if (!old) return;
  old.stopped = true;
  lanes.delete(lane);
  say({ is: "stopped", id: old.id });
}
const bell = new MessageChannel(), waiting = [];
bell.port1.onmessage = () => waiting.shift()?.();
const door = () => new Promise((go) => (waiting.push(go), bell.port2.postMessage(0)));

async function work() {
  if (busy) return;
  busy = true;
  while (lanes.size) {
    // the most urgent order first, and among equals the newest
    const job = [...lanes.values()].reduce((a, b) => (b.urgent > a.urgent || (b.urgent === a.urgent && b.count > a.count) ? b : a));
    if (job.urgent < 3 && moving()) {
      await breathe(50); // this one can wait until you are done
      continue;
    }
    job.since ??= now();
    try {
      await (job.lid ? unscrew(job) : job.many ? layOut(job) : job.items ? glance(job) : wipe(job));
    } catch (error) {
      job.stopped = true;
      lanes.delete(job.lane);
      say({ is: "failed", id: job.id, text: String(error?.message || error) });
    }
    await door(); // open the door for a moment: is there a new order?
  }
  busy = false;
}

self.onmessage = async ({ data }) => {
  if (data.do === "start") {
    try {
      await start(data);
    } catch (error) {
      say({ is: "cannot", text: String(error?.message || error) });
    }
  } else if (data.do === "order") {
    stop(data.job.lane);
    lanes.set(data.job.lane, { urgent: 0, show: "all", give: "sum", ...data.job, at: 0, count: count++ });
    work();
  } else if (data.do === "open") {
    lanes.set("lid", { lane: "lid", lid: true, urgent: 2, count: count++ });
    work();
  } else if (data.do === "loosen") {
    lanes.set("loosen", { lane: "loosen", many: data.many, urgent: 2, count: count++ });
    work();
  } else if (data.do === "which") {
    const p = (await unfasten()).pieces[data.piece];
    say({ is: "number", id: data.id, value: decode[p.as[data.which]] });
  } else if (data.do === "stop") stop(data.lane);
  else if (data.do === "gently") movingUntil = now() + 260;
};
