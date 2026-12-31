// Where things are in his pictures. Measured, because the next painter puts them somewhere else.

import { make } from "../ui.js";

// the pearl of the girl from scene 10, as parts of the picture: [x, y]
export const pearlOf = (world) => (world.kept.pearlOf ??= world.image("flipbook/" + world.man.pearl.film).then((img) => look(img, world.man.size)));

// Where is the pearl on the TV? Where his picture with the word and his picture without it are furthest apart. In the middle of
// the wiping, that is: at the end the pearl is already painted, and then he sees it with and without the word
function look(img, n) {
  const q = make("canvas", { width: n, height: n }).getContext("2d", { willReadFrequently: true }), across = img.width / n, each = (across * (img.height / n)) / 3;
  const page = (i) => (q.drawImage(img, (i % across) * n, Math.floor(i / across) * n, n, n, 0, 0, n, n), q.getImageData(0, 0, n, n).data);
  const apart = new Float32Array(n * n);
  for (const part of [0.4, 0.5, 0.6, 0.7]) {
    const k = Math.round(each * part), a = page(each + k), b = page(2 * each + k);
    for (let i = 0; i < n * n; i++) for (let c = 0; c < 3; c++) apart[i] += Math.abs(a[4 * i + c] - b[4 * i + c]);
  }
  let best = [0, n * 0.69, n * 0.73];
  for (let y = 4; y < n - 4; y++) for (let x = 4; x < n - 4; x++) {
    let sum = 0;
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) sum += apart[(y + j) * n + x + i];
    if (sum > best[0]) best = [sum, x, y];
  }
  return [(best[1] + 0.5) / n, (best[2] + 0.5) / n];
}
