// Vermeer's painting, and the way between all of it and the two touches of paint that are her pearl. Scene 1 flies there and on
// into the white. Scene 13 comes out of the white and flies the same way back.

import { make } from "../ui.js";
import { mix, zoom } from "./time.js";

const PEARL = [0.6283, 0.5473], TALL = 0.0474, DAB = [0.6118, 0.5405]; // where they are in the painting
export const WHITE = [252, 249, 238]; // the thick touch, right in the middle
const INTO = 17; // so many times closer we go to be inside the thick touch
let pieces = null, sums = null;

// in load(): the painting in four sheets, each one sharper than the one before. Gives back their places
export async function bring({ sheet }) {
  const all = Promise.all([["whole", "whole"], ["near", "near"], ["pearl", "pearl"], ["bare", "bare"]].map(([name, file]) => sheet(name, `vermeer/${file}.webp`)));
  pieces ??= await (await fetch("vermeer/pieces.json")).json();
  const [, , pearl, bare] = await all;
  sums ??= difference(pearl, bare);
  return pieces;
}

// Three round pictures of her ear: with the paint, without it, and one minus the other, number by number. Grey means "no difference"
function difference(pearl, bare) {
  const w = bare.width, h = bare.height, big = pieces.pearl, small = pieces.bare, c = make("canvas", { width: w, height: h }), q = c.getContext("2d", { willReadFrequently: true });
  q.drawImage(pearl, ((small.left - big.left) / big.width) * pearl.width, ((small.top - big.top) / big.height) * pearl.height, (small.width / big.width) * pearl.width, (small.height / big.height) * pearl.height, 0, 0, w, h);
  const a = q.getImageData(0, 0, w, h);
  q.drawImage(bare, 0, 0);
  const b = q.getImageData(0, 0, w, h), d = new ImageData(w, h);
  for (let i = 0; i < d.data.length; i += 4) {
    for (let k = 0; k < 3; k++) d.data[i + k] = 128 + (a.data[i + k] - b.data[i + k]) * 0.62;
    d.data[i + 3] = 255;
  }
  const s = Math.min(w, h) * 0.78, x = ((PEARL[0] - small.left) / small.width) * w - s / 2, y = ((PEARL[1] - small.top) / small.height) * h - s / 2;
  return Object.fromEntries([["with", a], ["without", b], ["pearl", d]].map(([kind, data]) => {
    const round = make("canvas", { width: 260, height: 260 });
    q.putImageData(data, 0, 0), round.getContext("2d").drawImage(c, x, y, s, s, 0, 0, 260, 260);
    return [kind, round];
  }));
}
// one of them into a canvas of 260 x 260: "with", "without" or "pearl"
export const ear = (kind, canvas) => canvas.getContext("2d").drawImage(sums[kind], 0, 0);

// how wide the painting is on the screen when the pearl is half as tall as the screen
const large = ({ wide, high }) => slim(Math.min(high * 0.5, wide * 0.62) / TALL);
// how wide the painting is when it is this tall
export const slim = (tall) => (tall * pieces.whole.size[0]) / pieces.whole.size[1];

// Where the camera is. close: 0 = the whole painting, "from" wide, with its middle at [x, y]. 1 = the pearl is half as tall as the
// screen. rise: so many dots higher, to make room under the pearl. deep: 0 to 1, on into the thick touch, until there is nothing but
// white. It ends up where the TV stands.
export function camera({ wide, high, tiny, home }, { x: left, y: top, wide: from, close, rise = 0, deep = 0 }) {
  const ratio = pieces.whole.size[0] / pieces.whole.size[1], to = large({ wide, high }), p = [PEARL[0], PEARL[1] / ratio];
  const start = [left - wide / 2 + (p[0] - 0.5) * from, top - high / 2 + (p[1] - 0.5 / ratio) * from], goal = tiny ? [0, -high * 0.2] : [wide * 0.13, -high * 0.04];
  let size = zoom(from, to, close), mid = [0, 1].map((i) => p[i] - (start[i] + (goal[i] - start[i]) * close) / size);
  mid[1] += rise / size;
  if (deep) {
    const dab = [DAB[0], DAB[1] / ratio], here = dab.map((d, i) => (d - mid[i]) * size), there = [home.x - wide / 2, home.y - high / 2];
    size = zoom(to, to * INTO, deep);
    mid = dab.map((d, i) => d - mix(here[i], there[i], deep) / size);
  }
  const x = (v) => (v - mid[0]) * size + wide / 2, y = (v) => (v / ratio - mid[1]) * size + high / 2;
  return { size, x, y, place: (box) => [x(box.left), y(box.top), box.width * size, (box.height / ratio) * size] };
}
// The whole way in one go, and the same factor every moment. v: 0 = inside the thick touch, 1 = the whole painting, "from" wide.
// first: how deep it begins. 1 = nothing but white
export function out(world, from, v, first = 1) {
  const near = Math.log(large(world) / from), deep = Math.log(INTO), left = (near + deep * first) * (1 - v);
  return left > near ? { close: 1, deep: (left - near) / deep } : { close: left / near, deep: 0 };
}

export function paint(stage, { size, place }) {
  const dots = size * stage.thick;
  stage.put("whole", ...place(pieces.whole));
  stage.put("near", ...place(pieces.near), { strength: dots / 1350 - 0.6, soft: 0.1 });
  stage.put("pearl", ...place(pieces.pearl), { strength: dots / 4900 - 0.6, soft: 0.1 });
}
