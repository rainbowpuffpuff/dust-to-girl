// The five lines from the film, running for real. He looks twice at the same dust, with a word and without it.
// What the word has changed is the pearl. The dial says how much of it he adds.

import { make, button, slider, switches, volumeDial, onFrame, seen, list, number, loudWord, loudColour, seconds, calm, LOUD } from "../ui.js";
import { tv } from "../tv.js";
import { tile } from "../screen.js";
import { layers } from "../he.js";
import { state, setState, onState } from "../state.js";

export function hang(node, he, man) {
  const N = man.wipes, out = layers(man), diff = new Float32Array(man.dots), sum = new Float32Array(man.dots);
  // a hears everything, b only the first word: that one says who it is. The difference is what we want to see.
  const pair = (words) => [words, he.first(words)];
  const pearl = he.knows(["girl", "pearl earring"]);
  let [a, b] = pair(pearl.length === 2 ? pearl : state.words); // at first the sum from the film
  let loud = state.volume, take = null, at = 0, here = false, playing = null, stale = true, wallStale = true, far = 0;
  const wipes = () => (take ? take.steps.length - 1 : N); // so many wipes he needs here

  // ---- the code. Every line belongs to a picture, and the words in it are the switches below
  const code = make("div.code", { role: "group", "aria-label": "The five lines" });
  const lines = [0, 1, 2, 3, 4].map((i) => make("div.line", { data: { line: i } }));
  const parts = [
    () => [make("i", {}, "for"), " wipe ", make("i", {}, "in"), ` range(${N}):`],
    () => ["    a = look(dust, ", said(a, "with"), ")"],
    () => ["    b = look(dust, ", said(b, "without"), ")"],
    () => ["    ", make("em", {}, name()), " = a - b"],
    () => ["    dust = wipe(b + ", make("b", { style: { color: loudColour(loud) } }, number(loud)), " * ", make("em", {}, name()), ")"],
  ];
  code.append(...lines);
  const said = (words, kind) => make("span.said." + kind, {}, `"${words.join(", ")}"`);
  const name = () => {
    const more = a.filter((w) => !b.includes(w)), less = b.filter((w) => !a.includes(w));
    if (more.length === 1 && !less.length) return more[0].split(" ")[0];
    return more.length + less.length ? "change" : "nothing";
  };
  const write = () => lines.forEach((l, i) => l.replaceChildren(...parts[i]()));

  // ---- the pictures
  const small = (title, kind) => {
    const canvas = make("canvas", { width: man.size, height: man.size }), text = make("figcaption", {}, title);
    return { canvas, text, el: make("div.look." + kind, { data: { kind } }, canvas, text) };
  };
  const A = small("a", "with"), B = small("b", "without"), P = small("a − b", "pearl");
  const set = tv(man, { own: true, small: true, name: "What is left of the dust" });
  const wipe = slider({ label: "Wipe", min: 0, max: N, step: 0.02, value: 0, kind: "dusty", ends: ["only dust", "his picture"], say: (v) => `${Math.round(v)} of ${N}`, oninput: (v) => { pause(); far = v; draw(); } });
  const play = button("", () => (playing ? pause() : go()), { image: "play", title: "Play" });
  const one = button("", () => { pause(); far = Math.min(N, Math.floor(far + 1.001)); draw(); }, { image: "step", title: "One wipe" });
  // little bars over the slider: how much does the word change at this wipe?
  let bars = [];
  const weights = make("div.weights", { "aria-hidden": "true" });
  const hangBars = (n) => {
    if (bars.length === n) return;
    bars = Array.from({ length: n }, (_, i) => make("button", { type: "button", tabindex: "-1", title: `wipe ${i + 1}`, onclick: () => { pause(); far = take.steps[i] + 0.01; draw(); } }, make("i")));
    weights.replaceChildren(...bars);
  };
  const dial = volumeDial({ value: loud, oninput: (v) => { loud = v; write(); draw(); }, onchange: (v) => { loud = v; paint(); } });
  const dialText = make("p.dial-text"), when = make("p.asking.when");
  const withWords = switches({ words: man.words, on: a, label: "a hears", onchange: (w) => { a = w; paint(); } });
  const withoutWords = switches({ words: man.words, on: b, label: "b hears", onchange: (w) => { b = w; paint(); } });
  withoutWords.classList.add("blue");
  const label = make("p.label", { "aria-live": "polite" });
  const wall = make("div.wall"), wallText = make("p.label");

  node.append(
    make("figure.wide", {},
      make("div.five", {},
        make("div.five-left", {},
          code,
          when,
          make("div.sum", {}, A.el, make("span.sign", {}, "−"), B.el, make("span.sign", {}, "="), P.el),
          make("div.hears", {}, make("p.asking.with", {}, make("b", {}, "a"), " hears"), withWords, make("p.asking.without", {}, make("b", {}, "b"), " hears"), withoutWords)),
        make("div.five-right", {}, set.el, make("div.row.player", {}, play, one, make("div.slides", {}, weights, wipe)), make("div.dialbox", {}, dial, dialText)))),
    make("div.wide.wallbox", {}, make("h3", {}, "The wall"), make("p", {}, "Every row starts with the same dust. From left to right he wipes, from top to bottom you get louder. Tap a picture to look at it above."), wall, wallText));

  // ---- a line of the code and its picture light up together
  const link = { 1: A.el, 2: B.el, 3: P.el, 4: set.el };
  const light = (i, on) => {
    lines[i]?.classList.toggle("lit", on);
    link[i]?.classList.toggle("lit", on);
  };
  for (const [i, el] of Object.entries(link)) for (const x of [el, lines[i]]) {
    x.addEventListener("pointerenter", () => light(i, true));
    x.addEventListener("pointerleave", () => light(i, false));
  }

  // ---- drawing
  const draw = onFrame(() => {
    if (!take) return;
    const most = take.ready, f = Math.min(far, most);
    wipe.value = f;
    weigh();
    // at the end, everything is decided and the word changes nothing any more. So then we show the moment when it counted most
    at = f >= N - 0.01 ? peak : Math.max(0, Math.min(take.parts.length - 1, take.place[Math.floor(f)]));
    bars.forEach((b, i) => b.classList.toggle("now", i === at));
    const look = take.parts[at], deaf = look?.length > 1 && take.weight[at] === 0 && peak > at; // some words are only said later (model.py, "late")
    when.textContent = `wipe ${at + 1} of ${wipes()}` + (f >= N - 0.01 ? ": here the word changed most" : deaf ? `: we haven’t said “${a.filter((w) => !b.includes(w)).join(", ")}” yet` : "");
    if (look) {
      const [vb, va = vb] = look;
      tile(A.canvas, va, man);
      tile(B.canvas, vb, man);
      let big = 0;
      for (let i = 0; i < diff.length; i++) {
        diff[i] = (va[i] - vb[i]) / 127.5;
        big = Math.max(big, Math.abs(diff[i]));
        sum[i] = Math.max(-1, Math.min(1, vb[i] / 127.5 - 1 + loud * diff[i]));
      }
      // small differences are shown a little stronger, so that you can see them
      const more = big > 0.02 ? Math.min(3, 0.95 / big) : 1;
      for (let i = 0; i < diff.length; i++) diff[i] *= Math.max(1, more);
      tile(P.canvas, diff, man, { middle: true });
    }
    if (dial.classList.contains("held") && look) set.draw(sum); // while you turn the dial: what he would believe at this wipe
    else {
      take.show(f, out);
      set.draw(out.picture, out.dust);
    }
    const w = loudWord(loud);
    dialText.replaceChildren(make("b", { style: { color: loudColour(loud) } }, `${number(loud)} × ${name().replace("_", " ")}`), make("span", {}, explain()));
  });
  // How clearly can you see something in a - b? We cut it into little squares and take the one with the strongest contrast.
  // (A pearl is small. The sum over the whole picture would hardly notice it.)
  const size = man.size, cells_ = 8, wide = size / cells_;
  function contrast(va, vb) {
    let most = 0;
    for (let cy = 0; cy < cells_; cy++) for (let cx = 0; cx < cells_; cx++) {
      let sum = 0, squares = 0, n = 0;
      for (let y = cy * wide; y < (cy + 1) * wide; y += 2) for (let x = cx * wide; x < (cx + 1) * wide; x += 2) {
        const i = y * size + x, d = va[i] - vb[i];
        (sum += d), (squares += d * d), n++;
      }
      most = Math.max(most, squares / n - (sum / n) ** 2);
    }
    return Math.sqrt(most);
  }
  let peak = 0;
  function weigh() {
    let most = 0;
    hangBars(wipes());
    take.weight ??= [];
    take.parts.forEach((look, i) => {
      if (take.weight[i] === undefined) {
        const [vb, va = vb] = look;
        const s = contrast(va, vb);
        take.weight[i] = s;
      }
      // our first AI guesses the grains, so its very first look is mostly noise. That one doesn't count
      if (i === 0 && man.standin) return;
      if (take.weight[i] > most) (most = take.weight[i]), (peak = i);
    });
    bars.forEach((b, i) => b.firstChild.style.setProperty("--h", most ? Math.min(1, (take.weight[i] || 0) / most) : 0));
  }
  const explain = () => {
    const what = name() === "change" ? "the difference" : name() === "nothing" ? "nothing" : `the ${name()}`;
    if (loud === 0) return `Silence. He only hears what b hears.`;
    if (loud < 1) return `A whisper. He could just as well have misheard you.`;
    if (loud < 1.5) return `He paints what he thinks you mean, no more.`;
    if (loud < 4) return `Out loud. He does a little more of ${what} than he believes himself.`;
    if (loud < 12) return `You are shouting. He exaggerates ${what}.`;
    return `You scream, and he panics: as much of ${what} as fits on the screen.`;
  };

  // ---- play, step, pause
  function go() {
    if (far >= N - 0.01) far = 0;
    const t0 = performance.now(), from = far;
    playing = (t) => {
      if (!playing) return;
      far = Math.min(N, take ? take.ready : 0, from + ((t - t0) / 1000) * (N / 4.5));
      draw();
      if (far >= N) return pause();
      requestAnimationFrame(playing);
    };
    face();
    requestAnimationFrame(playing);
  }
  function pause() {
    playing = null;
    face();
  }
  const face = () => play.replaceChildren(...button("", null, { image: playing ? "pause" : "play" }).childNodes);

  // ---- painting
  function paint({ start = false } = {}) {
    write();
    stale = !here;
    wallStale = true;
    if (!here) return;
    const run = { dust: he.dust(state.channel), looks: [he.switches(b), he.switches(a)], start: 0, sum: [{ plus: 1, minus: 0, loud }] };
    const finished = far >= N - 0.01 || start;
    [take] = he.paint({
      lane: "pearl", urgent: 4, give: "sum parts", key: ["pearl", state.channel, a, b, loud].join("|"), runs: [run],
      onWipe: draw,
      onEnd: (_, m) => {
        label.replaceChildren(make("b", {}, `${wipes()} wipes, ${2 * wipes()} looks. `), m.ms ? `He needed ${seconds(m.ms)} for that.` : "");
        clearTimeout(later);
        later = setTimeout(hangWall, 350);
      },
    });
    if (start && !calm()) (far = 0), go();
    else if (finished) far = N;
    draw();
  }
  let later;

  // ---- the wall: volume from top to bottom, wipes from left to right
  const rows = [0, 0.5, 2, 8, 30], columns = [0, 0.12, 0.24, 0.4, 0.6, 1].map((u) => Math.round(u * N));
  const cells = rows.map((r) => columns.map((c) => make("canvas", { width: man.size, height: man.size })));
  wall.style.setProperty("--columns", columns.length);
  wall.append(make("span"), ...columns.map((c) => make("span.top", {}, c === 0 ? "dust" : `${c} wipes`)));
  rows.forEach((r, i) => {
    wall.append(make("span.side", { style: { "--colour": loudColour(r) } }, make("b", {}, `× ${number(r)}`), make("small", {}, loudWord(r))));
    columns.forEach((c, j) => wall.append(make("button.cell", { type: "button", "aria-label": `Volume ${r}, after ${c} wipes`, style: { "--colour": loudColour(r) }, onclick: () => { loud = r; dial.loud = r; pause(); paint(); far = c; draw(); node.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" }); } }, cells[i][j])));
  });
  let wallHere = false;
  function hangWall() {
    if (!wallStale || !wallHere || he.state !== "ready") return;
    wallStale = false;
    const dust = he.dust(state.channel), A_ = he.switches(a), B_ = he.switches(b), steps = he.steps(Math.min(25, he.fine));
    const runs = rows.map((r) => (r === 0 ? { dust, looks: [B_], start: 0, sum: [] } : { dust, looks: [B_, A_], start: 0, sum: [{ plus: 1, minus: 0, loud: r }] }));
    // which of his wipes comes closest to the column?
    const near = columns.map((c) => steps.reduce((best, k, i) => (Math.abs(k - c) < Math.abs(steps[best] - c) ? i : best), 0));
    const show = (takes) => takes.forEach((t, i) => near.forEach((n, j) => {
      const g = n === 0 ? dust : t.guess[n - 1];
      if (g) tile(cells[i][j], g, man);
    }));
    he.paint({ lane: "wall", urgent: 1, key: ["wall", state.channel, a, b].join("|"), steps, show: near, give: "guess", runs, onWipe: show, onEnd: show });
    wallText.replaceChildren(make("b", {}, `The words: ${list(a) || "none"}, minus ${list(b) || "silence"}. `), "The first column is the dust itself, then come his guesses.");
  }

  // ---- the girl of the page has changed somewhere else
  onState((s, who, change) => {
    if (who === "pearl") return;
    if (change.words) [a, b] = pair(state.words), (withWords.value = a), (withoutWords.value = b);
    if (change.volume !== undefined) (loud = state.volume), (dial.loud = loud);
    paint();
  });
  write();
  let first = true;
  seen(node, (yes) => {
    here = yes;
    if (yes && stale) paint({ start: first }), (first = false);
    if (!yes) pause();
  });
  seen(wall, (yes) => {
    wallHere = yes;
    if (yes) hangWall();
  });
  he.ready.then(() => wallHere && hangWall(), () => {});
}
