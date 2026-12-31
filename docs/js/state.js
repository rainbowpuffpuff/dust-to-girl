// What all figures share: which dust (we call it the channel, like on an old TV set), which words, how loud.
// It is also written into the address line, so you can send somebody your girl.

const listeners = new Set();
// exact: this picture came from somebody else, so he takes all his wipes, even if that is slow here. Only then it's the same one.
export const state = { channel: null, words: [], volume: 2, exact: false, older: 0 };
let painter = 0;

export function onState(tell) {
  listeners.add(tell);
  return () => listeners.delete(tell);
}
export function setState(change, who) {
  let news = false;
  if (change.exact === undefined && (change.channel !== undefined || change.words)) change = { ...change, exact: false };
  for (const [k, v] of Object.entries(change)) if (String(state[k]) !== String(v)) (state[k] = v), (news = true);
  if (!news) return;
  for (const tell of listeners) tell(state, who, change);
  clearTimeout(writing);
  writing = setTimeout(() => history.replaceState(null, "", address()), 300);
}
let writing;
const plain = (w) => encodeURIComponent(w.replace(/ /g, "_"));
export const address = (s = state) => `#channel=${s.channel}&words=${s.words.map(plain).join("+") || "nothing"}&volume=${s.volume}&painter=${painter}`;

const howLoud = (v) => Math.max(0, Math.min(30, v === undefined || v === "" || !isFinite(v) ? 2 : +v));
const whichDust = (v) => Math.max(0, Math.min(4294967295, parseInt(v) || 0));

// "#channel=4711&words=girl+pearl_earring&volume=2"
function readAddress(hash, man) {
  const ask = Object.fromEntries(hash.replace(/^#/, "").split("&").map((p) => p.split("=")));
  if (ask.channel === undefined) return null;
  const heard = { channel: ask.channel === "bet" ? "bet" : whichDust(ask.channel), volume: howLoud(ask.volume), exact: true, older: ask.painter && +ask.painter !== man.version ? +ask.painter : 0 };
  if (ask.words !== undefined) {
    const words = decodeURIComponent(ask.words).split("+").map((w) => w.replace(/_/g, " "));
    heard.words = man.words.filter((w) => words.includes(w));
  }
  return heard;
}

// "Mine is dust 4711: girl + pearl earring, volume 8", or a link, or only a number.
export function understand(text, man) {
  const link = text.match(/#channel=[^\s"'<>]+/);
  if (link) return readAddress(link[0], man);
  const n = text.match(/(?:dust|channel|number|no\.?)\D{0,12}(\d{1,10})([^\n]*)/i) || text.match(/(\d{1,10})([^\n]*)/);
  if (!n) return null;
  let rest = n[2];
  const volume = rest.match(/volume\D{0,4}(\d+(?:[.,]\d+)?)/i), words = [];
  for (const w of [...man.words].sort((a, b) => b.length - a.length)) {
    const there = new RegExp(`(^|[^a-z])${w.replace(/ /g, "[ _]")}(?![a-z])`, "i");
    if (there.test(rest)) (rest = rest.replace(there, "$1")), words.push(w);
  }
  const heard = { channel: whichDust(n[1]) };
  if (volume) heard.volume = howLoud(volume[1].replace(",", "."));
  if (words.length || /nobody|nothing/i.test(rest)) (heard.words = man.words.filter((w) => words.includes(w))), (heard.volume ??= 2);
  return heard;
}

// Which dust, which words at the start: from the address line, otherwise the dust of the bet.
export function begin(man) {
  painter = man.version;
  const bet = man.dust?.bet, heard = readAddress(location.hash, man);
  Object.assign(state, { channel: bet ? (bet.number ?? "bet") : 7, words: man.words.filter((w) => (bet?.words || [man.words[0]]).includes(w)), ...heard });
  // somebody opens another link while the page is already there
  addEventListener("hashchange", () => {
    const next = readAddress(location.hash, man);
    if (next) setState(next, "link"), scrollTo({ top: 0 });
  });
  return !!heard;
}
