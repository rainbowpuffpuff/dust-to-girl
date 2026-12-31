// "This is mine": a dust number and a few words are enough to get exactly the same picture on another computer.
// So there is nothing to upload. You copy a line of text, send it to somebody yourself, and he paints it again over there.

import { make, button, number } from "./ui.js";
import { state, setState, address, understand } from "./state.js";
import { tile } from "./screen.js";
import { layers } from "./he.js";

const plus = (words) => (words.length ? words.join(" + ") : "nobody said a word");
const loud = (s) => (s.volume === 2 || !s.words.length ? "" : `, volume ${number(s.volume)}`);
export const line = (s = state) => `Mine is dust ${s.channel}: ${plus(s.words)}${loud(s)}`;
export const link = (s = state) => location.href.split("#")[0] + address(s);
const atHome = () => /^(localhost|127\.|\[::1\])/.test(location.hostname) || location.protocol === "file:";

// A postcard with a frame and a label, like in a museum. It is drawn here, and it stays here until you save it.
export async function postcard(man, picture, s = state, c = make("canvas", { width: 1200, height: 1560 })) {
  await Promise.all(["80px Fell", "600 30px Recursive", "30px Literata"].map((f) => document.fonts.load(f)));
  const g = c.getContext("2d");
  g.textAlign = "left";
  const wall = g.createRadialGradient(600, 520, 100, 600, 640, 1150);
  wall.addColorStop(0, "#f7f3e8"), wall.addColorStop(1, "#d9d2c0");
  g.fillStyle = wall;
  g.fillRect(0, 0, 1200, 1560);
  const box = (x, y, w, h, r, fill, shadow) => {
    g.save();
    if (shadow) [g.shadowColor, g.shadowBlur, g.shadowOffsetY] = shadow;
    g.fillStyle = fill;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
    g.restore();
  };
  // the wooden frame, the dark edge, the picture
  const wood = g.createLinearGradient(100, 90, 1100, 1090);
  wood.addColorStop(0, "#b8774a"), wood.addColorStop(0.5, "#83492a"), wood.addColorStop(1, "#5b2f1a");
  box(100, 90, 1000, 1000, 46, wood, ["rgb(60 40 20 / .45)", 60, 26]);
  box(134, 124, 932, 932, 26, "#0f0c0b");
  const small = tile(make("canvas"), picture, man);
  g.save();
  g.beginPath();
  g.roundRect(152, 142, 896, 896, 12);
  g.clip();
  g.imageSmoothingEnabled = false;
  g.drawImage(small, 152, 142, 896, 896);
  // the dots stay visible, but softer
  g.globalAlpha = 0.6;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  g.drawImage(small, 152, 142, 896, 896);
  g.restore();
  // the label
  box(250, 1160, 700, 306, 6, "#fffdf8", ["rgb(60 40 20 / .32)", 22, 8]);
  g.fillStyle = "#1b2322";
  g.textBaseline = "alphabetic";
  g.font = "72px Fell";
  g.fillText(`Dust number ${s.channel}`, 292, 1248, 616);
  g.font = "600 31px Recursive";
  g.fillStyle = "#9a6c00";
  g.fillText(plus(s.words) + loud(s), 292, 1306, 616);
  g.fillStyle = "#56615f";
  g.font = "29px Literata";
  g.fillText("Painted by an AI, out of nothing but dust.", 292, 1370, 616);
  g.fillText("This person doesn’t exist.", 292, 1412, 616);
  if (!atHome()) (g.font = "440 24px Recursive"), (g.textAlign = "center"), g.fillText((location.host + location.pathname).replace(/\/(index\.html)?$/, ""), 600, 1520, 1000);
  return c;
}

const save = (href, name) => make("a", { href, download: name }).click();
const file = (s) => `dust-${s.channel}-${s.words.join("-").replace(/ /g, "_") || "nothing"}`;

