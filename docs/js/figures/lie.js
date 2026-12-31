// He believes everything you say. How much dust is really on the picture, and how much do we tell him?

import { make, button, slider, onFrame, seen, list } from "../ui.js";
import { tv } from "../tv.js";
import { tile } from "../screen.js";
import { layers } from "../he.js";
import { examples } from "../examples.js";

export async function hang(node, he, man) {
  const N = man.wipes, quiet = layers(man), dust = he.dust(11), last = N - 1;
  let portrait = null, k = Math.round(N * 0.76), told = k, here = false, guess = null;
  const mine = tv(man, { small: true, name: "The dusty picture" }), his = tv(man, { small: true, name: "His answer" });
  const percent = (v) => `${Math.round((1 - man.ab[v]) * 100)} % dust`;
  // both sliders: on the left hardly any dust, on the right nothing but dust
  const real = slider({ label: "The truth", min: 0, max: last, step: 1, value: last - k, kind: "dusty.turned", say: (v) => percent(last - v), oninput: (v) => { const honest = told === k; k = last - v; if (honest) (told = k), (lie.value = v); look(); } });
  const lie = slider({ label: "What we tell him", min: 0, max: last, step: 1, value: last - told, kind: "dusty.turned.told", ends: ["hardly any dust", "nothing but dust"], say: (v) => percent(last - v), oninput: (v) => { told = last - v; if (Math.abs(told - k) === 1) (told = k), (lie.value = last - k); look(); } });
  const truth = make("span.truth", {}, "the truth");
  lie.querySelector(".rail").append(truth);
  const mark = () => (truth.style.setProperty("--mark", (last - k) / last), (truth.hidden = told === k));
  const honest = button("Tell him the truth", () => { told = k; lie.value = last - k; look(); });
  const label = make("p.label", { "aria-live": "polite" }), strip = make("div.strip", { role: "group", "aria-label": "Choose a portrait" });
  node.append(make("figure.wide.lies", {}, make("div.two", {}, make("div", {}, make("p.head", {}, "The dusty picture"), mine.el), make("div", {}, make("p.head", {}, "What he makes of it"), his.el)), label, real, lie, make("div.row", {}, honest), strip));

  const draw = onFrame(() => {
    if (!portrait) return;
    const a = Math.sqrt(man.ab[k]), b = Math.sqrt(1 - man.ab[k]);
    for (let i = 0; i < man.dots; i++) (quiet.picture[i] = a * portrait.picture[i]), (quiet.dust[i] = b * dust[i]);
    mine.draw(quiet.picture, quiet.dust);
    if (guess) his.draw(guess);
    honest.disabled = told === k;
    const by = told - k; // more than zero: we say there is less dust than there really is
    label.replaceChildren(
      make("b", {}, by === 0 ? "That’s the truth. " : by > 0 ? `“There’s only ${percent(told)} on it.” ` : `“There’s ${percent(told)} on it.” `),
      by === 0 ? "He cleans the picture as well as he can. Now move the lower slider and lie to him." : by > 0 ? "So he takes off only that much, and leaves the rest lying there. He sees it, but you said there was nothing." : by > -9 ? "So he scrubs harder than he has to. The small things go first, and he turns up the colours, because he thinks the dust has swallowed them." : "So he doesn’t trust anything he sees any more. He scrubs away what was really there, and turns up what little is left.");
  });
  let asked = 0;
  async function look() {
    mark();
    draw();
    if (!here || !portrait) return;
    const me = ++asked, answer = await he.look({ lane: "lie", urgent: 4, items: [{ x: he.dusty(portrait.picture, dust, k), k, told, words: portrait.words }] });
    if (!answer || me !== asked) return;
    [guess] = answer;
    draw();
  }
  seen(node, (yes) => ((here = yes), yes && look()));
  const all = (await examples(he, man)).slice(0, 8), buttons = all.map((p) => {
    const b = make("button", { type: "button", title: p.title || list(p.words), "aria-label": p.title || list(p.words), onclick: () => choose(p, b) }, tile(make("canvas"), p.picture, man));
    return b;
  });
  const choose = (p, b) => {
    portrait = p;
    for (const q of buttons) q.setAttribute("aria-pressed", String(q === b));
    look();
  };
  strip.append(...buttons);
  if (all.length) choose(all[0], buttons[0]);
}
