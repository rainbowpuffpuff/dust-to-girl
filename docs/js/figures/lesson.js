// One lesson at his school, in a circle: a portrait, dust on it, his answer, the mistake, and then all the screws turn a tiny bit.
// Point at a dot, and you see the real numbers that go in and come out.

import { make, button, slider, onFrame, seen, list, calm } from "../ui.js";
import { tv } from "../tv.js";
import { layers } from "../he.js";
import { examples } from "../examples.js";
import { coloured, link } from "../code.js";
import { dice } from "../dust.js";

// dark = right, bright = wrong
const HEAT = [[12, 22, 22], [104, 36, 30], [214, 84, 38], [246, 196, 84], [255, 252, 240]];
export const heat = (v) => {
  const f = Math.max(0, Math.min(0.9999, v)) * (HEAT.length - 1), i = Math.floor(f);
  return HEAT[i].map((c, k) => c + (HEAT[i + 1][k] - c) * (f - i));
};
const minus = (v, digits) => v.toFixed(digits).replace(/^-(?=[0.]*$)/, "").replace("-", "−");
const percent = (v) => (v > 0.99 && v < 1 ? (Math.floor(v * 1000) / 10).toFixed(1) : Math.round(v * 100)) + " %";
const big = (n) => n.toLocaleString("en");

