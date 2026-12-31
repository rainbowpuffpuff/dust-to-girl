// Small helpers for things that depend on where we are.

export const clamp = (u) => Math.max(0, Math.min(1, u));
export const smooth = (u) => ((u = clamp(u)), u * u * (3 - 2 * u)); // starts softly, ends softly
export const part = (s, from, to) => clamp((s - from) / (to - from)); // 0 before, 1 after
export const ease = (s, from, to) => smooth(part(s, from, to));
export const mix = (a, b, u) => a + (b - a) * u;
export const zoom = (a, b, u) => a * (b / a) ** u; // the same factor every moment, that's how a flight feels even

// What the canvas shows after f wipes (3.5 = between the third and the fourth). Page k - 1 of a film is the clean part after
// k wipes. The dust is always the same, there is only less and less of it.
export function wiped(man, f) {
  const rest = (man.rest ??= man.ab.reduce((all, ab, i) => [...all, i ? (all[i - 1] * Math.sqrt(1 - ab)) / Math.sqrt(1 - man.ab[i - 1]) : 1], [])), last = man.ab.length - 1;
  f = Math.max(0, Math.min(last, f));
  const i = Math.min(last - 1, Math.floor(f)), u = f - i;
  return { a: Math.max(0, i - 1), b: i, wa: i ? 1 - u : 0, wb: u, wd: rest[i] + (rest[i + 1] - rest[i]) * u };
}
