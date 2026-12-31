// His school years: the same 64 handfuls of dust, painted again and again while he was learning (diary.py has kept them).
// The slider is his mistake in the exam: the pearl rolls down, and 64 faces grow up at the same time.

import { make, button, onFrame, seen, calm, list, icon } from "../ui.js";
import { tv } from "../tv.js";
import { setState } from "../state.js";

const SVG = "http://www.w3.org/2000/svg";
const draw3 = (what, props, ...inside) => {
  const el = document.createElementNS(SVG, what);
  for (const [k, v] of Object.entries(props || {})) el.setAttribute(k, v);
  el.append(...inside);
  return el;
};
const big = (n) => Math.round(n).toLocaleString("en");
const time = (s) => {
  const m = Math.round(s / 60), h = Math.floor(m / 60), rest = Math.round((m % 60) / 5) * 5;
  return s < 1 ? "At the very beginning" : s < 90 ? `After ${Math.round(s)} seconds` : m < 60 ? `After ${m} minutes` : `After ${h === 1 ? "one hour" : h + " hours"}${rest > 4 && rest < 60 ? ` and ${rest} minutes` : ""}`;
};
const short = (n) => (n >= 1e6 ? `${n / 1e6} million` : big(n));

export async function hang(node, he, man) {
  const base = new URL("years/", location.href), years = await (await fetch(new URL("years.json", base), { cache: "no-store" })).json();
  const { shots, across, size } = years, down = years.dust.length / across, last = shots.length - 1;

  // ---- where is which page? From left to right the lessons (every step ten times as many), from top to bottom the mistake
  const from = Math.max(200, shots[1].seen * 0.6), x = shots.map((s) => (s.seen < from ? 0 : Math.log(s.seen / from) / Math.log(shots[last].seen / from)));
  const high = Math.log(shots[0].error), low = Math.log(shots[last].error), y = shots.map((s) => (Math.log(s.error) - high) / (low - high));
  // between two pages: which one, and how far to the next?
  const between = (at) => {
    let i = 0;
    while (i < last - 1 && at >= x[i + 1]) i++;
    return [i, Math.max(0, Math.min(1, (at - x[i]) / (x[i + 1] - x[i] || 1)))];
  };
  const mix = (a, b, u) => a + (b - a) * u;

  // ---- the wall and the TV set
  const wall = make("canvas.class-photo", { role: "img", "aria-label": "64 pictures out of the same dust" }), g = wall.getContext("2d", { alpha: false });
  const ring = make("i.class-ring", { "aria-hidden": "true" }), wallBox = make("div.class-box", { tabindex: "0", "aria-label": "Choose one of the 64 with the arrow keys" }, wall, ring);
  const set = tv(man, { small: true, name: "One of them, large" }), label = make("p.label", { "aria-live": "polite" });
  const whose = make("small", {}), open = button("Give me this dust", () => { setState({ channel: years.dust[one], words: words(), volume: years.loud }, "years"); scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" }); }, { image: "dust" });
  const play = button("Let the pearl roll", () => (moving ? halt() : grow()), { image: "play", strong: true });

  // ---- the curve with the pearl on it. One unit is one dot on your screen, so the text always has the same size
  let W = 1000;
  const H = 172, R = 17, T = 22, B = 44, X = (v) => R + v * (W - 2 * R), Y = (v) => T + v * (H - T - B);
  const door = draw3("rect", { x: 0, y: 0, height: H }), line = draw3("path", { class: "curve" }), done = draw3("path", { class: "curve done", "clip-path": "url(#so-far)" }), knob = draw3("circle", { r: 15, class: "pearl-knob" });
  const dots = shots.map(() => draw3("circle", { r: 3.2, class: "page" })), marks = draw3("g", { class: "mark" });
  const chart = draw3("svg", { class: "years-chart", height: H, "aria-hidden": "true" },
    draw3("defs", {}, draw3("clipPath", { id: "so-far" }, door), draw3("radialGradient", { id: "nacre", cx: 0.34, cy: 0.28, r: 0.8 }, ...[["0", "#fff"], ["0.3", "#f6f1ea"], ["0.62", "#d6cfcb"], ["1", "#8f8790"]].map(([o, c]) => draw3("stop", { offset: o, "stop-color": c })))),
    marks, line, done, ...dots, knob);
  const measure = (w) => {
    W = w;
    chart.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const path = shots.map((_, i) => `${i ? "L" : "M"}${X(x[i]).toFixed(1)} ${Y(y[i]).toFixed(1)}`).join("");
    for (const p of [line, done]) p.setAttribute("d", path);
    dots.forEach((d, i) => (d.setAttribute("cx", X(x[i])), d.setAttribute("cy", Y(y[i]))));
    const text = (v, what, anchor = "middle") => Object.assign(draw3("text", { x: X(v), y: H - 12, "text-anchor": anchor }), { textContent: what });
    marks.replaceChildren(text(0, "first day", "start"));
    for (let n = 1000, named = false; n < shots[last].seen; n *= 10) {
      const v = Math.log(n / from) / Math.log(shots[last].seen / from);
      if (X(v) < 130) continue; // "first day" stands here
      marks.append(draw3("line", { x1: X(v), x2: X(v), y1: T, y2: H - B + 8 }), text(v, short(n) + (named ? "" : " lessons"), X(v) > W - 40 ? "end" : "middle"));
      named = true;
    }
  };
  measure(W);
  const input = make("input.years-range", { type: "range", min: "0", max: "1", step: "0.001", value: "1", "aria-label": "His school years", oninput: () => (go(+input.value), halt()) });
  const track = make("div.years-track", {}, chart, input);

  node.append(make("figure.wide.years", {},
    make("div.years-left", {}, make("p.head", {}, make("span", {}, "The same dust, all the time"), make("small", {}, "tap one of them")), wallBox),
    make("div.years-right", {}, make("p.head", {}, make("span", {}, "This one"), whose), set.el, label, make("div.row", {}, open)),
    make("div.years-below", {}, make("div.years-head", {}, play, make("p.head", {}, make("span", {}, "His mistakes in the exam"), make("small", {}, "the lower, the better"))), track)));

  // ---- the pages: every sheet has all 64 pictures of that day
  const sheets = Array(shots.length).fill(null);
  let at = 1, one = 17 % years.dust.length, moving = 0, here = false;
  const words = () => man.words.filter((w) => years.words[one].includes(w));
  const fetchPage = (i) => (sheets[i] ??= { faces: new Map(), there: load(i) }).there;
  async function load(i) {
    const answer = await fetch(new URL(shots[i].file, base));
    const img = await createImageBitmap(await answer.blob()), s = sheets[i];
    s.img = img;
    await fitPage(s);
    s.ready = true;
    draw();
  }
  // a copy that is exactly as large as the wall: then the pearl rolls without a jerk
  const fitPage = async (s) => (s.small = await createImageBitmap(s.img, { resizeWidth: wall.width, resizeHeight: wall.height, resizeQuality: "high" }));
  // the numbers of one face on one page
  const small = make("canvas", { width: size, height: size }), sg = small.getContext("2d", { willReadFrequently: true });
  const face = (i) => {
    const s = sheets[i];
    if (!s?.ready) return null;
    if (!s.faces.has(one)) {
      sg.drawImage(s.img, (one % across) * size, Math.floor(one / across) * size, size, size, 0, 0, size, size);
      const d = sg.getImageData(0, 0, size, size).data, out = new Float32Array(man.dots), side = size * size;
      for (let c = 0; c < man.channels; c++) for (let j = 0; j < side; j++) out[c * side + j] = d[j * 4 + c] / 127.5 - 1;
      s.faces.set(one, out);
    }
    return s.faces.get(one);
  };

  let fitting = 0;
  const mixed = new Float32Array(man.dots);
  const draw = onFrame((gone) => {
    if (moving) {
      at = Math.min(1, at + gone / moving);
      if (at >= 1) halt();
    }
    let [i, u] = between(at);
    u = u * u * (3 - 2 * u);
    fetchPage(i), fetchPage(Math.min(last, i + 1));
    const a = nearest(i), b = sheets[i + 1]?.ready ? i + 1 : a;
    if (a !== null) {
      g.globalAlpha = 1;
      g.drawImage(sheets[a].small, 0, 0, wall.width, wall.height);
      if (b !== a && u > 0) (g.globalAlpha = u), g.drawImage(sheets[b].small, 0, 0, wall.width, wall.height);
      const fa = face(a), fb = face(b);
      if (size === man.size) {
        for (let j = 0; j < mixed.length; j++) mixed[j] = mix(fa[j], fb[j], b === a ? 0 : u);
        set.draw(mixed);
      }
    }
    // the pearl
    const [k, v] = between(at), px = X(mix(x[k], x[k + 1], v)), py = Y(mix(y[k], y[k + 1], v));
    knob.setAttribute("cx", px), knob.setAttribute("cy", py);
    door.setAttribute("width", px);
    if (+input.value !== at) input.value = at;
    ring.style.left = ((one % across) / across) * 100 + "%";
    ring.style.top = (Math.floor(one / across) / down) * 100 + "%";
    whose.textContent = `dust ${years.dust[one]}: ${list(words()) || "nobody says a word"}`;
    tell(k, v);
    if (moving) draw();
  });
  const nearest = (i) => {
    for (let d = 0; d <= last; d++) for (const j of [i - d, i + d]) if (sheets[j]?.ready) return j;
    return null;
  };
  const say = (error) =>
    error > 0.47 ? "Static, and nothing else. He has no idea what we want from him." :
    error > 0.25 ? "Something light in the middle, something dark around it. That’s how far you get with “most portraits look like that”." :
    error > 0.09 ? "There’s a head! He doesn’t know about eyes yet." :
    error > 0.044 ? "Eyes, a nose, a mouth. He knows what belongs into a face, but not always where." :
    error > 0.0365 ? "Now they look back at you." :
    "From here on, it’s only about the small things. They take the longest.";
  let told = "";
  function tell(i, u) {
    const seconds = mix(shots[i].seconds, shots[i + 1].seconds, u), lessons = mix(shots[i].seen, shots[i + 1].seen, u), error = Math.exp(mix(Math.log(shots[i].error), Math.log(shots[i + 1].error), u));
    const power = shots[i].kwh === undefined ? 0 : mix(shots[i].kwh, shots[i + 1].kwh, u);
    const text = [`${time(seconds)}${lessons >= 1 ? `, ${big(lessons)} lessons` : ""}. `, say(error), power > 0.02 && at > 0.97 ? ` All that took his graphics card ${power.toFixed(power < 1 ? 2 : 1)} kilowatt hours of electricity. With that you can boil about ${Math.max(1, Math.round(power / 0.11))} litres of water.` : ""];
    if (text.join("") === told) return;
    told = text.join("");
    label.replaceChildren(make("b", {}, text[0]), text[1], text[2]);
    input.setAttribute("aria-valuetext", text[0]);
    open.disabled = at < 0.995; // only the last page is him, as he is today
  }

  // ---- hands
  const go = (v) => ((at = Math.max(0, Math.min(1, v))), draw());
  const halt = () => ((moving = 0), (play.querySelector("span:last-child").textContent = at > 0.99 ? "Once more" : "Go on"));
  async function grow() {
    if (at > 0.99) at = 0;
    play.querySelector("span:last-child").textContent = "Stop";
    await Promise.race([Promise.all(shots.map((_, i) => fetchPage(i))), new Promise((go) => setTimeout(go, 2500))]);
    moving = calm() ? 0.01 : 9;
    draw();
  }
  let held = false;
  const drag = (e) => {
    const b = chart.getBoundingClientRect();
    go((e.clientX - b.left - R) / (W - 2 * R));
    halt();
  };
  track.addEventListener("pointerdown", (e) => ((held = true), track.setPointerCapture(e.pointerId), e.preventDefault(), input.focus({ preventScroll: true }), drag(e)));
  track.addEventListener("pointermove", (e) => held && drag(e));
  for (const up of ["pointerup", "pointercancel"]) track.addEventListener(up, () => (held = false));
  const pick = (n) => ((one = Math.max(0, Math.min(years.dust.length - 1, n))), draw());
  wallBox.addEventListener("click", (e) => {
    const b = wall.getBoundingClientRect();
    pick(Math.floor(((e.clientY - b.top) / b.height) * down) * across + Math.floor(((e.clientX - b.left) / b.width) * across));
  });
  wallBox.addEventListener("keydown", (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -across, ArrowDown: across }[e.key];
    if (by) e.preventDefault(), one + by >= 0 && one + by < years.dust.length && pick(one + by);
  });

  new ResizeObserver(() => (measure(track.clientWidth || 1000), draw())).observe(track);
  new ResizeObserver(() => {
    const w = Math.min(across * size, Math.round(wall.getBoundingClientRect().width * (devicePixelRatio || 1)));
    if (Math.abs(wall.width - w) < 2 || !w) return;
    (wall.width = w), (wall.height = Math.round((w * down) / across));
    draw();
    clearTimeout(fitting);
    fitting = setTimeout(async () => (await Promise.all(sheets.filter((s) => s?.ready).map(fitPage)), draw()), 200);
  }).observe(wallBox);
  seen(node, (yes) => {
    here = yes;
    if (!yes) return moving && halt();
    draw();
    // the other pages come one after the other, the newest first
    (async () => {
      for (let i = last; i >= 0 && here; i--) await fetchPage(i);
    })();
  }, { margin: "60%" });
}
