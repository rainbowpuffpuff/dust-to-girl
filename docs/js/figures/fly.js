// A flight into the most famous pearl. You scroll, and the painting comes closer, until only two touches of paint are left.
// At the end you can take them away. The picture with them, minus the picture without them, is the pearl.

import { make, slider, onFrame, calm, seen } from "../ui.js";
import { Sheets } from "../sheets.js";

const PEARL = [0.6283, 0.5473], TALL = 0.0474; // where it is in the painting, and how tall
const smooth = (u) => ((u = Math.max(0, Math.min(1, u))), u * u * (3 - 2 * u));

export async function hang(node) {
  const base = new URL("vermeer/", location.href);
  const pieces = await (await fetch(new URL("pieces.json", base))).json();
  const ratio = (pieces.whole.size[0] / pieces.whole.size[1]); // how wide the painting is, compared with its height

  const canvas = make("canvas", { role: "img", "aria-label": "Girl with a Pearl Earring by Johannes Vermeer. The view flies closer and closer to the pearl, until you see that it is only two touches of white paint." });
  const sheets = new Sheets(canvas);
  const lines = [
    [0.17, 0.36, "Perhaps the most famous pearl in the world."],
    [0.42, 0.6, "Closer. Do you see a hook? There isn’t one."],
    [0.66, 0.83, "A thick touch of white. A thin one. That’s all the paint there is."],
  ].map(([from, to, text]) => ({ from, to, el: make("p.fly-line", {}, text) }));
  const card = make("p.label.fly-card", {}, make("b.title", {}, "Girl with a Pearl Earring"), "Johannes Vermeer, around 1665. Mauritshuis, The Hague. Oil on canvas, not quite 45 centimetres tall.");
  const zoom = slider({ label: "", say: null, min: 0, max: 1, step: 0.002, value: 0, ends: ["the whole painting", "the pearl"], oninput: (v) => scrollTo({ top: start() + v * way(), behavior: "instant" }) });
  zoom.input.setAttribute("aria-label", "Fly closer");

  // the little sum at the end
  let state = "with";
  const round = (kind, name) => {
    const c = make("canvas", { width: 260, height: 260 });
    const b = make("button.fly-round." + kind, { type: "button", "aria-pressed": "false", onclick: () => ((state = kind === "pearl" ? "sum" : kind), draw()) }, c, make("span", {}, name));
    return { c, b };
  };
  const A = round("with", "with the paint"), B = round("without", "without it"), P = round("pearl", "the pearl");
  const end = make("div.fly-end", {},
    make("p.fly-title", {}, "There’s no pearl in this picture."),
    make("div.fly-sum", { role: "group", "aria-label": "With the paint, without it, and the difference" }, A.b, make("span.sign", {}, "−"), B.b, make("span.sign", {}, "="), P.b),
    make("p.label", {}, "Tap the pictures. In the second one we painted over the two touches, everything else is Vermeer."));
  const stage = make("div.fly-stage", {}, canvas, card, ...lines.map((l) => l.el), end, make("div.fly-zoom", {}, zoom));
  node.append(stage);

  // ---- the pictures come when you are nearly there
  const load = async () => {
    const get = async (name) => {
      const img = new Image();
      img.src = new URL(name + ".webp", base).href;
      await img.decode();
      sheets.add(name, img);
      draw();
      return img;
    };
    await get("whole");
    const [, pearl, bare] = await Promise.all([get("near"), get("pearl"), get("bare")]);
    subtract(pearl, bare);
    draw();
  };
  // with - without, for real: number by number. Grey means "no difference"
  function subtract(pearl, bare) {
    const w = bare.width, h = bare.height, big = pieces.pearl, small = pieces.bare;
    const at = [(small.left - big.left) / big.width * pearl.width, (small.top - big.top) / big.height * pearl.height, small.width / big.width * pearl.width, small.height / big.height * pearl.height];
    const one = make("canvas", { width: w, height: h }), q = one.getContext("2d", { willReadFrequently: true });
    q.drawImage(pearl, ...at, 0, 0, w, h);
    const a = q.getImageData(0, 0, w, h);
    q.drawImage(bare, 0, 0);
    const b = q.getImageData(0, 0, w, h), d = new ImageData(w, h);
    for (let i = 0; i < d.data.length; i += 4) {
      for (let k = 0; k < 3; k++) d.data[i + k] = 128 + (a.data[i + k] - b.data[i + k]) * 0.62;
      d.data[i + 3] = 255;
    }
    const difference = make("canvas", { width: w, height: h });
    difference.getContext("2d").putImageData(d, 0, 0);
    sheets.add("difference", difference);
    // the three round pictures
    const s = Math.min(w, h) * 0.78, x = (PEARL[0] - small.left) / small.width * w - s / 2, y = (PEARL[1] - small.top) / small.height * h - s / 2;
    q.putImageData(a, 0, 0);
    A.c.getContext("2d").drawImage(one, x, y, s, s, 0, 0, 260, 260);
    q.putImageData(b, 0, 0);
    B.c.getContext("2d").drawImage(one, x, y, s, s, 0, 0, 260, 260);
    P.c.getContext("2d").drawImage(difference, x, y, s, s, 0, 0, 260, 260);
  }

  // ---- where are we?
  const start = () => node.getBoundingClientRect().top + scrollY;
  const way = () => node.offsetHeight - stage.offsetHeight;
  const draw = onFrame(() => {
    const u = Math.max(0, Math.min(1, (scrollY - start()) / (way() || 1)));
    const wide = stage.clientWidth, high = stage.clientHeight, tiny = wide < 760;
    if (document.activeElement !== zoom.input || !zoom.input.matches(":active")) zoom.value = u;
    const thick = Math.min(window.devicePixelRatio || 1, 2, 2800 / wide);
    if (canvas.width !== Math.round(wide * thick) || canvas.height !== Math.round(high * thick)) (canvas.width = Math.round(wide * thick)), (canvas.height = Math.round(high * thick));
    let e = smooth((u - 0.05) / 0.79);
    if (calm()) e = Math.round(e * 3) / 3; // in steps, for people who don't like flying
    // how many screen dots the painting is wide: from "all of it" to "the pearl is half as tall as the screen"
    const from = Math.min(high * (tiny ? 0.6 : 0.88) * ratio, wide * 0.9), to = (Math.min(high * 0.5, wide * 0.62) / TALL) * ratio;
    const size = from * (to / from) ** e;
    const p = [PEARL[0], PEARL[1] / ratio], home = [(p[0] - 0.5) * from, (p[1] - 0.5 / ratio) * from - (tiny ? high * 0.12 : 0)], goal = tiny ? [0, -high * 0.2] : [wide * 0.13, -high * 0.04];
    const mid = [0, 1].map((i) => p[i] - (home[i] + (goal[i] - home[i]) * e) / size);
    const put = (name, box, strength, soft) => sheets.put(name, ((box.left - mid[0]) * size) / wide + 0.5, ((box.top / ratio - mid[1]) * size) / high + 0.5, (box.width * size) / wide, ((box.height / ratio) * size) / high, strength, soft);
    const there = u > 0.86, shown = there ? state : "with";
    if (shown === "sum") {
      sheets.clear(128, 128, 128);
      put("difference", pieces.bare);
    } else {
      sheets.clear(13, 19, 18);
      put("whole", pieces.whole);
      put("near", pieces.near, (size * thick) / 1350 - 0.6, 0.1);
      put("pearl", pieces.pearl, (size * thick) / 4900 - 0.6, 0.1);
      if (shown === "without") put("bare", pieces.bare);
    }
    for (const l of lines) l.el.classList.toggle("there", u > l.from && u < l.to);
    card.classList.toggle("there", u < 0.12);
    end.classList.toggle("there", there);
    end.inert = !there;
    stage.classList.toggle("ends", there);
    stage.classList.toggle("talks", shown !== "sum" && (there || lines.some((l) => u > l.from && u < l.to)));
    for (const [r, kind] of [[A, "with"], [B, "without"], [P, "sum"]]) r.b.setAttribute("aria-pressed", String(shown === kind));
  });
  let here = false, asked = false;
  sheets.onback = () => draw();
  addEventListener("scroll", () => here && draw(), { passive: true });
  new ResizeObserver(draw).observe(stage);
  seen(node, (yes) => {
    here = yes;
    if (yes && !asked) (asked = true), load();
    if (yes) draw();
  }, { margin: "120%" });
}
