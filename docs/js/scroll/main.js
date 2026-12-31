// "Just scroll": the whole page as one film, and the scroll bar is its clock. Nothing to press, nothing to pull. The browser
// scrolls as it always does, we only look where it is and draw what belongs there. So everything also runs backwards.
//
// A picture depends on two things only: where we are, and a clock (for the little that moves by itself). That's why the
// film can also be recorded, picture by picture. Open scroll.html?film, and then in the console:
//     await film.at("fly.hook", 12.4)               the exact picture, half way through this beat, 12.4 seconds after the start
//     film.plan([[0, "fly.start", 0], [4, "fly.famous", 0.5], ...]);  await film.second(3.2)
//     film.beats()                                  what happens where. The names never change, only the places do
//     film.words(false)                             all spoken texts off

import { make, calm } from "../ui.js";
import { TWINS } from "../ways.js";
import { Stage } from "./stage.js";
import { clamp, mix, part, smooth } from "./time.js";
import chapters from "./chapters.js";
import { course } from "./course.js";

const ask = new URLSearchParams(location.search), recording = ask.has("film");
const box = document.querySelector(".stage"), track = document.querySelector(".track"), line = document.querySelector(".far > i"), other = document.querySelector("[data-other]");
const stage = new Stage(box.querySelector("canvas"));
const FADE = 0.16; // screens. In the recording a text comes and goes with the scroll, not with the clock
if (recording) document.documentElement.classList.add("recording");

