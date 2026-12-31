// Scene 3: you see things that aren't there. Dust, a giraffe, and the same dust again.

import { handful } from "../dust.js";
import { ease, mix } from "./time.js";

const DUST = 5, SHARE = 0.1; // so much of the picture is in the dust: a tenth. The rest is a dice
const IN = [0.1, 0.8], SHOW = [2.2, 2.95], AGAIN = [4.3, 5.05], END = 8.6;
const A = Math.sqrt(SHARE), B = Math.sqrt(1 - SHARE);

export default {
  name: "You see things that aren’t there", long: END, alone: () => 1,
  scenes: [{ id: "giraffe", name: "You see things that aren’t there", at: 0 }],

  build(layer, { turns }) {
    const say = turns();
    say("giraffe.what", 0.75, SHOW[0] + 0.1, "Another handful of dust on the TV, and this time something is in it", "You don’t think so? Let’s practise.", "What’s this? Take your time.");
    say("giraffe.look", SHOW[0] + 0.1, AGAIN[0] + 0.1, "Dot by dot the dust turns into the painting: a giraffe with a blue turban and a pearl", "Nothing? Then look at this.", "A giraffe. With a pearl earring, obviously.");
    say("giraffe.again", AGAIN[0] + 0.1, 6.5, "Exactly the same dust as before, and now everybody sees the giraffe", "And now the same dust again.", "We haven’t changed a single dot. We’ve changed you.");
    say("giraffe.stuck", 6.5, END, "The same dust", "You’re stuck with that giraffe now. Sorry about that.", "Your head finds things as soon as it knows what to look for. Could a machine do that, too?");
  },

  leaves: () => SAME,

  async load({ stage, image, man }) {
    stage.film("giraffe", await image("flipbook/giraffe.webp"), 2, 512, 2);
    stage.dust("giraffe dust", handful(DUST, man.dots), man.size);
  },

  draw(s, world) {
    world.stage.clear(13, 19, 18);
    const near = world.spoken ? ease(s, 0.75, 1.7) * (1 - ease(s, END - 0.9, END - 0.1)) : 0, place = { ...world.home, wide: mix(world.home.wide, world.high / 0.9, near), y: mix(world.home.y, world.high / 2, near) }; // somebody speaks: then the glass is as high as the whole picture
    world.tv([[1, world.last], [ease(s, ...IN), SAME], [ease(s, ...SHOW), { film: "giraffe", b: 1, wb: 1 }], [ease(s, ...AGAIN), SAME]], place);
    world.number = [world.man.bet.number, 1 - ease(s, 0, 0.25)];
  },
};
const SAME = { film: "giraffe", a: 0, wa: A, dust: "giraffe dust", wd: B };
