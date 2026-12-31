// All his screws on one map, and a toolbox. Turn one, take some out, or shake them all, and look what becomes of her.

import { make, button, slider, switches, dial, onFrame, seen, calm } from "../ui.js";
import { tv } from "../tv.js";
import { tile } from "../screen.js";
import { layers } from "../he.js";
import { ScrewMap } from "../screwmap.js";
import { hands } from "../flyer.js";
import { border, decode } from "../half.js";
import { shrink } from "../likeness.js";
import { state, onState } from "../state.js";

const big = (n) => Math.round(n).toLocaleString("en");
const neat = (v) => (Math.abs(v) >= 1000 ? big(v) : Math.abs(v) >= 10 ? v.toFixed(1) : Math.abs(v) >= 1 ? v.toFixed(2) : v.toFixed(4)).replace("-", "−");
const BIGGEST = [0, 1, 2, 3, 5, 10, 20, 30, 50, 100, 200, 300, 500, 1000, 2000, 3000];
const PLACE = [["above and to the left", "above", "above and to the right"], ["to the left", "", "to the right"], ["below and to the left", "below", "below and to the right"]];
// One turn, and the screw stands 1 further. Two turns: 10, three: 100. Otherwise you'd still be turning tomorrow
const reach = (turns) => Math.sign(turns) * (10 ** Math.abs(turns) - 1) / 9;