export async function hang(node, he, man) {
  const N = man.wipes, side = man.size ** 2, roll = dice((Date.now() & 0xffffff) + 1), quiet = layers(man), wrong = new Float32Array(man.dots);
  let portrait = null, dust = he.dust(3), left = 0.2, k = N >> 1, guess = null, error = 0, at = [Math.round(man.size * 0.4), Math.round(man.size * 0.47)], lessons = 0, here = false, runs = false;
  // the way through a lesson: 1 portrait, 2 dust, 3 answer, 4 mistake, 5 screws. "clock" goes from 0 to 5 and stops there
  let clock = 0;

  // ---- four screens in a circle, and the machine in the middle
  const names = ["portrait", "dusty", "guess", "wrong"], titles = ["The portrait", "With dust", "His answer", "The mistake"];
  const under = ["he doesn’t get to see it", `${big(man.dots)} numbers go in`, `${big(man.dots)} numbers come out`, "bright is wrong"];
  const screens = names.map((name, i) => {
    const set = tv(man, { small: true, name: titles[i] }), ring = make("i.spot", { "aria-hidden": "true" });
    set.glass.append(ring);
    const el = make("div.station-" + name, { data: { name } }, make("p.head", {}, make("span", {}, titles[i]), make("small", {}, under[i])), set.el);
    return { set, ring, el };
  });
  const wheel = machine(), arrows = ["right", "down", "left", "up"].map((way) => make("span.arrow." + way, { "aria-hidden": "true", html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15m-6.500-6.500L19 12l-6.500 6.500"/></svg>' }));
  const circle = make("div.circle", {}, screens.map((s) => s.el), arrows, wheel.el);

  // ---- the board: every line shows on the right what came out of it, right now
  const board = make("div.code.lesson-code", { role: "group", "aria-label": "One lesson, in five lines" });
  const lines = [0, 1, 2, 3, 4].map(() => make("div.line"));
  board.append(...lines);
  const write = () => {
    const words = portrait?.words?.length ? `"${portrait.words.join(", ")}"` : "nothing", show = [
      ["portrait = next(school)", portrait?.title || "somebody he has painted himself"],
      ["dusty = ruin(portrait)", `${percent(1 - left)} of it is dust now`],
      [`guess = look(dusty, ${words})`, "which picture is under it?"],
      ["wrong = (guess - portrait) ** 2", guess ? `${error.toFixed(4)} on average` : ""],
      ["wrong.backward()", `all ${big(man.numbers || 0)} screws turn, a tiny bit`],
    ];
    lines.forEach((l, i) => l.replaceChildren(make("span", {}, coloured(show[i][0])), make("small", {}, show[i][1] || "…")));
  };

  // ---- the numbers of one dot
  const table = make("table.dot-table"), rows = names.map((name) => {
    const cells = Array.from({ length: man.channels }, () => make("td"));
    return { cells, el: make("tr", {}, make("th", { scope: "row" }, name), cells) };
  });
  const where = make("caption");
  table.append(where, make("tr", {}, make("td"), ...["red", "green", "blue"].slice(0, man.channels).map((c) => make("th." + c, { scope: "col" }, man.channels === 1 ? "light" : c))), ...rows.map((r) => r.el));
  const point = (x, y) => {
    at = [Math.max(0, Math.min(man.size - 1, Math.floor(x))), Math.max(0, Math.min(man.size - 1, Math.floor(y)))];
    draw();
  };
  for (const { set, el } of screens) {
    const go = (e) => {
      const b = set.canvas.getBoundingClientRect();
      point(((e.clientX - b.left) / b.width) * man.size, ((e.clientY - b.top) / b.height) * man.size);
    };
    set.glass.addEventListener("pointermove", go);
    set.glass.addEventListener("pointerdown", go);
    set.glass.tabIndex = 0;
    set.glass.setAttribute("aria-label", "Move the pointer with the arrow keys");
    set.glass.addEventListener("keydown", (e) => {
      const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (by) e.preventDefault(), point(at[0] + by[0] * (e.shiftKey ? 8 : 1), at[1] + by[1] * (e.shiftKey ? 8 : 1));
    });
    const i = names.indexOf(el.dataset.name);
    for (const x of [el, lines[i]]) {
      x.addEventListener("pointerenter", () => light(i, true));
      x.addEventListener("pointerleave", () => light(i, false));
    }
  }
  const light = (i, on) => (lines[i].classList.toggle("lit", on), screens[i]?.el.classList.toggle("lit", on));

  // ---- the controls
  const next = button("Next, please", () => (stop(), lesson()), { strong: true });
  const run = button("Let school run", () => (runs ? stop() : (runs = true, name(), lesson())), { image: "play" });
  const name = () => (run.querySelector("span:last-child").textContent = runs ? "Stop" : "Let school run");
  const stop = () => ((runs = false), name());
  const amount = slider({ label: "Dust", min: 0, max: 1, step: 0.002, value: 0.5, kind: "dusty.turned", ends: ["a pinch", "nothing but dust"], say: () => percent(1 - left) + " dust", oninput: (v) => { stop(); much(v); clock = 5; look(); } });
  const much = (v) => {
    k = Math.max(1, Math.min(N - 1, Math.round((1 - v) * N)));
    left = man.ab[k];
    amount.value = v;
  };
  const label = make("p.label", { "aria-live": "polite" });

  node.append(make("figure.wide.lesson", {},
    circle,
    make("div.lesson-right", {}, board, make("p.source-line", {}, "The same in the real code, with all the details: ", link("train.py", "# These lines are the whole lesson")),
      table, amount, make("div.row", {}, next, run), label)));

  // ---- drawing
  const draw = onFrame((gone) => {
    if (!portrait) return;
    if (clock < 5) clock = Math.min(5, clock + gone * (calm() ? 100 : runs ? 6 : 2.4));
    // it only goes on when his answer is there
    if (!guess && clock > 2) clock = 2;
    const { picture } = portrait, fall = Math.max(0, Math.min(1, clock - 0.6)), ab = 1 - (1 - left) * fall, a = Math.sqrt(ab), b = Math.sqrt(1 - ab);
    screens[0].set.draw(picture);
    for (let i = 0; i < man.dots; i++) (quiet.picture[i] = a * picture[i]), (quiet.dust[i] = b * dust[i]);
    screens[1].set.draw(quiet.picture, quiet.dust);
    const seen = Math.max(0, Math.min(1, clock - 2)), burns = Math.max(0, Math.min(1, clock - 3));
    if (guess) {
      for (let i = 0; i < man.dots; i++) quiet.picture[i] = -0.8 + (guess[i] + 0.8) * seen;
      screens[2].set.draw(quiet.picture);
      for (let i = 0; i < man.dots; i++) quiet.picture[i] = (wrong[i] / 127.5) * burns - 1;
      screens[3].set.draw(quiet.picture);
    }
    if (clock > 4 && !wheel.turned) (wheel.turned = true), wheel.turn(error), wheel.count(++lessons), tell();
    // the numbers of the dot
    const [x, y] = at, dot = y * man.size + x, root = [Math.sqrt(left), Math.sqrt(1 - left)];
    where.textContent = `This dot: ${x + 1} from the left, ${y + 1} from the top`;
    rows.forEach((r, i) => r.cells.forEach((cell, c) => {
      const j = dot + c * side, p = picture[j], g = guess?.[j];
      cell.textContent = i === 0 ? minus(p, 2) : i === 1 ? minus(root[0] * p + root[1] * dust[j], 2) : g === undefined ? "…" : i === 2 ? minus(g, 2) : ((+g.toFixed(2) - +p.toFixed(2)) ** 2).toFixed(4);
    }));
    for (const { ring } of screens) (ring.style.left = ((x + 0.5) / man.size) * 100 + "%"), (ring.style.top = ((y + 0.5) / man.size) * 100 + "%");
    const now = clock < 5 ? Math.floor(clock) : -1;
    lines.forEach((l, i) => l.classList.toggle("now", now === i));
    arrows.forEach((a, i) => a.classList.toggle("now", now === i + 1));
    if (clock < 5) draw();
    else if (runs && here) setTimeout(() => runs && here && lesson(), 260);
  });

  // ---- one look
  let asked = 0;
  async function look() {
    write();
    draw();
    if (!portrait || !here) return;
    const me = ++asked, answer = await he.look({ lane: "lesson", urgent: 4, items: [{ x: he.dusty(portrait.picture, dust, k), k, words: portrait.words }] });
    if (!answer || me !== asked) return;
    [guess] = answer;
    let sum = 0;
    for (let i = 0; i < side; i++) {
      let one = 0;
      for (let c = 0; c < man.channels; c++) one += (guess[i + c * side] - portrait.picture[i + c * side]) ** 2;
      sum += one;
      const rgb = heat(Math.sqrt(one / man.channels) / 0.7);
      for (let c = 0; c < man.channels; c++) wrong[i + c * side] = rgb[c];
    }
    error = sum / man.dots;
    write();
    draw();
    tell();
  }
  function tell() {
    const off = (Math.sqrt(error) / 2) * 100;
    label.replaceChildren(
      make("b", {}, `On average, his colours are ${off < 10 ? off.toFixed(1) : Math.round(off)} % off. `),
      left < 0.02 ? "He has nearly nothing to go by, so he answers with a mist: that way he’s a little wrong everywhere, but nowhere badly." : left > 0.6 ? "With so little dust, he hardly makes any mistakes. Only the finest dots are missing." : "He gets the big things right. He’s wrong about the small ones, at the edges, where the dust has eaten them.");
  }

  // ---- the next portrait. How much dust? At school, a dice decides that
  let all = [], last = -1;
  function lesson(first) {
    let n;
    do n = Math.floor(roll.even() * all.length); while (n === last && all.length > 1);
    last = n;
    portrait = all[first ? 0 : n];
    dust = he.dust(1 + Math.floor(roll.even() * 9999));
    guess = null;
    clock = 0;
    wheel.turned = false;
    much(first ? 0.56 : roll.even());
    look();
  }
  seen(node, (yes) => {
    here = yes;
    if (yes && portrait && !guess) look();
    if (yes && runs) lesson();
  });
  all = await examples(he, man);
  if (all.length) lesson(true);
}

// The machine: a brass plate with a few of his screws. It turns a little after every lesson.
function machine() {
  const plate = make("div.plate-round", { "aria-hidden": "true" }), screws = [], spots = [[0, 0]];
  for (let i = 0; i < 6; i++) spots.push([Math.cos((i * Math.PI) / 3 + 0.5), Math.sin((i * Math.PI) / 3 + 0.5)].map((v) => v * 0.46));
  for (let i = 0; i < 12; i++) spots.push([Math.cos((i * Math.PI) / 6 + 0.2), Math.sin((i * Math.PI) / 6 + 0.2)].map((v) => v * 0.83));
  spots.forEach(([x, y], i) => {
    const s = make("i.screw", { style: { left: 50 + x * 42 + "%", top: 50 + y * 42 + "%" } });
    s.angle = (i * 73) % 180;
    s.style.setProperty("--turn", s.angle + "deg");
    screws.push(s);
  });
  plate.append(...screws);
  const text = make("span", {}, "his screws"), el = make("div.machine", {}, plate, make("p.count", {}, text));
  return {
    el,
    turned: false,
    turn(error) {
      for (const s of screws) (s.angle += (Math.random() - 0.5) * 90 * Math.min(1, 0.25 + error * 6)), s.style.setProperty("--turn", s.angle + "deg");
    },
    count(n) {
      text.textContent = `lesson ${n}`;
    },
  };
}
