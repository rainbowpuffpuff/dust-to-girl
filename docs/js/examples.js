// Portraits to play with. If the school has sent some, we take those (he has never seen them).
// Until then he paints a few himself.

import { numbers } from "./screen.js";

let waiting = null;
export function examples(he, man) {
  return (waiting ??= load(he, man));
}
async function load(he, man) {
  try {
    const base = new URL("school/", location.href), answer = await fetch(new URL("examples.json", base));
    if (!answer.ok) throw 0;
    const list = await answer.json(), all = Array.isArray(list) ? list : list.pictures;
    return await Promise.all(all.map(async (p) => {
      const img = new Image();
      img.src = new URL("examples/" + p.file.replace(/^examples\//, ""), base).href;
      await img.decode();
      return { ...p, words: (p.words || []).filter((w) => man.words.includes(w)), picture: numbers(img, man) };
    }));
  } catch {
    await he.ready;
    const runs = man.words.slice(0, 6).map((w, i) => ({ dust: he.dust(480 + i), words: [w] }));
    return new Promise((ok) => he.paint({ lane: "examples", runs, steps: he.steps(12), show: "last", urgent: 0, onEnd: (takes) => ok(takes.map((t, i) => ({ words: runs[i].words, title: "", own: true, picture: t.picture }))) }));
  }
}