(async () => {
  if (!stage.gl) {
    box.append(make("p.sorry", {}, "This film needs a browser that can draw with the graphics card (WebGL 2), and this one can’t. ", make("a", { href: "./" }, "The other way through the page"), " may still work."));
    return;
  }
  const man = await (await fetch("flipbook/flipbook.json", { cache: "no-cache" })).json();
  man.dots = man.size ** 2 * man.channels;

  // "Screens" are the unit of the film: one screen of scrolling
  let unit = 800, wide = 0, high = 0, shown = 0, last = 0, moved = -1e9, before = -1, chapter = null, asked = false, held = false, lone = 0; // lone: only in a film, how far the TV has come into the middle because nothing else is to be seen (0 to 1). The recorder says it, rec/frame.mjs
  const seed = ask.get("seed") ?? (recording ? "3" : null);
  const world = {
    man, stage, box, recording,
    says: new Set((ask.get("says") || "").split(",").filter(Boolean)), // what the voice of this film speaks about, for the few pictures that only make sense with their sentence (list.js). The recorder reads it from the plan
    words: "all", // which words stand on the page: "all", "quotes" (only what a speaker doesn't say) or "off". See film.words
    dice: seed !== null ? seeded(+seed) : Math.random,
    get wide() { return wide; },
    get high() { return high; },
    get tiny() { return wide < 760 && high > wide * 0.9; },
    // where the TV stands when nothing else is going on
    get home() {
      const { side, middle: m, closer } = this;
      return m && !this.tiny ? { x: mix(side.x, wide / 2, m), y: mix(side.y, high * 0.482, m), wide: mix(side.wide, Math.min(high * 0.84, wide * 0.8) * closer, m) } : side;
    },
    // Somebody speaks, and nothing else stands beside the TV: then it comes into the middle. A chapter says when: alone: (s) => 0 to 1
    middle: 0,
    closer: 1, // only in a film: the camera creeps closer while a picture stands still
    get side() {
      if (this.tiny) {
        const w = Math.min(wide * 0.86, high * 0.44);
        return { x: wide / 2, y: 62 + w / 2, wide: w };
      }
      const w = Math.min(high * 0.76, wide * 0.46, 760 * this.u);
      return { x: Math.min(wide / 2 + 292 * this.u, wide - w / 2 - 28), y: high * 0.49, wide: w * this.closer };
    },
    // the left edge of the words
    get left() { return this.tiny ? 22 : Math.max(24, wide / 2 - 560 * this.u); },
    // how much larger than 1440 by 810 the window is: words and distances grow with it, so that a film looks the same on every screen
    get u() { return this.tiny ? 1 : Math.max(1, Math.min(wide / 1440, high / 810)); },
    // Somebody speaks in a film: the headlines are gone. What still stands there may be large, because most people watch it on a phone
    get spoken() { return recording && this.words !== "all" && !this.tiny; },
    // a second, smaller TV under the words. When somebody speaks there are no words, so it's larger and stands in the middle of the free half
    get second() {
      if (this.tiny) {
        const top = this.home.y + this.home.wide / 2 + 46 + 200, w = Math.max(84, Math.min(high - top - 44, wide * 0.42));
        return { x: wide / 2, y: high - 40 - w / 2, wide: w };
      }
      if (this.spoken) return { x: (this.side.x - Math.min(high * 0.76, wide * 0.46, 760 * this.u) / 2) * 0.49, y: high * 0.47, wide: high * 0.42 };
      const w = Math.min(high * 0.34, 306 * this.u);
      return { x: this.left + w / 2 - 2, y: high * 0.705, wide: w };
    },
    image: async (file) => {
      const img = new Image();
      img.src = file;
      try {
        await img.decode();
      } catch (e) {
        if (!file.endsWith(".avif")) throw e; // an older browser gets the larger file
        return world.image(file.replace(".avif", ".webp"));
      }
      return img;
    },
    // a few words that stand next to something in the picture: sign(x, y, how well you can read it, "dust no.", "82")
    sign: (x, y, strength, name, value = "", kind = "") => signs.push({ x, y, strength, name, value: typeof value === "number" ? value.toLocaleString("en") : value, kind }),
    // a painting for the stage. Several chapters may ask for it, but it only comes once
    sheet: (name, file) => (world.kept[name] ??= world.image(file).then((img) => stage.slowly(name, img).then(() => img))),
    kept: {},
    draw: () => soon(),
    // What is on the TV: [how much of it has come (0 to 1), what it is], one after the other. Each turns into the next one dot by dot
    tv(list, place = world.home) {
      const full = Math.max(0, list.findLastIndex(([u, what]) => u >= 1 && what)), rest = list.slice(full).filter(([u, what]) => u > 0 && what);
      rest.forEach(([u, what], i) => {
        const next = rest[i + 1], light = i === 0 && next ? stage.light(what).map((v, k) => v + (stage.light(next[1])[k] - v) * next[0]) : null;
        stage.set({ ...place, ...what, light, some: i === 0 && u >= 1 ? 1 : Math.min(0.9999, u) });
      });
    },
  };
  let signs = [];
  const boards = [], board = () => {
    const el = make("div.number", { "aria-hidden": "true" }, make("small"), make("b"));
    box.append(el);
    boards.push(el);
    return el;
  };

  // ---- every chapter hangs up its words. A beat is a moment with a name: from here to there, and what you see
  const beats = [];
  const pen = (c) => {
    const line_ = (from, to, what, ...inside) => {
      const el = typeof what === "string" ? make(what, {}, ...inside) : what;
      c.lines.push({ from, to, el });
      if (!el.parentNode) c.layer.append(el);
      return el;
    };
    const beat = (id, from, to, see, what, ...inside) => {
      if (beats.some((b) => b.id === id)) throw new Error(`two beats are called "${id}"`);
      beats.push({ id, c, from, to, see });
      if (!what) return null;
      const el = line_(from, to, what, ...inside);
      el.dataset.beat = id;
      return el;
    };
    // words that take turns in one place: say(id, from, to, what you see, headline, ...more). Text becomes a paragraph
    const turns = (kind = "beside") => {
      const box = make(`div.${kind}.turning`);
      c.layer.append(box);
      return (id, from, to, see, title, ...more) => {
        const el = make("div", {}, title && make("p.fly-title", {}, title), ...more.filter(Boolean).map((m) => (m.nodeType ? m : make("p.big", {}, m))));
        box.append(el);
        return beat(id, from, to, see, el);
      };
    };
    return { line: line_, beat, turns };
  };
  let end = 0;
  for (const c of chapters) {
    c.layer = make("section.scene", { "aria-label": c.name });
    c.lines = [];
    (c.start = end), (end += c.long);
    c.build(c.layer, pen(c), world);
    box.append(c.layer);
    for (const s of c.scenes) track.append((s.spot = make("i.spot", { id: s.id })));
  }

  function measure() {
    const w = box.clientWidth, h = box.clientHeight, t = unit ? scrollY / unit : 0;
    if (w === wide && Math.abs(h - high) < 1) return;
    const turned = w !== wide && wide;
    (wide = w), (high = h);
    unit = Math.max(560, Math.min(860, high));
    document.documentElement.style.setProperty("--u", world.u);
    track.style.height = end * unit + Math.max(high, innerHeight) + "px";
    for (const c of chapters) for (const s of c.scenes) s.spot.style.top = (c.start + s.at) * unit + 8 + "px";
    if (turned && !held) scrollTo({ top: t * unit, behavior: "instant" });
    soon();
  }

  // ---- one picture. t: where we are, in screens. clock: { now, still } in milliseconds. Gives back whether something moves by itself
  function render(t, clock) {
    stage.fit(wide, high);
    const next = chapters.findLast((c) => c.start <= t + 1e-9) || chapters[0], i = chapters.indexOf(next);
    if (next !== chapter) {
      chapter?.layer.classList.remove("on");
      chapter = next;
      chapter.layer.classList.add("on");
    }
    // the picture that the chapter before has left on the TV
    // (a chapter that says nothing about it has not touched the TV)
    world.last = chapters.slice(0, i).findLast((c) => c.leaves)?.leaves(world) || null;
    world.shade = [0, 0]; // how dark it gets behind the words: lower left, and the whole left side
    world.number = null; // which dust lies on the TV, and how well you can read that
    const s = t - chapter.start;
    world.middle = world.words === "all" ? 0 : Math.max(chapter.alone?.(s) ?? 0, lone);
    for (const l of chapter.lines) {
      const there = s >= l.from && s < l.to;
      if (recording) {
        const f = Math.min(FADE, (l.to - l.from) / 3), begins = l.from <= 0 && i === 0, stays = l.to >= chapter.long && i === chapters.length - 1;
        l.el.style.opacity = there ? smooth(Math.min(begins ? 1 : part(s, l.from, l.from + f), stays ? 1 : 1 - part(s, l.to - f, l.to))) : 0;
      }
      l.el.classList.toggle("there", there);
    }
    const more = chapter.draw(s, world, clock);
    // it gets dark behind words. Without the words there's no reason for it, except where something else stands there, too (that's "keeps" in a chapter)
    const dark = world.words === "all" ? [1, 1] : (world.words === "quotes" && chapter.keeps) || [0, 0];
    chapter.layer.style.setProperty("--talks", world.shade[0] * dark[0]);
    chapter.layer.style.setProperty("--ends", world.shade[1] * dark[1]);
    const { home } = world, [n, strength = 1, name = "dust no."] = [world.number ?? []].flat();
    if (n !== undefined) world.sign(home.x - home.wide * 0.445, home.y + home.wide * 0.5 + 9, strength, name, n);
    signs.forEach(({ x, y, strength, name, value, kind }, i) => {
      if (world.spoken) y = !kind || kind === "right" ? y + 12 * world.u : Math.min(y, high - (/plate|tag/.test(kind) ? 66 : 52) * world.u); // larger letters: the numbers under the TV get more room and go with it, all others stay in the picture
      const el = boards[i] || board();
      if (el.className !== "number " + kind) el.className = "number " + kind;
      if (el.firstChild.textContent !== name) el.firstChild.textContent = name;
      if (el.lastChild.textContent !== value) el.lastChild.textContent = value;
      el.style.opacity = strength;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` + (kind.includes("middle") ? " translateX(-50%)" : kind.includes("right") ? " translateX(-100%)" : "");
    });
    boards.slice(signs.length).forEach((el) => (el.style.opacity = 0));
    signs = [];
    return more;
  }

  // ---- live: the browser scrolls, and we follow
  function soon() {
    if (!asked && !held) (asked = true), requestAnimationFrame(live);
  }
  function live(now) {
    asked = false;
    if (held) return;
    const t = Math.min(end, Math.max(0, scrollY / unit)), gone = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (Math.abs(scrollY - before) > 1) (before = scrollY), (moved = now);
    // a wheel jumps from notch to notch, so the picture glides after it, but never more than a blink behind
    shown = calm() || Math.abs(t - shown) > 3 ? t : shown + (t - shown) * (1 - Math.exp(-gone / 0.06));
    if (Math.abs(t - shown) < 0.0005) shown = t;
    const more = render(shown, { t, now, still: document.hidden ? 0 : now - moved, awake: !document.hidden });
    prepare(chapters.indexOf(chapter));
    line.style.transform = `scaleY(${clamp(shown / end)})`;
    other.href = chapter.door?.(world) || "./#" + (TWINS[sceneAt(shown).id] || "top");
    if (more || shown !== t) soon();
  }
  const sceneAt = (t) => {
    const c = chapters.findLast((q) => q.start <= t + 1e-9) || chapters[0];
    return c.scenes.findLast((s) => t - c.start >= s.at - 0.01) || c.scenes[0];
  };
  // Every chapter gets its pictures while the one before it is still running
  const load = (c) => (c.there ??= Promise.resolve(c.load?.(world)).then(() => ((c.ready = true), soon()), (e) => console.error(c.name, e)));
  const prepare = (i) => [i, i + 1, i - 1, i + 2].forEach((k) => chapters[k] && load(chapters[k]));

  stage.onback = soon;
  addEventListener("scroll", soon, { passive: true });
  addEventListener("focus", soon);
  new ResizeObserver(measure).observe(box);
  measure();
  const jump = () => {
    const spot = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (spot && spot.classList.contains("spot")) scrollTo({ top: spot.offsetTop, behavior: "instant" });
    soon();
  };
  addEventListener("hashchange", jump);
  if (!recording) jump();

  // ---- recorded: somebody else holds the clock
  const bounds = (b) => [b.c.start + Math.max(0, b.from), b.c.start + Math.min(b.c.long, b.to)];
  const where = (place, u = 0.5) => {
    if (typeof place === "number") return place;
    if (Array.isArray(place)) return where(...place);
    const b = beats.find((q) => q.id === place);
    if (!b) throw new Error(`There is no beat "${place}"`);
    const [from, to] = bounds(b);
    return from + (to - from) * u;
  };
  let plan = null, way = null, key = "";
  window.film = {
    world, chapters, end, where,
    get now() { return shown; },
    get unit() { return unit; },
    go: (place, u) => scrollTo({ top: where(place, u) * unit, behavior: "instant" }),
    // The exact picture. place: screens from the start, or the name of a beat, or [name, how far through it]. seconds: the clock.
    // still: for how many seconds the scroll has already been standing here. Comes back when the picture is really there, and
    // says { same: true } if nothing has changed since the last one. quick: don't wait until it is on the screen (the recorder reads it by itself)
    async at(place, seconds = 0, { still = 0, quick = false, middle = 0, closer = 1 } = {}) {
      (held = true), (lone = middle), (world.closer = closer);
      measure();
      const t = Math.max(0, Math.min(end, where(place))), i = chapters.findLastIndex((c) => c.start <= t + 1e-9);
      await Promise.all([document.fonts.ready, ...[i - 1, i].filter((k) => k >= 0).map((k) => load(chapters[k]))]);
      shown = t;
      const moves = render(t, { t, now: seconds * 1000, still: still * 1000, awake: true });
      const now = [t, ...(moves ? [seconds, still] : []), wide, high, world.words, world.middle, closer].join(), same = now === key;
      key = now;
      stage.gl.finish();
      if (!quick) await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
      return { t, same };
    },
    // "at second t we are at this place": [[seconds, place], [seconds, name, how far through it], ...]. In between the scroll
    // glides evenly, and softly around every corner (course.js). Twice the same place = standing still, and in the game that's the buzzer. Gives
    // back how long it all is
    plan(list) {
      plan = list.map(([seconds, place, u]) => [seconds, where(place, u)]).sort((a, b) => a[0] - b[0]);
      for (const c of chapters) c.play?.(plan.map(([seconds, t]) => [seconds * 1000, t - c.start]));
      way = course(plan);
      return plan.at(-1)[0];
    },
    course: (t) => way(t), // which place belongs to second t, see course.js
    async second(t) {
      const { place, to, mix, still } = way(t); // in a dissolve we show the one picture, and then the other. The recorder lays one over the other
      return this.at(mix >= 0.5 ? to : place, t, { still });
    },
    beats() {
      const round = (v) => Math.round(v * 1000) / 1000;
      return { screens: round(end), painter: man.version, scenes: chapters.flatMap((c) => c.scenes.map((s, i) => {
        const to = c.scenes[i + 1]?.at ?? c.long, mine = beats.filter((b) => b.c === c && b.from < to - 1e-6 && (i === 0 || b.from >= s.at - 1e-6));
        return { id: s.id, name: s.name, from: round(c.start + s.at), to: round(c.start + to), beats: mine.map((b) => ({ id: b.id, from: round(bounds(b)[0]), to: round(bounds(b)[1]), see: b.see, text: document.querySelector(`[data-beat="${b.id}"]`)?.textContent.replace(/\s+/g, " ").trim() || "" })) };
      })) };
    },
    // which words stand on the page. "all". "quotes": somebody speaks, so only what they don't say: quotes, labels, numbers, code, the game's table.
    // "off": nothing but the pictures (and what is written on things in the picture). false = the spoken words off, everything else stays
    words(how = true) {
      world.words = how === true ? "all" : how === false ? "quotes" : how;
      for (const c of ["quotes", "off"]) document.documentElement.classList.toggle("words-" + c, world.words === c);
      document.documentElement.classList.toggle("aloud", recording && world.words !== "all");
      soon();
    },
    free: () => ((held = false), (lone = 0), (world.closer = 1), soon()),
  };
  if (["quotes", "off"].includes(ask.get("words"))) film.words(ask.get("words"));
  if (recording) await film.at(0);
  document.documentElement.dataset.ready = "yes";
  stage.sharpen(); // all brushes that later chapters need
})();

function seeded(n) {
  return () => ((n = (Math.imul(n ^ (n >>> 15), 2246822519) + 0x9e3779b9) >>> 0), ((n ^ (n >>> 13)) >>> 0) / 4294967296);
}
