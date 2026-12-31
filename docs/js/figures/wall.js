// His whole school on one wall. You stand right in front of it, step back, and see somebody who isn't one of them.
// And then the question everybody asks: did he just copy her? Take the picture from the TV and look for it on the wall.

import { make, button, slider, onFrame, seen, calm, icon } from "../ui.js";
import { tv } from "../tv.js";
import { numbers } from "../screen.js";
import { BigWall } from "../bigwall.js";
import { hands } from "../flyer.js";
import { state, setState, onState } from "../state.js";
import { shrink } from "../likeness.js";

const SVG = "http://www.w3.org/2000/svg";
const line = (what, props = {}, ...inside) => {
  const el = document.createElementNS(SVG, what);
  for (const [k, v] of Object.entries(props)) el.setAttribute(k, v);
  el.append(...inside);
  return el;
};
const big = (n) => Math.round(n).toLocaleString("en");
const START = [249.5, 181.5]; // in front of the pearl

export async function hang(node, he, man) {
  const base = new URL("wall/", location.href), info = await (await fetch(new URL("wall.json", base), { cache: "no-store" })).json();
  // it has to be the school that he went to
  if (man.school !== info.school && !new URLSearchParams(location.search).has("wall")) {
    for (const el of document.querySelectorAll('[data-needs="wall/wall.json"]')) el.remove();
    return;
  }
  const { across, down, n, real, lot } = info, hidden = new Set(info.hidden), unclear = new Set(info.unclear), empty = new Set(info.empty), atSchool = n - hidden.size - unclear.size;

  // ---- the wall
  const canvas = make("canvas", { role: "img", "aria-label": `All ${big(n)} portraits from his school on one wall. From far away, together, they look like the Girl with a Pearl Earring.` });
  const count = make("p.wall-count", { "aria-live": "off" }), words = make("p.wall-line", {}), hint = make("p.wall-hint", { "aria-hidden": "true" }, "Click the wall, then the wheel brings you closer"), pins = make("div.wall-pins", { "aria-hidden": "true" });
  const card = make("div.wall-card", { hidden: true, "aria-live": "polite" });
  const back = button("Step back", () => (near() ? stepBack() : comeClose()), { strong: true });
  const closer = button("", () => zoomBy(1.7), { title: "Closer" , quiet: true }), further = button("", () => zoomBy(1 / 1.7), { title: "Further away", quiet: true });
  closer.append("+"), further.append("−");
  const view = make("div.wall-view", { tabindex: "0", role: "group", "aria-label": "The wall. Arrow keys to walk, plus and minus to go closer and further away" }, canvas, pins, words, count, hint, card, make("div.wall-tools", {}, further, closer, back));
  const wall = new BigWall(canvas, info, base);

  // ---- the desk: his picture, and who looks like it
  const set = tv(man, { small: true, name: "His picture" }), curtain = make("i.curtain", { "aria-hidden": "true", hidden: true });
  set.glass.append(curtain);
  const who = make("small", {}), cut = slider({ label: "his picture", say: () => "the real one", min: 0, max: 1, step: 0.005, value: 0.5, oninput: () => show() });
  cut.classList.add("cut");
  cut.input.setAttribute("aria-label", "Pull the curtain between his picture and the portrait from his school");
  const likes = make("div.likes", { role: "group", "aria-label": "The five portraits at his school that look most like it" }), label = make("p.label", { "aria-live": "polite" });
  const look = button("Look for her", () => search(), { strong: true, image: "search" });
  const other = button("Other dust", () => fresh(), { image: "dice" }), test = button("Does this check work at all?", () => cheat(), { quiet: true });
  const chart = make("div.wall-chart");
  const desk = make("div.wall-desk", {}, make("p.head", {}, make("span", {}, "Did he copy this one?"), who), make("div.wall-tv", {}, set.el), make("div.wall-side", {}, cut, make("div.row", {}, look, other)), likes, label, make("div.wall-proof", {}, chart, test));
  const room = make("div.wall-room", {}, view, desk);
  node.append(room);

  // ---- drawing
  let best = [], chosen = null, once = false, here = false, lamp = 0;
  const near = () => wall.view.s > wall.farthest * 2.2;
  const beside = () => (desk.offsetParent && getComputedStyle(desk).position === "absolute" ? desk.offsetWidth + 30 : 0);
  const draw = onFrame((gone) => {
    if (!wall.wide) return;
    const moving = wall.move(gone), { flying } = wall;
    const to = lamp - wall.lit;
    if (to) wall.lit = Math.abs(to) < 0.01 ? lamp : wall.lit + to * Math.min(1, gone * 6);
    wall.hasty = flying && flying.u < 0.8 && flying.seconds > 1; // on the way he doesn't look at single portraits
    const more = wall.draw();
    tell();
    if (moving || more || wall.lit !== lamp) draw();
  });
  wall.onnews = draw;
  function tell() {
    const { s, x, y } = wall.view, seenNow = Math.max(0, Math.min(across, x + wall.wide / s / 2) - Math.max(0, x - wall.wide / s / 2)) * Math.max(0, Math.min(down, y + wall.high / s / 2) - Math.max(0, y - wall.high / s / 2));
    const now = Math.min(n, seenNow), all = now > n * 0.995;
    const rough = now < 100 ? 1 : now < 1000 ? 10 : 100, about = Math.max(1, Math.round(now / rough) * rough);
    count.replaceChildren(make("b", {}, big(all ? n : about)), all ? " portraits. That’s all of them." : about === 1 ? " portrait" : " portraits");
    back.lastChild.textContent = near() ? "Step back" : "Go up close";
    words.classList.toggle("there", once && !near() && !lamp);
    // the frames on the wall: far away they are only pins
    for (const p of pins.children) {
      const [px, py] = wall.spot(p.place % across, Math.floor(p.place / across)), pin = s < 24;
      p.classList.toggle("pin", pin);
      p.style.transform = `translate(${px + (pin ? s / 2 : 0)}px, ${py + (pin ? s / 2 : 0)}px)`;
      p.style.width = p.style.height = pin ? "" : s + "px";
    }
  }
  const fly = (to, seconds, done) => (wall.fly(to, seconds, done), draw());
  // the whole wall, or on a narrow screen as much of it as makes sense: her face
  const wholeWall = () => {
    const s = Math.max(wall.farthest, Math.min(wall.high / down, wall.wide / (across * 0.43)));
    return { x: s > wall.farthest * 1.05 ? across * 0.485 : across / 2, y: down / 2, s };
  };
  function stepBack() {
    fly(wholeWall(), once ? 2.6 : 7, () => {
      if (!once) reveal(), draw();
    });
    if (once) shine(0);
  }
  function comeClose(place = chosen) {
    shine(0);
    fly(place === null ? { x: START[0] / 407 * across, y: START[1] / 234 * down, s: close() } : front(place), 3);
  }
  const close = () => Math.min(wall.closest, Math.max(110, wall.wide / 7));
  const front = (place, s = close()) => ({ x: (place % across) + 0.5 - beside() / 2 / s, y: Math.floor(place / across) + 0.5, s });
  const reveal = () => ((once = true), room.classList.add("found"));
  // she can also be found without the big button
  const arrived = () => once || near() || reveal();

  // ---- hands
  const zoomBy = hands(wall, { view, draw, tap, hint, moved: arrived, key(e, step) {
    if (e.key === "Escape") return choose(null), true;
    if (!step || chosen === null || !near()) return false;
    const x = (chosen % across) + step[0], y = Math.floor(chosen / across) + step[1];
    if (x >= 0 && y >= 0 && x < across && y < down) choose(y * across + x, true);
    return true;
  } });
  function tap(px, py) {
    const place = wall.number(px, py);
    if (place < 0 || empty.has(place)) return choose(null);
    if (wall.view.s < 26) return shine(0), fly(front(place, Math.min(close(), 120)), null, () => choose(place));
    choose(place === chosen ? null : place);
  }

  // ---- one portrait: where does it come from?
  let list = null;
  const origin = async (place) => {
    list ??= fetch(new URL("who.bin", base)).then((a) => a.arrayBuffer()).then((b) => new Uint8Array(b));
    const o = (await list).subarray(place * 18, place * 18 + 18), hex = [...o.subarray(2)].map((v) => v.toString(16).padStart(2, "0")).join("");
    return { museum: info.sources[o[0]][0], url: info.url + hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-") + "." + info.kinds[o[1]] };
  };
  async function choose(place, follow = false) {
    chosen = place;
    card.hidden = true;
    frames();
    if (place === null) return;
    if (follow) fly(front(place, wall.view.s), 0.35);
    const { museum, url } = await origin(place);
    if (chosen !== place) return;
    card.replaceChildren(
      make("p", {}, make("b", {}, museum), hidden.has(place) ? make("span", {}, "He’s never seen this one. We’ve kept a thousand portraits for his exams.") : unclear.has(place) ? make("span", {}, "He’s never seen this one. We couldn’t tell whether that’s an earring.") : null),
      make("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, "See the whole painting"));
    card.hidden = false;
  }
  function frames() {
    const all = best.map((b, i) => ({ place: b.place, name: String(i + 1) }));
    if (chosen !== null && !all.some((b) => b.place === chosen)) all.push({ place: chosen, name: "" });
    pins.replaceChildren(...all.map((b) => Object.assign(make("i" + (b.place === chosen ? ".chosen" : ""), {}, make("b", {}, b.name)), { place: b.place })));
    draw();
  }

  // ---- the check. He himself has nothing to do with it: a small worker compares numbers
  let clerk = null, asking = 0, free = true, waiting = null;
  const answers = new Map();
  function wake() {
    return (clerk ??= new Promise((ok) => {
      const w = new Worker(new URL("../alike.js", import.meta.url), { type: "module" });
      w.onmessage = ({ data }) => {
        if (data.is === "loading") say(null, `The list of his school is on its way: ${(data.got / 1e6).toFixed(0)} of ${(data.total / 1e6).toFixed(0)} MB.`);
        else if (data.is === "ready") say(null, "Comparing."), ok(w);
        else (free = true), answers.get(data.id)?.(data), answers.delete(data.id), waiting && (waiting(), (waiting = null));
      };
      w.postMessage({ do: "load", url: new URL("near.bin", base).href, places: across * down, skip: [...info.hidden, ...info.unclear, ...info.empty] });
    }));
  }
  const compare = async (picture, many = 5) => {
    const w = await wake(), id = ++asking;
    return new Promise((ok) => {
      free = false;
      answers.set(id, ok);
      w.postMessage({ do: "compare", id, picture: shrink(picture, man), many });
    });
  };
  const shine = (to) => ((lamp = to), draw());
  const lightUp = ({ far, best }) => {
    const nearest = best[0].far, span = lot * 0.34, out = new Uint8Array(far.length);
    for (let i = 0; i < far.length; i++) out[i] = 255 * Math.max(0, 1 - (far[i] - nearest) / span) ** 2;
    wall.light(out);
  };

  // ---- his picture
  let mine = null, theirs = null, take = null, run = 0, busy = false;
  const mixed = new Float32Array(man.dots), key = () => ["one", state.channel, state.words, state.volume, state.exact ? man.wipes : he.fine].join("|");
  const show = onFrame(() => {
    if (!mine) return;
    const side = man.size, edge = theirs ? Math.round(cut.value * side) : side;
    curtain.hidden = !theirs;
    curtain.style.left = cut.value * 100 + "%";
    if (!theirs) return set.draw(mine.picture, mine.dust);
    for (let i = 0; i < man.dots; i++) mixed[i] = i % side < edge ? mine.picture[i] : theirs[i];
    set.draw(mixed);
  });
  // he paints the picture that belongs to the state of the page (or takes the one that the TV at the top has already painted)
  function paint({ watch = false } = {}) {
    const me = ++run, quiet = { picture: new Float32Array(man.dots), dust: new Float32Array(man.dots) };
    busy = true;
    theirs = null;
    who.textContent = `dust ${state.channel === "bet" ? "number one" : state.channel}`;
    return new Promise((done) => {
      [take] = he.paint({ lane: "wall", urgent: 5, give: ["sum", "guess"], key: key(), steps: he.steps(state.exact ? man.wipes : he.fine), runs: [{ dust: he.dust(state.channel), words: state.words, loud: state.volume }],
        onWipe: async ([t], _, wiped) => {
          if (me !== run) return;
          t.show(t.ready, quiet);
          mine = quiet;
          show();
          // while he wipes, the wall already gets a feeling for who it is going to be
          const guess = t.guess[wiped];
          if (watch && free && guess && !t.finished) lightUp(await compare(guess, 1)), me === run && shine(0.85);
        },
        onEnd: ([t]) => {
          if (me !== run) return;
          busy = false;
          mine = { picture: t.picture };
          show();
          done(t.last);
        } });
    });
  }
  let last = null;
  async function search() {
    const me = ++spotting;
    forget();
    if (near()) fly(wholeWall(), once ? 2 : 5);
    reveal();
    say(null, "Comparing her with everybody at his school.");
    const [picture] = await Promise.all([last ?? paint({ watch: true }), wake()]);
    if (me !== spotting) return;
    last = picture;
    found(await compare(picture), me);
  }
  let spotting = 0;
  async function found(answer, me, copy = false) {
    if (me !== spotting) return;
    lightUp(answer);
    shine(1);
    best = answer.best;
    frames();
    note(best[0].far, copy);
    likes.replaceChildren(...(await Promise.all(best.map(async (b, i) => {
      const c = make("canvas", { width: man.size, height: man.size });
      c.getContext("2d").drawImage(await portrait(b.place, b.mirrored), 0, 0, man.size, man.size);
      return make("button", { type: "button", "aria-pressed": "false", "aria-label": `Number ${i + 1}, ${percent(b.far)} alike`, onclick: () => go(i) }, c, make("small", {}, percent(b.far)));
    }))));
    if (me !== spotting) return;
    verdict(best[0], copy);
    // look at the whole wall for a moment, then go to the one that is most like her
    setTimeout(() => me === spotting && go(0, copy), calm() ? 0 : 1500);
  }
  async function go(i, copy) {
    const b = best[i], me = spotting;
    [...likes.children].forEach((x, j) => x.setAttribute("aria-pressed", String(i === j)));
    shine(0.55);
    fly(front(b.place), null, () => me === spotting && choose(b.place));
    const source = await portrait(b.place, b.mirrored);
    if (me !== spotting) return;
    theirs = numbers(source, man);
    cut.value = 0.5;
    verdict(b, copy);
    show();
  }
  function forget() {
    best = [];
    likes.replaceChildren();
    theirs = null;
    choose(null);
    show();
  }
  const fresh = async () => {
    last = null;
    const me = ++spotting;
    forget();
    if (near()) fly(wholeWall(), 2);
    setState({ channel: 1 + Math.floor(Math.random() * 9999), older: 0 }, "wall");
    const picture = await paint({ watch: true });
    if (me !== spotting) return;
    last = picture;
    say(null, "Comparing her with everybody at his school.");
    found(await compare(picture), me);
  };
  // Does the check work at all? Take a portrait from his school, throw dust on it, let him clean it up. That is a copy, so it has to ring
  async function cheat() {
    const me = ++spotting, place = chosen !== null && known(chosen) ? chosen : lotOf();
    forget();
    if (near()) fly(wholeWall(), 1.6);
    say("A test. ", "This is a portrait from his school with a lot of dust on it. He cleans it up, so what he paints now is a copy.");
    const picture = numbers(await portrait(place), man), dust = he.dust(1 + Math.floor(Math.random() * 9999)), k = man.ab.findIndex((v) => v > 0.42), quiet = { picture: new Float32Array(man.dots), dust: new Float32Array(man.dots) }, turn = ++run;
    who.textContent = "a test";
    await wake();
    he.paint({ lane: "wall", urgent: 5, give: ["sum", "guess"], steps: he.steps(he.fine, k), runs: [{ dust, picture, words: [], loud: 1 }],
      onWipe: async ([t], _, wiped) => {
        if (turn !== run) return;
        t.show(t.ready, quiet);
        mine = quiet;
        show();
        if (free && t.guess[wiped] && !t.finished) lightUp(await compare(t.guess[wiped], 1)), turn === run && shine(0.85);
      },
      onEnd: async ([t]) => {
        if (turn !== run) return;
        mine = { picture: t.picture };
        last = null;
        show();
        found(await compare(t.last), me, true);
      } });
  }
  const known = (p) => !hidden.has(p) && !unclear.has(p) && !empty.has(p);
  const lotOf = () => {
    for (;;) {
      const p = Math.floor(Math.random() * across * down);
      if (known(p)) return p;
    }
  };
  // one portrait as a small picture of 64 x 64
  const sheets = new Map();
  async function portrait(place, mirrored = false) {
    const { tile, dots } = info, x = place % across, y = Math.floor(place / across), f = wall.file(Math.floor(x / tile), Math.floor(y / tile));
    if (!sheets.has(f.name)) sheets.set(f.name, fetch(f.url).then((a) => a.blob()).then(createImageBitmap));
    if (sheets.size > 12) sheets.delete(sheets.keys().next().value);
    const c = make("canvas", { width: dots, height: dots }), g = c.getContext("2d");
    if (mirrored) g.translate(dots, 0), g.scale(-1, 1);
    g.drawImage(await sheets.get(f.name), (x % tile) * dots, (y % tile) * dots, dots, dots, 0, 0, dots, dots);
    return c;
  }

  // ---- how alike is that? 0 % = two portraits drawn by lot, 100 % = the same picture
  const like = (d) => Math.max(0, 1 - d / lot), percent = (d) => Math.round(like(d) * 100) + " %";
  const W = 320, H = 74, X = (v) => 8 + v * (W - 16), notes = [], dots = line("g"), pearl = line("circle", { class: "pearl-knob", r: 7, cy: H - 22, cx: -20 });
  {
    const top = [], v = real.map(like);
    let most = 0;
    for (let x = 0; x <= 1.0001; x += 0.01) top.push(v.reduce((s, q) => s + Math.exp(-(((x - q) / 0.022) ** 2) / 2), 0)), (most = Math.max(most, top.at(-1)));
    const hill = top.map((h, i) => `L${X(i / 100).toFixed(1)} ${(H - 22 - (h / most) * 40).toFixed(1)}`).join("");
    chart.append(line("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "How alike: his picture compared with real portraits that he has never seen" },
      line("path", { class: "hill", d: `M${X(0)} ${H - 22}${hill}L${X(1)} ${H - 22}Z` }), line("line", { x1: X(0), x2: X(1), y1: H - 22, y2: H - 22 }), dots, pearl,
      Object.assign(line("text", { x: X(0), y: H - 4 }), { textContent: "drawn by lot" }), Object.assign(line("text", { x: X(1), y: H - 4, "text-anchor": "end" }), { textContent: "the same picture" }),
      Object.assign(line("text", { class: "hill-name", x: X(0), y: 11 }), { textContent: `grey: ${big(real.length)} real portraits he has never seen` })));
  }
  function note(d, copy) {
    pearl.setAttribute("class", "pearl-knob there" + (copy ? " copy" : ""));
    pearl.style.transform = `translateX(${X(like(d)) + 20}px)`;
    notes.push([like(d), copy]);
    dots.replaceChildren(...notes.slice(0, -1).map(([v, c], i) => line("circle", { class: "note" + (c ? " copy" : ""), cx: X(v), cy: H - 22 - ((i % 3) - 1) * 4, r: 2.4 })));
    test.hidden = false;
  }
  const say = (title, ...text) => label.replaceChildren(...[title && make("b", {}, title), ...text].filter(Boolean));
  function verdict(b, copy) {
    const closer = real.filter((d) => d < b.far).length, caught = b.far < real[0] * 0.8, i = best.indexOf(b);
    if (i > 0) return say(`Number ${i + 1}: ${percent(b.far)} alike. `, "Pull the curtain and compare.");
    if (copy) return say(caught ? `Caught at once: ${percent(b.far)} alike. ` : `Only ${percent(b.far)} alike. `, caught ? "So if he ever painted somebody by heart, we’d see it here." : "He had to make up so much that it isn’t the same picture any more.");
    if (caught) return say(`That’s a copy: ${percent(b.far)} alike! `, "Please write us the number of this dust.");
    say(`${percent(b.far)} alike, that’s the closest one. `, `Pull the curtain. Is it the same picture? Of ${big(real.length)} real portraits that he has never seen, ${closer ? big(closer) : "not a single one"} ${closer > 1 ? "have" : "has"} an even closer lookalike at his school.`);
  }

  // ---- drag the curtain right on the screen
  let pulling = false;
  const pull = (e) => {
    const b = set.canvas.getBoundingClientRect();
    if (theirs) (cut.value = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width))), show();
  };
  set.glass.addEventListener("pointerdown", (e) => ((pulling = true), set.glass.setPointerCapture(e.pointerId), pull(e)));
  set.glass.addEventListener("pointermove", (e) => pulling && pull(e));
  for (const up of ["pointerup", "pointercancel"]) set.glass.addEventListener(up, () => (pulling = false));

  // ---- start
  onState((_, by) => {
    if (by === "wall") return;
    last = null;
    spotting++;
    if (best.length) forget(), shine(0);
    if (here) idle();
  });
  const idle = async () => {
    if (last || busy) return;
    const me = spotting, picture = await paint();
    if (me === spotting) last = picture;
  };
  words.append("She isn’t", make("br"), "one of them.");
  for (const el of document.querySelectorAll("[data-portraits]")) el.textContent = big({ all: n, school: atSchool, hidden: hidden.size }[el.dataset.portraits]);
  say("Is she on this wall? ", "Take the one from your TV, and look for her.");
  new ResizeObserver(() => {
    const first = !wall.wide;
    wall.fit();
    if (!wall.wide) return;
    if (first) Object.assign(wall.view, { x: START[0] / 407 * across, y: START[1] / 234 * down, s: close() });
    wall.keepIn();
    draw();
  }).observe(view);
  let asked = false;
  seen(node, (yes) => {
    here = yes;
    if (!yes) return;
    if (!asked) (asked = true), wall.load();
    he.ready.then(() => here && idle(), () => {});
    draw();
  }, { margin: "50%" });
}
