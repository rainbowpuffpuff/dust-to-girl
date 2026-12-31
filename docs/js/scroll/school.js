// Scene 5: his school. We fly into the dust, and every dot is a portrait. One of them is missing. Then we take an old man
// off the wall and ruin him ourselves, and that's why we always know the right answer.

import { calm, make } from "../ui.js";
import { handful } from "../dust.js";
import { tool } from "./stage.js";
import { clamp, ease, mix, part, smooth, zoom } from "./time.js";
import { portraits } from "./portraits.js";
import { crack } from "./crack.js";
import { lab } from "./lab.js";
import { crowd } from "./crowd.js";
import { cloud } from "./flight.js";

const DIVE = [0.2, 2.5], LAB = [6.3, 7.90], BOLT = 7.72, FLICK = 7.826, SHUT = [7.90, 8.16], THROUGH = [8.5, 9.15], SET = [9.1, 9.55], RUIN = [10.5, 13.5], FALL = [10.5, 12.45], MIST = 14.8, WIPE = [15.6, 18.5], END = 20.7;
const DOT = [72, 60]; // this dot of the dust is the empty nail
const MAN = [3, 1]; // the old man hangs three places to the right of it, and one below
// What we see through the crack: [when, where on the wall (0, 0 is the empty nail)]. An eye, another one, a cheek, a pearl, and him
const PAST = [[8.12, 1.09, -0.03], [8.30, 2.02, -0.02], [8.45, 2.81, 0.2], [8.58, 2.86, 0.97], [9.15, 3, 1]];

// She had sneaked in four times. [when a print of her slides through the hole, from where, how crooked it hangs, when it flies out, and where to]. The last one goes first
const PRINTS = [[3.46, [-1, 0.1], -0.05, 4.32, 0.75], [3.55, [0.15, 1], 0.055, 4.19, -0.95], [3.64, [1, -0.1], -0.025, 4.06, 0.5], [3.73, [-0.1, 1], 0.09, 3.93, -0.6]];
const SLIDE = 0.12, FLY = 0.26, LAMP = [4.5, 4.8], MOVE = [5.16, 5.56]; // and then one lamp: first on the milkmaid, then on the empty nail
const lamp = tool("lamp", `#version 300 es
precision highp float; in vec2 whole; out vec4 colour; uniform vec4 spot; uniform vec2 window; uniform float dark;
void main() { vec2 q = abs(whole * window - spot.xy) / spot.z; float in_ = 1. - smoothstep(0., .3, length(max(q - .4, 0.))); colour = vec4(vec3(.1, .078, .04) * in_ * spot.w, 1. - in_) * vec4(vec3(dark), dark * .74); }`);

