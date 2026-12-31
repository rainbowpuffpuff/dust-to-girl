// The end: a wall with one nail, and everything you have found in the dust today. Which one do you keep?

import { make, button, calm } from "../ui.js";
import { tile, Screen } from "../screen.js";
import { layers } from "../he.js";
import { onWall, title } from "../mywall.js";
import { setState } from "../state.js";

export async function hang(node, he, man) {
  const canvas = make("canvas", { width: man.size, height: man.size, role: "img" }), screen = new Screen(canvas, man);
  const frame = make("div.frame", { hidden: true }, make("div.cord", { "aria-hidden": "true", html: `<svg viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M13 40 50 1 87 40"/></svg>` }), make("div.gold", {}, make("div.mat", {}, canvas)));
  const plate = make("div.plate-text"), spot = make("div.niche", {}, make("div.nail", { "aria-hidden": "true" }), frame);
  const shelf = make("div.strip.shelf", { role: "group", "aria-label": "Everything you have found today" }), label = make("p.label", { "aria-live": "polite" });
  const { picture } = layers(man);
  let kept = null;
  new ResizeObserver(() => screen.fit()).observe(canvas);

  function keep(one) {
    kept = one;
    frame.hidden = !one;
    frame.classList.remove("falling");
    for (const b of shelf.children) b.setAttribute("aria-pressed", String(b.one === one));
    row.hidden = !one;
    if (!one) return plate.replaceChildren(make("p", {}, "This nail is free."));
    for (let i = 0; i < man.dots; i++) picture[i] = one.last[i] / 127.5 - 1;
    screen.fit();
    screen.draw(picture);
    if (!calm()) void frame.offsetWidth, frame.classList.add("falling");
    canvas.setAttribute("aria-label", `${title(one.words)}, out of dust number ${one.channel}`);
    const today = new Date();
    plate.replaceChildren(
      make("p.name", {}, title(one.words)),
      make("p", {}, `Dust on screen, ${today.getFullYear()}`),
      make("p", {}, `Handful number ${one.channel === "bet" ? "one" : one.channel.toLocaleString("en")}. Found by you on ${today.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}. Nobody ever sat for this portrait.`));
  }
  const row = make("div.row", { hidden: true },
    button("This is mine", () => {
      setState({ channel: kept.channel, words: kept.words, volume: kept.volume }, "nail");
      dispatchEvent(new CustomEvent("mine"));
    }, { image: "heart", strong: true }),
    button("Take it down", () => keep(null), { quiet: true }));
  onWall((pictures) => {
    shelf.replaceChildren(...pictures.map((one) => {
      const b = make("button", { type: "button", title: title(one.words), "aria-label": `${title(one.words)}, dust number ${one.channel}`, "aria-pressed": String(one === kept), onclick: () => keep(one) }, tile(make("canvas"), one.last, man));
      b.one = one;
      return b;
    }));
    const n = pictures.length;
    label.replaceChildren(make("b", {}, n === 0 ? "Nobody yet. " : n === 1 ? "One so far. " : `${n} so far. `), ...(n > 3 ? ["There’s only one nail. Which one would you keep?"] : ["Turn the channel at the top of the page, and more of them come. ", make("a", { href: "#top" }, "Back to the TV")]));
  });
  node.append(make("figure.wide.last-wall", {}, make("div.hanging", {}, spot, make("div.museum-label", {}, plate, row)), make("div", {}, label, shelf)));
  keep(null);
}
