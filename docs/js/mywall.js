// The pictures you have made on this page today. They only stay in this tab, and nobody else gets to see them.

const pictures = [], ears = new Set(); // newest first: {channel, words, volume, last}
const name = (s) => [s.channel, s.words.join("+"), s.words.length ? s.volume : ""].join(" ");

// last: 49,152 numbers from 0 to 255, as they come from him
export function remember({ channel, words, volume }, last) {
  const one = { channel, words: [...words], volume, last }, at = pictures.findIndex((p) => name(p) === name(one));
  if (at === 0) return;
  if (at > 0) pictures.splice(at, 1);
  pictures.unshift(one);
  if (pictures.length > 40) pictures.pop();
  for (const tell of ears) tell(pictures);
}
export function onWall(tell) {
  ears.add(tell);
  tell(pictures);
}

// The words as a title, like on a museum label: "Old man with a hat and a beard"
export function title(words) {
  const has = (w) => words.includes(w), and = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l.at(-1));
  if (!words.length) return "Nobody in particular";
  let who = and(["girl", "man", "child"].filter(has)) || "somebody";
  if (has("old")) who = "old " + who;
  const things = { "pearl earring": "a pearl earring", "other earring": "an earring", necklace: "a necklace", headscarf: "a headscarf", hat: "a hat", beard: "a beard" };
  const wears = and(Object.keys(things).filter(has).map((w) => things[w]));
  const rest = words.filter((w) => !["girl", "man", "child", "old", "turned left", "turned right"].includes(w) && !things[w]);
  const looks = has("turned left") !== has("turned right") ? `, looking to the ${has("turned left") ? "left" : "right"}` : "";
  const all = who + (wears ? " with " + wears : "") + (rest.length ? ` (${and(rest)})` : "") + looks;
  return all[0].toUpperCase() + all.slice(1);
}
