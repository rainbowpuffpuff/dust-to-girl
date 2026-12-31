// Break it: throw dust on a portrait and see what he still sees in it. You can bring your own face.

import { make, button, slider, switches, onFrame, seen, icon, list, seconds, calm } from "../ui.js";
import { tv } from "../tv.js";
import { tile, numbers } from "../screen.js";
import { layers } from "../he.js";
import { examples } from "../examples.js";

export async function hang(node, he, man) {
  const N = man.wipes;
  let picture = null, about = null, dust = he.dust(11), k = 0, seenBy = null, take = null, far = 0, own = false, hold = false, here = false;
  const quiet = layers(man);

  // The slider: 0 = clean, 1 = nothing but dust. His own steps count the other way round.
  const step = () => Math.round((1 - amount.value) * N);
  const left = (v) => {
    const f = (1 - v) * N, i = Math.min(N - 1, Math.floor(f)), u = f - i;
    return man.ab[i] ** (1 - u) * man.ab[i + 1] ** u;
  };
  const percent = (v) => Math.round((1 - left(v)) * 100) + " %";

  const mine = tv(man, { small: true, name: "A portrait with dust on it" });
  const his = tv(man, { small: true, name: "What he believes is under the dust" });
  const leftHead = make("small", {}), rightHead = make("small", {}), rightTitle = make("span", {}, "What he sees in it");
  const strip = make("div.strip", { role: "group", "aria-label": "Choose a portrait" });
  const amount = slider({ label: "Dust", min: 0, max: 1, step: 0.002, value: 0.5, kind: "dusty.turned", ends: ["none", "nothing but dust"], say: (v) => `${percent(v)} dust`, oninput: () => { take = null; look(); draw(); } });
  const words = switches({ words: man.words, label: "What do you say to him while he cleans?", onchange: () => { take = null; look(); } });
  const clean = button("Let him clean it up", () => cleanUp(), { strong: true });
  const other = button("Other dust", () => { dust = he.dust(1 + Math.floor(Math.random() * 9999)); take = null; look(); draw(); }, { image: "dice" });
  const save = button("", keep, { image: "save", quiet: true, title: "Save his picture" });
  const label = make("p.label", { "aria-live": "polite" });
  const file = make("input", { type: "file", accept: "image/*", hidden: true, onchange: () => file.files[0] && photo(file.files[0]) });
  const video = make("video", { muted: true, playsInline: true, hidden: true });
  const crop = make("div.crop", { hidden: true });

  node.append(make("figure.wide", {},
    strip, file, video,
    make("div.two", { style: { marginTop: "18px" } },
      make("div", {}, make("p.head", {}, make("span", {}, "What you see"), leftHead), mine.el, crop),
      make("div", {}, make("p.head", {}, rightTitle, rightHead), his.el)),
    make("div.tools", {}, amount, make("div.row", {}, clean, other, save), make("div", {}, make("p.asking", {}, "Tell him something while he cleans, if you like:"), words), label)));


  // ---- drawing
  const draw = onFrame((gone) => {
    if (!picture) return;
    const ab = hold ? 1 : left(amount.value), a = Math.sqrt(ab), b = Math.sqrt(1 - ab);
    for (let i = 0; i < man.dots; i++) (quiet.picture[i] = a * picture[i]), (quiet.dust[i] = b * dust[i]);
    mine.draw(quiet.picture, quiet.dust);
    if (take) {
      far = Math.min(N, far + ((N - take.from) / (calm() ? 0.01 : 0.9)) * gone);
      const out = take.show(far, quiet);
      his.draw(out.picture, out.dust);
      if (far < N && far <= take.ready) draw();
      else far = Math.min(far, take.ready);
    } else if (seenBy) his.draw(seenBy);
    leftHead.textContent = hold ? "without dust" : own ? "" : "hold it down to see it without dust";
  });

  // ---- one look: what could be under this dust?
  let asked = 0;
  async function look() {
    if (!picture || !here || take) return;
    k = Math.min(N - 1, step());
    const me = ++asked, said = words.value;
    rightTitle.textContent = "What he sees in it";
    rightHead.textContent = said.length ? `he hears “${list(said)}”` : "at first sight";
    const guess = await he.look({ lane: "ruin", urgent: 4, items: [{ x: he.dusty(picture, dust, k), k, words: said }] });
    if (!guess || me !== asked || take) return;
    seenBy = guess[0];
    draw();
    tell();
  }
  function tell(ms) {
    const v = 1 - left(amount.value);
    const text = take
      ? [make("b", {}, k === 0 ? "This person has never existed. " : v > 0.85 ? "Somebody else came out. " : v > 0.5 ? "Almost the same person. " : "Back again, nearly. "),
        k === 0 ? "There was nothing left of the portrait, so he made everything up." : v > 0.85 ? "The more dust, the more he has to make up. He keeps what he can still see: the light, the pose, the colours." : "There was enough to see under the dust. He only had to make up the small things.",
        ms ? ` It took him ${seconds(ms)}.` : ""]
      : [about?.title ? make("b", {}, about.title + ". ") : "", about?.artist ? `${about.artist}. ` : "", about?.source && !about.url ? `${about.source}. ` : "", about?.url ? make("a", { href: about.url, target: "_blank", rel: "noopener noreferrer", title: `The whole painting (${about.source})` }, "This portrait") : "", about?.url ? " wasn’t at his school, so he’s never seen it. " : "",
        v > 0.93 ? "He sees next to nothing, so he guesses a bit of everybody." : v > 0.6 ? "Could you still say who it is? He isn’t sure either: everything he doubts is blurred." : "You can still see it through the dust, and so can he."];
    label.replaceChildren(...text.filter(Boolean));
  }

  // ---- all wipes, starting from this much dust
  function cleanUp() {
    if (!picture) return;
    stopCamera(true);
    k = Math.min(N - 1, step());
    asked++;
    far = k;
    rightTitle.textContent = "He cleans it up";
    rightHead.textContent = "";
    [take] = he.paint({ lane: "ruin", urgent: 5, runs: [{ dust, picture: k ? picture : null, words: words.value, loud: 2 }], steps: he.steps(he.fine, k), onWipe: draw, onEnd: (_, m) => tell(m.ms) });
    tell();
    draw();
  }
  function keep() {
    make("a", { href: his.canvas.toDataURL("image/png"), download: "cleaned.png" }).click();
  }

  // ---- your own picture. It never leaves this page: it is only turned into numbers here
  function choose(p, button) {
    stopCamera();
    ({ picture } = p);
    about = p;
    own = !!p.mine;
    take = null;
    for (const b of strip.children) b.setAttribute("aria-pressed", String(b === button));
    look();
    draw();
    tell();
  }
  let box = null, bitmap = null;
  async function photo(from) {
    try {
      bitmap = await createImageBitmap(from, { imageOrientation: "from-image" });
    } catch {
      return label.replaceChildren("I can't open this file as a picture.");
    }
    const s = Math.min(bitmap.width, bitmap.height);
    box = { s, x: (bitmap.width - s) / 2, y: (bitmap.height - s) / 3 };
    choose({ mine: true, picture: numbers(bitmap, man, box) }, ownPhoto);
    label.replaceChildren(make("b", {}, "Your picture stays on your computer. "), "Drag it so that the face sits in the middle, and zoom with the wheel or two fingers. Then throw dust on it and let him clean it up.");
  }
  // drag and zoom
  const fingers = new Map();
  let before = null;
  const recrop = () => {
    box.s = Math.max(24, Math.min(box.s, bitmap.width * 1.6, bitmap.height * 1.6));
    box.x = Math.max(-box.s * 0.4, Math.min(bitmap.width - box.s * 0.6, box.x));
    box.y = Math.max(-box.s * 0.4, Math.min(bitmap.height - box.s * 0.6, box.y));
    picture = numbers(bitmap, man, box);
    take = null;
    look();
    draw();
  };
  const zoom = (by, u = 0.5, v = 0.5) => {
    const s = box.s * by;
    box.x += (box.s - s) * u;
    box.y += (box.s - s) * v;
    box.s = s;
    recrop();
  };
  mine.glass.addEventListener("pointerdown", (e) => {
    mine.glass.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    before = null;
    if (!own) (hold = true), draw();
  });
  mine.glass.addEventListener("pointermove", (e) => {
    if (!fingers.has(e.pointerId) || !own || !bitmap) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    const all = [...fingers.values()], cx = all.reduce((a, p) => a + p[0], 0) / all.length, cy = all.reduce((a, p) => a + p[1], 0) / all.length;
    const wide = all.length > 1 ? Math.hypot(all[0][0] - all[1][0], all[0][1] - all[1][1]) : 0;
    if (before && before.n === all.length) {
      const b = mine.glass.getBoundingClientRect(), scale = box.s / b.width;
      box.x -= (cx - before.cx) * scale;
      box.y -= (cy - before.cy) * scale;
      if (wide && before.wide) zoom(before.wide / wide, (cx - b.left) / b.width, (cy - b.top) / b.height);
      else recrop();
    }
    before = { cx, cy, wide, n: all.length };
  });
  for (const up of ["pointerup", "pointercancel"]) mine.glass.addEventListener(up, (e) => (fingers.delete(e.pointerId), (before = null), (hold = false), draw()));
  mine.glass.addEventListener("wheel", (e) => {
    if (!own || !bitmap) return;
    e.preventDefault();
    const b = mine.glass.getBoundingClientRect();
    zoom(Math.exp(e.deltaY * 0.0012), (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
  }, { passive: false });
  for (const over of ["dragover", "drop"]) node.addEventListener(over, (e) => (e.preventDefault(), over === "drop" && e.dataTransfer.files[0] && photo(e.dataTransfer.files[0])));

  // ---- the camera: he looks at you, again and again
  let stream = null;
  async function camera() {
    if (stream) return stopCamera();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 } }, audio: false });
    } catch {
      return label.replaceChildren("No camera, or it isn't allowed. A photo works just as well.");
    }
    video.srcObject = stream;
    await video.play();
    bitmap = null;
    choose2();
    label.replaceChildren(make("b", {}, "The camera picture stays on your computer. "), "He looks at you live. Press the yellow button when you like your pose, and he paints it properly.");
    const loop = async () => {
      if (!stream) return;
      const p = numbers(video, man), n = man.size;
      for (let c = 0; c < man.channels; c++) for (let y = 0; y < n; y++) { // like a mirror
        const row = p.subarray((c * n + y) * n, (c * n + y + 1) * n);
        row.reverse();
      }
      picture = p;
      take = null;
      await look();
      draw();
      requestAnimationFrame(loop);
    };
    loop();
  }
  function choose2() {
    own = true;
    about = { mine: true };
    for (const b of strip.children) b.setAttribute("aria-pressed", String(b === ownCamera));
  }
  function stopCamera(keepPicture) {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
  }

  // ---- the strip with portraits
  const ownPhoto = make("button.own", { type: "button", title: "Take a photo of yours. It stays on your computer", onclick: () => file.click() }, make("span", {}, icon("photo"), make("br"), "Your photo"));
  const ownCamera = make("button.own", { type: "button", title: "Use your camera. The picture stays on your computer", onclick: camera }, make("span", {}, icon("camera"), make("br"), "Camera"));
  strip.append(ownPhoto, navigator.mediaDevices ? ownCamera : "");
  seen(node, (yes) => {
    here = yes;
    if (yes) look();
    else stopCamera();
  });
  const list_ = await Promise.race([examples(he, man), he.ready.then(() => new Promise(() => {}), () => [])]);
  const buttons = list_.map((p) => {
    const b = make("button", { type: "button", title: p.title || list(p.words), "aria-label": p.title || list(p.words), onclick: () => choose(p, b) }, tile(make("canvas"), p.picture, man));
    return b;
  });
  strip.prepend(...buttons);
  if (list_.length && !picture) choose(list_[0], buttons[0]);
}
