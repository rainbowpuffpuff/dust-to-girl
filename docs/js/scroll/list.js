// THE LIST OF HIS SCHOOL. It only comes in a film that speaks about it ("I've got a list for mine. All ninety-five thousand."): scroll.html?film&says=dragon.list
// A long strip of printer paper next to the TV, as old as the TV. On it is every one of the 95,222 pictures of his school: its number, the museum or archive
// it comes from, and the name of its file. Everything is read from school/credits.json, and nothing else stands in there: no titles, no painters, no years.
// First it lies still in the light of the TV, then it runs to its end, and then it's gone. Like everywhere the picture hangs on the place alone.

import { ease, mix, part, smooth } from "./time.js";

const LIGHT = [38.57, 38.8], RUN = [39.13, 39.45], GOES = [39.7, 40.05]; // screens since the beginning of the wall
const FIRST = 8921.3; // the line that stands at the upper edge first (a stretch where several museums come close together)
const ROW = 72, WIDE = 322, GAP = 40, HOLES = 18, PAGE = 12, SUM = 1.95, ENDS = 0.75, SHUTTER = 0.0035; // sizes for a window of 1440 by 810. PAGE: so many lines until the next fold. SUM: room for the number at the very end. ENDS: there the paper ends (share of the height)
const ACROSS = 309, FACES = 20; // the tiny portraits in one square, and how many lie side by side in one of the sheets with the small ones

const race = (t) => { const k = 22, one = (v) => (Math.exp(k * v) - 1) / (2 * (Math.exp(k / 2) - 1)); return t < 0.5 ? one(t) : 1 - one(1 - t); }; // slowly, then faster and faster, and just as slowly at the end

