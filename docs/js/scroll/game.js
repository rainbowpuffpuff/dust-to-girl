// Scene 6: you against him, and the scroll bar is all you have. Scrolling takes the dust off. Standing still is the buzzer.
//
// Everything you do lies on the same line: you buzz at one place, you choose a face at another, and whoever scrolls back in
// front of such a place has never been there. Nobody gets stuck, and whoever only scrolls through sees the answers go by.

import { make, calm } from "../ui.js";
import { handful } from "../dust.js";
import { clamp, ease, mix, part, smooth, wiped, zoom } from "./time.js";
import { talk } from "./talk.js";
import { ballot } from "./ballot.js";
import { bedroom } from "./bedroom.js";
import { hands, wipe, wiping } from "./wiping.js";

const START = -6.9, FINISH = -0.4; // how much picture is in the dust: from 1 part in 1,000 to 4 in 10
const INTRO = 2.1, THIN = 1.9, FACE = 0.155, FACES = 9, SHOW = 1.15, LONG = THIN + FACE * FACES + SHOW; // in screens
// After the last round it's four in the morning: into the TV, two eyes, the room, the lamp. The lamp goes out, and when it goes on again
// there are two kinds of heads. It goes out once more, and out of the dust and out of the TV we come back to the face
const ROUNDS = 3, END = ROUNDS - 1; // one to warm up, one that counts, and the last one
const COAT = INTRO + ROUNDS * LONG + 0.25, GOES = [COAT, COAT + 0.55], LIDS = [COAT + 0.6, COAT + 0.68], WAKE = [COAT + 0.85, COAT + 1.35], SWITCH = COAT + 1.95;
const DARK = COAT + 2.6, HEADS = COAT + 2.95, SMILE = [COAT + 3.75, COAT + 4.25], OFF = COAT + 4.6, OUT = [COAT + 4.62, COAT + 5.35], LENGTH = COAT + 5.45;
// The last round once more from the front, because it was only dust: the four portraits fall over, the dust falls back on the face, and then
// he does his job. Counted from the beginning of the round, AGAIN[1] is COAT
const TILE = 0.075, BACK = [3.62, 3.88], JOB = [[4.24, 4.48], [4.49, 4.69], [4.7, 5.06]], AGAIN = [3.3, LONG + 0.25];
// A film without the game: only the end of the last round is left, on its own. New dust, he wipes three times, and then all of her comes out of it.
// Counted from the beginning of the round as well: his three wipes, and when the rest comes
const LONE = [[3.95, 4.11], [4.12, 4.27], [4.28, 4.48]], REST = [4.485, 4.62];
const WAIT = 450, FILL = 1150, WAIT2 = 350, FILL2 = 850; // milliseconds: when the ring starts, and how long it takes
// The film: nobody plays there except the people at home. The dust gets thinner until the answer comes, down to SEEN (75 % dust):
// quickly where nobody sees anything, slowly where people begin to see somebody. The button on
// the TV set is HIS, and it lights up at the dust at which he really knew it. In the last round it stays dark: he wasn't sure of any of them either
const ANSWER = THIN + FACE * FACES, SEEN = -1.1, SLOWS = 1.5, CLEARS = [ANSWER - 0.17, ANSWER + 0.3], LAST = [ANSWER - 0.27, AGAIN[0]];
const share = (l) => 1 / (1 + Math.exp(-l)), log = (ab) => Math.log(ab / (1 - ab));
const spot = (l) => clamp((l - FINISH) / (START - FINISH));
const dusty = (l) => {
  const d = (1 - share(l)) * 100;
  return `${d > 98 ? d.toFixed(1) : Math.round(d)}\u00a0%`;
};
const NAMES = ["Practice round", "Round one", "The last round"];