// The window that opens. best() is the painting with all the wipes. Maybe he is still working on it, then you can watch.
export function mineWindow(man, best) {
  const card = make("img.postcard", { alt: "" }), wet = make("canvas.postcard", { width: 1200, height: 1560 }), quiet = layers(man);
  const get = () => (best()?.finished ? best().picture : null), kicker = make("p.kicker"), text = make("p.mine-line", { tabindex: "0" }), news = make("p.small", { "aria-live": "polite" });
  const say = (what) => ((news.textContent = what), clearTimeout(say.timer), (say.timer = setTimeout(() => (news.textContent = calmWords), 2600)));
  const calmWords = "It’s a number and a few words, nothing about you. And nobody gets it unless you send it.";
  const copy = async (what, done) => {
    try {
      await navigator.clipboard.writeText(what);
      say(done);
    } catch {
      getSelection().selectAllChildren(text);
      say("Your browser doesn’t let me copy. I’ve marked it for you, please copy it yourself.");
    }
  };
  const field = make("input", { type: "text", placeholder: "Mine is dust 4711: girl + hat", "aria-label": "Paste a line from somebody else", autocomplete: "off", spellcheck: false });
  const open = () => {
    const heard = understand(field.value, man);
    if (!heard) return field.value.trim() && say("I can’t find a dust number in there.");
    field.value = "";
    el.close();
    setState({ ...heard, exact: true }, "line");
  };
  field.addEventListener("keydown", (e) => e.key === "Enter" && open());
  field.addEventListener("paste", () => setTimeout(open));
  const pictures = make("div.row", {},
    button("Save the postcard", async () => save((await postcard(man, get())).toDataURL("image/png"), file(state) + ".png"), { image: "save" }),
    button("Only the picture", () => save(tile(make("canvas"), get(), man).toDataURL("image/png"), file(state) + "-128.png"), { quiet: true }));
  const el = make("dialog.mine", { "aria-label": "This is mine" },
    make("div.mine-card", {}, card, wet),
    make("div.mine-text", {},
      button("", () => el.close(), { image: "close", title: "Close", quiet: true }),
      kicker, make("h2", {}, "This one is yours"),
      make("p", {}, "You don’t have to send the picture to anybody. The number of the dust and the words are enough: on every other computer, the same picture comes out of them, dot by dot."),
      text,
      make("div.row", {}, button("Copy this line", () => copy(line(), "Copied. Now put it into a comment, or send it to somebody."), { strong: true }), button("Copy a link", () => copy(link(), "The link is copied. It opens exactly this picture."), { image: "link" }),
        navigator.share && matchMedia("(pointer: coarse)").matches && button("Send it", () => navigator.share({ text: line(), url: link() }).catch(() => {}), {})),
      news, pictures,
      make("label.theirs", {}, make("span", {}, "Did somebody send you a line? Paste it here:"), field)));
  document.body.append(el);
  el.addEventListener("click", (e) => e.target === el && el.close());
  let drawing = false;
  const show = async () => {
    if (!el.open || drawing) return;
    const now = best(), picture = get();
    kicker.textContent = picture ? "Painted on your own computer" : `He is painting it with all ${man.wipes} wipes: ${now?.sums.length || 0} are done`;
    text.textContent = line();
    for (const b of pictures.children) b.disabled = !picture;
    drawing = true;
    if (picture) {
      card.src = (await postcard(man, picture)).toDataURL("image/png");
      card.alt = `His picture out of dust number ${state.channel}`;
      await card.decode().catch(() => {});
    } else if (now) {
      const { picture: clean, dust } = now.show(now.ready, quiet);
      await postcard(man, clean.map((v, i) => v + dust[i]), state, wet);
    }
    card.hidden = !picture;
    wet.hidden = !!picture;
    drawing = false;
    if (best() !== now || !!get() !== !!picture) show(); // something new has happened in the meantime
  };
  return {
    el, show,
    open() {
      news.textContent = calmWords;
      el.showModal();
      show();
    },
  };
}
