// An eye test: you against him. There is a portrait under the dust, and the dust gets thinner. Who knows first which one it is?
// He can do that better than anything else, because it's the only thing he has ever learned. And in the last round there is
// nobody under the dust at all. That is how he paints.

import { make, button, onFrame, seen, calm } from "../ui.js";
import { tv } from "../tv.js";
import { tile } from "../screen.js";
import { layers } from "../he.js";
import { examples } from "../examples.js";
import { shrink, apart } from "../likeness.js";
import { setState } from "../state.js";

const ROUNDS = 5, START = -6.9, END = -0.4, PACE = 0.5; // how much picture is in the dust: from 1 part in 1,000 to 4 in 10
const SURE = 0.7; // he presses the button when one of the four is clearly more like his guess than the second best, twice in a row
const share = (l) => 1 / (1 + Math.exp(-l)); // how much of it is picture
const spot = (l) => Math.max(0, Math.min(1, (l - END) / (START - END)));
const log = (ab) => Math.log(ab / (1 - ab));
const dusty = (l) => {
  const d = (1 - share(l)) * 100;
  return `${d > 98 ? d.toFixed(1) : Math.round(d)} %`;
};
const pick = (list, n = 1) => {
  const from = [...list], out = [];
  while (out.length < n && from.length) out.push(...from.splice(Math.floor(Math.random() * from.length), 1));
  return out;
};

