// Two ways through this page: "Just scroll" (a film) and "Play around" (every figure to touch). Whoever changes over
// stays where they are: every scene of the film has a figure as its twin.

export const TWINS = { fly: "fly", dust: "top", giraffe: "fly", ruin: "ruin", test: "test", lesson: "lesson", screws: "screws", years: "years", head: "head", eyes: "eyes", words: "pearl", lie: "lie", cleo: "pearl", loud: "pearl", other: "top", wall: "wall", museum: "museum", bet: "top", nail: "nail", home: "home" };
const BACK = { top: "", brush: "words", pearl: "words" };

// on the page where you play: which figure are we at?
export function ways() {
  const other = document.querySelector(".ways [data-other]");
  if (!other) return;
  const spots = [...document.querySelectorAll("header[id], h2[id], h3[id]")];
  const now = () => {
    let here = spots[0];
    for (const s of spots) if (s.getBoundingClientRect().top < innerHeight * 0.55) here = s;
    const scene = BACK[here.id] ?? here.id;
    other.href = "scroll.html" + (scene ? "#" + scene : "");
  };
  let asked = false;
  addEventListener("scroll", () => {
    if (asked) return;
    asked = true;
    setTimeout(() => ((asked = false), now()), 150);
  }, { passive: true });
  now();
}

// Somebody comes over from the film to a figure. The figures above it still grow while they are being hung up, so we hold on
// to the place until everything stands, or until somebody scrolls.
export function arrive() {
  const id = location.hash.slice(1), spot = /^[a-z]+$/.test(id) && document.getElementById(id);
  if (!spot || id === "top") return;
  let moved = false;
  const stop = () => (moved = true);
  for (const e of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(e, stop, { once: true, passive: true });
  const hold = () => {
    if (moved) return;
    const off = spot.getBoundingClientRect().top - 76;
    if (Math.abs(off) > 2) scrollTo({ top: scrollY + off, behavior: "instant" });
    if (performance.now() < 9000) setTimeout(hold, 120);
  };
  hold();
}
