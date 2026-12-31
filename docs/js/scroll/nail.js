// Scene 15, the end: the oldest story about a portrait. A flight through Wright's painting to the tip of a pencil, the line that
// she draws, and what is left of it: the empty place on our wall, and a nail. Whose face would you hang there?

import { make } from "../ui.js";
import { handful } from "../dust.js";
import { clamp, ease, mix, part, smooth, zoom } from "./time.js";
import { cloud, flight } from "./flight.js";
import { ink } from "./ink.js";
import { outline, room, spot } from "./nailwall.js";
import { faces, hang } from "./face.js";
import { storm } from "./storm.js";
import { TAKES, take } from "./take.js";

const OFF = [0.1, 1.15], PAN = [2.1, 3.3], TIP = [0.38934, 0.35531];
const LAMP = 5.7, BOY = 7.2, HER = 9.4, POINT = 11.7, BACK = 15.5, SAYS = 15.1; // when the camera gets there, and when there's room for words again
const DRAWN = [10.1, 12.0], REST = [16.5, 18.3], HE = [16.6, 17.9], SHE = [18.6, 19.6], TURN = [20.4, 21.9], LIT = [21.5, 23.1], CLOSER = [25.7, 28.4], TAKE = 29.35, LAST = TAKE + TAKES, END = LAST + 3.45; // TAKE: what to take home, see take.js
const CHALK = [250, 228, 172];
const STORM = { dust: [0.70, 0.90], out: [0.84, 1.14], gone: [1.54, 1.78] }; // "The same trick can even forecast tomorrow's weather." In the empty place, and before the next sentence it is empty again
const FACES = [22.4, 25.9], EACH = 0.5; // somebody new in the empty place, all the time. And then nobody
let pieces = null;