export async function hang(node, he, man) {
  const set = tv(man, { small: true, name: "A portrait under the dust" }), quiet = layers(man);
  const title = make("span", {}, "An eye test"), amount = make("small", {});
  const four = [0, 1, 2, 3].map((i) => make("button", { type: "button", disabled: true, onclick: () => choose(i) }, make("canvas", { width: man.size, height: man.size }), make("b", { "aria-hidden": "true" }, String(i + 1))));
  const label = make("p.label", { "aria-live": "polite" }), go = button("Start", () => next(), { strong: true }), take = button("Put this dust on the TV", () => {
    setState({ channel: trick.number, words: trick.words, volume: 2, older: 0 }, "test");
    scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" });
  }, { image: "dust" });
  take.hidden = true;
  const his = make("canvas", { width: man.size, height: man.size }), saw = make("div.saw", { hidden: true }, his, make("small", {}));
  // the race: from right to left there is less and less dust
  const lanes = ["You", "He"].map((name) => ({ name, el: make("div.lane"), sum: make("small", {}) })), now = make("i.now", { "aria-hidden": "true" });
  const track = make("div.race", { role: "img", "aria-label": "How much dust there was when you knew it, and when he knew it" },
    ...lanes.flatMap(({ name, el, sum }) => [make("span.lane-name", {}, name), el, sum]), now,
    make("div.race-ends", {}, ...[0.75, 0.9, 0.95, 0.99, 0.999].map((d) => make("span", { style: { left: spot(log(1 - d)) * 100 + "%" } }, `${d * 100} %`))));
  lanes[0].el.append(now);
  node.append(make("figure.wide.test", {},
    make("div.test-screen", {}, make("p.head", {}, title, amount), set.el),
    make("div.test-side", {}, make("p.head", {}, make("span", {}, "Who is under the dust?"), make("small", {}, "or press 1 to 4")), make("div.four", { role: "group", "aria-label": "Four portraits. One of them is under the dust" }, ...four), make("div.test-news", {}, label, saw), make("div.row", {}, go, take),
      make("div.test-race", {}, make("p.head", {}, make("span", {}, "How much dust can you see through?"), make("small", {}, "further right is better")), track))));

  let pool = null, round = 0, live = null, trick = null, here = false, scores = [], used = new Set(), fading = 0;

  // ---- one round: which portrait, which others, which dust
  const small = new Map(), like = (p) => small.get(p) ?? small.set(p, shrink(p.picture, man)).get(p);
  function deal() {
    const free = pool.filter((p) => !used.has(p)), [answer] = pick(free), others = pool.filter((p) => p !== answer);
    used.add(answer);
    // it gets harder: first any other portraits, later those that look like the right one
    const near = [...others].sort((a, b) => apart(like(a), like(answer)) - apart(like(b), like(answer)));
    const wrong = round <= 2 ? pick(others, 3) : pick(near.slice(0, round === 5 ? 4 : 9), 3);
    return { answer, options: pick([answer, ...wrong], 4), dust: he.dust(20000 + Math.floor(Math.random() * 1e6)) };
  }
  // the last round. Nobody is under this dust. He has already wiped it, and next to it hang the four that look most like whoever he saw
  async function prepare() {
    const words = man.words.slice(0, 1), number = 1 + Math.floor(Math.random() * 9999), me = (trick = { number, words });
    me.ready = new Promise((done) => {
      [me.take] = he.paint({ lane: "test", urgent: 3, runs: [{ dust: he.dust(number), words, loud: 2 }], steps: he.steps(), onEnd: ([t]) => done((me.picture = t.picture)) });
    });
  }

  // ---- he looks, too: a little less dust every time, until he's sure
  async function think(r) {
    if (he.state !== "ready") return null;
    let last = null;
    for (let k = 1; k < man.wipes; k++) {
      const l = log(man.ab[k]);
      if (l < START - 0.3) continue;
      if (l > END || (r !== live && !r.picked)) break; // nobody needs it any more
      const [guess] = (await he.look({ lane: "test look " + r.number, urgent: 5, items: [{ x: he.dusty(r.answer.picture, r.dust, k), k, words: [] }] })) || [];
      if (!guess) return null;
      const far = r.options.map((p) => {
        let sum = 0;
        for (let i = 0; i < guess.length; i += 3) sum += (guess[i] - p.picture[i]) ** 2;
        return sum;
      }), [first, second] = [...far].sort((a, b) => a - b), who = far.indexOf(first), sure = second / first - 1 > SURE;
      if (sure && last === who) return { l, who, guess, right: r.options[who] === r.answer };
      last = sure ? who : null;
    }
    return null;
  }

  async function next() {
    if (!pool) return;
    if (round === 0 || round > ROUNDS) (round = 0), (scores = []), used.clear(), lanes.forEach((x) => (x.el.querySelectorAll(".mark").forEach((m) => m.remove()), (x.sum.textContent = "")));
    round++;
    saw.hidden = take.hidden = true;
    go.hidden = true;
    let r;
    if (round <= ROUNDS) {
      r = deal();
      if (round === 2 && he.can) prepare();
    } else {
      label.replaceChildren("One moment.");
      await trick.ready;
      r = { nobody: true, options: pick(pool.filter((p) => !used.has(p)).sort((a, b) => apart(like(a), shrink(trick.picture, man)) - apart(like(b), shrink(trick.picture, man))).slice(0, 4), 4) };
    }
    live = r;
    r.number = round;
    r.l = START;
    r.options.forEach((p, i) => (tile(four[i].firstChild, p.picture, man), (four[i].disabled = false), (four[i].className = ""), four[i].setAttribute("aria-label", `Portrait ${i + 1}: ${p.words.join(", ")}`)));
    title.textContent = `Round ${round} of ${ROUNDS + (he.can ? 1 : 0)}`;
    label.replaceChildren(round === 1 ? "One of the four is under there. Screw up your eyes, that helps. Tap it as soon as you know it." : round === ROUNDS + 1 ? "The last one." : "Who’s this?");
    if (!r.nobody) r.his = think(r).then((h) => {
      r.found = h;
      return h;
    });
    draw();
  }

  // ---- the dust gets thinner
  const draw = onFrame((gone) => {
    const r = live;
    if (!r) return;
    if (!r.picked && here) {
      r.l = Math.min(END, r.l + gone * PACE);
      if (r.found && r.l >= r.found.l && !r.rang) (r.rang = true), mark(1, r.found.l, r.found.right, true);
      if (r.l >= END) return choose(-1);
    }
    const u = r.picked ? Math.min(1, (r.shown = (r.shown || 0) + gone / (calm() ? 0.01 : 1.6))) : 0;
    if (r.nobody) {
      // his own wipes, only that they look like all the other rounds
      const ab = share(r.l), k = man.ab.findIndex((v) => v > ab) - 1, f = k + (log(ab) - log(Math.max(1e-9, man.ab[k]))) / (log(man.ab[k + 1]) - log(Math.max(1e-9, man.ab[k])));
      const at = Math.min(man.wipes, Math.max(0, f)), out = trick.take.show(at + (man.wipes - at) * u * u * (3 - 2 * u), quiet);
      set.draw(out.picture, out.dust);
    } else {
      const ab = share(r.l + (9 - r.l) * u * u), a = Math.sqrt(ab), b = u >= 1 ? 0 : Math.sqrt(1 - ab), { picture } = r.answer, { dust } = r;
      for (let i = 0; i < man.dots; i++) (quiet.picture[i] = a * picture[i]), (quiet.dust[i] = b * dust[i]);
      set.draw(quiet.picture, quiet.dust);
    }
    amount.textContent = r.picked ? "" : `${dusty(r.l)} dust`;
    now.style.left = spot(r.l) * 100 + "%";
    now.classList.toggle("there", !r.picked);
    if ((!r.picked && here) || (r.picked && u < 1)) draw();
  });
  function mark(lane, l, right, news) {
    lanes[lane].el.append(make("i.mark" + (right ? "" : ".wrong") + (news ? ".news" : ""), { style: { left: spot(l) * 100 + "%" } }));
  }

  // ---- your answer. -1 = you haven't said anything until the end
  async function choose(i) {
    const r = live;
    if (!r || r.picked) return;
    r.picked = true;
    four.forEach((b) => (b.disabled = true));
    draw();
    if (r.nobody) return nobody(i);
    const right = r.options[i] === r.answer, at = r.options.indexOf(r.answer);
    four[at].classList.add("right");
    if (i >= 0 && !right) four[i].classList.add("wrong");
    if (i >= 0) mark(0, r.l, right, true);
    const said = i < 0 ? ["Too late. ", "It was this one."] : right ? ["Yes! ", `You’ve seen it through ${dusty(r.l)} dust.`] : ["No, it’s this one. ", ""];
    label.replaceChildren(make("b", {}, said[0]), said[1]);
    go.hidden = false;
    go.lastChild.textContent = "Next";
    go.focus({ preventScroll: true });
    const h = await r.his;
    if (h && !r.rang) (r.rang = true), mark(1, h.l, h.right, true);
    scores.push({ l: r.l, right, answered: i >= 0, his: h });
    if (live !== r) return;
    if (h) {
      label.append(h.right ? ` He knew it at ${dusty(h.l)}.` : ` He was wrong this time, at ${dusty(h.l)}.`);
      tile(his, h.guess, man);
      saw.lastChild.textContent = "That’s all he saw.";
      saw.hidden = false;
    }
    sums();
    if (round === ROUNDS && !he.can) finish();
  }
  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
  const sums = () => {
    const mine = scores.filter((s) => s.right).map((s) => s.l), theirs = scores.filter((s) => s.his?.right).map((s) => s.his.l);
    lanes[0].sum.textContent = mine.length ? dusty(mean(mine)) : "";
    lanes[1].sum.textContent = theirs.length ? dusty(mean(theirs)) : "";
  };
  const result = () => {
    const mine = scores.filter((s) => s.right), theirs = scores.filter((s) => s.his?.right);
    return `You were right ${times(mine.length)}${mine.length ? `, through ${dusty(mean(mine.map((s) => s.l)))} dust` : ""}. ${theirs.length ? `He was right ${times(theirs.length)}, through ${dusty(mean(theirs.map((s) => s.his.l)))}.` : ""}`;
  };
  const times = (n) => ["not once", "once", "twice", "three times", "four times", "all five times"][n];
  function finish() {
    label.replaceChildren(make("b", {}, "That’s it. "), result());
    go.lastChild.textContent = "Once more";
    go.hidden = false;
    round = ROUNDS + 1;
  }
  // the trick
  function nobody(i) {
    if (i >= 0) four[i].classList.add("wrong");
    setTimeout(() => {
      label.replaceChildren(make("b", {}, i >= 0 ? "It’s nobody. " : "Well spotted, it’s none of them. "),
        `There was nobody under this dust. It was handful number ${trick.number.toLocaleString("en")}, and nothing else. He thought he saw somebody in it and wiped a little, looked again and wiped again. ${i >= 0 ? "And then you saw somebody, too. " : ""}That’s how he paints.`,
        make("span.result", {}, result()));
      go.lastChild.textContent = "Once more";
      go.hidden = take.hidden = false;
      title.textContent = "Somebody who doesn’t exist";
    }, calm() ? 0 : 1300);
  }

  node.tabIndex = -1;
  addEventListener("keydown", (e) => {
    if (!here || !live || live.picked || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input, textarea, dialog")) return;
    const i = "1234".indexOf(e.key);
    if (i >= 0 && e.key.length === 1) e.preventDefault(), choose(i);
  });
  seen(node, (yes) => {
    here = yes;
    if (yes) draw();
  }, { margin: "-15%" });
  label.replaceChildren("One portrait, four suggestions, and a lot of dust that gets thinner and thinner. Neither of you has met these people before. Six rounds.");
  const list = await examples(he, man);
  pool = list;
  // to begin with, four of them are already hanging there
  pick(list, 4).forEach((p, i) => tile(four[i].firstChild, p.picture, man));
}
