// "If you think he's guilty, subscribe. So you'll know when he does it again. And if you think he's innocent, subscribe, too."
// Only in the film that says it (plan C), rec/says.mjs finds the line: scroll.html?film&says=test.ballot@421.05_421.51_425.65_426.23_428.50
// Two yellow slips, and both of them get the same red one. The numbers are the seconds at which the words are spoken and at which the line ends. The plan of the film says where the page stands then.

import { make } from "../ui.js";
import { mix, part } from "./time.js";

const SLIPS = [["guilty", 0.27, 0.3, -4], ["subscribe", 0.68, 0.335, 3], ["innocent", 0.27, 0.585, 2.5], ["subscribe", 0.68, 0.62, -3.5]]; // what it says, where it hangs (across: share of the room left of the TV), how crooked
const FLY = 0.6, LEAVE = 0.8; // seconds

export const ballot = {
  build(layer, says) {
    const numbers = [...says].map((x) => x.split("@")).find(([id]) => id === "test.ballot")?.[1];
    if (!numbers || this.slips) return;
    this.seconds = numbers.split("_").map(Number);
    this.slips = SLIPS.map(([text]) => { const red = text === "subscribe"; return make("div.wish." + (red ? "red" : "one"), { "aria-hidden": "true", style: { fontSize: `calc(${red ? 42 : 40}px * var(--u))` } }, text); });
    layer.append(...this.slips);
  },

  play(plan) {
    if (!this.slips) return;
    const place = (sec) => { const k = plan.findIndex(([t]) => t >= sec * 1000), [t1, s1] = plan[k] ?? plan.at(-1), [t0, s0] = plan[k - 1] ?? [t1, s1]; return t1 > t0 ? s0 + ((s1 - s0) * (sec * 1000 - t0)) / (t1 - t0) : s1; };
    const words = this.seconds.slice(0, -1), end = this.seconds.at(-1);
    this.when = words.map((t) => [place(t - FLY), place(t)]), (this.goes = [place(end - LEAVE), place(end)]);
  },

  draw(s, { home, high, u }) {
    if (!this.when) return;
    const free = home.x - home.wide / 2, off = part(s, ...this.goes);
    this.slips.forEach((el, i) => {
      const [text, x, y, lean] = SLIPS[i], red = text === "subscribe", way = part(s, ...this.when[i]), fly = 1 - (1 - way) ** 3, out = part(off, i * 0.08, 1) ** 2, on = way > 0 && out < 1;
      el.style.opacity = on ? (red ? Math.min(1, way * 2.5) : 1).toFixed(3) : "0";
      // the yellow ones come flying from below, the red ones are pressed on like a stamp, and in the end everything falls down
      if (on) el.style.transform = `translate(${(free * x - (red ? 0 : (1 - fly) * 90 * u)).toFixed(1)}px, ${((red ? high * y : mix(high + 80 * u, high * y, fly)) + out * high * 0.95).toFixed(1)}px) translate(-50%, -50%) rotate(${(lean + (red ? 0 : (1 - fly) * -40) + out * (i % 2 ? 24 : -20)).toFixed(2)}deg) scale(${(1 + (red ? 0.7 : 0.25) * (1 - fly)).toFixed(4)})`;
    });
  },
};