export default {
  name: "The empty nail, again", long: END,
  scenes: [{ id: "nail", name: "The empty nail, again", at: 0 }],

  build(layer, { turns, beat, line }, { man, recording, says }) {
    this.storm = !recording || says.has("nail.weather");
    const say = turns(), own = turns("beside own last");
    const weather = !recording && make("p.label", { data: { beat: "nail.left+1" } }, "The same trick can even forecast tomorrow’s weather. This is a real forecast by an AI called GenCast: a storm, worked out from the weather of the day before. It starts with dust, too.");
    say("nail.left", 0.6, PAN[0] + 0.2, "She’s taken off the wall. What stays is the nail, and for a moment a storm comes out of the dust in the empty place", "So what’s left for the empty nail?", weather);
    if (weather) line(STORM.dust[0], STORM.gone[1] + 0.1, weather);
    say("nail.whole", PAN[1] - 0.45, PAN[1] + 1.35, "Further along the wall: a girl, a sleeping boy, and an oil lamp behind a red curtain", "The oldest story about a portrait is about a girl in Corinth.", make("p.label", {}, make("b.title", {}, "The Corinthian Maid"), "Joseph Wright of Derby, 1782 to 1784. National Gallery of Art, Washington. The bright line that comes in a moment is ours."));
    beat("nail.boy", LAMP + 0.1, BOY + 0.55, "Past the lamp to the boy. He’s asleep", "p.fly-line.up", "The boy she loves has to go away.");
    beat("nail.lamp", BOY + 0.75, HER - 0.25, "From his face over his shadow on the wall", "p.fly-line.up", "A lamp throws his shadow on the wall.");
    beat("nail.her", HER - 0.25, DRAWN[0], "Her face, very close. She looks at the wall and nowhere else");
    beat("nail.line", DRAWN[0], POINT + 1.35, "Along her arm to the tip of her pencil. A line comes down around the shadow and meets it", "p.fly-line.up", "So she draws a line around it.");
    beat("nail.beauty", SAYS, HE[0] - 0.05, "Back again, until we see both of them, and the line around his shadow", "p.fly-line.up", "She didn’t draw him because he was beautiful.");
    beat("nail.leaving", HE[0] - 0.05, SHE[1] - 0.1, "He gets dark and is gone. She’s still looking at the line", "p.fly-line.up", "She drew him because he was leaving.");
    beat("nail.stays", SHE[1] - 0.1, LIT[0] + 0.5, "Only the line is left on the dark wall, and it stands still. Then it straightens, and is the edge of the empty place");
    say("nail.anybody", LIT[0] + 0.5, FACES[1] - 0.1, "The empty place and the nail in warm light. Portraits come out of the dust and go again", "It can paint anybody.");
    say("nail.empty", FACES[1] + 0.2, TAKE - 0.1, "The nail, and nothing else", "Only you know who you’d miss.");
    take.words({ say, beat, line, layer, at: TAKE, man });
    // first only the question and the nail. The door and the small print come later, and not at all in the film
    const later = !recording && make("div", { data: { beat: "nail.end+1" } }, make("p.to-him", {}, make("a.button.strong", { href: this.door({ man }) }, "Play around with him"), make("small", {}, "He works on your own computer. Nobody sees what you paint.")),
      make("p.label.credits", {}, "His pictures in this film were painted beforehand, by the same painter, so that nobody had to wait. The old paintings: Johannes Vermeer (Mauritshuis, The Hague), Gerard de Lairesse (Rijksmuseum, Amsterdam), Joseph Wright of Derby (National Gallery of Art, Washington). The storm: a forecast by GenCast (Google DeepMind, CC BY 4.0), made out of modified Copernicus Climate Change Service information 2023. We have drawn its wind. The photo: Etienne Carjat, around 1863 (The Met, New York). The portraits: PD12M. They all belong to everybody. The pipe that isn’t a pipe is by René Magritte, 1929."),
      make("p.label.credits", {}, "The quotes: AFP (", make("a", { href: "https://www.enca.com/girl-ai-earrings-sparks-dutch-art-controversy" }, "eNCA, 11 March 2023"), "). Forbes, 16 September 2022 (", make("a", { href: "https://petapixel.com/2022/12/21/midjourny-founder-admits-to-using-a-hundred-million-images-without-consent/" }, "PetaPixel"), "). Charles Baudelaire, The Salon of 1859. Mary Shelley, Frankenstein, chapter 11. The 93,000 dragons: ", make("a", { href: "https://www.technologyreview.com/2022/09/16/1059598/this-artist-is-dominating-ai-generated-art-and-hes-not-happy-about-it/" }, "MIT Technology Review, 16 September 2022"), "."));
    own("nail.end", LAST, END + 1, "The empty place and the nail in warm light. Nothing else", "Whose\u00a0face would you hang\u00a0here?", later);
    if (later) line(LAST + 1.65, END + 1, later);
  },

  // the free page, with the same girl on its TV
  door: ({ man }) => `./#channel=${man.bet.number}&words=${man.bet.words.map((w) => encodeURIComponent(w.replace(/ /g, "_"))).join("+")}&volume=${man.bet.loud}&painter=${man.version}`,

  leaves: () => null,

  async load(world) {
    const { sheet, stage, image, man } = world;
    pieces = await (await fetch("corinth/pieces.json")).json();
    await sheet("whole", "vermeer/whole.webp");
    await Promise.all(pieces.sheets.map((p) => sheet("corinth " + p.name, `corinth/${p.name}.webp`)));
    this.key = null;
    faces(stage);
    if (this.storm) {
      if (!stage.has("bet dust")) stage.dust("bet dust", handful(man.bet.number, man.dots), man.size);
      await storm.load(world);
    }
    await take.load(world);
    if (man.anybody) await stage.filmSlowly("anybody", await image("flipbook/" + man.anybody.film), man.anybody.who.length);
  },

  // the stations of the flight, for this size of the window
  way({ wide, high, tiny, left, u }) {
    const key = [wide, high].join();
    if (key === this.key) return;
    this.key = key;
    const { ratio } = pieces, tall = high / wide; // (x, y): a place in the painting, w: how much fits across the screen, (gx, gy): where on the screen that place stands
    const view = (s, rest, [x, y], w, gx, gy) => ({ s, rest, x: x - gx * w, y: y / ratio - gy * tall * w, w });
    const words = tiny ? 0 : left + 466 * u, size = tiny ? wide * 0.92 : Math.min(high * 0.84 * ratio, wide - words - 34 * u);
    this.whole = { size, x: tiny ? wide / 2 : words + (wide - words - 34 * u) / 2 + 8 * u, y: tiny ? 62 + size / ratio / 2 + 10 : high * 0.49 };
    this.first = view(PAN[1], 0.75, [0.5, 0.5], wide / size, this.whole.x / wide - 0.5, this.whole.y / high - 0.5);
    this.at = flight(tiny
      ? [this.first, view(LAMP, 0.1, [0.29, 0.34], 0.36, 0, -0.17), view(BOY, 0.35, [0.342, 0.362], 0.19, 0, -0.18), view(HER, 0.45, [0.505, 0.325], 0.185, 0.02, -0.18), view(POINT, 1.4, TIP, 0.062, -0.1, -0.16), view(BACK, 9, [0.41, 0.335], 0.36, 0, -0.17)]
      : [this.first, view(LAMP, 0.1, [0.275, 0.335], 0.4, 0.13, -0.04), view(BOY, 0.35, [0.345, 0.365], 0.21, 0.15, -0.05), view(HER, 0.45, [0.503, 0.325], 0.195, 0.17, -0.05), view(POINT, 1.4, TIP, 0.052, 0.06, -0.06), view(BACK, 9, [0.425, 0.33], 0.46, 0.15, -0.015)]);
  },

  draw(s, world, { now, awake }) {
    const { stage, home, wide, high, tiny } = world, pen = ink(stage);
    stage.clear(13, 19, 18);
    if (!pieces) return;
    let blows = false, sits = false, room_ = null; // the storm, and whoever sits behind the dust
    this.way(world);
    // ---- the empty place of scene 4. She goes, the nail stays, and then we walk along the wall
    const pan = ease(s, ...PAN), step = wide * 0.5 + home.wide * 0.8 + (wide - home.x) * 0.5;
    if (s < PAN[1]) {
      const { place, nail, w, h } = spot(world), off = ease(s, ...OFF), x = -pan * step;
      pen.room({ place: [place[0] + x, place[1], w, h], nail: [nail[0] + x, nail[1], nail[2]], bare: Math.min(1, off * 3), hung: Math.min(1, off * 3), moved: [x, 0], scale: world.u });
      const here = this.storm ? ease(s, ...STORM.dust) * (1 - ease(s, ...STORM.gone)) : 0;
      if (here > 0) {
        storm.draw(stage, [place[0] + x, place[1], w, h], { here, clean: ease(s, ...STORM.out) - 0.45 * ease(s, ...STORM.gone), now });
        world.sign(place[0], place[1] + h / 2 + 15 * world.u, ease(s, STORM.out[1] - 0.16, STORM.out[1]) * (1 - ease(s, ...STORM.gone)), ...(tiny ? ["Storm Dennis, forecast one day ahead", "", "quiet middle"] : ["Storm Dennis,", "forecast one day ahead", "tag middle"]));
        blows = awake;
      }
      if (off < 1) {
        const up = smooth(part(s, OFF[0], OFF[0] + 0.3)), out = smooth(part(s, OFF[0] + 0.2, OFF[1]));
        stage.put("whole", home.x - w / 2 + out * (wide - home.x + w), home.y - h / 2 - up * h * 0.03, w, h, { lean: 0.035 * out });
      }
    }
    // ---- the painting: one camera, five sheets that lie inside each other
    const dark = ease(s, HE[0], HE[1]), gone = ease(s, ...SHE);
    const v = this.at(s), size = wide / v.w, X = (x) => (x - v.x) * size + wide / 2 + (1 - pan) * step, Y = (y) => (y / pieces.ratio - v.y) * size + high / 2;
    if (pan > 0 && gone < 1) {
      let before = 0;
      for (const p of pieces.sheets) {
        const dots = p.size[0] / p.width; // so many dots has the whole painting on this sheet
        stage.put("corinth " + p.name, X(p.left), Y(p.top), p.width * size, (p.height / pieces.ratio) * size, { strength: before ? (size * stage.thick) / before - 0.6 : 1, soft: before ? 0.09 : 0 });
        before = p.name === "boy" ? before : dots; // the boy and the girl hang side by side
      }
    }
    // ---- he goes first, then she
    const all = ease(s, HE[0] - 0.9, HE[0] + 0.1), R = size * 0.46;
    if (all > 0 && gone < 1) pen.dark(mix(all * 0.8, 1, gone), [[X(0.335), Y(0.47), R * 0.36, R * 0.5, 1 - dark], [X(0.53), Y(0.385), R * 0.33, R * 0.46, 1 - gone]]);
    // ---- when both are gone, we stand in front of our own wall again. The line will be the edge of the empty place, and a lamp comes on
    const lit = ease(s, ...LIT);
    if (gone >= 1) {
      const hangs = ease(s, TURN[1] - 0.5, TURN[1] + 0.1), back = ease(s, LAST - 0.35, LAST + 2.3); // close to the nail, and for the last question a little back again
      const at = (room_ = room(world, { light: lit * (1 + 0.35 * back), bare: hangs, hung: hangs, near: mix(1, tiny ? 1.25 : 1.42, ease(s, ...CLOSER) - 0.68 * back), closer: tiny ? 1 - 0.26 * back : 1, still: [world.wide / 2, 44], now })); // on a phone the words need the room
      // anybody: one face after the other. None of them stays
      const many = Math.round((FACES[1] - FACES[0]) / EACH) - 1, f = (s - FACES[0]) / EACH, i = Math.floor(f);
      if (f > 0 && i <= many) {
        const [x, y, w, h] = at.place;
        hang(stage, x, y, w, h, { film: "anybody", a: i ? i - 1 : -1, b: i < many ? i : -1, u: smooth(part(f - i, 0, 0.52)), bright: 0.88 });
      }
    }
    // ---- what to take home
    if (s > TAKE && s < LAST + 0.1) sits = take.draw(s - TAKE, world, room_, now) && awake;
    else take.slip.style.opacity = 0;
    // ---- a dark cloud behind the words
    const hush = (from, to) => ease(s, from - 0.1, from + 0.25) - ease(s, to - 0.25, to + 0.1), talks = s < HE[0] + 0.3 ? hush(LAMP + 0.1, BOY + 0.55) + hush(BOY + 0.75, HER - 0.25) + hush(DRAWN[0], POINT + 1.35) + hush(SAYS, HE[0] + 0.3) : 0;
    cloud(world, talks);
    // ---- the line. It has come as far as her pencil when we get there. The rest of it she draws while he is leaving
    const { line, tip } = pieces.line, drawn = s < REST[0] ? tip * mix(0.52, 1, smooth(part(s, ...DRAWN))) : mix(tip, 1, ease(s, ...REST)), turned = ease(s, ...TURN);
    if (s > DRAWN[0] && s < TURN[1] + 0.75) {
      const near = clamp(Math.log(size / 3000) / Math.log(9)), thick = mix(tiny ? 2.2 : 2.7, 5.4, near) * world.u, seen = smooth(part(s, DRAWN[0], DRAWN[0] + 0.3)), fade = 1 - ease(s, TURN[1] + 0.05, TURN[1] + 0.75);
      let points = line.map(([x, y]) => [X(x), Y(y)]);
      if (turned > 0) {
        const to = outline(spot(world).place, points.length);
        points = points.map(([x, y], i) => [mix(x, to[i][0], turned), mix(y, to[i][1], turned)]);
      }
      const glow = ease(s, HE[0], HE[1]) * fade;
      pen.line(points, { wide: thick * 9, colour: [255, 190, 104], strength: (0.05 + 0.09 * glow) * seen * fade, to: drawn, rough: 0, soft: 1 });
      pen.line(points, { wide: thick, colour: CHALK, strength: 0.96 * seen * fade, to: drawn, rough: mix(mix(0.45, 1, near), 0.4, turned) });
    }
    return (lit > 0 && awake) || blows || sits; // the flame
  },
};