export async function hang(node, he, man) {
  const plan = await he.plan;
  if (!plan?.screws) return document.querySelectorAll('[data-needs="inside/loose.onnx"]').forEach((el) => el.remove());

  // ---- the map
  const canvas = make("canvas", { role: "img", "aria-label": `A map with all his ${big(plan.numbers)} screws, laid out like his head: down the stairs on the left, up again on the right` });
  const count = make("p.map-count", {}), hint = make("p.wall-hint", { "aria-hidden": "true" }, "Click the map, then the wheel brings you closer"), signs = make("div.map-signs", { "aria-hidden": "true" }), pins = make("div.map-pins", { "aria-hidden": "true" }), wait = make("p.map-wait", {}, "One moment, he’s coming apart");
  const closer = button("", () => zoomBy(2), { title: "Closer", quiet: true }), further = button("", () => zoomBy(1 / 2), { title: "Further away", quiet: true }), all = button("All of them", () => whole(), {});
  closer.append("+"), further.append("−");
  const view = make("div.map-view", { tabindex: "0", role: "group", "aria-label": "The map. Arrow keys to move, plus and minus to go closer and further away" }, canvas, signs, pins, wait, hint);
  const map = new ScrewMap(canvas, plan);
  signs.append(...map.signs.map((s) => Object.assign(make("span" + (s.right ? ".right" : ""), {}, s.text), { sign: s })));

  // ---- the TV, and what has changed
  const set = tv(man, { small: true, name: "What he paints now" }), before = make("canvas", { width: man.size, height: man.size }), change = make("canvas", { width: man.size, height: man.size }), much = make("small", {}, "What has changed"), title = make("small", {});
  const news = make("p.label", { "aria-live": "polite" });

  // ---- the toolbox
  let first = "small", sizes = null, here = false, there = false;
  const gone = (v = out.value) => (first === "small" ? Math.round((v / 100) * map.n) : BIGGEST[v]);
  const TOOLS = ["Turn one", "Take some out", "Shake them all"], tool = switches({ words: TOOLS, on: [TOOLS[0]], one: true, label: "Tools", onchange: ([t]) => pick(t) });
  const back = button("Put everything back", () => undo(), { image: "back", quiet: true });
  // a screw as large as your hand
  let turned = 0, base = 0, hand = null, spinning = null;
  const knob = dial({ label: "The screw in your hand", endless: true, smooth: true, say: () => (hand ? `stands at ${neat(stands())}` : "no screw"), oninput: (by) => twist(by) });
  knob.classList.add("bolt");
  const name = make("p.screw-name", {}), job = make("p.label", {}), value = make("output", {});
  const any = button("Another one", () => take(Math.floor(Math.random() * map.n)), { image: "dice" }), one_turn = button("One turn further", () => spin(360)), mighty = button("The biggest one", () => take(map.biggest[0]));
  const forOne = make("div.handling.turner", {}, knob, make("div", {}, name, job), make("div.row", {}, one_turn, any, mighty));
  const kinds = { "the smallest ones": "small", "the biggest ones": "big" }, kind = switches({ words: Object.keys(kinds), on: ["the smallest ones"], one: true, label: "Which ones?", onchange: ([k]) => ((first = kinds[k]), (out.value = 0), aim(), changed()) });
  const out = slider({ label: "How many?", min: 0, max: 60, step: 1, value: 0, say: (v) => (gone(v) ? `${big(gone(v))} are out` : "none"), oninput: () => changed() });
  const forOut = make("div.handling", { hidden: true }, kind, out);
  const shake = slider({ label: "How hard?", min: 0, max: 60, step: 1, value: 0, say: (v) => (v ? `each one by about ${v} % of its usual size` : "not at all"), oninput: () => changed() });
  const forShake = make("div.handling", { hidden: true }, shake);
  const tools = { [TOOLS[0]]: forOne, [TOOLS[1]]: forOut, [TOOLS[2]]: forShake };
  node.append(make("figure.wide.screws", {},
    make("div.screws-map", {}, make("div.map-head", {}, count, make("div.map-tools", {}, all, further, closer)), view),
    make("div.screws-tv", {}, make("p.head", {}, make("span", {}, "What he paints now"), title), set.el, make("div.apart", {}, make("div", {}, before, make("small", {}, "Before")), make("div", {}, change, much)), news),
    make("div.toolbox", {}, make("div.row", {}, tool, back), forOne, forOut, forShake)));

  // ---- what is changed right now?
  const stands = () => base + reach(turned / 360);
  const wish = () => {
    const w = {};
    if (gone()) (w.out = gone()), (w.first = first);
    if (shake.value) w.shake = shake.value / 100;
    if (hand && turned) w.one = [[hand.piece, hand.which, stands()]];
    return w;
  };
  function aim() {
    out.input.max = first === "small" ? 60 : BIGGEST.length - 1;
    out.refresh();
  }
  function pick(t) {
    tool.value = [t];
    undo(); // every tool is an experiment of its own
    for (const [k, el] of Object.entries(tools)) el.hidden = k !== t;
    if (t === TOOLS[0] && there && !hand) take(Math.floor(Math.random() * map.n));
    else if (t !== TOOLS[0]) whole();
  }
  function undo() {
    out.value = shake.value = 0;
    turned = 0;
    knob.style.setProperty("--slot", angle() + "rad");
    changed();
  }

  // ---- a screw in your hand
  const angle = () => (hand ? (base / hand.usual) * 1.1 : 0) + (turned * Math.PI) / 180;
  async function take(n, fly = true) {
    const w = map.where(n), p = map.pieces[w.piece];
    base = 0;
    turned = 0;
    hand = { ...w, n, usual: p.usual };
    if (tool.value[0] !== TOOLS[0]) tool.value = [TOOLS[0]], pick(TOOLS[0]);
    if (fly) map.fly({ x: w.x + 0.5, y: w.y + 0.5, s: map.closest }, calm() ? 0 : undefined);
    const me = hand;
    base = await he.screw(w.piece, w.which);
    if (me !== hand) return;
    name.textContent = `Screw number ${big(n + 1)}`;
    job.replaceChildren(make("b", {}, where(p) + ". "), does(p, w.which));
    twist(0);
    changed();
  }
  function twist(by) {
    if (!hand) return;
    turned = Math.max(-1620, Math.min(1620, turned + by));
    if (Math.abs(turned) < 1e-6) turned = 0;
    knob.style.setProperty("--slot", angle() + "rad");
    knob.setAttribute("aria-valuetext", `stands at ${neat(stands())}`);
    if (by) changed();
    draw();
  }
  function spin(by) {
    if (calm()) return twist(by);
    if (spinning) cancelAnimationFrame(spinning.id), twist(spinning.left);
    const start = performance.now(), me = (spinning = { left: by });
    const go = (t) => {
      const u = Math.min(1, Math.max(0, t - start) / 700), to = by * (1 - u * u * (3 - 2 * u)), step = me.left - to;
      me.left = to;
      twist(step);
      if (u < 1) me.id = requestAnimationFrame(go);
      else spinning = null;
    };
    me.id = requestAnimationFrame(go);
  }

  // ---- what does it do? Every one of them multiplies something and adds it somewhere, only what and where is different
  function where({ owner, no }) {
    const step = (floor) => `${plan.rooms.find((r) => r.floor === floor).spots}`, r = plan.rooms[no];
    if (owner === "room") return `Step ${r.spots} by ${r.spots}, ${r.floor === Math.max(...plan.rooms.map((q) => q.floor)) ? "at the bottom" : r.side === "down" ? "on the way down" : "on the way up"}`;
    if (owner === "bridge") return `Step ${step(plan.bridges[no].floor)} by ${step(plan.bridges[no].floor)}, where he reads his note again`;
    return { hear: "In his ears", first: "At the door, where the dusty picture comes in", last: "At the exit, where his answer comes out", smaller: `On the stairs down from ${step(no)} to ${step(no + 1) }`, bigger: `On the stairs up from ${step(no + 1)} to ${step(no)}` }[owner];
  }
  function does(p, i) {
    const to = p.three ? Math.floor(i / 9 / p.many) : Math.floor(i / p.many), from = p.three ? Math.floor(i / 9) % p.many : i % p.many, side = p.three ? PLACE[Math.floor((i % 9) / 3)][i % 3] : "";
    const a = `number ${from + 1}`, b = `number ${to + 1}`, words = man.words;
    if (p.name.includes("norm") || p.name === "0.weight" && p.owner === "last" || p.name === "0.bias" && p.owner === "last") return p.name.endsWith("weight") ? `It makes number ${i + 1} stronger or weaker, everywhere in the picture at once.` : `It’s added to number ${i + 1}, everywhere in the picture at once.`;
    if (p.name.endsWith("bias")) return `It doesn’t multiply anything. It’s always added to number ${i + 1}, everywhere in the picture.`;
    if (p.owner === "hear" && p.name === "0.weight") {
      if (from >= 64 && from < 64 + words.length) return `It belongs to the word “${words[from - 64]}”. When somebody says it, this much is added to ${b}.`;
      return from < 64 ? `It multiplies something about how much dust there is, and adds it to ${b}.` : `It belongs to a secret switch that only his school uses: “this picture was bent”.`;
    }
    if (p.owner === "hear") return `It multiplies ${a} of what he has heard, and adds it to ${b}.`;
    if (p.name.endsWith("listen.weight")) return `It multiplies ${a} of what he has heard about the words and the dust. That makes some things in here stronger and others weaker.`;
    if (p.name.endsWith("ask.weight")) {
      const third = Math.floor((to / p.out) * 3);
      return `It belongs to one of his pairs of eyes. It takes ${a} of a spot, multiplies it, and puts it into ${["the question that this spot asks all the others", "the sign by which the others recognise whether this spot can help them", "what this spot tells the others"][third]}.`;
    }
    if (p.name.endsWith("attention.out.weight")) return `It multiplies ${a} of what his eyes have found, and adds it to ${b}.`;
    return `It takes ${a} from the spot ${side ? side + " of this one" : "itself"}, multiplies it, and adds it to ${b}.`.replace("above of", "above").replace("below of", "below");
  }

  // ---- drawing
  let over = null; // the board under the mouse
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || e.buttons) return;
    const box = canvas.getBoundingClientRect(), b = there && map.view.s < map.farthest * 1.7 ? map.board(e.clientX - box.left, e.clientY - box.top) : null;
    if (b !== over) (over = b), draw();
  });
  canvas.addEventListener("pointerleave", () => ((over = null), draw()));
  const draw = onFrame((passed) => {
    if (!map.wide) return;
    const moving = map.move(passed);
    map.tools.small = sizes && gone() && first === "small" ? decode[border(sizes, gone())] : 0;
    map.tools.out = first === "big" ? gone() : 0;
    map.tools.shake = shake.value / 100;
    map.mine = hand && { n: hand.n, now: stands(), turned: angle() };
    map.draw();
    const { s, x, y } = map.view, far = s < map.farthest * 1.7;
    if (!far) over = null;
    view.classList.toggle("far", far);
    all.style.visibility = further.style.visibility = far ? "hidden" : "";
    if (there) {
      if (over) count.replaceChildren(make("b", {}, big(over.all.reduce((a, p) => a + p.n, 0))), ` screws. ${where(over)}.`);
      else if (far) count.replaceChildren(make("b", {}, big(map.n)), " screws. That’s all of him.");
      else {
        const half = [map.wide / s / 2, map.high / s / 2], part = map.pieces.reduce((sum, p) => sum + Math.max(0, Math.min(p.x + p.w, x + half[0]) - Math.max(p.x, x - half[0])) * Math.max(0, Math.min(p.y + p.h, y + half[1]) - Math.max(p.y, y - half[1])), 0), rough = part < 1000 ? 10 : part < 1e5 ? 100 : 10000;
        count.replaceChildren(make("b", {}, big(Math.max(1, Math.round(part / rough) * rough))), " screws");
      }
    }
    for (const el of signs.children) {
      const [px, py] = map.spot(el.sign.x, el.sign.y);
      el.style.transform = `translate(${px}px, ${py}px)`;
    }
    const spots = [...(hand ? [{ ...hand, me: true }] : []), ...(map.tools.out && map.tools.out <= 30 ? [...map.biggest.subarray(0, map.tools.out)].map((n) => map.where(n)) : [])];
    while (pins.children.length > spots.length) pins.lastChild.remove();
    while (pins.children.length < spots.length) pins.append(make("i"));
    spots.forEach((w, i) => {
      const [px, py] = map.spot(w.x + 0.5, w.y + 0.5), size = Math.max(w.me ? 15 : 11, s * 1.02), el = pins.children[i];
      el.className = w.me ? "me" : "";
      el.style.width = el.style.height = size + "px";
      el.style.transform = `translate(${px - size / 2}px, ${py - size / 2}px)`;
    });
    if (moving) draw();
  });
  const whole = () => (map.fly({ x: map.across / 2, y: map.down / 2, s: 0 }, 1.6), draw());
  const zoomBy = hands(map, { view, draw, hint, tap: (px, py) => {
    if (!there) return;
    const n = map.screw(px, py, 14);
    if (n === null) return;
    // from far away you can't hit a single one, so come closer first
    if (map.view.s < 9) {
      const w = map.where(n);
      return map.fly({ x: w.x, y: w.y, s: Math.min(map.closest, map.view.s < 1 ? 14 : 40) }), draw();
    }
    take(n, false);
  } });

  // ---- he paints her again, with his screws as they are now. First roughly, then properly
  const quiet = layers(man), kept = new Map();
  let run = 0, words = [], dust = 0, loud = 2, last = null;
  const paint = (lane, steps, tools, done) => he.paint({ lane, urgent: 4, runs: [{ dust: he.dust(dust), words, loud }], steps: he.steps(steps), show: "last", tools, key: tools ? null : ["one", dust, words, loud, steps].join("|"), onEnd: ([t]) => done(t.last) });
  const asBefore = (steps) => {
    const key = [dust, words, loud, steps].join("|");
    if (!kept.has(key)) kept.set(key, new Promise((ok) => paint("screws before " + steps, steps, null, ok)));
    if (kept.size > 12) kept.delete(kept.keys().next().value);
    return kept.get(key);
  };
  function changed() {
    draw();
    const me = ++run, w = wish(), some = Object.keys(w).length > 0;
    back.style.visibility = some ? "" : "hidden";
    if (!here || !there) return;
    const go = async (steps, next) => {
      const old = await asBefore(steps);
      if (me !== run) return;
      const show = (now) => me === run && (compare(old, now, w), next?.());
      some ? paint("screws", steps, w, show) : show(old);
    };
    go(he.rough, () => he.fine > he.rough && go(he.fine));
  }
  function compare(old, now, w) {
    last = [old, now];
    for (let i = 0; i < man.dots; i++) quiet.picture[i] = now[i] / 127.5 - 1;
    set.draw(quiet.picture);
    tile(before, old, man);
    // the difference is often so small that you'd see nothing, so we make it stronger
    let sum = 0;
    const steps = new Uint32Array(256), apart = new Float32Array(man.dots);
    for (let i = 0; i < man.dots; i++) {
      const d = now[i] - old[i];
      (apart[i] = d), (sum += Math.abs(d)), steps[Math.abs(d)]++;
    }
    let top = 255;
    for (let many = 0; top > 1 && (many += steps[top]) < man.dots * 0.01; ) top--;
    const times = Math.max(1, Math.min(60, Math.round(100 / top)));
    for (let i = 0; i < man.dots; i++) apart[i] *= times / 127.5;
    tile(change, apart, man);
    const far = sum / man.dots;
    much.textContent = !Object.keys(w).length ? "What has changed: nothing" : times > 1 ? `What has changed, ${times} times stronger` : "What has changed";
    title.textContent = `dust ${dust}`;
    tellNews(w, far, still(old, now));
  }
  // Is she still there? We shrink both pictures and ask: is it bright in the same places? 1 = everywhere, 0 = no better than by chance
  function still(old, now) {
    const [a, b] = [old, now].map((p) => {
      const s = shrink(p, man), g = Array.from({ length: 64 }, (_, i) => s[i * 3] + s[i * 3 + 1] + s[i * 3 + 2]), mean = g.reduce((x, y) => x + y) / 64;
      return g.map((v) => v - mean);
    }), dot = (p, q) => p.reduce((s, v, i) => s + v * q[i], 0);
    return dot(a, b) / (Math.sqrt(dot(a, a) * dot(b, b)) || 1);
  }
  function tellNews(w, far, same) {
    const she = same > 0.86 ? "she’s still there" : same > 0.6 ? "somebody’s still there" : "there’s nobody left", say = (bold, text) => news.replaceChildren(make("b", {}, bold + " "), text), She = she[0].toUpperCase() + she.slice(1);
    node.dataset.same = same.toFixed(3);
    node.dataset.far = far.toFixed(2);
    if (!Object.keys(w).length) return say("Every screw is in its place.", "Yellow ones say “more of this”, blue ones “less of this”, and the dark ones say next to nothing.");
    if (w.one && !w.out && !w.shake) {
      const turns = Math.abs(turned / 360), t = turns < 0.95 ? "" : ` You’ve turned it right round ${["", "once", "twice", "three times", "four times", "five times"][Math.round(turns)] || "again and again"}.`, stood = `It stood at ${neat(base)}, now it’s at ${neat(stands())}.${t}`;
      if (far < 1) return say("Nothing.", `${stood} The other ${big(map.n - 1)} hold her up. Go on, turn it further.`);
      if (far < 6) return say("Look closely.", `${stood} Something moves, and ${she}.`);
      return say("Oh dear.", `${stood} That’s one single screw, and ${she === "she’s still there" ? "you can see it" : she}.`);
    }
    if (w.out && !w.shake && first === "small") return far < 7 && same > 0.86 ? say(`${big(w.out)} screws are gone, and hardly anything has happened.`, `Those were the ones that said next to nothing. ${w.out > 5e6 ? "" : "Take out more of them."}`) : say(`${She}.`, `${big(w.out)} of ${big(map.n)} screws are out. ${she === "she’s still there" ? "But now you can see it." : she === "there’s nobody left" ? "The small ones say very little, but there are very many of them." : "He does his best."}`);
    if (w.out && !w.shake) return say(`${She}.`, w.out === 1 ? "One single screw is out, the biggest of all of them. Now you know where not to touch him." : `Only ${big(w.out)} of ${big(map.n)} screws are out. But it was the ${big(w.out)} biggest.`);
    if (w.shake && !w.out) return say(`${She}.`, `Every single screw stands a bit wrong now, and nobody has told him.`);
    say(`${She}.`, "You’ve really made a mess of him.");
  }

  // ---- start
  const read = () => ((dust = state.channel), (words = state.words), (loud = state.volume));
  onState(() => {
    read();
    if (here && there) changed();
  });
  read();
  for (const el of document.querySelectorAll("[data-value=screws]")) el.textContent = big(map.n);
  back.style.visibility = "hidden";
  new ResizeObserver(() => {
    const start = !map.wide;
    map.fit();
    if (!map.wide) return;
    if (start) Object.assign(map.view, { x: map.across / 2, y: map.down / 2, s: 0 });
    map.keepIn();
    draw();
  }).observe(view);
  async function load() {
    try {
      const loose = await he.loosen(BIGGEST.at(-1));
      sizes = loose.count;
      await map.fill(loose);
      const again = there;
      there = true;
      wait.remove();
      if (again) return draw();
      // the first time you stand right in front of one of them, and then you see how many there are
      const n = Math.floor(Math.random() * map.n), w = map.where(n);
      Object.assign(map.view, { x: w.x + 0.5, y: w.y + 0.5, s: map.closest });
      map.keepIn();
      draw();
      await take(n, false);
      if (!calm()) setTimeout(() => (map.flying || map.glide ? 0 : (map.fly({ x: map.across / 2, y: map.down / 2, s: 0 }, 5), draw())), 900);
      else whole();
    } catch (error) {
      wait.textContent = `His screws are stuck: ${error.message}`;
    }
  }
  map.onlost = load;
  let asked = false;
  seen(node, (yes) => {
    here = yes;
    if (!yes) return;
    if (!asked) (asked = true), he.ready.then(load, () => (wait.textContent = "He can’t work in this browser, so he can’t be taken apart either."));
    else if (there) changed();
    draw();
  }, { margin: "10%" });
}