export default {
  name: "First, he breaks things", long: END,
  scenes: [{ id: "ruin", name: "His school", at: 0 }],

  build(layer, { turns, line, beat }, { man, recording }) {
    const say = turns(), high = turns("beside high");
    say("ruin.school", 0.05, 1.35, "Into the TV. The dots of dust get larger and larger", "First, he has to go to school.");
    say("ruin.wall", 1.35, 2.75, "Every dot of dust turns into a portrait. A wall full of them", "This is his school.", "95,222 old portraits. And nobody explains a thing.",
      make("p.label.aside", {}, `He learns from ${man.alike.school.toLocaleString("en")} of them. The others are for his exams, or nobody could tell what she’s wearing on her ear.`));
    say("ruin.missing", 2.75, 4.5, "The wall from very near. In the middle a nail, and nothing hangs on it. Four prints of Vermeer’s girl slide in from behind, one after the other, and all four fly out again", "One of them is missing.", "Her. She had sneaked in four times, and we threw her out four times.");
    say("ruin.milkmaid", 4.5, LAB[0] + 0.1, "It gets dark, and one lamp shines on the face of Vermeer’s Milkmaid. Then it moves on to the empty nail right next to her", "He does know Vermeer’s milkmaid.", "That’s her, right next to the empty nail. But nobody has ever told him about the girl with the pearl.");
    beat("school.crack", LAB[0] + 0.4, THROUGH[0] + 0.3, "A laboratory at night. Somebody very tall lies on a table, under a sheet. Lightning strikes behind the window, and one finger moves. Then rough boards slide in front of us, and only one crack is left. Behind it the faces go past, an eye, a cheek, a pearl. Our breath fogs the wood. Then we go through the crack");
    beat("ruin.hang", THROUGH[0] + 0.3, RUIN[0], "Behind the crack hangs an old man with a white beard, and he ends up on the TV");
    // these words wait until it is dark behind them: first the boards, and then the wall
    const later = make("div.beside.turning"), wait = (id, from, to, ...words) => later.append(line(from, to, make("div", { data: { beat: id } }, ...words)));
    layer.append(later);
    if (recording) later.append(line(2.05, 3.2, make("p.label.exact", {}, `He learns from ${man.alike.school.toLocaleString("en")} of them.`))); // the voice says 95,222
    wait("school.crack", LAB[0] + 0.62, BOLT - 0.1, make("p.fly-title", {}, "Somebody else learned like that."), make("p.big", {}, "You know him as Frankenstein’s monster. Everybody remembers the lightning."));
    wait("school.crack", SHUT[0] + 0.17, THROUGH[0] + 0.3, make("p.fly-title", {}, "But he learned to speak through a crack in the wall."), make("p.big", {}, "He listened to a family. They never knew he was there."), make("p.label", {}, "Mary Shelley, 1818"));
    wait("ruin.hang", SET[0] + 0.32, RUIN[0], make("p.fly-title", {}, "Nobody paints at this school."), make("p.big", {}, "Somebody hangs up a portrait …"));
    high("ruin.dust", RUIN[0], RUIN[1] - 0.25, "Dust falls on the old man, more and more. On a second, smaller TV: what the AI still sees in it", "… and ruins it.", "What was underneath? That’s all he ever has to say. And because we’ve ruined it ourselves, we always know the right answer.");
    high("ruin.mist", RUIN[1] - 0.25, MIST + 0.1, "Nothing but dust. Behind it the wall of the school comes out of the dark. One portrait after the other flies to the small TV and lays itself on the glass: one face, two, five, forty, everybody. What is left is a mist", "In the end, he sees a mist.", "A bit of every face he has ever seen. He isn’t bad at painting. He just doesn’t want to be wrong.");
    high("ruin.again", MIST + 0.1, WIPE[1] - 0.3, "He wipes, and out of the dust comes a face", "So let him wipe a little. And look again.", "Now there’s a little more to go by. And again. And again.");
    high("ruin.other", WIPE[1] - 0.3, END, "A sharp face on the large TV, and on the small one the old man it once was. It is somebody else", "That’s somebody. But not the same man.", "There was hardly anything left of the old man in the dust. So he found somebody else.");
  },

  // what hangs on the TV when this chapter is over
  leaves: ({ man }) => ({ film: "again", a: man.ruin ? man.ab.length - 2 - man.ruin.from : 0, wa: 1 }),

  async load({ stage, image, man }) {
    const { face, dust, film, again, pages, from } = man.ruin;
    stage.brush("lamp", lamp);
    await Promise.all([portraits.load(arguments[0], [1, 2, 3]), crowd.load(arguments[0]), arguments[0].sheet("whole", "vermeer/whole.webp")]);
    stage.film("old man", await image("school/examples/" + face), 1);
    stage.film("mist", await image("flipbook/" + film), pages);
    stage.film("again", await image("flipbook/" + again), man.ab.length - 1 - from);
    stage.dust("ruin dust", handful(dust, man.dots), man.size);
    if (!stage.has("bet dust")) stage.dust("bet dust", handful(man.bet.number, man.dots), man.size);
  },

  draw(s, world, { now }) {
    const { stage, home, second, wide, high, man, tiny, u: U } = world, N = man.ab.length - 1;
    stage.clear(13, 19, 18);
    const shut = part(s, ...SHUT), through = part(s, ...THROUGH), set = ease(s, ...SET); // the boards, through the crack, and then the TV closes around him
    // ---- one camera from the TV to the empty nail, and from there to the old man
    if (set < 1) {
      const c0 = (home.wide * 0.878) / man.size, c1 = home.wide * (tiny ? 0.42 : 0.4), dive = ease(s, ...DIVE), slow = 1 + 0.035 * part(s, DIVE[1] - 0.4, LAB[0]);
      let cell = zoom(c0, c1, dive) * slow;
      const p0 = [home.x + (DOT[0] + 0.5 - 64) * c0, home.y + (DOT[1] + 0.5 - 64) * c0], p1 = tiny ? [wide * 0.56, home.y - home.wide * 0.03] : [home.x + home.wide * 0.11, home.y];
      // the empty nail travels to its place while we get closer
      const way = dive ? (c0 * (c1 / c0) ** dive - c0) / (c1 - c0) : 0;
      let [x, y] = [0, 1].map((i) => mix(p0[i], p1[i], Math.min(1, way * 1.0)));
      const slit = { x: world.words === "all" || tiny ? home.x : wide / 2, y: tiny ? home.y : high * 0.49, wide: home.wide * 0.15, high: home.wide * (tiny ? 0.98 : 1.02) };
      if (shut) {
        // along the faces: every place stands behind the middle of the crack in its moment. A little rest at each of them, but never a stop
        const c2 = home.wide * 0.878, i = PAST.findLastIndex((p) => s >= p[0]), a = i < 0 ? [SHUT[0], (slit.x - x) / cell, (slit.y - y) / cell] : PAST[i], b = PAST[i + 1] || a, u = part(s, a[0], b[0]), go = i < 0 ? smooth(u) : mix(u, smooth(u), 0.6);
        cell = through ? mix(c2 * 0.84, c2, smooth(through)) : zoom(cell, c2 * 0.84, ease(s, SHUT[0], PAST[0][0]));
        (x = mix(slit.x, home.x, smooth(through)) - mix(a[1], b[1], go) * cell), (y = mix(slit.y, home.y, smooth(through)) - mix(a[2], b[2], go) * cell);
      }
      const gone = part(cell, wide / 75, wide / 30); // the dust lets the portraits through
      const dark = ease(s, SHUT[0], SHUT[1]) * (1 - smooth(through));
      const hang = (k, u) => {
        // a print of the painting with a white edge. u: how far it has flown already, and before that: how far it has come in
        const [, from, lean, , to] = PRINTS[k], h = cell * 0.8, w = h * (1350 / 1599), size = 1 + Math.max(0, u) * 0.8, e = cell * 0.022, in_ = 1 - smooth(1 + Math.min(0, u));
        const cx = x + from[0] * in_ * cell + Math.max(0, u) * to * high, cy = y + cell * 0.055 + from[1] * in_ * cell + (u > 0 ? (-0.75 * u + 2.1 * u * u) * high : 0), turn = lean + Math.max(0, u) * to * 1.6;
        const lay = (name, more, by, how) => stage.put(name, cx - (w * size) / 2 - more + by, cy - (h * size) / 2 - more + by, w * size + 2 * more, h * size + 2 * more, { lean: turn, ...how });
        lay("white", e * 3, e * 1.5, { tint: [0, 0, 0], strength: 0.5, soft: 0.07 }), lay("white", e, 0, { tint: [0.95, 0.93, 0.88] }), lay("whole", 0, 0, {});
      };
      if (gone > 0) portraits.draw(stage, cell, x, y, { strength: 1 - 0.1 * dark });
      if (s > PRINTS[0][0] && s < PRINTS[0][3]) {
        const { gl, thick } = stage, n = cell * 0.17; // she sneaks along behind the wall, so we only see her in the hole. And the nail goes through all four of her
        gl.enable(gl.SCISSOR_TEST), gl.scissor(Math.round((x - cell / 2) * thick), Math.round((high - y - cell / 2) * thick), Math.round(cell * thick), Math.round(cell * thick));
        PRINTS.forEach(([come, , , go], k) => s > come && s <= go && hang(k, part(s, come, come + SLIDE) - 1));
        gl.disable(gl.SCISSOR_TEST), stage.put("nail", x - n / 2, y - cell * 0.31 - n / 2, n, n);
      }
      if (s > PRINTS[3][3] && s < PRINTS[0][3] + FLY) PRINTS.forEach(([, , , go], k) => s > go && s < go + FLY && hang(k, part(s, go, go + FLY)));
      const lit = ease(s, ...LAMP) * (1 - ease(s, LAB[0] - 0.05, LAB[0] + 0.35));
      if (lit > 0) stage.stroke("lamp", 0, 0, wide, high, { spot: [x - (1 - ease(s, ...MOVE)) * cell, y, cell, 1], window: [wide, high], dark: lit });
      if (dark) stage.veil([92, 40, 8], 0.2 * dark); // firelight
      const night = ease(s, LAB[0], LAB[0] + 0.38) * (1 - ease(s, SHUT[0] + 0.1, SHUT[1] + 0.02)); // the wall goes dark, and comes back as firelight behind the boards
      if (night > 0) stage.veil([13, 19, 18], night), lab.draw(world, s, { from: LAB[0] + 0.32, to: LAB[1], at: BOLT, again: FLICK }, now / 1000);
      if (shut && through < 1) crack.draw(stage, { ...slit, unit: Math.max(U, high / 810) * (tiny ? 0.62 : 1), shut, near: zoom(1, (Math.max(slit.x, wide - slit.x) / slit.wide) * 7, through ** 1.35), now: now / 1000, light: ease(s, SHUT[0] + 0.1, SHUT[1] + 0.04) });
      if (gone < 1) world.tv([[1, null], [1 - gone, { dust: "bet dust", wd: 1 }]].slice(gone > 0 ? 1 : 0).map(([u, what]) => [gone > 0 ? u : 1, what || { dust: "bet dust", wd: 1 }]), { x: x + (64 - DOT[0] - 0.5) * cell, y: y + (64 - DOT[1] - 0.5) * cell, wide: (cell * man.size) / 0.878 });
      if (dive < 0.12 && !world.spoken) world.number = [man.bet.number, 1 - ease(dive, 0, 0.08)];
      const talks = ease(s, 1.45, 1.85) - ease(s, LAB[0] - 0.1, LAB[0] + 0.4); // words stand on faces here
      if (!tiny) cloud(world, 0.92 * talks);
      world.shade = [tiny ? talks : 0, ease(s, 0.4, 0.8) * (1 - set) * (1 - 0.75 * dark)];
      if (set > 0) stage.veil([13, 19, 18], set);
    }
    if (set <= 0) return s > LAB[0] && !calm(); // breath, fire and dust move by themselves
    // ---- dust falls on him: k is the step of the timetable, 50 = clean, 0 = nothing but dust
    const k = N * (1 - part(s, ...FALL)), i = Math.min(N - 1, Math.floor(k)), ab = mix(man.ab[i], man.ab[i + 1], k - i), wipes = part(s, ...WIPE) * (N - man.ruin.from), wiping = s > MIST + 0.1;
    const small = ease(s, RUIN[0] + 0.1, RUIN[0] + 0.5), was = ease(s, WIPE[1] - 0.35, WIPE[1] + 0.1), dim = ease(s, MIST, MIST + 0.4) * (1 - was);
    const mist = { film: "mist", a: i, b: i + 1, wa: i + 1 - k, wb: k - i, strength: small * (1 - dim) }, all = crowd.on(s);
    if (all) {
      // the whole school, far back in the dark. One after the other flies to the small TV, and the large one stands in front of them
      crowd.wall(world, s);
      world.tv(crowd.glass(s, mist), second), crowd.draw(world, s);
    }
    if (wipes > 0) {
      const p = Math.min(N - man.ruin.from, wipes), a = Math.max(0, Math.ceil(p) - 2), b = Math.max(0, Math.ceil(p) - 1), u = p - b, at = man.ruin.from + p, j = Math.min(N - 1, Math.floor(at));
      world.tv([[1, { film: "again", a, b, wa: b ? 1 - u : 0, wb: u, dust: "ruin dust", wd: Math.sqrt(1 - mix(man.ab[j], man.ab[j + 1], at - j)) }]]);
    } else world.tv([[1, { film: "old man", wa: Math.sqrt(ab), dust: "ruin dust", wd: Math.sqrt(1 - ab), strength: set }]]);
    const left = 1 - (wipes > 0 ? mix(man.ab[Math.min(N - 1, Math.floor(man.ruin.from + wipes))], man.ab[Math.min(N, Math.floor(man.ruin.from + wipes) + 1)], (man.ruin.from + wipes) % 1) : ab);
    world.number = [`${left > 0.985 && left < 1 ? (Math.floor(left * 1000) / 10).toFixed(1) : Math.round(left * 100)} %`, ease(s, RUIN[0] - 0.1, RUIN[0] + 0.2), "dust"];
    // ---- the small TV: what he still sees in it. At the end: who it was
    if (small > 0) {
      if (!all) world.tv([[1, mist], [was, { film: "old man", wa: 1, strength: mist.strength }]], second);
      const y = second.y + second.wide / 2 + 9;
      world.sign(second.x, y, small * (1 - ease(s, MIST, MIST + 0.3)), ...(all ? crowd.name(s) : ["What he still sees in it", "", "quiet middle"]));
      world.sign(second.x, y, was, "This is who it was", "", "quiet middle");
    }
  },
};
