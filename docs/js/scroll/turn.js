// Scene 14: what he is. Vermeer's girl hangs on our wall again, and we walk along it to the old TV: a number, a few words and five lines of code, more
// there isn't. She turns into the numbers of his file, we go so close that there is nothing else, and from far away she looks at us again.
// Then the TV goes off, and in the dark we walk back to Vermeer's girl.

import { calm, make } from "../ui.js";
import { handful } from "../dust.js";
import { ease, mix, part, smooth, wiped, zoom } from "./time.js";
import { faces } from "./face.js";
import { glide } from "./flight.js";
import * as numbers from "./numbers.js";
import { room, spot } from "./nailwall.js";
import { hands, quickly, wipe, wiping } from "./wiping.js";
import { you } from "./you.js";

const GO = [0.05, 2.8], NUMBER = 3.0, CODE = 5.4, LINE = 0.5, WIPE = [CODE + 2.7, CODE + 4.1], HANDS = [[1, ...WIPE], ...quickly(2, 6, WIPE[1])], REST = [WIPE[1] + 1.25, WIPE[1] + 2.9];
const HE = REST[1] + 0.5, TURN = [HE + 0.45, HE + 1.35], NEAR = [HE + 1.05, HE + 2.75], FAR = [HE + 3.35, HE + 4.75], OFF = HE + 4.65, YOU = [OFF + 0.97, OFF + 1.85], BACK = [OFF + 2.9, OFF + 5.7], END = BACK[1] + 0.2;
// the five lines, exactly as they stand in paint.py. And what they say
const LINES = [
  ["a = look(painter, dust, step, words)", "He looks, with your wish in his ear."],
  ["b = look(painter, dust, step, fewer)", "He looks again, without it."],
  ["pearl = a - b", "What’s left is mostly the pearl."],
  ["guess = b + loud * pearl", "He does a bit more of that."],
  ["dust = wipe(dust, guess, step, next_step)", "And he wipes. Please don’t run."],
];

