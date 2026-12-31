// What do we know about the AI that made the girl in the museum? Everything that is public lies here under dust: rub it off.
// And what nobody outside the company knows stays dust, however long you rub.

import { make, button, calm, list } from "../ui.js";
import { link } from "../code.js";
import { state, onState } from "../state.js";

const HANDBOOK = "https://docs.midjourney.com/docs/parameter-list";
const SOURCES = {
  handbook: ["Midjourney’s handbook", HANDBOOK],
  developer: ["One of its developers, June 2022, quoted in a court paper", "https://storage.courtlistener.com/recap/gov.uscourts.cand.407208/gov.uscourts.cand.407208.431.0.pdf"],
  founder: ["Its founder, August 2022", "https://www.theregister.com/2022/08/01/david_holz_midjourney"],
  court: ["The company to a court, August 2025", "https://eu-assets.contentstack.com/v3/assets/blt23eb5bbc4124baa6/blt4bf0fc6dc8aacf76/689603429e5495253d0bc9cf/031145572801.pdf"],
  artist: ["The artist on Instagram, quoted by Gizmodo", "https://gizmodo.com/ai-art-midjourney-ai-mauritshuis-museum-1850223802"],
};
const DOT = 4; // one speck of dust is as big as four dots on your screen

// One answer under dust. "secret": there is nothing under it.
function dusty(question, inside, secret, asked) {
  const canvas = make("canvas", { "aria-hidden": "true" }), cover = make("button.cover", { type: "button", "aria-label": `Rub the dust off. ${question}` }, canvas);
  const plate = make("p.still", { hidden: true }, make("b", {}, "Still dust. "), secret || "");
  const answer = make("div.answer", {}, inside), el = make("div.fact.other" + (secret ? ".secret" : ""), {}, answer, cover, plate);
  answer.inert = true;
  const g = canvas.getContext("2d");
  let W = 0, H = 0, dots, gone = 0, rubbed = 0, open = false, last = null, job = 0;

  const roll = (i) => {
    // the same kind of dust as on his TV: three numbers from a dice, one for each colour
    for (let k = 0; k < 3; k++) dots.data[i * 4 + k] = 104 + 62 * Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.283 * Math.random());
    dots.data[i * 4 + 3] = 255;
  };
  const fit = () => {
    const box = el.getBoundingClientRect(), w = Math.ceil(box.width / DOT), h = Math.ceil(box.height / DOT);
    if (open || !w || (w === W && h === H)) return;
    W = canvas.width = w;
    H = canvas.height = h;
    dots = g.createImageData(W, H);
    gone = 0;
    for (let i = 0; i < W * H; i++) roll(i);
    g.putImageData(dots, 0, 0);
  };
  new ResizeObserver(fit).observe(el);

  // rub at one place. Dust goes away speck by speck, more of it in the middle of your finger
  const rub = (x, y, wide) => {
    if (!dots) return;
    const X = x / DOT, Y = y / DOT, R = wide / DOT;
    for (let j = Math.max(0, Math.floor(Y - R)); j < Math.min(H, Y + R); j++) for (let i = Math.max(0, Math.floor(X - R)); i < Math.min(W, X + R); i++) {
      const far = Math.hypot(i - X, j - Y) / R, at = j * W + i;
      if (far > 1 || !dots.data[at * 4 + 3] || Math.random() < far * far * 0.8) continue;
      if (secret) roll(at);
      else (dots.data[at * 4 + 3] = 0), gone++;
    }
    g.putImageData(dots, 0, 0);
  };
  const finish = () => {
    if (open) return;
    open = true;
    cancelAnimationFrame(job);
    if (secret) plate.hidden = false;
    else cover.remove(), (answer.inert = false);
    el.classList.add("open");
    asked();
  };
  // a click, a tap or the Enter key: it rubs by itself, from here to the edges
  const all = (x, y) => {
    if (open || !dots) return finish();
    if (calm()) return finish();
    const box = el.getBoundingClientRect(), most = Math.hypot(box.width, box.height), t0 = performance.now();
    const go = (t) => {
      const part = Math.min(1, (t - t0) / 550);
      rub(x, y, Math.max(8, most * part));
      if (part < 1) job = requestAnimationFrame(go);
      else finish();
    };
    cancelAnimationFrame(job);
    job = requestAnimationFrame(go);
  };
  const place = (e) => {
    const box = el.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  cover.addEventListener("pointermove", (e) => {
    if (open && !secret) return;
    const [x, y] = place(e), from = last ?? [x, y], far = Math.hypot(x - from[0], y - from[1]);
    for (let s = 0; s <= far; s += 9) rub(from[0] + ((x - from[0]) * s) / (far || 1), from[1] + ((y - from[1]) * s) / (far || 1), 24);
    last = [x, y];
    rubbed += far;
    if (!open && (secret ? rubbed > 700 : gone > W * H * 0.55)) all(x, y);
  });
  for (const over of ["pointerleave", "pointerup", "pointercancel"]) cover.addEventListener(over, () => (last = null));
  cover.addEventListener("click", (e) => {
    const box = el.getBoundingClientRect();
    e.detail ? all(...place(e)) : all(box.width / 2, box.height / 2); // the Enter key has no place
  });
  return { el, open: (wait) => setTimeout(() => all(30, el.offsetHeight / 2), calm() ? 0 : wait), get done() { return open; } };
}

