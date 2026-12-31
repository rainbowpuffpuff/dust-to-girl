// A handful of dust: random numbers, and always the same ones for the same number.
//
// These are exactly the numbers that PyTorch makes with
//     torch.randn(..., generator=torch.Generator().manual_seed(7))
// so dust number 7 on this page is the same dust as in  python paint.py --dust 7
//
// How: the "Mersenne Twister" rolls the dice (every number between 0 and 1 is equally likely), and an old trick by
// Box and Muller bends the even numbers into a bell: many small ones, few large ones.

function twister(seed) {
  const s = new Uint32Array(624);
  s[0] = seed >>> 0;
  for (let j = 1; j < 624; j++) s[j] = Math.imul(1812433253, s[j - 1] ^ (s[j - 1] >>> 30)) + j;
  let at = 624;
  return () => {
    if (at === 624) {
      for (let k = 0; k < 624; k++) {
        const y = (s[k] & 0x80000000) | (s[(k + 1) % 624] & 0x7fffffff);
        s[k] = s[(k + 397) % 624] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0);
      }
      at = 0;
    }
    let y = s[at++];
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    return (y ^ (y >>> 18)) >>> 0;
  };
}

export function handful(number, howMany) {
  const roll = twister(number), dust = new Float32Array(howMany);
  const dice = () => (roll() & 0xffffff) / 0x1000000; // 24 bits: as many as fit into a small number
  const bell = (from) => {
    for (let j = from; j < from + 8; j++) {
      const far = Math.sqrt(-2 * Math.log(1 - dust[j])), angle = 2 * Math.PI * dust[j + 8];
      dust[j] = far * Math.cos(angle);
      dust[j + 8] = far * Math.sin(angle);
    }
  };
  for (let i = 0; i < howMany; i++) dust[i] = dice();
  for (let i = 0; i + 15 < howMany; i += 16) bell(i);
  if (howMany % 16 && howMany > 16) {
    for (let i = howMany - 16; i < howMany; i++) dust[i] = dice();
    bell(howMany - 16);
  }
  return dust;
}

// The same bell for places where it doesn't matter which dust it is (game, brush, dust on a photo).
export function dice(seed) {
  const roll = twister(seed);
  const even = () => roll() / 4294967296;
  const bell = () => Math.sqrt(-2 * Math.log(1 - even())) * Math.cos(2 * Math.PI * even());
  return { even, bell, one: (list) => list[Math.floor(even() * list.length)] };
}