export default {
  name: "A number and five lines", long: END,
  scenes: [{ id: "home", name: "A number and five lines", at: 0 }],

  build(layer, { turns, beat, line }, { man, recording }) {
    const say = turns("beside own"), { number, words } = man.bet, many = man.numbers.toLocaleString("en"), typed = words.map((w) => (w.includes(" ") ? `"${w}"` : w)).join(" ");
    beat("home.door", 0, NUMBER - 0.1, "Along the dark wall, from Vermeer’s girl to the old TV. The dust of the bet is on it");
    say("home.dust", NUMBER - 0.1, CODE, "The old TV, with the dust and its number", make("span.shown", {}, `Dust no. ${number}.`), "The same number and the same words, and you get the same girl. Every time.", make("p.typed-line", {}, make("span", {}, "python paint.py "), typed, " ", make("i", {}, "--dust " + number)));
    this.five = LINES.map(([code, says]) => make("li", {}, make("code", {}, code), make("span", {}, says)));
    say("home.code", CODE, HE - 0.05, "Five lines of code, one after the other. At the last one the hand wipes over the glass, again and again, until she is there", "And five lines.", make("ol.five-lines", {}, this.five), (this.often = make("p.big", {}, "Fifty times in a row. That’s all.")));
    const real = make(recording ? "p.label.read" : "p.label", { data: { beat: "home.he+1" } }, "These are really his.");
    say("home.he", HE, OFF + 0.5, "She looks at us from the TV, and line by line she turns into small numbers. We go closer until there are only numbers, and back again: from far away she still looks at us. Then the TV goes off", "And there was never a he.", `Only a file with ${many} numbers.`, real);
    line(NEAR[0] + 1.0, FAR[0] + 0.5, real); // only while they are large enough to be read
    say("home.off", OFF + 0.95, BACK[0] + 0.1, "The picture has shrunk to a white dot in the dark glass. When our eyes are used to the dark, somebody is there: the outline of whoever is looking. The dot hangs at their ear like a pearl", "We just said he.", "You did the rest.");
    beat("home.back", BACK[0] + 0.1, END, "We walk back along the dark wall, to Vermeer’s girl");
  },

  async load(world) {
    const { stage, image, sheet, man } = world, [film, sees, code] = await Promise.all([image("flipbook/" + man.bet.film), image("flipbook/" + man.bet.sees), fetch("code/paint.py").then((a) => a.text()), sheet("whole", "vermeer/whole.webp")]);
    if (!stage.has("bet")) await Promise.all([stage.filmSlowly("bet", film, 50), stage.filmSlowly("bet sees", sees, 50)]);
    if (!stage.has("bet dust")) stage.dust("bet dust", handful(man.bet.number, man.dots), man.size);
    faces(stage), wiping(stage);
    await Promise.all([numbers.load(world), you.load(world)]);
    for (const [line] of LINES) if (!code.includes(line)) console.error("This line isn't in paint.py any more:", line);
  },

  draw(s, world, { now }) {
    const { stage, home, wide, high, tiny, man } = world, tv = home.wide * 0.878;
    stage.clear(13, 19, 18);
    // ---- the wall. The TV stands further left on it than the painting
    const along = glide(s, ...GO, 0.9, 0.9) - glide(s, ...BACK, 0.9, 0.9), way = home.x + home.wide * 0.88, x = home.x - (1 - along) * way; // so far that the TV and its light are really gone
    // ---- towards the glass until there are only numbers, and back. One point of the picture stays where it is, everything else grows away from it
    const close = calm() ? Math.round(glide(s, ...NEAR) - glide(s, ...FAR)) : glide(s, ...NEAR, 0.7, 0.8) - glide(s, ...FAR, 0.7, 0.8), Z = numbers.large(high, tiny ? 22 : 12.5) / tv, z = zoom(1, Z, close * mix(0.88, 1, part(s, NEAR[0], FAR[1])));
    const to = [home.x - tv * 0.06, home.y - tv * 0.07], still = [(to[0] * Z - wide * (tiny ? 0.5 : 0.66)) / (Z - 1), (to[1] * Z - high * (tiny ? 0.24 : 0.5)) / (Z - 1)], turned = part(s, ...TURN), only = part(Math.log(z), Math.log(2.4), Math.log(7));
    const X = (v) => still[0] + (v - still[0]) * z, Y = (v) => still[1] + (v - still[1]) * z, inside = z > 1 && X(home.x - tv / 2) < -9 && X(home.x + tv / 2) > wide + 9 && Y(home.y - tv / 2) < -9 && Y(home.y + tv / 2) > high + 9;
    if (!inside) {
      room(world, { bare: 0, hung: 0, now, x: along * way, still, closer: z });
      // she hangs where she has always hung
      const { w, h } = spot(world), hers = home.x - w / 2 + along * way;
      if (hers < wide) stage.put("whole", hers, home.y - h / 2, w, h);
    }
    if (along > 0) {
      const place = { x: z > 1 ? X(x) : x, y: Y(home.y), wide: home.wide * z }, hand = hands(HANDS, s), f = s < REST[0] ? hand.f : mix(hand.f, 50, ease(s, ...REST)), off = part(s, OFF + 0.45, OFF + 1.25);
      if (off <= 0) {
        if (!inside) stage.set({ ...place, film: "bet", ...wiped(man, f), dust: "bet dust" });
        wipe(stage, place, hand, "bet sees", man.size);
        numbers.draw(stage, { x: place.x, y: place.y, wide: tv * z, film: "bet", page: 49, turned, near: only, now, hush: tiny ? [0.5, 0.78, 1.7, 0.365] : world.words === "all" ? [0.12, 0.47, 0.34, 0.36] : world.words === "off" || world.spoken ? [0, 0, 0, 0] : [0.13, 0.585, 0.17, 0.11] });
        const words = part(Math.log(z), Math.log(1.2), Math.log(2.1));
        world.shade = tiny ? [words, 0] : [0, words * (world.words === "all" ? 1 : world.spoken ? 0 : 0.3)];
      } else this.goOut(stage, place, tv, off, 1 - ease(s, BACK[0] + 0.75, BACK[0] + 1.75), now, ease(s, ...YOU)); // it stays until the TV has left the picture
      const y = home.y + home.wide / 2 + 9, there = ease(along, 0.9, 1) * (1 - ease(s, REST[1] - 0.3, REST[1] + 0.2));
      world.sign(x - home.wide * 0.445, y, there, "dust no.", man.bet.number);
      const k = hand.list.at(-1)?.k ?? Math.round(f);
      world.sign(x + home.wide * 0.439, y, there * ease(s, WIPE[0], WIPE[0] + 0.2), "wipe", `${k} of 50`, "right");
    }
    // ---- which of the five lines is it?
    const line = (s - CODE - 0.15) / LINE, soft = (at) => smooth(part(line, at - 0.12, at + 0.12)), turn = (white, gold, u) => Math.round(mix(white, gold, u));
    this.five.forEach((li, i) => {
      const read = soft(i), here = read * (1 - (i < 4 ? soft(i + 1) : ease(s, REST[0] - 0.06, REST[0] + 0.06)));
      li.style.opacity = 0.3 + 0.42 * read + 0.28 * here;
      li.firstChild.style.color = `rgb(${turn(253, 237, here)} ${turn(250, 192, here)} ${turn(243, 67, here)})`;
    });
    this.often.style.opacity = ease(s, WIPE[1] + 0.1, WIPE[1] + 0.4);
    return along > 0 && s > TURN[0] && (s < OFF + 0.5 || (s > YOU[0] && s < BACK[0] + 1.75)) && !calm(); // the light of the tube runs over the numbers. And later somebody breathes
  },

  // An old TV goes off: the picture falls together into a line, the line into a dot, and the dot glows on for a while
  // (there: our eyes get used to the dark, and then somebody is in the glass)
  goOut(stage, place, tv, u, after, now, there) {
    const flat = part(u, 0, 0.32), short = part(u, 0.32, 0.6), high = mix(1, 0.006, 1 - (1 - flat) ** 3), long = mix(1, 0.012, 1 - (1 - short) ** 2.4), { x, y } = place;
    const room = 1 - smooth(part(u, 0, 0.5)); // the light in the room sinks together with the picture
    stage.set({ ...place, film: "nothing", wa: 1, light: stage.light({ film: "bet", a: 49, wa: 1 }).map((c) => c * room) });
    if (flat < 1) numbers.draw(stage, { x, y, wide: tv, high: tv * high, film: "bet", page: 49, now });
    if (flat > 0) stage.put("white", x - (tv * long) / 2, y - Math.max(1.2, (tv * high) / 2), tv * long, Math.max(2.4, tv * high), { strength: (flat < 1 ? flat ** 2 * 0.9 : 1) * after * (1 - part(u, 0.56, 0.66)), soft: 0.02 });
    you.draw(stage, x, y, tv, there * after, now);
    const dot = part(u, 0.4, 0.62) * after, r = tv * 0.017, glow = tv * mix(0.16, 0.09, part(u, 0.6, 1));
    stage.put("light", x - glow, y - glow, 2 * glow, 2 * glow, { strength: 0.5 * dot, tint: [0.8, 0.88, 1] });
    for (const k of [1.9, 1.25, 1]) stage.put("light", x - r * k, y - r * k, 2 * r * k, 2 * r * k, { strength: dot, tint: [0.99, 0.976, 0.933] });
  },
};
