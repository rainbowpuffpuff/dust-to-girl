// His numbers are "half-precision" numbers: 16 bits each, one for plus or minus, five for how big it is, ten for the digits.
// The worker turns them, and the map on the page shows them, so both need the same rules.

export const HIGHEST = 31744; // without the sign, a bigger pattern means a bigger number, and this is where they end
export const decode = new Float32Array(65536).map((_, h) => (h & 0x8000 ? -1 : 1) * ((h >> 10) & 31 ? 2 ** (((h >> 10) & 31) - 15) * (1 + (h & 1023) / 1024) : 2 ** -24 * (h & 1023)));

const f32 = new Float32Array(1), bits = new Uint32Array(f32.buffer);
export function encode(v) {
  f32[0] = v;
  const b = bits[0] + 0x1000, big = ((b >>> 23) & 255) - 112;
  return ((bits[0] >>> 16) & 0x8000) | (big <= 0 ? 0 : big > 30 ? 0x7bff : (big << 10) | ((b >>> 13) & 1023));
}

// count[h] = how many of his numbers have the size h. Below which size do we find this many of them?
export function border(count, many) {
  let sum = 0;
  for (let h = 0; h < HIGHEST; h++) if ((sum += count[h]) > many) return h;
  return HIGHEST;
}

// 65,536 rolled numbers like dust. If you shake him, every screw gets one of them, on the map the same as in his head.
export const shaken = (() => {
  const list = new Float32Array(65536);
  let s = 82;
  const roll = () => (s = (s * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 65536; i++) list[i] = Math.sqrt(-2 * Math.log(roll())) * Math.cos(2 * Math.PI * roll());
  return list;
})();
export const which = (i) => (i ^ ((i >> 16) * 40503)) & 65535;
