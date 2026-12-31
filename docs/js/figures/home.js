// A small terminal. The commands from the repository work here, too: the browser does what paint.py would do at home.

import { make, button, calm, onFrame, seen, seconds } from "../ui.js";
import { tile } from "../screen.js";
import { read, showCode } from "../code.js";
import { layers } from "../he.js";
import { state, setState, onState } from "../state.js";
import { CODE } from "../address.js";

const quoted = (w) => (/^[\w-]+$/.test(w) ? w : `"${w}"`);
export const command = (s) => ["python paint.py", ...s.words.map(quoted), ...(s.channel === 0 ? [] : ["--dust", s.channel]), ...(s.volume === 2 ? [] : ["--loud", s.volume])].join(" ");

// 'girl "pearl earring" --loud 0 2' -> ["girl", "pearl earring", "--loud", "0", "2"]
const pieces = (line) => [...line.matchAll(/"([^"]*)"|'([^']*)'|“([^”]*)”|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3] ?? m[4]);

// The same rules as in paint.py. Gives back an order, or throws the same complaints.
function understand(parts, man) {
  const o = { words: [], loud: [2], dust: 0, many: null, wipes: 50 };
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (!p.startsWith("--")) {
      o.words.push(p.toLowerCase());
      continue;
    }
    const name = p.slice(2).split("=")[0], values = p.includes("=") ? [p.split("=")[1]] : [];
    if (name === "help") return { help: true };
    if (!["loud", "dust", "many", "wipes", "out", "painter"].includes(name)) throw new Error(`paint.py: error: unrecognized arguments: ${p}`);
    while (parts[i + 1] !== undefined && !parts[i + 1].startsWith("--") && (name === "loud" ? isFinite(parts[i + 1]) : !values.length)) values.push(parts[++i]);
    if (!values.length) throw new Error(`paint.py: error: argument --${name}: expected ${name === "loud" ? "at least one argument" : "one argument"}`);
    if (name === "out" || name === "painter") continue;
    const numbers = values.map(Number);
    if (numbers.some((v) => !isFinite(v) || (name !== "loud" && !Number.isInteger(v)))) throw new Error(`paint.py: error: argument --${name}: invalid ${name === "loud" ? "float" : "int"} value: '${values.join(" ")}'`);
    o[name] = name === "loud" ? numbers : numbers[0];
  }
  if (o.dust < 0 || o.dust + (o.many || 1) > 4294967296) throw new Error("In here, the dust numbers go from 0 to 4294967295.");
  for (const w of o.words) if (!man.words.includes(w)) throw new Error(`He doesn't know the word "${w}". He knows: ${man.words.join(", ")}`);
  return o;
}

