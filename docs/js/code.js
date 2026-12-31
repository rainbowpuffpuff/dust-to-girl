// The real code, exactly as it lies in the repository. It slides in from the right, at the place you asked for.

import { make, button } from "./ui.js";

const files = new Map();
export const read = (name) => {
  if (!files.has(name)) files.set(name, fetch(new URL("code/" + name, location.href), { cache: "no-store" }).then((a) => (a.ok ? a.text() : Promise.reject(new Error(name + " isn’t here")))));
  return files.get(name);
};

// Which lines belong to "class Look"? From there to the next line that doesn't stand further to the right.
export function passage(text, find) {
  const lines = text.split("\n"), from = lines.findIndex((l) => l.trimStart().startsWith(find));
  if (from < 0) return null;
  const deep = (l) => l.length - l.trimStart().length;
  let to = from;
  for (let i = from + 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    if (deep(lines[i]) <= deep(lines[from]) && !/^\s*[)\]}]/.test(lines[i])) break;
    to = i;
  }
  return { from: from + 1, to: to + 1, lines: lines.slice(from, to + 1) };
}

// A little colour, so that the eye finds its way: words of the language, names, texts, remarks.
const KINDS = /("""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(#[^\n]*)|\b(def|class|for|in|if|else|elif|return|import|from|as|with|while|not|and|or|is|lambda|yield|break|continue|global|None|True|False|try|except|raise|assert|pass)\b|\b(\d[\d_.]*(?:e-?\d+)?)\b/g;
export function coloured(text) {
  const out = [];
  let at = 0;
  for (const m of text.matchAll(KINDS)) {
    if (m.index > at) out.push(text.slice(at, m.index));
    out.push(make("span." + (m[1] ? "t" : m[2] ? "r" : m[3] ? "k" : "n"), {}, m[0]));
    at = m.index + m[0].length;
  }
  out.push(text.slice(at));
  return out;
}

const shelf = ["model.py", "paint.py", "train.py", "export.py"];
let drawer = null;
function build() {
  const tabs = make("div.drawer-tabs", { role: "tablist" }), body = make("div.drawer-body", { tabindex: "0" });
  const copy = button("Copy", async () => {
    await navigator.clipboard?.writeText(await read(now));
    copy.querySelector("span:last-child").textContent = "Copied";
    setTimeout(() => (copy.querySelector("span:last-child").textContent = "Copy"), 1400);
  }, { quiet: true });
  const el = make("dialog.drawer", { "aria-label": "The code" }, make("div.drawer-top", {}, tabs, copy, button("", () => el.close(), { image: "close", title: "Close", quiet: true })), body);
  let now = "";
  tabs.append(...shelf.map((name) => make("button.tab", { type: "button", role: "tab", data: { name }, onclick: () => open(name) }, name)));
  el.addEventListener("click", (e) => e.target === el && el.close()); // a click beside the drawer closes it
  document.body.append(el);
  const open = async (name, find) => {
    now = name;
    for (const t of tabs.children) t.setAttribute("aria-selected", String(t.dataset.name === name));
    let text;
    try {
      text = await read(name);
    } catch (error) {
      return body.replaceChildren(make("p", {}, error.message));
    }
    const place = find && passage(text, find);
    const rows = [];
    // colour first, then cut into lines, because a remark can be longer than one line
    let row = make("span.row-text");
    const push = () => (rows.push(row), (row = make("span.row-text")));
    for (const piece of coloured(text.replace(/\n$/, ""))) {
      const kind = typeof piece === "string" ? "" : piece.className;
      (typeof piece === "string" ? piece : piece.textContent).split("\n").forEach((part, i) => {
        if (i) push();
        if (part) row.append(kind ? make("span." + kind, {}, part) : part);
      });
    }
    push();
    body.replaceChildren(make("div.listing", {}, rows.map((r, i) => make("div.row-line" + (place && i + 1 >= place.from && i + 1 <= place.to ? ".here" : ""), { data: { n: i + 1 } }, r))));
    if (!el.open) el.showModal();
    const first = body.querySelector(".here");
    body.scrollTop = first ? Math.max(0, first.offsetTop - 70) : 0;
  };
  return { el, open };
}
export const showCode = (name, find) => (drawer ??= build()).open(name, find);

// A link in the text like  <a data-code="model.py" data-find="class Look">  gets its line numbers here.
export function link(name, find, text) {
  const a = make("button.source", { type: "button", onclick: () => showCode(name, find) }, text || name);
  read(name).then((t) => {
    const p = passage(t, find);
    if (p && !text) a.textContent = `${name}, line ${p.from}`;
  }, () => a.remove());
  return a;
}
export function linkAll() {
  for (const a of document.querySelectorAll("[data-code]")) a.replaceWith(link(a.dataset.code, a.dataset.find || "", a.textContent.trim()));
}