export const list = {
  async load({ says, image, man }) {
    if (!says.has("dragon.list") || this.all) return;
    this.learned = man.alike.school; // the others are the hidden ones for his exams, and the ones where nobody could tell what she's wearing on her ear
    const get = async (file, how) => (await fetch("school/" + file))[how](), [all, near] = await Promise.all([get("credits.json", "json"), get("near.bin", "arrayBuffer"), document.fonts.load("600 20px Recursive"), document.fonts.load("400 20px Recursive")]);
    // every portrait with 8 by 8 dots, for the moment when they rush past
    const n = all.file.length, dots = new Uint8Array(near), rows = Math.ceil(n / ACROSS), tiny = new ImageData(ACROSS * 8, rows * 8), to = new Uint32Array(tiny.data.buffer);
    for (let i = 0, p = 0; i < n; i++) {
      const at = Math.floor(i / ACROSS) * 8 * ACROSS * 8 + (i % ACROSS) * 8;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++, p += 3) to[at + y * ACROSS * 8 + x] = 0xff000000 | (dots[p + 2] << 16) | (dots[p + 1] << 8) | dots[p];
    }
    this.tiny = new OffscreenCanvas(tiny.width, tiny.height), this.tiny.getContext("2d").putImageData(tiny, 0, 0);
    // and the ones that you can look at: around the first lines, and the last ones
    this.sheets = new Map(await Promise.all([Math.floor(FIRST / 400), Math.floor(n / 400) - 1, Math.floor(n / 400)].map(async (i) => [i, await image(`school/thumbs/${String(i).padStart(3, "0")}.webp`)])));
    this.all = all;
  },

  // one fold of empty paper: a bar over every second line, holes on both sides, and where it folds
  paper(W, row, k) {
    const c = new OffscreenCanvas(W, row * PAGE), g = c.getContext("2d");
    g.fillStyle = "#e8dfc6", g.fillRect(0, 0, W, c.height);
    g.fillStyle = "#d7dcc3";
    for (let i = 0; i < PAGE; i += 2) g.fillRect(HOLES * k, i * row, W - 2 * HOLES * k, row);
    g.fillStyle = "rgb(90 80 60 / .35)";
    for (const x of [HOLES * k, W - HOLES * k]) for (let y = 0; y < c.height; y += 4 * k) g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(0.7 * k)), Math.round(2 * k));
    for (let x = 0; x < W; x += 7 * k) g.fillRect(Math.round(x), 0, Math.round(4 * k), Math.max(1, Math.round(0.9 * k)));
    const fold = g.createLinearGradient(0, 0, 0, 20 * k), up = g.createLinearGradient(0, c.height - 20 * k, 0, c.height);
    fold.addColorStop(0, "rgb(255 255 255 / .22)"), fold.addColorStop(1, "rgb(255 255 255 / 0)"), up.addColorStop(0, "rgb(70 60 40 / 0)"), up.addColorStop(1, "rgb(70 60 40 / .2)");
    (g.fillStyle = fold), g.fillRect(0, 0, W, 20 * k), (g.fillStyle = up), g.fillRect(0, c.height - 20 * k, W, 20 * k);
    for (const x of [HOLES * k * 0.5, W - HOLES * k * 0.5]) for (let i = 0; i < PAGE * 3; i++) {
      const y = ((i + 0.5) * row) / 3;
      (g.globalCompositeOperation = "destination-out"), (g.fillStyle = "#000"), g.beginPath(), g.arc(x, y, 4.3 * k, 0, 7), g.fill();
      (g.globalCompositeOperation = "source-atop"), (g.lineWidth = 1.2 * k), (g.strokeStyle = "rgb(80 70 50 / .4)"), g.beginPath(), g.arc(x, y, 4.8 * k, 0, 7), g.stroke();
    }
    g.globalCompositeOperation = "source-over";
    return c;
  },

  // the paper as it lies when line number "top" stands at the upper edge
  lay(g, top, W, H, row, k, fast) {
    const { all, page, tiny, sheets } = this, n = all.file.length, end = Math.round((n + SUM - top) * row), round = fast ? (v) => v : Math.round;
    g.clearRect(0, 0, W, H);
    g.save(), g.beginPath(), g.rect(0, 0, W, Math.min(H, end)), g.clip();
    for (let p = Math.floor(top / PAGE); (p * PAGE - top) * row < H; p++) g.drawImage(page, 0, round((p * PAGE - top) * row));
    const face = 50 * k, x = (HOLES + 7) * k, words = x + face + 12 * k, room = W - words - (HOLES + 5) * k;
    for (let i = Math.max(0, Math.floor(top)); i < Math.min(n, top + H / row); i++) {
      const y = round((i - top) * row), sheet = sheets.get(Math.floor(i / 400)), j = i % 400;
      if (sheet) g.drawImage(sheet, (j % FACES) * 64, Math.floor(j / FACES) * 64, 64, 64, x, y + (row - face) / 2, face, face);
      else g.drawImage(tiny, (i % ACROSS) * 8, Math.floor(i / ACROSS) * 8, 8, 8, x, y + (row - face) / 2, face, face);
      (g.font = `600 ${13.5 * k}px Recursive`), (g.fillStyle = "#93401f"), g.fillText((i + 1).toLocaleString("en"), words, y + 24 * k, room);
      (g.font = `600 ${15.8 * k}px Recursive`), (g.fillStyle = "#1f1b15"), g.fillText(all.sources[all.source[i]], words, y + 43.5 * k, room);
      if (fast) (g.fillStyle = "rgb(105 96 78 / .3)"), g.fillRect(words, y + 52 * k, room * 0.97, 7 * k);
      else (g.font = `400 ${9.6 * k}px Recursive`), (g.fillStyle = "#6a604d"), g.fillText(all.file[i], words, y + 59 * k, room);
    }
    // and like every long receipt it ends with the sum
    if (n < top + H / row) {
      const y = round((n - top) * row);
      (g.fillStyle = "#4a4234"), g.fillRect(x, y + 13 * k, W - 2 * x, 1.6 * k), g.fillRect(x, y + 17 * k, W - 2 * x, 1.6 * k);
      (g.font = `700 ${31 * k}px Recursive`), (g.fillStyle = "#93401f"), g.fillText(n.toLocaleString("en"), x, y + 55 * k);
      const far = x + g.measureText(n.toLocaleString("en")).width + 11 * k;
      (g.font = `600 ${19 * k}px Recursive`), (g.fillStyle = "#1f1b15"), g.fillText("pictures", far, y + 55 * k);
      const from = "he learned from ", number = this.learned.toLocaleString("en");
      g.fillText(from, x, y + 87 * k), (g.fillStyle = "#93401f"), g.fillText(number, x + g.measureText(from).width, y + 87 * k);
    }
    g.restore();
  },

  // The two of them stand in the middle as a pair: so far the TV stays on the left as long as the list is there
  aside(s, { u, tiny, wide, home }) {
    return !this.all || tiny || home.x < wide * 0.45 ? 0 : ((WIDE + GAP) / 2) * u * (1 - ease(s, GOES[0] + 0.17, GOES[1] + 0.27));
  },

  draw(s, world) {
    const { stage, wide, high, home, tiny, u } = world;
    if (!this.all || tiny || s <= LIGHT[0] || s >= GOES[1]) return;
    const k = u * stage.thick, W = Math.round(WIDE * k), H = Math.round(high * stage.thick), row = Math.round(ROW * k), n = this.all.file.length;
    if (this.size !== [W, H, row].join()) (this.size = [W, H, row].join()), (this.page = this.paper(W, row, k)), (this.one = new OffscreenCanvas(W, H).getContext("2d")), (this.out = new OffscreenCanvas(W, H).getContext("2d"));
    const last = n + SUM - (ENDS * H) / row, top = (t) => mix(FIRST, last, race(smooth(part(t, ...RUN)))) + (n + SUM + 0.5 - last) * part(t, ...GOES) ** 2;
    // what rushes past gets blurred, as in a real camera: many pictures from the time its shutter is open
    const now = top(s), before = top(s - SHUTTER), far = now - before, many = far > 6 ? 6 : Math.max(1, Math.min(14, Math.ceil((far * row) / (4 * k)))), { out, one } = this;
    out.globalCompositeOperation = "source-over", (out.globalAlpha = 1), out.clearRect(0, 0, W, H);
    for (let i = 0; i < many; i++) {
      const at = mix(now, before, i / many); // when it is fast, every one of them stands a little lower between two lines, otherwise they sometimes all hit the same spot and the list seems to stand still
      this.lay(one, far > 2 ? Math.floor(at) + (i + (at * 7.3 % 1) * 0.8) / many : at, W, H, row, k, far > 0.4);
      (out.globalCompositeOperation = "lighter"), (out.globalAlpha = 1 / many), out.drawImage(one.canvas, 0, 0);
    }
    // the light comes from the TV: more of it on the near side
    const edge = home.x + home.wide / 2 - (home.x < wide * 0.45 ? 0 : ((WIDE + GAP) / 2) * u) + GAP * u, right = edge + (WIDE + 12) * u < wide, dark = out.createLinearGradient(right ? 0 : W, 0, right ? W : 0, 0);
    [[0, 0.24], [0.5, 0.33], [0.93, 0.47], [1, 0.56]].forEach(([at, a]) => dark.addColorStop(at, `rgb(13 17 15 / ${a})`));
    (out.globalCompositeOperation = "source-atop"), (out.globalAlpha = 1), (out.fillStyle = dark), out.fillRect(0, 0, W, H);
    const old = stage.here.get("list");
    if (old) stage.gl.deleteTexture(old.texture);
    stage.sheet("list", out.canvas);
    const x = Math.round((right ? edge : 28 * u) * stage.thick) / stage.thick;
    stage.put("list", x, 0, W / stage.thick, H / stage.thick, { strength: ease(s, ...LIGHT) });
  },
};