export async function hang(node, he, man) {
  const old = make("div.spoken", { role: "log", "aria-live": "polite" }), line = make("input", { type: "text", spellcheck: "false", autocomplete: "off", autocapitalize: "off", "aria-label": "Type a command", enterkeyhint: "go" });
  const front = make("form.typed", {}, make("span.prompt", { "aria-hidden": "true" }, "$"), line);
  const glass = make("div.terminal", {}, make("div.terminal-top", {}, make("i"), make("i"), make("i"), make("span", {}, "terminal")), make("div.terminal-in", {}, old, front));
  const inner = glass.querySelector(".terminal-in"), before = [];
  let back = 0, busy = null, on = false;
  seen(node, (yes) => (on = yes));
  const down = () => (inner.scrollTop = inner.scrollHeight);
  const say = (...what) => {
    const p = make("p", {}, ...what);
    old.append(p);
    while (old.children.length > 60) old.firstChild.remove();
    down();
    return p;
  };

  // ---- paint.py
  function painting(o) {
    const many = o.many ? Math.max(1, Math.min(o.many, 40)) : 0;
    // here he can only take every wipe of the 50, every second, every fifth ...
    const wipes = [1, 2, 5, 10, 25, 50].filter((n) => n <= man.wipes).reduce((a, b) => (Math.abs(b - o.wipes) < Math.abs(a - o.wipes) ? b : a));
    if (wipes !== o.wipes) say(make("em", {}, `(In here I can only take 1, 2, 5, 10, 25 or 50 wipes. I take ${wipes}.)`));
    const loud = many ? o.loud[0] : 0, runs = many ? Array.from({ length: many }, (_, i) => ({ dust: o.dust + i, loud })) : o.loud.map((l) => ({ dust: o.dust, loud: l }));
    const names = !many && o.words.length > 1 ? runs.map((r) => `${o.words.slice(1).join(" + ")} x ${r.loud}`) : many ? runs.map((r) => `dust ${r.dust}`) : [];
    const words = man.words.filter((w) => o.words.includes(w)), without = o.words.length > 1 ? [o.words[0]] : [];
    const canvases = runs.map(() => tile(make("canvas"), new Float32Array(man.dots), man)), out = layers(man);
    const frames = runs.map((r, i) => make("button.made", { type: "button", title: "Show it on the TV at the top", onclick: () => {
      setState({ channel: r.dust, words, volume: r.loud }, "terminal");
      document.getElementById("top").scrollIntoView({ behavior: calm() ? "auto" : "smooth" });
    } }, canvases[i], names[i] && make("span", {}, names[i])));
    old.append(make("div.sheet" + (many > 8 ? ".many" : ""), {}, frames));
    const news = say("he wipes …"), t0 = performance.now();
    let far = 0, takes = null;
    const draw = onFrame((gone) => {
      if (!takes || !busy) return;
      const most = takes.at(-1).ready || 0, pace = man.wipes / Math.max(1.2, (busy.pace || 60) * wipes / 1000);
      far = calm() ? most : Math.min(most, far + pace * gone * (far < most - 6 ? 1.6 : 1));
      if (on || far >= man.wipes) takes.forEach((t, i) => {
        if (!t.sums.length) return;
        t.show(far, out);
        for (let j = 0; j < man.dots; j++) out.picture[j] += out.dust[j];
        tile(canvases[i], out.picture, man);
      });
      if (far < man.wipes) return draw();
      busy = null;
      news.replaceChildren(`saved painting.png, ${seconds(performance.now() - t0)} `, make("em", {}, runs.length > 1 ? "(not really. But tap on one of them, and it comes to the TV at the top)" : "(not really. But tap on it, and it comes to the TV at the top)"));
      stop.hidden = true;
      down();
    });
    busy = { news };
    stop.hidden = false;
    takes = he.paint({ lane: "terminal", urgent: 4, runs: runs.map((r) => ({ dust: he.dust(r.dust), words, without, loud: r.loud })), steps: he.steps(wipes), onWipe: (t, _, at) => {
      if (busy) (busy.pace = (performance.now() - t0) / (at + 1)), (news.textContent = `he wipes … ${at + 1} of ${wipes}`), draw();
    } });
    for (const c of canvases) c.closest(".made").querySelector("canvas").style.aspectRatio = "1";
    // until the first wipe is done, you see the dust itself
    takes.forEach((t, i) => {
      const x = Float32Array.from(t.dust, (v) => v / 2.5);
      tile(canvases[i], x, man);
    });
    down();
  }
  const halt = () => {
    if (!busy) return;
    he.stop("terminal");
    busy.news.textContent = "^C  He puts the cloth down.";
    busy = null;
    stop.hidden = true;
  };

  // ---- everything else
  const files = ["model.py", "paint.py", "train.py", "export.py"];
  async function run(text) {
    halt();
    text = text.trim();
    if (!text) return;
    before.push(text);
    back = before.length;
    say(make("span.prompt", {}, "$ "), make("b", {}, text));
    let parts = pieces(text);
    if (/^python3?$/.test(parts[0])) parts.shift();
    const [what, ...rest] = parts, name = (what || "").replace(/^\.\//, "");
    try {
      if (name === "paint.py") {
        const o = understand(rest, man);
        return o.help ? say(make("pre", {}, (await read("paint.py")).match(/"""([\s\S]*?)"""/)[1].trim())) : painting(o);
      }
      if (name === "bet.py") {
        const bet = man.dust?.bet;
        return painting({ words: bet?.words || state.words, loud: [2], dust: bet?.number ?? 0, many: null, wipes: 50 });
      }
      if (name === "ls") return say(files.join("   ") + "   painter.pt");
      if (name === "cat" || name === "less") return files.includes(rest[0]) ? showCode(rest[0]) : say(`${name}: ${rest[0] || "what?"}: there are only ${files.join(", ")} in here`);
      if (name === "clear") return old.replaceChildren();
      if (name === "pip") return say("Nothing to do. He came with the page.");
      if (name === "git" || name === "cd") return say("You’re already there.");
      if (name === "train.py") return say("In here? That takes a graphics card and a night. Please do that one at home.");
      if (name === "help") return say("Try  python paint.py girl hat --loud 0 2 30   or   ls   or   cat model.py");
      if (name === "sudo") return say("He only listens to twelve words, and that isn’t one of them.".replace("twelve", String(man.words.length)));
      say(`${what}: command not found. `, make("em", {}, "Try help."));
    } catch (error) {
      say(make("span.oops", {}, error.message));
    }
  }
  front.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = line.value;
    line.value = "";
    run(text);
  });
  line.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.key === "c" && line.selectionStart === line.selectionEnd && busy) return halt();
    const by = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    back = Math.max(0, Math.min(before.length, back + by));
    line.value = before[back] ?? "";
    line.setSelectionRange(line.value.length, line.value.length);
  });
  glass.addEventListener("click", (e) => e.target.closest("button, a, input") || getSelection().toString() || line.focus({ preventScroll: true }));

  // ---- examples: they type themselves
  let typing = 0;
  const type = (text) => {
    clearInterval(typing);
    if (calm()) return run(text);
    let n = 0;
    typing = setInterval(() => {
      line.value = text.slice(0, (n += 2));
      if (n >= text.length) clearInterval(typing), (line.value = ""), run(text);
    }, 24);
  };
  const know = (...w) => w.every((x) => man.words.includes(x));
  const [who] = man.words, example = (name, text) => button(name, () => type(typeof text === "function" ? text() : text));
  const stop = button("Stop", halt, { quiet: true, image: "pause" });
  stop.hidden = true;
  const mine = () => command(state);
  const examples = make("div.row.examples", { role: "group", "aria-label": "Examples" },
    example("The one on the TV", mine),
    know("girl", "pearl earring") && example("From a whisper to a scream", 'python paint.py girl "pearl earring" --dust 82 --loud 0 0.5 2 8 30'),
    know("man", "beard", "hat") && example("Six men, six hats", "python paint.py man beard hat --many 6"),
    example("He has to hurry", `python paint.py ${who} --dust 7 --wipes 5`),
    example("Nobody says a word", "python paint.py --many 6"),
    stop);

  // ---- and the same at home
  const home = make("pre.home"), write = () => home.replaceChildren(CODE ? `git clone ${CODE}\ncd ${CODE.split("/").pop()}\n` : "", "pip install -r requirements.txt\n", make("b", {}, command(state)));
  write();
  onState(write);
  const copy = button("Copy", async () => {
    try {
      await navigator.clipboard.writeText(home.textContent);
      copy.lastChild.textContent = "Copied";
    } catch {
      getSelection().selectAllChildren(home); // the browser doesn't let us. Then at least it is marked
      copy.lastChild.textContent = "Marked";
    }
    setTimeout(() => (copy.lastChild.textContent = "Copy"), 1400);
  });
  node.append(make("figure.wide.at-home", {}, examples, glass, make("div.take-home", {}, make("div", {}, make("p.head", {}, "And at home"), make("p.label", {}, CODE ? "" : "The code comes to GitHub together with the film. Then you open a terminal in its folder and type these two lines. ", "The last line paints the one who is on the TV at the top right now. Same number, same words, same picture. You don’t need a graphics card, he only takes a little longer.")), make("div.home-lines", {}, home, copy))));
  say(make("em", {}, "Everything you type here happens in your browser. Pick an example, or write your own line."));
  line.placeholder = 'python paint.py girl "pearl earring" --dust 7';
}
