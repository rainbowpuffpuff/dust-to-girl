// Who at his school looks like this picture? Runs in a worker of its own, next to the page.
//
// Every portrait is shrunk to 8 x 8 dots, that's 192 numbers. Two pictures are alike if their numbers are close together.
// The colour of the whole picture only counts a quarter, because a copy could be a bit darker or a bit yellower.
// And every portrait is compared twice, the second time as in a mirror.

const DOTS = 64, ALL = 192;
let near, mean, hidden, places;

onmessage = async ({ data }) => {
  if (data.do === "load") {
    const answer = await fetch(data.url), total = +answer.headers.get("Content-Length") || 0;
    let got = 0, last = 0;
    near = new Uint8Array(total || data.places * ALL);
    for (const reader = answer.body.getReader(); ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      near.set(value, got);
      got += value.length;
      if (performance.now() - last > 80) (last = performance.now()), postMessage({ is: "loading", got, total });
    }
    places = data.places;
    hidden = new Uint8Array(places);
    for (const p of data.skip) hidden[p] = 1; // he has never seen these, so he can't have copied them
    mean = new Float32Array(places * 3);
    for (let i = 0, o = 0; i < places; i++) for (let j = 0; j < DOTS; j++) for (let k = 0; k < 3; k++) mean[i * 3 + k] += near[o++] / DOTS;
    postMessage({ is: "ready" });
  } else if (data.do === "compare") {
    const t = performance.now(), { far, mirrored } = compare(data.picture), best = nearest(far, data.many);
    postMessage({ is: "compared", id: data.id, far, best: best.map((p) => ({ place: p, far: far[p], mirrored: !!mirrored[p] })), ms: performance.now() - t }, [far.buffer]);
  }
};

// picture: 8 x 8 dots with red, green, blue, from 0 to 255   ->   how far away every portrait is
function compare(picture) {
  const one = Int32Array.from(picture, Math.round), two = new Int32Array(ALL), own = [0, 0, 0];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) for (let k = 0; k < 3; k++) {
    two[(y * 8 + x) * 3 + k] = one[(y * 8 + 7 - x) * 3 + k];
    own[k] += one[(y * 8 + x) * 3 + k] / DOTS;
  }
  const far = new Float32Array(places), mirrored = new Uint8Array(places);
  for (let i = 0, o = 0; i < places; i++, o += ALL) {
    if (hidden[i]) {
      far[i] = Infinity;
      continue;
    }
    let a = 0, b = 0;
    for (let j = 0; j < ALL; j++) {
      const v = near[o + j], d = v - one[j], e = v - two[j];
      a += d * d;
      b += e * e;
    }
    const r = mean[i * 3] - own[0], g = mean[i * 3 + 1] - own[1], u = mean[i * 3 + 2] - own[2];
    mirrored[i] = b < a ? 1 : 0;
    far[i] = Math.sqrt(Math.max(0, (b < a ? b : a) - 48 * (r * r + g * g + u * u)) / ALL);
  }
  return { far, mirrored };
}
function nearest(far, many) {
  const best = [];
  for (let i = 0; i < far.length; i++) {
    if (best.length === many && far[i] >= far[best[many - 1]]) continue;
    let at = best.length;
    while (at && far[i] < far[best[at - 1]]) at--;
    best.splice(at, 0, i);
    if (best.length > many) best.pop();
  }
  return best;
}
