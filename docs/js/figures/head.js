// His head with the lid off: a staircase down and up again. What stands on the steps is what lights up in him right now.

import { make, button, slider, onFrame, seen, list, calm } from "../ui.js";
import { tv } from "../tv.js";
import { tile } from "../screen.js";
import { layers } from "../he.js";
import { state, onState } from "../state.js";
import { examples } from "../examples.js";
import { link } from "../code.js";

// Where everything stands. One plan for wide screens and one for phones, both in their own small unit.
const WIDE = { w: 1330, h: 646, io: [[8, 289, 224], [1098, 289, 224]], steps: [[0, 378, 292], [378, 498, 398], [498, 604, 494], [604, 726, 582]], pictures: [112, 98, 84, 84], first: 308, slips: [82, 68, 50], boards: [[20, 366, 338], [972, 366, 338]], hears: [398, 34, 534], plate: 26 };
const TALL = { w: 350, h: 718, io: [[0, 196, 168], [182, 196, 168]], steps: [[0, 66, 330], [66, 114, 386], [114, 156, 434], [156, 194, 474]], pictures: [52, 44, 38, 34], first: 34, slips: [38, 28, 21], boards: [[5, 512, 340], [5, 620, 340]], hears: [0, 212, 350], plate: 13 };

export async function hang(node, he, man) {
  const N = man.wipes, quiet = layers(man);
  const plan = await he.plan;
  if (!plan) return node.append(make("p.label", {}, "The lid is stuck. (python docs/xray.py would help.)"));

  // ---- the plan of his head -> seven stations: three steps down, the bottom, three steps up
  const deep = Math.max(...plan.rooms.map((r) => r.floor)), stations = [];
  plan.rooms.forEach((room, i) => {
    const last = stations.at(-1);
    if (last && last.floor === room.floor && (last.side === room.side || room.floor === deep)) last.rooms.push(i);
    else stations.push({ ...room, rooms: [i], at: stations.length });
  });
  for (const s of stations) {
    if (s.floor === deep) s.side = "bottom";
    s.show = s.side === "bottom" ? s.rooms[s.rooms.length >> 1] : s.rooms.at(-1);
    s.numbers = s.rooms.reduce((a, r) => a + plan.rooms[r].numbers, 0);
    s.switches = s.rooms.flatMap((r) => [r, ...(plan.eyes.includes(r) ? [plan.rooms.length + plan.eyes.indexOf(r)] : [])]);
  }
  const notes = Array.from({ length: deep }, (_, floor) => ({ floor, from: stations.find((s) => s.floor === floor && s.side === "down"), to: stations.find((s) => s.floor === floor && s.side === "up"), switches: plan.bridges.flatMap((b, j) => (b.floor === floor ? [plan.rooms.length + plan.eyes.length + j] : [])) }));
  const windows = { see: stations.map((s) => s.show) };

  // ---- what we look at
  let source = "dust", portrait = null, dust = null, words = [], k = N - 1, here = false, open = false;
  let take = null, one = null, whole = null; // a painting from pure dust, one look at a portrait, and the painting with all notes
  const gone = new Set(), asleep = new Set(); // floors whose note was taken off the line, and steps that are switched off
  const off = () => [...notes.filter((n) => gone.has(n.floor)), ...stations.filter((s) => asleep.has(s.at))].flatMap((n) => n.switches);
  let chosen = null, look = 0; // the step whose door is open, and which of his looks there

  // ---- the stage
  const input = tv(man, { small: true, name: "What he gets" }), output = tv(man, { small: true, name: "His answer" });
  const inText = make("p.io-text"), outText = make("p.io-text");
  const stone = make("div.stone", { "aria-hidden": "true" });
  const hears = make("p.he-hears"), glow = make("div.the-u", { "aria-hidden": "true" });
  for (const s of stations) {
    s.canvas = make("canvas", { width: s.spots, height: s.spots });
    s.name = `step ${s.spots} by ${s.spots}${s.side === "bottom" ? ", the bottom" : s.side === "up" ? ", on the way up" : ", on the way down"}`;
    s.el = make("button.station", { type: "button", title: "Go in: " + s.name, "aria-label": "Go in: " + s.name, "aria-pressed": "false", onclick: () => enter(chosen === s.at ? null : s.at) }, s.canvas);
    s.plate = make("span.plate", { "aria-hidden": "true" }, String(s.spots), make("span", {}, ` × ${s.spots}`));
  }
  for (const n of notes) {
    n.canvas = make("canvas", { width: n.from.spots, height: n.from.spots });
    n.line = make("span.string", { "aria-hidden": "true" });
    n.el = make("button.slip", { type: "button", "aria-pressed": "true", onclick: () => pluck(n) }, make("span.paper", {}, n.canvas));
  }
  const board = (kind, lines, find) => make("div.board." + kind, {}, lines.map((l) => make("div.board-line", { html: l })), link("model.py", find, null));
  const boards = [
    board("down", ["<i>for</i> step <i>in</i> down:", "    x = step(x)", "    <em>notes</em>.append(x)"], "def think"),
    board("up", ["<i>for</i> step <i>in</i> up:", "    x = mix(x, <em>notes</em>.pop())", "    x = step(x)"], "class Bridge")];
  const stage = make("div.stage", {}, stone, notes.map((n) => n.line), stations.flatMap((s) => [s.el, s.plate]), notes.map((n) => n.el), boards, make("div.io.in", {}, inText, input.el), make("div.io.out", {}, outText, output.el), hears, glow);

  const move = slider({ label: "Look", min: 0, max: N - 1, step: 1, value: N - 1, kind: "dusty", ends: ["only dust", "his picture"], say: (v) => (source === "dust" ? `${v + 1} of ${N}` : `${Math.round((1 - man.ab[v]) * 100)} % dust`), oninput: (v) => { k = v; running = null; source === "dust" ? draw() : glance(); } });
  const strip = make("div.strip", { role: "group", "aria-label": "What does he look at?" });
  const back = button("Put everything back", () => { gone.clear(); asleep.clear(); go(); }, { image: "back" });
  const again = button("Other dust", () => { dust = he.dust(1 + Math.floor(Math.random() * 9999)); whole = null; go(true); }, { image: "dice" });
  const label = make("p.label", { "aria-live": "polite" });
  // the room behind the door: everything he knows on this step
  const wall = make("canvas"), lens = make("div.lens", {}, make("canvas"), make("span")), wallBox = make("div.room-wall", {}, wall, lens);
  const where = make("p.kicker"), title = make("h3"), tale = make("p.tale"), tabs = make("div.words.few", { role: "group", "aria-label": "Which look" }), bars = make("div.shares", { "aria-hidden": "true" }), count = make("p.label"), sleep = button("Switch this step off", () => { asleep.has(chosen) ? asleep.delete(chosen) : asleep.add(chosen); go(); fill(); });
  const door = make("div.behind", { hidden: true }, wallBox, make("div", {}, where, title, tale, tabs, bars, count, make("div.row", {}, sleep, link("model.py", "class Look", null))));
  bars.append(...stations.map((s) => make("i", { style: { "--h": s.numbers / Math.max(...stations.map((q) => q.numbers)) } })));
  node.append(make("div.stairs", {}, stage, make("div.stairs-tools", {}, label, move, door, strip, make("div.row", {}, back, again))));

  for (const u of document.querySelectorAll("[data-u]")) {
    const show_ = (yes) => stage.classList.toggle("shows-u", yes);
    u.addEventListener("pointerenter", () => show_(true));
    u.addEventListener("pointerleave", () => show_(false));
    u.addEventListener("click", () => {
      stage.scrollIntoView({ block: "center" });
      show_(true);
      setTimeout(() => show_(false), 3200);
    });
  }

  // ---- everything to its place
  function place() {
    const width = stage.clientWidth, p = width >= 860 ? WIDE : TALL, u = width / p.w, px = (v) => v * u + "px";
    const put = (el, x, y, w, h) => Object.assign(el.style, { left: px(x), top: px(y), width: px(w), height: h === undefined ? "" : px(h) });
    stage.style.height = px(p.h);
    stage.style.setProperty("--u", u + "px");
    stage.classList.toggle("tall", p === TALL);
    const spot = (s) => {
      const f = s.floor, [a, b, y] = p.steps[f], size = p.pictures[f], mirror = s.side === "up", mid = f === 0 ? p.first : f === deep ? p.w / 2 : (a + b) / 2;
      return { x: mirror ? p.w - mid : mid, y, size };
    };
    for (const s of stations) {
      const { x, y, size } = (s.spot = spot(s));
      put(s.el, x - size / 2, y - size - (p === TALL ? 1 : 3), size, size);
      put(s.plate, x - 60, y + p.plate - 14, 120, 28);
    }
    for (const n of notes) {
      const a = n.from.spot, b = n.to.spot, size = p.slips[n.floor], y = a.y - a.size * 0.5;
      put(n.line, a.x + a.size / 2, y - 1, b.x - a.x - a.size / 2 - b.size / 2, 2);
      put(n.el, p.w / 2 - size / 2, y - size / 2, size, size * 1.12);
    }
    [["in", 0], ["out", 1]].forEach(([side, i]) => {
      const el = stage.querySelector(".io." + side), [x, ground, size] = p.io[i];
      Object.assign(el.style, { left: px(x), width: px(size), bottom: px(p.h - ground) }); // they stand on their feet
    });
    boards.forEach((b, i) => put(b, ...p.boards[i]));
    put(hears, ...p.hears);
    // the stone with the steps in it, seen from the side
    const edge = [], line = [];
    [...p.steps, ...p.steps.slice(0, -1).reverse().map(([a, b, y]) => [p.w - b, p.w - a, y])].forEach(([a, b, y]) => (edge.push(`${a},${y} ${b},${y}`), line.push(`M${a} ${y}H${b}`)));
    stone.innerHTML = `<svg viewBox="0 0 ${p.w} ${p.h}" width="100%" height="100%"><defs><linearGradient id="oak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d5230"/><stop offset=".5" stop-color="#6b3a20"/><stop offset="1" stop-color="#3f2012"/></linearGradient><pattern id="grain" width="11" height="40" patternUnits="userSpaceOnUse"><path d="M1 0V40M6.500 0V40" stroke="#2e1206" stroke-opacity=".13"/><path d="M4 0V40" stroke="#ffd6a0" stroke-opacity=".05"/></pattern></defs><polygon points="0,${p.h} ${edge.join(" ")} ${p.w},${p.h}" fill="url(#oak)"/><polygon points="0,${p.h} ${edge.join(" ")} ${p.w},${p.h}" fill="url(#grain)"/><path d="${line.join("")}" stroke="#f0c988" stroke-width="${p === TALL ? 2.5 : 5}"/><path d="${[...p.steps, ...p.steps.slice(0, -1).reverse().map(([a, b, y]) => [p.w - b, p.w - a, y])].map(([a, b, y]) => `M${a} ${y + (p === TALL ? 3 : 7)}H${b}`).join("")}" stroke="#2a1108" stroke-opacity=".5" stroke-width="${p === TALL ? 2 : 6}"/></svg>`;
    const [a, c] = [p.first, p.w / 2], [y0, y1] = [p.steps[0][2] - p.pictures[0] * 1.9, p.steps[deep][2] - p.pictures[deep] * 0.4], d = `M${a} ${y0}C${a} ${y1 - (y1 - y0) * 0.1} ${c - (c - a) * 0.62} ${y1} ${c} ${y1}S${p.w - a} ${y1 - (y1 - y0) * 0.1} ${p.w - a} ${y0}`;
    glow.innerHTML = `<svg viewBox="0 0 ${p.w} ${p.h}" width="100%" height="100%" fill="none" stroke-linecap="round">${[["#7a2a08", 40], ["#ff9a2a", 28], ["#fff3b0", 11]].map(([colour, w]) => `<path pathLength="1" d="${d}" stroke="${colour}" stroke-width="${(w * p.w) / 1330 + (p === TALL ? 3 : 0)}"/>`).join("")}</svg>`;
  }
  new ResizeObserver(place).observe(stage);

  // ---- drawing
  let running = null; // where the film is while it plays by itself
  const draw = onFrame((gone_) => {
    if (running !== null && take) {
      running = Math.min(N - 1, running + gone_ * N * 0.62);
      const ready = take.guess.length ? take.steps[take.guess.length - 1] : 0;
      k = Math.round(Math.min(running, take.finished ? N - 1 : ready));
      if (running < N - 1 || !take.finished) draw();
      else running = null;
    }
    move.value = k;
    let see = null;
    if (source === "dust" && take?.guess.length) {
      const i = Math.min(take.place[k], take.guess.length - 1), from = take.show(take.steps[i], quiet);
      input.draw(from.picture, from.dust);
      const last = k >= N - 1 && take.finished, t = hold && whole?.finished ? whole : take, j = Math.min(t.place[k], t.guess.length - 1);
      output.draw(Float32Array.from(last ? t.last : t.guess[j], (v) => v / 127.5 - 1));
      see = take.see[i];
    } else if (source === "portrait" && one) {
      const a = Math.sqrt(man.ab[k]), b = Math.sqrt(1 - man.ab[k]);
      for (let i = 0; i < man.dots; i++) (quiet.picture[i] = a * portrait.picture[i]), (quiet.dust[i] = b * dust[i]);
      input.draw(quiet.picture, quiet.dust);
      output.draw(one.guesses.at(hold ? 0 : -1));
      see = one.see;
    }
    if (see) stations.forEach((s, i) => {
      const image = new ImageData(see[i], s.spots, s.spots);
      s.canvas.getContext("2d").putImageData(image, 0, 0);
      notes.find((n) => n.from === s)?.canvas.getContext("2d").putImageData(image, 0, 0);
    });
    stage.classList.toggle("alive", !!see);
    everything();
  });
  let hold = false;
  output.glass.addEventListener("pointerdown", (e) => {
    if (!off().length) return;
    output.glass.setPointerCapture(e.pointerId);
    hold = true;
    marks();
    draw();
  });
  for (const up of ["pointerup", "pointercancel"]) output.glass.addEventListener(up, () => hold && ((hold = false), marks(), draw()));

  // ---- behind the door: all the little pictures of this step
  let asking = false, last = "", shown = null;
  async function everything(force = false) {
    if (chosen === null || !here || !open || asking) return;
    const s = stations[chosen], room = s.rooms[Math.min(look, s.rooms.length - 1)], said = source === "dust" ? words : portrait.words;
    const i = source === "dust" ? take?.guess.length && Math.min(take.place[k], take.guess.length - 1) : k, name = [source, portrait?.title, dust[0], room, i, off(), source === "dust" && take?.steps.length].join();
    if ((name === last && !force) || i === undefined || (source === "dust" && !take?.guess.length)) return;
    last = name;
    asking = true;
    const there = source === "dust" ? take.steps[i] : k, x = new Float32Array(man.dots), out = source === "dust" ? take.show(there, layers(man)) : null;
    if (out) for (let j = 0; j < x.length; j++) x[j] = out.picture[j] + out.dust[j];
    const answer = await he.inside({ lane: "room", urgent: 3, windows: { all: [room] }, items: [{ x: out ? x : he.dusty(portrait.picture, dust, k), k: there, words: said, off: off() }] });
    asking = false;
    if (answer) (shown = { all: answer.all[0], room: plan.rooms[room] }), hangWall();
    everything(); // has something moved in the meantime?
  }
  const shades = Uint8ClampedArray.from({ length: 1024 }, (_, i) => {
    const v = (i >> 2) / 255, c = i & 3, [a, b, u] = v < 0.5 ? [[6, 20, 27], [74, 98, 93], v * 2] : [[74, 98, 93], [255, 226, 140], v * 2 - 1];
    return c === 3 ? 255 : a[c] + (b[c] - a[c]) * u;
  });
  const one_ = (i) => { // number i of the little pictures
    const { all, room } = shown, side = room.spots ** 2, image = new ImageData(room.spots, room.spots);
    for (let j = 0; j < side; j++) for (let c = 0; c < 4; c++) image.data[j * 4 + c] = shades[all[i * side + j] * 4 + c];
    return image;
  };
  let grid = null;
  function hangWall() {
    const { room } = shown, box = wallBox.clientWidth, wide = room.wide, columns = Math.round(Math.sqrt(wide * 1.5)), rows = Math.ceil(wide / columns), dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(box * dpr), cell = w / columns, gap = Math.max(1, Math.round(cell * 0.06)), h = Math.round(rows * cell);
    if (wall.width !== w || wall.height !== h) (wall.width = w), (wall.height = h);
    const g = wall.getContext("2d"), small = make("canvas", { width: room.spots, height: room.spots }), sg = small.getContext("2d");
    g.clearRect(0, 0, w, h);
    g.imageSmoothingEnabled = cell - gap < room.spots; // smaller than it is: smooth, larger: sharp squares
    for (let i = 0; i < wide; i++) {
      sg.putImageData(one_(i), 0, 0);
      const x = Math.round((i % columns) * cell), y = Math.round(Math.floor(i / columns) * cell);
      g.drawImage(small, x, y, Math.round(cell) - gap, Math.round(cell) - gap);
    }
    grid = { columns, rows, wide };
    if (under !== null) magnify(under);
  }
  let under = null;
  function magnify(i) {
    under = i;
    lens.classList.toggle("there", i !== null);
    if (i === null || !shown) return;
    const c = lens.firstChild, { room } = shown;
    if (c.width !== room.spots) c.width = c.height = room.spots;
    c.getContext("2d").putImageData(one_(i), 0, 0);
    lens.lastChild.textContent = `${i + 1} of ${room.wide}`;
    const cx = ((i % grid.columns) + 0.5) / grid.columns, cy = (Math.floor(i / grid.columns) + 0.5) / grid.rows;
    lens.style.left = `clamp(0px, ${cx * 100}% - 92px, 100% - 184px)`;
    lens.style.top = cy > 0.5 ? "" : `calc(${cy * 100}% + 26px)`;
    lens.style.bottom = cy > 0.5 ? `calc(${(1 - cy) * 100}% + 26px)` : "";
  }
  wall.addEventListener("pointermove", (e) => {
    if (!grid) return;
    const b = wall.getBoundingClientRect(), i = Math.floor(((e.clientX - b.left) / b.width) * grid.columns) + grid.columns * Math.floor(((e.clientY - b.top) / b.height) * grid.rows);
    magnify(i >= 0 && i < grid.wide ? i : null);
  });
  wall.addEventListener("pointerleave", () => magnify(null));
  new ResizeObserver(() => shown && !door.hidden && hangWall()).observe(wallBox);

  function enter(i) {
    chosen = i;
    look = i === null ? 0 : stations[i].rooms.indexOf(stations[i].show);
    door.hidden = i === null;
    magnify(null);
    for (const s of stations) s.el.setAttribute("aria-pressed", String(s.at === i));
    if (i !== null) fill(), everything(true);
  }
  function fill() {
    const s = stations[chosen], room = plan.rooms[s.show], wide = man.size / s.spots, first = s.at === 0, end = s.at === stations.length - 1;
    where.textContent = `Step ${s.at + 1} of ${stations.length}, ${s.side === "bottom" ? "the bottom" : s.side === "up" ? "on the way up" : "on the way down"}`;
    title.textContent = `${s.spots} by ${s.spots} squares`;
    tale.textContent = first
      ? `One square is ${wide} by ${wide} dots. With his nose on the picture he sees every single speck, but he has no idea that it’s a face.`
      : s.side === "bottom"
        ? `This is as far back as he goes: ${s.spots} by ${s.spots} squares for the whole picture. No specks here, no eyelashes. But he takes in everything at once: a head, and a shoulder.`
        : s.side === "down"
          ? `He steps back: four squares become one, so one square is now ${wide} by ${wide} dots. ${room.whole ? "And something new happens here: every square may ask every other square what it sees." : "The specks begin to melt into shapes: an edge, a shadow, a collar."}`
          : end
            ? "The last step and the last note. Here he decides about every speck: dust, or somebody?"
            : `He picks up the note from the same step on the way down and mixes it in: what he has understood, and where exactly it was.`;
    const names = ["first look", "second look", "third look"];
    tabs.replaceChildren(...(s.rooms.length > 1 ? s.rooms.map((r, i) => make("button.word", { type: "button", "aria-pressed": String(i === look), onclick: () => { look = i; fill(); everything(true); } }, names[i] || `look ${i + 1}`)) : []));
    [...bars.children].forEach((b, i) => b.classList.toggle("now", i === s.at));
    const part = s.numbers / plan.numbers;
    count.replaceChildren(make("b", {}, `${room.wide} little pictures, `), `${s.spots} by ${s.spots} squares each: that’s everything he knows at this moment on this step. ${(s.numbers / 1e6).toFixed(1)} of his ${(plan.numbers / 1e6).toFixed(1)} million screws live here${part > 0.2 ? ", more than you’d think" : part < 0.02 ? ", not even two in a hundred" : ""}.`);
    sleep.replaceChildren(make("span", {}, asleep.has(s.at) ? "Wake this step up" : "Switch this step off"));
  }

  // ---- a whole painting, with the lid off
  function go(fresh = false) {
    if (!here || !open) return;
    marks();
    if (source === "portrait") return glance();
    one = null;
    if (fresh) (running = 0), (k = 0);
    const now = off(), name = (n) => `head ${dust[0]} ${words} ${state.volume} ${now} ${n}`;
    const paint = (steps, urgent, end) => he.paint({ lane: "head", urgent, windows, give: "sum guess", steps, key: name(steps.length), runs: [{ dust, words, loud: state.volume, off: now }], onWipe: draw, onEnd: end });
    const rough = he.steps(he.rough), fine = he.steps();
    const keep = (t) => { take = t; if (!now.length) whole = t; draw(); tell(); };
    if (fresh || !take) [take] = paint(fine, 4, ([t]) => keep(t));
    else paint(rough, 5, ([t]) => { keep(t); paint(fine, 2, ([f]) => keep(f)); });
    draw();
    tell();
  }
  // ---- one look at a portrait
  let asked = 0;
  async function glance() {
    if (!here || !open || !portrait) return;
    const me = ++asked, x = he.dusty(portrait.picture, dust, k), now = off();
    const answer = await he.inside({ lane: "head", urgent: 4, windows, items: [{ x, k, words: portrait.words }, ...(now.length ? [{ x, k, words: portrait.words, off: now }] : [])] });
    if (!answer || me !== asked || source !== "portrait") return;
    one = answer;
    draw();
    tell();
  }

  function pluck(n) {
    gone.has(n.floor) ? gone.delete(n.floor) : gone.add(n.floor);
    go();
  }
  function marks() {
    for (const n of notes) {
      const away = gone.has(n.floor);
      n.el.setAttribute("aria-pressed", String(!away));
      n.el.title = away ? "Hang this note back" : "Take this note off the line";
      n.el.setAttribute("aria-label", `${n.el.title} (step ${n.from.spots} by ${n.from.spots})`);
      n.line.classList.toggle("cut", away);
    }
    for (const q of stations) q.el.classList.toggle("asleep", asleep.has(q.at));
    back.disabled = !off().length;
    hears.replaceChildren("He hears ", make("b", {}, `“${(source === "dust" ? words : portrait?.words || []).join(", ") || "nothing"}”`));
    inText.textContent = source === "dust" ? "His picture so far" : "A portrait with dust on it";
    outText.replaceChildren(...(hold ? ["With everything in its place"] : ["What’s under it?", off().length ? make("small", {}, "hold it down to compare") : ""]));
    move.querySelector(".slider-top span").textContent = source === "dust" ? "Look" : "Dust";
    move.refresh();
    again.hidden = source !== "dust";
  }

  // ---- in words
  const specks = ["the finest specks", "the crumbs", "the clouds"];
  function tell() {
    const now = source === "dust" ? take?.finished && take.last : one?.guesses.at(-1), good = source === "dust" ? whole?.finished && whole.last : one?.guesses[0];
    if (!off().length) return label.replaceChildren(make("b", {}, "All notes are on the line. "), "What you see on the steps lights up in him right now. Take a note off, or tap a step to go in.");
    let apart = 0;
    if (now && good) for (let i = 0; i < now.length; i++) apart += Math.abs(now[i] - good[i]);
    apart *= now ? (source === "dust" ? 1 : 127.5) / now.length : 0;
    node.dataset.apart = apart.toFixed(2);
    const missing = [...gone].sort(), all = missing.length === notes.length, text = [];
    if (missing.length) text.push(make("b", {}, all ? "Without any notes: " : `Without the ${missing.length > 1 ? "notes" : "note"} from ${list(missing.map((f) => "step " + notes[f].from.spots))}: `),
      all ? "at the bottom he still understands that somebody is there. But he has no idea any more where anything was. " : `${list(missing.map((f) => specks[f] || "something"))} stay${missing.length === 1 && missing[0] === 1 ? ", and she turns into a carpet" : ""}. ${missing.length === 1 && missing[0] === 0 ? "He knows that somebody is there, but not which of the tiny dots are dust. " : ""}`);
    if (asleep.size) text.push(make("b", {}, `Asleep: ${list([...asleep].sort().map((i) => stations[i].name))}. `), "The picture walks past, and nobody there adds anything. ");
    if (now && good) text.push(apart < 1.5 ? "You can hardly see a difference." : `On average, every number of his picture is now ${Math.round(apart)} of 255 steps off.`);
    label.replaceChildren(...text);
  }

  // ---- the strip: pure dust, or a portrait
  const choose = (what, b) => {
    for (const x of strip.children) x.setAttribute("aria-pressed", String(x === b));
    if (what === "dust") (source = "dust"), (k = N - 1), go(!take);
    else {
      source = "portrait";
      portrait = what;
      he.stop("head");
      k = Math.round(N * 0.76);
      go();
    }
    marks();
    draw();
  };
  const own = make("button", { type: "button", title: "Pure dust, and what he finds in it", "aria-pressed": "true", onclick: () => choose("dust", own) }, make("canvas"));
  strip.append(own);
  const meet = () => {
    dust = he.dust(state.channel);
    words = [...state.words];
    const c = own.firstChild, g = c.getContext("2d");
    c.width = c.height = 24;
    const image = g.createImageData(24, 24);
    for (let i = 0; i < 576; i++) for (let q = 0; q < 4; q++) image.data[i * 4 + q] = q === 3 ? 255 : (dust[i + (man.channels > 1 ? q : 0) * man.size * man.size] + 1) * 127;
    g.putImageData(image, 0, 0);
  };
  meet();
  marks();
  onState((s, who, change) => {
    if (change.channel === undefined && change.words === undefined && change.volume === undefined) return;
    meet();
    whole = take = null;
    if (source === "dust") go(true);
  });
  examples(he, man).then((all) => strip.append(...all.slice(0, 7).map((p) => {
    const b = make("button", { type: "button", title: p.title || list(p.words), "aria-label": p.title || list(p.words), "aria-pressed": "false", onclick: () => choose(p, b) }, tile(make("canvas"), p.picture, man));
    return b;
  })));

  label.textContent = "He’s still waking up.";
  seen(node, async (yes) => {
    here = yes;
    if (!yes) return he.stop("head");
    if (!open) {
      try {
        await he.open();
        open = true;
      } catch (error) {
        return label.replaceChildren(make("b", {}, "We can’t open his head right now: "), error.message + ".");
      }
    }
    if (here && !(take?.finished) && source === "dust") go(true);
  });
}
