// How alike are two pictures? Each one is shrunk to 8 x 8 dots, and then the numbers are compared (the same sum as in alike.js).

// picture: his list of numbers, from -1 to 1 or as bytes from 0 to 255   ->   8 x 8 x red, green, blue, from 0 to 255
export function shrink(picture, man) {
  const out = new Float32Array(192), side = man.size, cell = side / 8, bytes = picture instanceof Uint8Array;
  for (let c = 0; c < 3; c++) for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const v = picture[(man.channels === 1 ? 0 : c * side * side) + y * side + x];
    out[(Math.floor(y / cell) * 8 + Math.floor(x / cell)) * 3 + c] += (bytes ? v : (Math.max(-1, Math.min(1, v)) + 1) * 127.5) / (cell * cell);
  }
  return out;
}
// how far apart are two shrunk pictures? 0 = the same
export function apart(a, b) {
  let sum = 0;
  const mean = [0, 0, 0];
  for (let i = 0; i < 192; i++) (sum += (a[i] - b[i]) ** 2), (mean[i % 3] += (a[i] - b[i]) / 64);
  return Math.sqrt(Math.max(0, sum - 48 * mean.reduce((s, m) => s + m * m, 0)) / 192);
}
