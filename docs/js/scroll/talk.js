// One moment of the film, and several texts one after the other, all in the same place. Each text starts at its own time:
//   const tell = talk(pen, layer, "beside");  tell("lesson.4", 4, 9, "what you see", [4, "Headline", "small line"], [6, "Next headline"]);
// A part of a text can also come later while the rest stays: [5, "small line"] instead of "small line", and ["Headline.", [5, "More of it."]].
// Both together work, too: [5, ["Small line.", [6, " More of it."]]]
import { make } from "../ui.js";

export function talk({ beat, line }, layer, kind = "beside") {
  const box = make(`div.${kind}.turning`);
  layer.append(box);
  return (id, from, to, see, ...texts) => {
    beat(id, from, to, see);
    return texts.map(([start, title, ...more], i) => {
      const end = texts[i + 1]?.[0] ?? to;
      const say = (x, tag) => {
        if (!Array.isArray(x)) return x?.nodeType ? x : tag ? make(tag, {}, x) : x;
        const el = x[1]?.nodeType ? x[1] : make(tag || "span", {}, ...(Array.isArray(x[1]) ? x[1].map((y) => say(y)) : [x[1]]));
        el.dataset.beat = id + "+";
        line(x[0], end, el);
        return el;
      };
      const el = make("div", { data: { beat: i ? `${id}+${i}` : id } }, title && make("p.fly-title", {}, Array.isArray(title) ? title.map((x) => say(x)) : title), ...more.filter(Boolean).map((m) => say(m, "p.big")));
      box.append(el);
      line(start, end, el);
      return el;
    });
  };
}
