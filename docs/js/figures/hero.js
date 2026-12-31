// The bet. There is no girl in the dust. Rub the screen, or pull the slider, and you see her anyway.

import { make, button, slider, switches, dial, volumeDial, onFrame, calm, list, seconds, number } from "../ui.js";
import { tv } from "../tv.js";
import { layers } from "../he.js";
import { state, setState, onState, understand } from "../state.js";
import { mineWindow } from "../mine.js";
import { remember } from "../mywall.js";

export function hang(node, he, man) {
  const side = man.size, all = side * side;
  const far = new Float32Array(all); // how many wipes every dot has had: this is what you rub
  const out = layers(man), before = layers(man);
  let take = null, goal = null, touched = false, painting = false, speed = 0, mix = 1;

  // ---- the TV set
  const channel = make("input.channel", { type: "text", inputmode: "numeric", "aria-label": "Channel: the number of the dust", maxlength: "10" });
  const channelDial = dial({ label: "Channel: another handful of dust", endless: true, say: () => String(state.channel), oninput: (clicks) => other((typeof state.channel === "number" ? state.channel : 0) + clicks) });
  const volume = volumeDial({ value: state.volume, oninput: (v) => paint({ loud: v, rough: true }), onchange: (v) => (state.volume === v ? paint() : setState({ volume: v }, "hero")) });
  const set = tv(man, { own: true,
    name: "The screen: dust",
    panel: [channel, make("div", {}, make("h4", {}, "Channel"), channelDial), make("div", {}, make("h4", {}, "Volume"), volume), make("div.speaker")],
  });
  const cloth = make("div.cloth", { "aria-hidden": "true" });
  set.glass.append(cloth);
  set.glass.classList.add("rubbing");
  node.querySelector("[data-tv]").append(set.el);

  // ---- the controls
  const words = switches({ words: man.words, on: state.words, label: "What do you say to him?", onchange: (w) => setState({ words: w }, "hero") });
  const wipes = slider({ label: "Wipe", min: 0, max: man.wipes, step: 0.02, value: 0, kind: "dusty", ends: ["only dust", "his picture"], say: (v) => `${Math.round(v)} of ${man.wipes} wipes`, oninput: (v) => { touched = true; goal = null; far.fill(v); draw(); } });
  const dice = button("Other dust", () => other(1 + Math.floor(Math.random() * 9999)), { image: "dice" });
  const again = button("Dust her again", () => { touched = true; glide(0); }, { image: "dust" });
  let best = null; // the good painting, the one with all the wipes, like everywhere else
  const window_ = mineWindow(man, () => best);
  const mine = button("This is mine", () => {
    if (he.fine < man.wipes) setState({ exact: true }, "hero"); // a slow computer: now he takes his time
    window_.open();
  }, { image: "heart" });
  addEventListener("mine", () => mine.click()); // the wall at the end of the page asks for the same window
  const label = make("p.label", { "aria-live": "polite" });
  const loading = make("div.loading", {}, make("div.bar", {}, make("i")), make("span", {}, "He is on his way"));
  node.querySelector("[data-controls]").append(words, wipes, make("div.row", { style: { marginTop: "18px" } }, dice, again, mine), label, loading);

  // ---- drawing
  const draw = onFrame((gone) => {
    if (!take) return;
    if (goal !== null) {
      // glide to the goal
      let open = 0;
      const step = speed * gone;
      for (let i = 0; i < all; i++) {
        const d = goal - far[i];
        if (Math.abs(d) <= step) far[i] = goal;
        else (far[i] += Math.sign(d) * step), open++;
      }
      if (!open) goal = null;
    }
    let sum = 0;
    for (let i = 0; i < all; i++) sum += far[i];
    const mean = sum / all;
    take.show(far, out);
    if (mix < 1) {
      // the better painting comes in softly
      mix = Math.min(1, mix + gone * 5);
      for (const l of ["picture", "dust"]) for (let i = 0; i < out[l].length; i++) out[l][i] = before[l][i] + (out[l][i] - before[l][i]) * mix;
    }
    set.draw(out.picture, out.dust);
    wipes.value = mean;
    set.say(mean < 1 ? "The screen shows only dust" : `He painted: ${list(state.words) || "whatever he wants"}, ${Math.round(mean)} of ${man.wipes} wipes`);
    if (goal !== null || mix < 1) draw();
  });
  // another painting on the same screen, with the same number of wipes at every dot
  const swap = (better) => {
    if (take) take.show(far, before), (mix = calm() ? 1 : 0);
    take = better;
    draw();
  };
  const glide = (to, seconds = 0.8) => {
    goal = to;
    speed = man.wipes / (calm() ? 0.01 : seconds);
    draw();
  };

  // ---- painting. First a rough picture, a moment later the good one.
  //   watch   other words or other dust: he starts again from the dust, and you can watch him
  //   rough   you are still turning the dial: the rough one is enough, and the old picture stays until it is ready
  let turn = 0;
  function paint({ loud = state.volume, rough = false, watch = false } = {}) {
    const dust = he.dust(state.channel), { words } = state, many = state.exact ? man.wipes : he.fine, me = ++turn, key = ["one", state.channel, words, loud, many].join("|");
    const order = { lane: "hero", runs: [{ dust, words, loud }], onWipe: draw };
    painting = true;
    const good = () => {
      const news = () => (draw(), window_.show());
      [best] = he.paint({ ...order, urgent: 4, steps: he.steps(many), key, onWipe: news, onEnd: ([t], m) => {
        if (me !== turn) return;
        painting = false;
        if (take !== t) swap(t);
        tell(m.kept ? null : m.ms);
        news();
        if (loud === state.volume) remember(state, t.last);
      } });
    };
    best = null;
    if (he.kept.has(key)) {
      if (watch) [take] = he.kept.get(key);
      good();
    } else {
      const [first] = he.paint({ ...order, urgent: 6, steps: he.steps(he.rough), key: key + "|rough", onEnd: ([t]) => {
        if (me !== turn) return;
        if (take !== t) swap(t);
        if (!rough) good();
      } });
      if (watch || !take?.finished) take = first;
      if (watch && touched) far.fill(0);
    }
    if (watch && touched) glide(man.wipes, 1.1);
    tell();
    draw();
  }
  let took = null;
  function tell(ms = null) {
    took = ms ?? took;
    const said = state.words.length ? `“${list(state.words)}”` : "Nobody says a word";
    label.replaceChildren(
      make("b", {}, `Dust number ${state.channel === "bet" ? "one" : state.channel}. `),
      `${state.words.length ? `We say ${said}, volume ${number(state.volume)}.` : `${said}, so he paints what he likes.`} `,
      painting ? "He is wiping." : took && ms !== null ? `Painted on your own computer just now, in ${seconds(took)}.` : "",
      state.older ? ` This link is from an older painter (version ${state.older}). With this one, somebody else comes out of the same dust.` : "",
      he.state !== "ready" || he.fine === man.wipes ? "" : state.exact ? ` He takes all ${man.wipes} wipes, so that it’s the same picture as everywhere else. On this computer, that takes a while.` : painting ? "" : ` Your computer has no fast graphics card for him, so he only wipes ${he.fine} times.`,
    );
  }

  // ---- rubbing: a soft cloth. Where you rub longer, there are more wipes
  let held = false, lastAt = null;
  const place = (e) => {
    const b = set.canvas.getBoundingClientRect();
    return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height];
  };
  const rub = (x, y, strength) => {
    const r = side * 0.15, cx = x * side, cy = y * side;
    for (let j = Math.max(0, Math.floor(cy - r * 1.5)); j < Math.min(side, cy + r * 1.5); j++)
      for (let i = Math.max(0, Math.floor(cx - r * 1.5)); i < Math.min(side, cx + r * 1.5); i++) {
        const d = ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2) / (r * r);
        const at = j * side + i;
        far[at] = Math.min(man.wipes, far[at] + strength * man.wipes * Math.exp(-d * 1.7));
      }
  };
  const move = (e) => {
    const [x, y] = place(e);
    cloth.style.transform = `translate(${x * set.glass.clientWidth}px, ${y * set.glass.clientHeight}px) rotate(${(x + y) * 90}deg)`;
    cloth.classList.add("there");
    if (!held && e.pointerType !== "mouse") return;
    if (!lastAt) return void (lastAt = [x, y]);
    const [px, py] = lastAt, way = Math.hypot(x - px, y - py), n = Math.max(1, Math.ceil(way / 0.03));
    // with the mouse it is enough to move over the screen; pressing the button rubs harder
    const strength = (held ? 0.2 : 0.075) * Math.min(1, way / (n * 0.012));
    for (let i = 1; i <= n; i++) rub(px + ((x - px) * i) / n, py + ((y - py) * i) / n, strength);
    lastAt = [x, y];
    touched = true;
    goal = null;
    draw();
  };
  set.glass.addEventListener("pointerdown", (e) => { held = true; lastAt = place(e); set.glass.setPointerCapture(e.pointerId); touched = true; goal = null; rub(...lastAt, 0.25); move(e); draw(); });
  set.glass.addEventListener("pointermove", move);
  for (const up of ["pointerup", "pointercancel"]) set.glass.addEventListener(up, (e) => { held = false; if (e.pointerType !== "mouse") cloth.classList.remove("there"), (lastAt = null); });
  set.glass.addEventListener("pointerleave", () => { cloth.classList.remove("there"); if (!held) lastAt = null; });

  // ---- other dust, sharing, saving
  function other(n) {
    touched = true;
    setState({ channel: Math.max(0, Math.min(4294967295, Math.round(n))), older: 0 }, "hero");
  }
  channel.addEventListener("change", () => (parseInt(channel.value) >= 0 ? other(parseInt(channel.value)) : show()));
  channel.addEventListener("keydown", (e) => e.key === "Enter" && channel.blur());
  channel.addEventListener("focus", () => channel.select());
  // Somebody's line, pasted anywhere on the page: "Mine is dust 4711: girl + hat"
  addEventListener("paste", (e) => {
    const heard = (e.target === channel || !e.target.closest?.("input, textarea, dialog")) && understand(e.clipboardData?.getData("text") || "", man);
    if (!heard || (e.target !== channel && !heard.words)) return;
    e.preventDefault();
    channel.blur();
    touched = true;
    setState({ ...heard, exact: true }, "line");
    scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" });
  });
  const show = () => {
    channel.value = state.channel === "bet" ? "★" : String(state.channel);
    channel.style.setProperty("--n", Math.max(4, channel.value.length)); // long numbers get smaller digits
    words.value = state.words;
    volume.loud = state.volume;
  };
  onState((_, who, change) => {
    show();
    paint({ watch: who !== "hero" || change.words !== undefined || change.channel !== undefined });
  });
  show();
  paint();

  // ---- he is on his way
  const line = loading.querySelector("span"), bar = loading.querySelector(".bar");
  const progress = (m) => {
    if (m.is === "loading") {
      const [got, total] = he.way;
      bar.style.setProperty("--done", got / total);
      line.textContent = m.name === "waking" ? "He is waking up" : `He is on his way: ${got.toFixed(0)} of ${total.toFixed(0)} MB. Next time he will already be here`;
    } else if (m.is === "ready") {
      loading.classList.add("gone");
      if (!touched) hint();
    } else if (m.is === "cannot") {
      line.textContent = `This browser can't wake him up (${m.text}). Please try a new Firefox, Chrome, Edge or Safari.`;
      bar.hidden = true;
    }
  };
  he.on(progress);
  if (he.state === "ready") progress({ is: "ready" });

  // A small wave of the cloth, so everybody sees that you can rub here.
  function hint() {
    if (calm()) return;
    let t0 = performance.now();
    const wave = (t) => {
      const u = (t - t0) / 1500;
      if (touched || u > 1) {
        if (!set.glass.matches(":hover")) cloth.classList.remove("there");
        return touched || setTimeout(() => !touched && glide(0, 1.6), 900);
      }
      const x = 0.3 + 0.42 * u, y = 0.42 + 0.1 * Math.sin(u * 9);
      rub(x, y, 0.05);
      cloth.style.transform = `translate(${x * set.glass.clientWidth}px, ${y * set.glass.clientHeight}px)`;
      cloth.classList.add("there");
      draw();
      requestAnimationFrame(wave);
    };
    setTimeout(() => !touched && requestAnimationFrame((t) => ((t0 = t), wave(t))), 500);
  }
}