export default {
  name: "You against him", long: LENGTH,
  scenes: [{ id: "test", name: "You against him", at: 0 }],

  build(layer, { beat, line }, { man, dice, recording, says }) {
    this.recording = recording;
    this.lonely = [...(says ?? [])].some((x) => x.startsWith("test.alone"));
    ballot.build(layer, says); // "guilty? subscribe. innocent? subscribe, too." Only in the film that says it
    beat("test.start", 0.12, INTRO - 0.05, "The TV with dust: the rules of the game", make("div.beside", {}, make("p.fly-title", {}, "You against him"),
      make("p.big", {}, "There’s a portrait under the dust. Who knows first which one it is, you or he?"),
      make("p.big", {}, make("b", {}, recording ? "The dust gets thinner and thinner. Call out when you know who it is." : "Scrolling takes the dust off. Stop when you know who it is."), recording ? "" : " Standing still is your buzzer.")));
    NAMES.forEach((name, i) => {
      const from = INTRO + i * LONG, id = "test." + ["practice", "one", "last"][i];
      beat(id, from, from + THIN, `${name}: the dust gets thinner. ${i < END ? "Which of the four is it?" : "Nobody is under this one, but nobody knows that yet"}`);
      beat(id + ".face", from + THIN, from + LONG - SHOW, "The yellow frame walks from face to face");
      beat(id + ".answer", from + LONG - SHOW, i < END ? from + LONG : COAT + 0.25, i < END ? "Who it was, and what he had seen of it when he knew" : "It is nobody. A face has come out of pure dust. The turning point of the film");
    });
    const tell = talk({ beat, line }, layer);
    tell("test.coat", COAT + 0.25, HEADS - 0.02, "Into the TV, and it is dark. Two eyes. Then the moonlight: somebody with a hat sits on your chair and breathes. The lamp goes on: a coat",
      [COAT + 0.35, "You know that.", [WAKE[0] + 0.1, ["It’s four in the morning, ", make("br.w"), "and the coat on your chair ", make("br.w"), "has a face."]]]);
    tell("test.heads", HEADS - 0.02, LENGTH, "A lump of coal and a little heap of sand in the light of the lamp. The coal has the shadow of a head, the sand has the shadow of a TV set. The dust in the light turns into a face in both of them",
      [HEADS + 0.02, "Now there are two kinds of heads.", [HEADS + 0.35, "Yours is made of carbon, his\u00a0is\u00a0made\u00a0of\u00a0sand."], [SMILE[0], "And both of them see faces in dust."]], [OFF + 0.08, null]);
    // ---- the table he and you are playing at
    this.head = make("span"), (this.amount = make("small"));
    this.faces = [0, 1, 2, 3].map(() => {
      const c = make("canvas", { width: 128, height: 128 });
      return { c, el: make("div.face", {}, c) };
    });
    this.news = make("p.news", { "aria-live": "polite" });
    this.saw = make("canvas", { width: 128, height: 128 });
    this.sawBox = make("div.saw", {}, this.saw, make("small", {}, "That’s all he saw"));
    this.now = make("i.now");
    this.lanes = ["You", "He"].map((name) => ({ name, el: make("div.lane"), sum: make("small") }));
    this.lanes[0].el.append(this.now);
    if (recording) this.lanes[1].el.append((this.his = make("i.mark"))), (this.knew = make("p.knew", {}, make("span"), make("b")));
    line(INTRO, COAT + 0.05, make("div.table", {},
      make("p.head", {}, this.head, this.amount),
      make("div.faces", {}, ...this.faces.map((f) => f.el)),
      make("div.told", {}, recording ? this.knew : this.news, this.sawBox),
      make("div.race", { "aria-hidden": "true" }, ...this.lanes.filter((_, n) => n || !recording).flatMap(({ name, el, sum }) => [make("span.lane-name", {}, name), el, sum]),
        make("div.race-ends", {}, ...[0.75, 0.95, 0.99, 0.999].map((d) => make("span", { style: { left: spot(log(1 - d)) * 100 + "%" } }, `${d * 100} %`))))));
    // the buzzer sits on the TV set
    const table = this.lanes[1].el.closest("div.table");
    this.buzzer = line(INTRO, recording ? COAT - 1.1 : COAT + 0.1, make("div.buzzer", { "aria-hidden": "true", html: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle class="full" cx="50" cy="50" r="44" pathLength="1"/></svg><i></i>' }));
    if (this.lonely) table.style.display = this.buzzer.style.display = "none";

    // ---- which rounds? A new choice for every visitor
    const { rounds, easy } = man.game, pick = (list) => list.splice(Math.floor(dice() * list.length), 1)[0];
    const warm = rounds.slice(0, easy), real = rounds.slice(easy), shuffle = (list) => list.map((v) => [dice(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
    this.rounds = [pick(warm), pick(real), pick(real)].map((r) => ({ ...r, page: rounds.indexOf(r), four: shuffle([r.face, ...r.others]), whom: [r.face, ...r.others][r.who] }));
    this.rounds.length = END; // the dice still rolls for the third portrait, so that the last round stays the same one as before
    const trick = man.nobody[Math.floor(dice() * man.nobody.length)];
    this.rounds.push({ nobody: true, ...trick, four: shuffle(trick.options) });
  },

  // the TV at the end: somebody who doesn't exist
  leaves({ man }) {
    return { film: "round 3", a: man.ab.length - 2, wa: 1 };
  },

  // In a recording the dust runs evenly from the beginning of a round to its answer, also where the plan stands still. In milliseconds
  play(plan) {
    ballot.play(plan);
    const when = (s) => {
      const k = plan.findIndex(([, q]) => q >= s), [t1, s1] = plan[k] ?? plan.at(-1), [t0, s0] = plan[k - 1] ?? [t1, s1];
      return s1 > s0 ? t0 + ((t1 - t0) * (s - s0)) / (s1 - s0) : t1;
    };
    this.pace = this.rounds.map((r, i) => [when(INTRO + i * LONG), when(INTRO + i * LONG + ANSWER)]);
  },

  async load(world) {
    const { stage, image, man } = world;
    bedroom.load(world).catch(() => {}); // it's needed much later
    const saw = await image("flipbook/" + man.game.saw), files = [...new Set(this.rounds.flatMap((r) => r.four))];
    this.pictures = Object.fromEntries(await Promise.all(files.map(async (f) => [f, await image("school/examples/" + f)])));
    for (const [i, r] of this.rounds.entries()) {
      (r.name = "round " + (r.nobody ? 3 : i)), (r.grains = "dust " + (r.nobody ? 3 : i));
      if (r.nobody) {
        stage.film(r.name, await image("flipbook/" + r.film), man.ab.length - 1);
        if (r.sees) wiping(stage), stage.film("looks " + i, await image("flipbook/" + r.sees), r.looks.length); // what he sees when he wipes
      }
      else {
        stage.film(r.name, this.pictures[r.face], 1);
        r.saw = make("canvas", { width: 128, height: 128 });
        r.saw.getContext("2d").drawImage(saw, r.page * 128, 0, 128, 128, 0, 0, 128, 128);
      }
      stage.dust(r.grains, handful(r.dust, man.dots), man.size);
    }
    this.up = null;
  },

  draw(s, world, { t, now, still, awake }) {
    const { stage, home, man, recording } = world, i = Math.max(0, Math.min(NAMES.length - 1, Math.floor((s - INTRO) / LONG))), r = this.rounds[i], y = s - INTRO - i * LONG, exact = t - this.start - INTRO - i * LONG;
    stage.clear(13, 19, 18);
    this.place(home);
    ballot.draw(s, world);
    if (s < INTRO || !this.pictures) {
      // still the dust from the scene before. Then the first portrait comes up behind it
      const u = smooth(part(s, INTRO - 0.8, INTRO));
      world.tv([[1, world.last], [this.pictures ? u : 0, { dust: "dust 0", wd: Math.sqrt(1 - share(START)), film: "round 0", wa: Math.sqrt(share(START)) }]]);
      this.ring(0);
      return false;
    }
    if (this.up !== i) this.hang(i, r);
    if (s >= COAT) {
      if (recording && s < COAT + 0.6) this.table(i, r, LONG + 0.25, world, now); // it is still fading: empty, also when a piece of the film begins right here
      return this.night(s, world, now);
    }
    if (recording) return this.film(i, r, y, world, now);

    // ---- whoever scrolls back in front of a place where something happened, undoes it
    if (!recording) {
      if (r.pick && exact < r.pick.y - 0.05) r.pick = null;
      if (r.lock && exact < r.lock.y - 0.3) r.lock = r.pick = null;
    }
    const done = (what) => (what && (!recording || (now >= what.when && exact >= what.y - 1e-6)) ? what : null);
    let lock = done(r.lock), chosen = done(r.pick);
    let l, u = 0, frame = -1, ring = 0, more = false;
    if (!lock) {
      l = START + (FINISH - START) * clamp(y / THIN);
      u = part(y, THIN, THIN + 0.9); // nobody has buzzed: it comes out by itself
      const armed = exact > THIN * 0.14 && exact < THIN;
      if (armed && still > WAIT) {
        ring = clamp((still - WAIT) / FILL);
        if (ring >= 1 && !recording) (r.lock = { y: exact, l: START + (FINISH - START) * clamp(exact / THIN) }), this.buzz(0), navigator.vibrate?.(35), (ring = 0);
      }
      more = armed && awake;
    } else {
      l = lock.l;
      const from = lock.y + 0.05, end = from + FACE * FACES;
      if (chosen) (frame = chosen.who), (u = part(y, chosen.y + 0.04, Math.min(LONG - 0.1, chosen.y + 1.5)));
      else if (y < end) {
        frame = exact < from ? -1 : Math.floor((exact - from) / FACE) % 4;
        if (frame >= 0) {
          if (still > WAIT2) ring = clamp((still - WAIT2) / FILL2);
          if (ring >= 1 && !recording) (r.pick = { y: exact, who: frame }), navigator.vibrate?.(20), (ring = 0);
          more = awake;
        }
      } else u = part(y, end, end + 0.8); // nobody has been chosen, never mind
    }
    (lock = done(r.lock)), (chosen = done(r.pick)); // it may have happened just now
    const over = !!chosen || u > 0;

    // it was only dust. And then he does his job (whoever has buzzed late sees it a bit faster)
    const from_ = Math.min(AGAIN[1] - 0.55, Math.max(AGAIN[0], (!lock ? THIN + 0.9 : chosen ? Math.min(LONG - 0.1, chosen.y + 1.5) : lock.y + 0.05 + FACE * FACES + 0.8) + 0.05));
    const again = r.nobody ? this.again(y < from_ ? y : AGAIN[0] + ((y - from_) * (AGAIN[1] - AGAIN[0])) / (AGAIN[1] - from_), man, r) : null;

    this.glass(i, r, y, l, u, y >= from_ && again, world);

    // ---- the table
    this.ring(lock ? 0 : ring, !lock && exact < THIN ? "ready" : lock ? "pressed" : "");
    const right = r.nobody ? -1 : r.four.indexOf(r.face);
    this.faces.forEach(({ el }, k) => {
      el.className = "face" + (frame === k && !over ? " framed" : "") + (over && k === right ? " right" : "") + (over && chosen?.who === k && k !== right ? " wrong" : "") + (over && k !== right && chosen?.who !== k ? " pale" : "");
      el.style.setProperty("--fill", frame === k && !over ? ring : 0);
      const fall = again ? again.falls(k) : 0; // it's none of them
      el.style.transform = fall ? `perspective(${Math.round(home.wide)}px) rotateX(${(88 * fall).toFixed(2)}deg)` : "";
    });
    this.amount.textContent = over && u >= 1 ? "" : `${dusty(l)} dust`;
    this.now.style.left = spot(l) * 100 + "%";
    this.now.classList.toggle("there", !lock && !over);
    this.marks(i, l, over, done);
    this.tell(i, r, { over, frame, u, l, exact, lock, pick: chosen });
    return more;
  },

  // ---- the TV: so much picture (l), and the answer comes out of the dust (u). again = the last round, after the answer
  glass(i, r, y, l, u, again, world) {
    const { stage, home, man } = world, fresh = i > 0 ? part(y, 0, 0.3) : 1, before = i > 0 && { film: this.rounds[i - 1].name, wa: 1 };
    if (r.nobody) {
      const ab = share(l), k = Math.max(1, man.ab.findIndex((v) => v > ab)) - 1, f = k + (k ? (log(ab) - log(man.ab[k])) / (log(man.ab[k + 1]) - log(man.ab[k])) : ab / man.ab[1]), last = man.ab.length - 1;
      world.tv([[1, before], [fresh, { film: r.name, dust: r.grains, ...wiped(man, again ? again.f : f + (last - f) * smooth(u)) }]]);
      if (again) this.wipes(stage, home, again.list, i, man);
    } else {
      const ab = share(l + (9 - l) * u ** 1.4), wd = u >= 1 ? 0 : Math.sqrt(1 - ab);
      world.tv([[1, before], [fresh, { film: r.name, wa: Math.sqrt(ab), dust: r.grains, wd }]]);
    }
  },

  // ---- the whole round in the film. Everything hangs on the place, nothing on the clock
  film(i, r, y, world, now) {
    if (this.lonely && r.nobody) {
      const { stage, home, man } = world, { f, list } = this.lone(y, man, r);
      world.tv([[1, { film: r.name, dust: r.grains, ...wiped(man, f) }]]), this.wipes(stage, home, list, i, man);
      return false;
    }
    const { l, u, again } = this.table(i, r, y, world, now);
    this.glass(i, r, y, l, u, y >= AGAIN[0] && again, world);
    return false;
  },
  table(i, r, y, world, now) {
    const run = this.pace?.[i], even = run && y < ANSWER ? mix(ANSWER * part(now, ...run), y, part(y, ANSWER - 0.3, ANSWER)) : y, clears = r.nobody ? LAST : CLEARS;
    const l = START + (SEEN - START) * (1 - (1 - clamp(even / clears[0])) ** SLOWS), u = part(even, ...clears), found = ease(u, 0.2, 0.7), again = r.nobody ? this.again(y, world.man, r) : null;
    const since = r.at === undefined ? -1 : even - Math.max(0.05, clears[0] * (1 - (1 - (r.at - START) / (SEEN - START)) ** (1 / SLOWS))), pop = since > 0 ? part(since, 0, 0.1) : 0, scale = pop && 1 + 1.4 * (1 - smooth(pop)) ** 2;
    // from one round to the next everything on the table that is new goes out and comes again, in a third of a second. Only the two lanes stay
    const soft = smooth(Math.min(i > 0 ? part(y, 0, 0.07) : 1, i < END ? 1 - part(y, LONG - 0.05, LONG) : 1));
    for (const el of [this.head, this.amount, this.now]) el.style.opacity = soft;
    // his button: a ring of light runs away from it, and it stays lit
    this.ring(0, since > 0 ? "pressed" : "ready");
    this.buzzer.style.setProperty("--wave", since > 0 ? part(since, 0, 0.2).toFixed(3) : 1);
    // the four faces: in the end one of them has a frame, or all of them fall over
    const right = r.nobody ? -1 : r.four.indexOf(r.face);
    this.faces.forEach(({ el }, k) => {
      const fall = again ? again.falls(k) : 0;
      el.className = "face" + (k === right ? " found" : "");
      el.style.setProperty("--found", found.toFixed(3));
      el.style.opacity = (k === right || r.nobody ? 1 : 1 - 0.68 * found) * soft;
      el.style.transform = fall ? `perspective(${Math.round(world.home.wide)}px) rotateX(${(88 * fall).toFixed(2)}deg)` : k === right ? `scale(${1 + 0.05 * found})` : "";
    });
    this.amount.textContent = u >= 1 ? "" : `${dusty(l)} dust`;
    // the race: a question mark wanders on with the dust, that's you. His mark stays where he knew it
    this.now.className = "now there";
    this.now.style.left = spot(l) * 100 + "%";
    this.now.style.transform = `scale(${(1 + 0.45 * Math.sin(Math.PI * part(y, ANSWER + 0.5, ANSWER + 0.9))).toFixed(3)})`; // and you?
    Object.assign(this.his.style, { left: spot(r.at ?? 0) * 100 + "%", transform: `scale(${scale.toFixed(3)})`, opacity: pop * soft });
    const [says, much] = this.knew.children, words = r.at === undefined || since <= 0 ? ["", ""] : found > 0.5 ? ["He knew it at", `${dusty(r.at)} dust.`] : ["He knows.", ""];
    if (says.textContent !== words[0] || much.textContent !== words[1]) (says.textContent = words[0]), (much.textContent = words[1]);
    this.knew.style.opacity = pop * Math.abs(2 * found - 1) * soft;
    this.knew.style.transform = `scale(${found > 0 ? 1 : (1 + 0.5 * (1 - smooth(pop)) ** 2).toFixed(3)})`;
    this.sawBox.style.opacity = r.at === undefined ? 0 : found * soft;
    return { l, u, again };
  },

  // ---- how far he has wiped at y, which hands are on the glass, and how far the portraits have fallen over
  again(y, man, { looks = [1, 3, 8] }) {
    const last = man.ab.length - 1;
    let f = last * (1 - ease(y, ...BACK)), was = 0;
    JOB.forEach(([a, z], k) => y > a && ((f = mix(was, looks[k], ease(part(y, a, z), 0.1, 0.5))), (was = looks[k])));
    if (y > JOB[2][0] + 0.14) f = mix(f, last * 0.66, ease(y, JOB[2][0] + 0.14, JOB[2][1])); // the dust falls back, but the face keeps shining through while we fly to it
    return { f, list: hands(JOB.map(([a, z], k) => [k + 1, a, z]), y).list, falls: (k) => part(y, AGAIN[0] + k * TILE, AGAIN[0] + k * TILE + 0.07) ** 2 + 0.0227 * part(y, AGAIN[0] + k * TILE + 0.07, AGAIN[0] + k * TILE + 0.2) }; // the tile falls over, and then its edge is gone, too
  },
  lone(y, man, { looks = [1, 3, 8] }) {
    let f = 0, was = 0;
    LONE.forEach(([a, z], k) => y > a && ((f = mix(was, looks[k], ease(part(y, a, z), 0.1, 0.5))), (was = looks[k])));
    return { f: mix(f, man.ab.length - 1, ease(y, ...REST)), list: hands(LONE.map(([a, z], k) => [k + 1, a, z]), y).list };
  },
  wipes(stage, place, list, i, man) {
    if (stage.has("looks " + i)) wipe(stage, place, { list }, "looks " + i, man.size);
  },

  // ---- you know that: four in the morning, and the coat on your chair has a face
  night(s, world, now) {
    const { stage, home, man, wide, high, tiny } = world, last = man.ab.length - 1, e = s < OFF ? ease(s, ...GOES) : 1 - ease(s, ...OUT);
    // the TV comes so close that there is nothing else any more, and at the end it goes away again
    if (s < LIDS[0] || s >= OFF) {
      const w1 = (Math.max(wide, high) * 1.2) / 0.878, w = zoom(home.wide, w1, e), k = (w - home.wide) / (w1 - home.wide), job = this.again(s - INTRO - END * LONG, man, this.rounds[END]), f = s < OFF ? (this.lonely ? last : job.f) : last * ease(s, OUT[0] + 0.12, OUT[1]), place = { x: mix(home.x, wide / 2, k), y: mix(home.y, high / 2, k), wide: w };
      world.tv([[1, { film: "round 3", dust: "dust 3", ...wiped(man, f) }]], place);
      if (s < OFF && !this.lonely) this.wipes(stage, place, job.list, END, man);
      stage.veil([2, 3, 5], s < OFF ? ease(s, COAT + 0.2, GOES[1]) : 1 - ease(s, OFF + 0.03, OFF + 0.2));
      if (s >= OFF && s < OFF + 0.2) bedroom.dust(world, { near: 1.035, strength: 1 - ease(s, OFF + 0.04, OFF + 0.2), smile: 1 }, now);
      return false;
    }
    stage.clear(2, 3, 5);
    if (s < HEADS) {
      const lamp = part(s, SWITCH, SWITCH + 0.012) * (1 - part(s, DARK, DARK + 0.012)), again = s > DARK; // the lamp goes out, and there it is again
      world.shade = tiny ? [0, 0] : [0, again ? 0 : 0.62 * ease(s, ...WAKE)];
      bedroom.coat(world, { near: 1 + 0.07 * part(s, LIDS[0], HEADS), awake: again ? 0 : ease(s, ...WAKE), lid: again ? ease(s, DARK + 0.08, DARK + 0.13) * (1 - ease(s, HEADS - 0.08, HEADS - 0.04)) : ease(s, ...LIDS), lamp }, now);
    } else {
      const near = 1 + 0.035 * part(s, HEADS, OFF);
      world.shade = tiny ? [0, 0] : [0, 0.45];
      bedroom.heads(world, { near, strength: part(s, HEADS, HEADS + 0.012) });
      bedroom.dust(world, { near, strength: ease(s, HEADS + 0.05, HEADS + 0.4), smile: ease(s, ...SMILE) }, now);
    }
    return !calm();
  },

  // ---- who hangs there now
  hang(i, r) {
    this.up = i;
    this.head.textContent = NAMES[i];
    r.four.forEach((f, k) => this.faces[k].c.getContext("2d").drawImage(this.pictures[f], 0, 0, 128, 128));
    if (r.saw) this.saw.getContext("2d").drawImage(r.saw, 0, 0);
    this.said = "";
  },
  // the marks on the two lanes: where you buzzed, and where he did
  marks(i, l, over, done) {
    const key = this.rounds.map((r, k) => [done(r.lock)?.l, done(r.pick) && right(r), k < i || (k === i && (over || l >= r.at))]).join();
    if (key === this.marked) return;
    this.marked = key;
    const mine = [], his = [];
    this.rounds.forEach((r, k) => {
      if (k > i || r.nobody || (k === 0 && i > 0)) return; // the practice round doesn't count
      if (r.pick && (k < i || done(r.pick))) mine.push({ l: r.lock.l, right: right(r), new: k === i });
      if (r.at !== undefined && (k < i || over || l >= r.at)) his.push({ l: r.at, right: r.who === 0, new: k === i });
    });
    [mine, his].forEach((list, n) => {
      const { el, sum } = this.lanes[n];
      el.querySelectorAll(".mark").forEach((m) => m.remove());
      el.append(...list.map((m) => make("i.mark" + (m.right ? "" : ".wrong") + (m.new ? ".news" : ""), { style: { left: spot(m.l) * 100 + "%" } })));
      sum.textContent = list.length ? dusty(list.at(-1).l) : ""; // the same number as in the text
    });
  },
  tell(i, r, { over, frame, u, l, exact, lock, pick }) {
    const him = r.at === undefined ? "" : r.who === 0 ? ` He knew it at ${dusty(r.at)}.` : ` He was wrong this time, at ${dusty(r.at)}.`;
    let text;
    if (!lock && !over) text = exact < THIN * 0.14 ? [i === 0 ? "One of these four is under the dust. This round doesn’t count." : r.nobody ? "And who’s this?" : "Who’s this?"] : [make("b", {}, this.recording ? "Say it when you know." : "Stop when you know."), " Screw up your eyes, that helps."];
    else if (!over) text = [make("b", {}, `Buzz! At ${dusty(lock.l)} dust. `), this.recording ? "And who is it?" : frame < 0 ? "Now scroll on to the right face, and stand still on it." : "Stand still on the right one."];
    else if (r.nobody) text = u < 0.55 ? [make("b", {}, pick ? "You’re sure? " : this.recording ? "" : "Scroll on. "), "Look who it is."] : [make("b", {}, "It’s nobody. "), `There was nobody under this dust. ${pick ? "You saw somebody in it, and so did he. " : ""}He wiped a little, looked again, and wiped again. That’s how he paints.`];
    else if (pick) text = [make("b", {}, right(r) ? "Yes! " : "No, it’s this one. "), right(r) ? `You’ve seen it through ${dusty(lock.l)} dust.` : "", him];
    else text = [make("b", {}, lock ? "Never mind. " : "It’s this one. "), lock ? "It’s this one." : "", him];
    const key = text.map((x) => x.textContent ?? x).join("");
    if (key === this.said) return;
    this.said = key;
    this.news.replaceChildren(...text);
    this.sawBox.classList.toggle("there", !r.nobody && over && r.at !== undefined);
  },
  buzz() {
    this.buzzer.classList.remove("rings");
    void this.buzzer.offsetWidth;
    if (!calm()) this.buzzer.classList.add("rings");
  },
  ring(u, how = "") {
    this.buzzer.style.setProperty("--fill", u);
    this.buzzer.classList.toggle("filling", u > 0);
    this.buzzer.classList.toggle("ready", how === "ready");
    this.buzzer.classList.toggle("pressed", how === "pressed");
  },
  place({ x, y, wide }) {
    const key = [x, y, wide].map(Math.round).join();
    if (key === this.placed) return;
    this.placed = key;
    Object.assign(this.buzzer.style, { left: x + "px", top: y + wide * 0.487 + "px", width: wide * 0.125 + "px" });
  },
};
const right = (r) => !r.nobody && !!r.pick && r.four[r.pick.who] === r.face;
