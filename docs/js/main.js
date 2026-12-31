// The page starts here: wake him up, then hang up the figures.

import { Painter } from "./he.js";
import { begin, state } from "./state.js";
import { make } from "./ui.js";
import { linkAll } from "./code.js";
import { follow } from "./tv.js";
import { ways, arrive } from "./ways.js";

const ask = new URLSearchParams(location.search);
const he = new Painter({ base: ask.get("model") || "model/", force: ask.get("force") });
window.he = he; // for the curious: open the console and play with him

const figures = { hero: "./figures/hero.js", fly: "./figures/fly.js", ruin: "./figures/ruin.js", test: "./figures/eyetest.js", lesson: "./figures/lesson.js", screws: "./figures/screws.js", pearl: "./figures/pearl.js", head: "./figures/head.js", eyes: "./figures/eyes.js", lie: "./figures/lie.js", years: "./figures/years.js", wall: "./figures/wall.js", brush: "./figures/brush.js", museum: "./figures/museum.js", home: "./figures/home.js", nail: "./figures/nail.js" };

(async () => {
  const man = await he.manifest;
  await special(man);
  begin(man);
  for (const node of document.querySelectorAll("[data-value]")) node.textContent = facts(man)[node.dataset.value] ?? node.textContent;
  dustRail(man);
  linkAll();
  await missing();
  ways();
  arrive();
  he.plan.then((plan) => {
    // the words that he hears later: from which wipe on?
    for (const n of document.querySelectorAll("[data-late]")) {
      const late = plan?.late?.[n.dataset.late];
      if (!late) n.remove();
      else n.querySelector("[data-value=deaf]").textContent = man.t.findIndex((t) => t <= late);
    }
  });
  if (man.standin) littleBrother();
  follow(he);
  learned();
  he.start();
  for (const node of document.querySelectorAll("[data-figure]")) {
    const from = figures[node.dataset.figure];
    if (!from) continue;
    try {
      const { hang } = await import(from);
      Promise.resolve(hang(node, he, man)).then(() => (node.dataset.up = "yes"), (error) => fell(node, error));
    } catch (error) {
      fell(node, error);
    }
  }
  document.documentElement.dataset.ready = "yes";
  await he.ready.catch(() => {});
  const here = document.querySelector("[data-here]");
  if (here) here.textContent = he.how === "webgpu" ? `Here he works on your graphics card, and he needs ${Math.round(he.pace)} milliseconds for a wipe.` : he.how ? "Here he works on your processor." : "Here he can’t work at all, I’m sorry.";
})();

// As long as the girl painter is still at school, our first and smaller AI stands in for him.
function littleBrother() {
  document.querySelector(".hero").prepend(make("p.brother", {}, "The girl painter is still at school. Until he’s back, his little brother paints cats."));
}

// How long he was at school, and how much electricity that took: his diary knows it.
async function learned() {
  const place = document.querySelector("[data-learned]"), last = await fetch("years/years.json", { cache: "no-store" }).then((a) => (a.ok ? a.json() : null), () => null).then((y) => y?.shots.at(-1));
  if (!place || !last?.kwh) return;
  const hours = last.seconds / 3600;
  place.querySelector("[data-value=learned]").textContent = hours < 0.95 ? `${Math.round(hours * 60)} minutes` : hours < 1.05 ? "one hour" : `${hours < 10 ? Math.round(hours * 10) / 10 : Math.round(hours)} hours`;
  place.querySelector("[data-value=kwh]").textContent = last.kwh.toFixed(last.kwh < 1 ? 2 : 1);
  place.hidden = false;
}

// Some parts need files that come later (his school years, the school). Without them, the part stays away.
async function missing() {
  const needs = [...document.querySelectorAll("[data-needs]")], there = new Map();
  for (const file of new Set(needs.map((n) => n.dataset.needs))) there.set(file, fetch(file, { method: "HEAD", cache: "no-store" }).then((a) => a.ok, () => false));
  for (const n of needs) if (!(await there.get(n.dataset.needs))) n.remove();
}

function fell(node, error) {
  console.error(node.dataset.figure, error);
  node.append(make("p.small", {}, "This figure fell off the wall: " + error.message));
}

// The dust of the bet has no number, it is a file. (If it has one, we don't need the file.)
async function special(man) {
  const bet = man.dust?.bet;
  if (!bet || bet.number !== undefined) return;
  const numbers = new Float32Array(await (await fetch(new URL(he.base + bet.file, location.href))).arrayBuffer());
  he.kept.set("dust bet", numbers);
  const kept = he.dust.bind(he);
  he.dust = (n) => (n === "bet" ? numbers : kept(n));
}

const facts = (man) => ({
  dots: man.dots.toLocaleString("en"),
  spots: (man.size ** 2).toLocaleString("en"),
  size: man.size,
  words: man.words.length,
  wipes: man.wipes,
  screws: man.numbers?.toLocaleString("en"),
  unet: man.numbers && Math.round(860e6 / man.numbers),
});

// The rail of the wiping slider shows what it does: dust on the left, a clean surface on the right.
function dustRail(man) {
  const c = make("canvas", { width: 120, height: 4 }), g = c.getContext("2d");
  for (let x = 0; x < c.width; x++) for (let y = 0; y < c.height; y++) {
    const dust = 1 - x / c.width, v = () => Math.round(150 + (Math.random() - 0.5) * 330 * dust ** 0.8);
    const grey = v(), rgb = man.channels === 1 ? [grey, grey, grey] : [v(), v(), v()], mix = Math.min(1, dust * 1.6);
    g.fillStyle = `rgb(${rgb.map((q, i) => Math.round(q * mix + [237, 192, 67][i] * (1 - mix)))})`;
    g.fillRect(x, y, 1, 1);
  }
  document.documentElement.style.setProperty("--dust-rail", `url(${c.toDataURL()})`);
}
