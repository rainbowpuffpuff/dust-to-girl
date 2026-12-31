// Small parts that many figures need: buttons, sliders, dials, word switches.

// make("p.note", {title: "hi"}, "text", child, ...)
export function make(what, props = {}, ...inside) {
  const [tag, ...classes] = what.split("."), el = document.createElement(tag || "div");
  if (classes.length) el.className = classes.join(" ");
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "style") for (const [n, s] of Object.entries(v)) n.startsWith("--") ? el.style.setProperty(n, s) : (el.style[n] = s);
    else if (k === "data") Object.assign(el.dataset, v);
    else if (k === "html") el.innerHTML = v;
    else if (k in el && typeof v !== "string") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...inside.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}

const drawings = {
  dice: '<rect x="3" y="3" width="18" height="18" rx="4.5"/><g fill="currentColor" stroke="none"><circle cx="8.3" cy="8.3" r="1.55"/><circle cx="15.7" cy="8.3" r="1.55"/><circle cx="12" cy="12" r="1.55"/><circle cx="8.3" cy="15.7" r="1.55"/><circle cx="15.7" cy="15.7" r="1.55"/></g>',
  link: '<path d="M10 14a4.2 4.2 0 0 0 6 .3l3-3a4.2 4.2 0 0 0-6-6l-1.2 1.2M14 10a4.2 4.2 0 0 0-6-.3l-3 3a4.2 4.2 0 0 0 6 6l1.2-1.2"/>',
  save: '<path d="M12 4v11m0 0 4.2-4.2M12 15l-4.2-4.2M4.5 19.5h15"/>',
  back: '<path d="M8.5 5 4 9.5 8.5 14M4.4 9.5H14a5.5 5.5 0 0 1 0 11h-3"/>',
  play: '<path d="M8 5.2v13.6L19 12z" fill="currentColor"/>',
  pause: '<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3.2"/>',
  step: '<path d="M6 5.2v13.6L15.5 12z" fill="currentColor"/><path d="M18.5 5.5v13" stroke-width="2.6"/>',
  camera: '<path d="M4 8h3.6l1.6-2.6h5.6L16.4 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.2" r="3.4"/>',
  photo: '<rect x="3" y="4.5" width="18" height="15" rx="2.2"/><circle cx="8.6" cy="9.8" r="1.7"/><path d="m3.6 17.4 5-4.6 3.4 3 3.6-4.2 5 5.4"/>',
  bin: '<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 12.2h9.2L17.5 7M10 10.5v5.6M14 10.5v5.6"/>',
  cloth: '<path d="M4 8.5C7 5 9.5 7.5 12 5.8s5.5-1.6 8 1.2c-1 2.6.8 4.6-.6 7.2s-3.6 1.8-5.4 4-5 1.8-6.6-.6-3.6-2-4-4.6.9-2.900.6-4.500z"/><path d="M9 11.500c2-.6 4 .6 6-.4M9.500 14.800c1.500-.4 2.600.3 4 0"/>',
  info: '<circle cx="12" cy="12" r="8.600"/><path d="M12 11v5.200M12 7.700v.1" stroke-width="2.200"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.2"/><path d="m15.2 15.2 5 5"/>',
  heart: '<path d="M12 19.500S4.200 14.800 4.200 9.600A4.100 4.100 0 0 1 12 7.700a4.100 4.100 0 0 1 7.800 1.900c0 5.200-7.800 9.900-7.800 9.900z"/>',
  dust: '<g fill="currentColor" stroke="none"><rect x="4" y="5" width="3.400" height="3.400"/><rect x="11" y="3.500" width="3.400" height="3.400"/><rect x="17" y="7" width="3.400" height="3.400"/><rect x="7.500" y="10.500" width="3.400" height="3.400"/><rect x="14" y="12.500" width="3.400" height="3.400"/><rect x="4" y="16" width="3.400" height="3.400"/><rect x="10.500" y="17.500" width="3.400" height="3.400"/><rect x="17.500" y="17" width="3.400" height="3.400"/></g>',
};
export const icon = (name) => make("span.icon", { "aria-hidden": "true", html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${drawings[name]}</svg>` });

export function button(text, onclick, { image, quiet, title, strong } = {}) {
  return make("button.button" + (quiet ? ".quiet" : "") + (strong ? ".strong" : "") + (text ? "" : ".round"), { type: "button", onclick, title, "aria-label": text ? null : title }, image && icon(image), text && make("span", {}, text));
}

// A slider. Its knob is a pearl.
export function slider({ label, min = 0, max = 1, step = 0.001, value = 0, say = String, oninput, onchange, kind = "", ends }) {
  const input = make("input", { type: "range", min: String(min), max: String(max), step: String(step), "aria-label": label });
  const out = make("output", {});
  const el = make("div.slider" + (kind ? "." + kind : ""), {}, (label || say) && make("div.slider-top", {}, make("span", {}, label || ""), out), make("div.rail", {}, input), ends && make("div.slider-ends", {}, make("span", {}, ends[0]), make("span", {}, ends[1])));
  const show = () => {
    const v = +input.value;
    if (say) (out.textContent = say(v)), input.setAttribute("aria-valuetext", out.textContent);
    el.style.setProperty("--part", (v - min) / (max - min || 1));
  };
  input.addEventListener("input", () => (show(), oninput?.(+input.value)));
  input.addEventListener("change", () => onchange?.(+input.value));
  Object.defineProperty(el, "value", { get: () => +input.value, set: (v) => { if (+input.value !== v) input.value = v; show(); } });
  el.input = input;
  el.refresh = show;
  el.value = value;
  return el;
}

// Words as switches. "on" is a list, onchange gets the new list.
export function switches({ words, on = [], onchange, one = false, label = "Words", few }) {
  let now = [...on];
  const el = make("div.words", { role: "group", "aria-label": label });
  const all = words.map((word) => make("button.word", { type: "button", data: { word }, onclick: () => {
    now = one ? [word] : now.includes(word) ? now.filter((w) => w !== word) : words.filter((w) => w === word || now.includes(w));
    show();
    onchange?.([...now], word);
  } }, word));
  const show = () => all.forEach((b) => b.setAttribute("aria-pressed", String(now.includes(b.dataset.word))));
  el.append(...all);
  Object.defineProperty(el, "value", { get: () => [...now], set: (v) => ((now = [...v]), show()) });
  show();
  return el;
}

// The volume of your voice: silence, a whisper, out loud, a scream. The places on the dial are not even, because
// between 0 and 2 there happens more than between 15 and 30.
export const LOUD = [0, 0.5, 1, 2, 4, 8, 15, 30];
export const loudAt = (place) => {
  const f = Math.max(0, Math.min(1, place)) * (LOUD.length - 1), i = Math.min(Math.floor(f), LOUD.length - 2), v = LOUD[i] + (LOUD[i + 1] - LOUD[i]) * (f - i);
  return v < 4 ? Math.round(v * 20) / 20 : v < 10 ? Math.round(v * 4) / 4 : Math.round(v);
};
export const placeOf = (loud) => {
  const i = Math.max(0, LOUD.findIndex((v, j) => j === LOUD.length - 1 || loud < LOUD[j + 1]));
  return i >= LOUD.length - 1 ? 1 : (i + (loud - LOUD[i]) / (LOUD[i + 1] - LOUD[i])) / (LOUD.length - 1);
};
const SHADES = [[0, [58, 92, 184]], [0.5, [124, 70, 178]], [2, [34, 140, 96]], [8, [206, 140, 30]], [30, [212, 58, 38]]];
export function loudColour(loud) {
  for (let i = 0; i < SHADES.length - 1; i++) {
    const [a, c] = SHADES[i], [b, d] = SHADES[i + 1];
    if (loud <= b) return `rgb(${c.map((v, k) => Math.round(v + ((d[k] - v) * (loud - a)) / (b - a))).join()})`;
  }
  return `rgb(${SHADES.at(-1)[1].join()})`;
}
export const loudWord = (loud) => (loud === 0 ? "silence" : loud < 1 ? "a whisper" : loud < 1.5 ? "said quietly" : loud < 4 ? "said out loud" : loud < 10 ? "shouted" : loud < 25 ? "yelled" : "a scream");
export const number = (v) => (Math.abs(v * 100 - Math.round(v * 100)) < 1e-9 ? String(Math.round(v * 100) / 100) : v.toFixed(2));

// A round dial. You can turn it with the mouse, a finger, the wheel and the arrow keys.
export function dial({ label, place = 0, marks = [], say = String, oninput, onchange, endless = false, smooth = false, steps = 28 }) {
  const el = make("div.dial" + (endless ? ".endless" : ""), { role: endless ? "spinbutton" : "slider", tabindex: "0", "aria-label": label });
  const knob = make("div.knob", {}, make("i"));
  const ring = make("div.ring", { "aria-hidden": "true" });
  let now = place, turn = 0;
  marks.forEach(({ at, text, colour }) => {
    const angle = -135 + 270 * at;
    ring.append(make("span", { style: { "--angle": angle + "deg", "--colour": colour || "currentColor" }, onclick: () => set(at, true) }, make("b", {}, text)));
  });
  el.append(ring, knob);
  const show = () => {
    knob.style.setProperty("--turn", (endless ? turn : -135 + 270 * now) + "deg");
    el.setAttribute("aria-valuetext", say(now));
    if (!endless) for (const [k, v] of [["aria-valuemin", 0], ["aria-valuemax", 100], ["aria-valuenow", Math.round(now * 100)]]) el.setAttribute(k, v);
  };
  const set = (v, tell) => {
    now = Math.max(0, Math.min(1, v));
    show();
    if (tell) oninput?.(now), onchange?.(now);
  };
  const angleOf = (e) => {
    const b = knob.getBoundingClientRect();
    return (Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180) / Math.PI;
  };
  let last = null, left = 0;
  const twist = (by) => {
    if (!endless) return set(now + by / 270), oninput?.(now);
    turn += by;
    show();
    if (smooth) return oninput?.(by);
    left += by;
    const clicks = Math.trunc(left / 20);
    if (clicks) (left -= clicks * 20), oninput?.(clicks);
  };
  knob.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    el.focus({ preventScroll: true });
    knob.setPointerCapture(e.pointerId);
    last = angleOf(e);
    el.classList.add("held");
  });
  knob.addEventListener("pointermove", (e) => {
    if (last === null) return;
    const a = angleOf(e);
    twist(((a - last + 540) % 360) - 180);
    last = a;
  });
  for (const over of ["pointerup", "pointercancel"]) knob.addEventListener(over, () => {
    if (last === null) return;
    last = null;
    el.classList.remove("held");
    onchange?.(now);
  });
  el.addEventListener("wheel", (e) => {
    if (document.activeElement !== el) return; // only when you have chosen it, so that scrolling the page stays safe
    e.preventDefault();
    twist(-Math.sign(e.deltaY) * (endless ? 20 : 270 / steps));
    onchange?.(now);
  }, { passive: false });
  el.addEventListener("keydown", (e) => {
    const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 4, PageDown: -4 }[e.key];
    if (by) twist(by * (endless ? 20 : 270 / steps));
    else if (!endless && e.key === "Home") set(0, true);
    else if (!endless && e.key === "End") set(1, true);
    else return;
    e.preventDefault();
    onchange?.(now);
  });
  Object.defineProperty(el, "value", { get: () => now, set: (v) => set(v) });
  show();
  return el;
}

export const volumeDial = ({ value = 2, oninput, onchange, label = "Volume: how loud you say the words" }) => {
  const el = dial({ label, place: placeOf(value), marks: LOUD.map((v, i) => ({ at: i / (LOUD.length - 1), text: v === 0.5 ? "½" : String(v), colour: loudColour(v) })), say: (p) => `${number(loudAt(p))}, ${loudWord(loudAt(p))}`, oninput: (p) => (paint(p), oninput?.(loudAt(p))), onchange: (p) => onchange?.(loudAt(p)) });
  const paint = (p) => el.style.setProperty("--colour", loudColour(loudAt(p)));
  Object.defineProperty(el, "loud", { get: () => loudAt(el.value), set: (v) => ((el.value = placeOf(v)), paint(placeOf(v))) });
  paint(placeOf(value));
  return el;
};

// Something on the screen needs a new drawing: do it once, at the next frame.
// draw(seconds) hears how much time has passed since the last drawing, if that was just a moment ago.
export function onFrame(draw) {
  let asked = false, last = 0;
  return () => {
    if (asked) return;
    asked = true;
    requestAnimationFrame((t) => {
      const gone = (t - last) / 1000;
      asked = false;
      last = t;
      draw(gone < 0.4 ? gone : 1 / 60);
    });
  };
}
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Is the figure on the screen? Figures only work when somebody can see them.
export function seen(el, now, { margin = "20%" } = {}) {
  const eye = new IntersectionObserver((list) => {
    const last = list.at(-1);
    now(last.isIntersecting, last);
  }, { rootMargin: margin });
  eye.observe(el);
  return eye;
}
export const list = (words) => (words.length < 2 ? words.join("") : words.slice(0, -1).join(", ") + " and " + words.at(-1));
export const seconds = (ms) => (ms < 950 ? `${Math.round(ms / 10) * 10} milliseconds` : `${(ms / 1000).toFixed(1)} seconds`);