export async function hang(node, he, man) {
  const said = (text, who) => [make("p", {}, text), make("p.from", {}, make("a", { href: SOURCES[who][1] }, SOURCES[who][0]))];
  const words = () => {
    const { words: w, channel } = state;
    return `${w.length ? `“${list(w)}”` : "None at all"}, and dust number ${channel === "bet" ? "one" : channel.toLocaleString("en")}. That’s the one on the TV at the top right now.`;
  };
  const mine = make("p", {}, words());
  onState(() => (mine.textContent = words()));

  const rows = [
    ["What does he start with?", make("p", {}, `Dust: ${man.dots.toLocaleString("en")} numbers, each one from a dice.`), said("“a field of visual noise, like television static, as a starting point”", "handbook")],
    ["And then?", make("p", {}, `He wipes ${man.wipes} times. In a scientist’s words: `, make("em", {}, "diffusion"), "."), said("“we use clip guided diffusion”", "developer")],
    ["How is his head built?", [make("p", {}, "A staircase, down and up again. You’ve been in there."), make("p.from", {}, link("model.py", "class Painter"))], null, "How the head is built is the company’s secret."],
    ["How big is it?", make("p", {}, `${man.numbers ? man.numbers.toLocaleString("en") : "Millions of"} numbers. All of them are on your computer right now.`), said("“we have these big AI models with billions of parameters”", "founder")],
    ["What did he learn from?", make("p", {}, `${man.portraits ? man.portraits.toLocaleString("en") + " old" : "Old"} portraits that belong to everybody. We have a list of every single one.`), said("“billions of publicly available images, which are paired with text descriptions”", "court")],
    ["Which words made the picture?", mine, null, "He hasn’t told anybody in public, as far as we could find."],
    ["And afterwards?", make("p", {}, "Nothing. What he has wiped is what you see."), [...said("He used “MidJourney, and Photoshop”. What was done in Photoshop, he doesn’t say there.", "artist")]],
  ];
  const label = make("p.label", { "aria-live": "polite" }, make("b", {}, "On the left, our painter. "), "He has nothing to hide. On the right, the one who made the girl for the museum. Rub the dust off, or tap on it.");
  const cells = [], table = make("div.ledger", { role: "table", "aria-label": "Our painter, and the one who made the girl for the museum" });
  table.append(make("div.top", { role: "row" }, make("span", { role: "columnheader" }, ""), make("b", { role: "columnheader" }, "Our painter"), make("b", { role: "columnheader" }, "The one from the museum")));
  const known = rows.filter((r) => !r[3]).length;
  const asked = () => {
    if (!cells.every((c) => c.done)) return;
    everything.disabled = true;
    label.replaceChildren(make("b", {}, `${known} of ${rows.length}. `), "They’re from the same family: both start with dust, and both wipe. But how the big one is built, only the company knows. That’s why we built one ourselves.");
  };
  for (const [question, ours, theirs, secret] of rows) {
    const cell = dusty(question, theirs, secret, asked);
    cells.push(cell);
    cell.el.setAttribute("role", "cell");
    table.append(make("div.fact-row", { role: "row" }, make("h3.ask", { role: "rowheader" }, question), make("div.fact.ours", { role: "cell" }, make("div.answer", {}, ours)), cell.el));
  }
  const everything = button("Wipe everything", () => cells.forEach((c, i) => c.done || c.open(i * 130)), { image: "cloth" });
  node.append(make("figure.wide.museum", {}, table, make("div.row", {}, everything), label));
}
