// From a plan ("at second t we are at this place") to a calm camera. A plan is made of straight lines, so the camera would change its speed in
// one jerk with every new sentence. Here every corner is rounded, and in between nothing changes. A line that is much too fast to look at is no
// flight, it's a cut: there one picture dissolves into the other. The reading page, the recorder and the sound all take it from here.
//   const way = course([[second, place], ...]);  way(12.4) -> { place, still, to, mix }
// still: for how many seconds we've been standing there. mix: how much of the picture at "to" lies over the one at "place" (0 = no cut near here)
const ROUND = 0.6, STOP = 0.25, CUT = 3, BLEND = 0.16; // seconds around a corner. The same where we stand still (that's the buzzer). Screens a second that are too fast. Seconds before and after a cut

// a corner: 0 before, x after, and soft between -h and h
const bend = (x, h) => (x <= -h ? 0 : x >= h ? x : (x + h) ** 2 / (4 * h) - (h / (2 * Math.PI ** 2)) * (1 + Math.cos((Math.PI * x) / h)));

export function course(plan) {
  const runs = [], stops = [];
  let run = { from: plan[0][0], to: plan[0][0], start: plan[0][1], speed: 0, corners: [] }, before = 0;
  runs.push(run);
  for (let i = 1; i < plan.length; i++) {
    const [t0, p0] = plan[i - 1], [t1, p1] = plan[i], speed = t1 > t0 ? (p1 - p0) / (t1 - t0) : p1 === p0 ? before : Infinity;
    if (Math.abs(speed) > CUT) {
      runs.push((run = { from: t1, to: t1, start: p1, speed: 0, corners: [] }));
      before = null;
      continue;
    }
    if (p1 === p0 && t1 > t0) stops.at(-1)?.[1] === t0 ? (stops.at(-1)[1] = t1) : stops.push([t0, t1]);
    if (before === null || run.to === run.from) run.speed = speed;
    else if (Math.abs(speed - before) > 1e-9) run.corners.push([t0, speed - before, speed === 0 || before === 0 ? STOP : ROUND]);
    (run.to = t1), (before = speed);
  }
  if (before) run.corners.push([run.to, -before, ROUND]); // and at the very end it comes to rest
  const on = ({ from, to, start, speed, corners }, t, last) => ((t = Math.max(from, last ? t : Math.min(to, t))), corners.reduce((p, [at, by, h]) => p + by * bend(t - at, h), start + speed * (t - from)));
  return (t) => {
    const k = Math.max(0, runs.findLastIndex((r) => r.from <= t)), still = stops.find(([a, b]) => t >= a && t <= b);
    const cut = (i) => (runs[i] && runs[i + 1] ? [runs[i].to - BLEND, runs[i + 1].from + BLEND] : null), last = (i) => i === runs.length - 1;
    for (const i of [k - 1, k]) {
      const c = cut(i);
      if (!c || t <= c[0] || t >= c[1]) continue;
      const u = (t - c[0]) / (c[1] - c[0]);
      return { place: on(runs[i], t), to: on(runs[i + 1], t, last(i + 1)), mix: u * u * (3 - 2 * u), still: 0 };
    }
    return { place: on(runs[k], t, last(k)), to: null, mix: 0, still: still ? t - still[0] : 0 };
  };
}
