// A map with all his screws, every single one, laid out like his head: a U. Everything on it is true to scale.
// From far away it's a woven cloth. Up close you see the screws, and each one stands exactly as it stands in his head.

import { Flyer } from "./flyer.js";
import { shaken } from "./half.js";

const G = 84, S = 16; // the gaps between two boards, and between the parts of one board

// Which piece lies where? In the end every piece has x, y, w and h, counted in screws.
function lay({ screws, rooms, bridges }) {
  let start = 0;
  const owners = new Map(), lines = [], signs = [];
  const pieces = screws.map(([, [o, i = 1, a = 1], , long, owner, no, name], k) => {
    const n = long / 2, list = n === o, three = a === 3;
    const p = { k, n, start, owner, no, name, out: o, many: list ? n : i, three, turned: false, w: list ? n : three ? i * 3 : i, h: list ? 1 : three ? o * 3 : o, x: 0, y: 0 };
    start += n;
    const key = owner + no;
    owners.set(key, [...(owners.get(key) || []), p]);
    return p;
  });
  // one board: the big parts next to each other, and the lists in rows underneath
  const boards = [], turn = (p) => (([p.w, p.h] = [p.h, p.w]), (p.turned = true));
  const board = (owner, no, turned = false) => {
    const all = owners.get(owner + no), find = (end) => all.find((p) => p.name.endsWith(end)), tables = all.filter((p) => p.h > 1), lists = all.filter((p) => p.h === 1);
    if (turned) tables.forEach(turn);
    let x = 0, h = 0;
    const next = (p, y = 0) => ((p.x = x), (p.y = y), (h = Math.max(h, y + p.h)), p);
    if (owner === "room") {
      for (const end of ["conv1.weight", "conv2.weight", "ask.weight"]) if (find(end)) x += next(find(end)).w + S;
      const out = find("out.weight"), listen = find("listen.weight");
      if (out) next(out);
      x += next(listen, out ? out.h + S : 0).w;
    } else for (const p of tables) x += next(p).w + S;
    const b = { owner, no, all, x: 0, y: 0, w: Math.max(...tables.map((p) => p.x + p.w)), h };
    let lx = 0, ly = h + S;
    for (const p of lists) {
      if (lx && lx + p.w > b.w) (lx = 0), (ly += 1 + S / 2);
      (p.x = lx), (p.y = ly), (lx += p.w + S / 2);
    }
    b.h = ly + 1;
    boards.push(b);
    return b;
  };
  const put = (b, x, y) => {
    for (const p of b.all) (p.x += x), (p.y += y);
    return Object.assign(b, { x, y });
  };
  // down on the left, up on the right, the bottom in the middle
  const down = [board("first", 0, true)], up = [board("last", 0)], at = [], middle = rooms.findIndex((r) => r.side === "middle");
  rooms.forEach((r, i) => {
    if (r.side === "down") {
      if (i && r.floor > rooms[i - 1].floor) down.push(board("smaller", r.floor - 1));
      down.push((at[i] = board("room", i)));
    }
  });
  for (let i = rooms.length - 1; i > middle; i--) {
    if (i < rooms.length - 1 && rooms[i].floor > rooms[i + 1].floor) up.push(board("bigger", rooms[i].floor - 1, true));
    up.push((at[i] = board("room", i)));
  }
  at[middle] = board("room", middle);
  const wide = [down.at(-1), at[middle], up.at(-1)], across = wide.reduce((s, b) => s + b.w, 0) + 2 * G;
  const high = (list) => list.reduce((s, b) => s + b.h + G, -G), tall = Math.max(high(down), high(up));
  for (const [list, right] of [[down, false], [up, true]]) {
    let y = tall - high(list);
    for (const b of list) put(b, right ? across - b.w : 0, y), (y += b.h + G);
  }
  put(at[middle], down.at(-1).w + G, tall - at[middle].h);
  bridges.forEach((r, j) => {
    const b = board("bridge", j), from = at[r.from], to = at[r.to], bottom = to.y + to.h >= tall - 1, y = bottom ? to.y - G - b.h : Math.round(to.y + (to.h - b.h) / 2);
    put(b, Math.round((across - b.w) / 2), y);
    if (!bottom) lines.push([from.x + from.w, y + b.h / 2, b.x - from.x - from.w], [b.x + b.w, y + b.h / 2, to.x - b.x - b.w]);
  });
  const ears = board("hear", 0);
  put(ears, Math.round((across - ears.w) / 2), 0);
  // what stands next to them, as long as you're far away
  const floors = [...new Set(rooms.map((r) => r.floor))];
  for (const f of floors) {
    const first = at[rooms.findIndex((r) => r.floor === f)], spots = rooms.find((r) => r.floor === f).spots, last = f === floors.at(-1), low = last && down.at(-2);
    signs.push({ x: (last ? low.x + low.w : first.x + first.w) + 70, y: last ? low.y : first.y, text: `${spots} × ${spots}` });
  }
  signs.push({ x: -90, y: down[0].y - 60, text: "in", right: true }, { x: across + 90, y: up[0].y - 60, text: "out" }, { x: ears.x + ears.w + 70, y: 0, text: "words" });
  return { pieces, boards, lines, signs, across, down: tall, n: start };
}

const CORNERS = `#version 300 es
layout(location = 0) in vec2 p; layout(location = 1) in vec4 box; layout(location = 2) in float often; layout(location = 3) in ivec4 who;
uniform vec4 view; uniform vec2 window; uniform float least;
out vec2 at; flat out ivec4 info; flat out float usual;
void main() {
  vec2 size = max(box.zw, vec2(least / view.z)), corner = box.xy - (size - box.zw) * .5;
  at = p * size; info = who; usual = often;
  vec2 q = (corner + at - view.xy) * view.z / window;
  gl_Position = vec4(q.x * 2., -q.y * 2., 0., 1.);
}`;
const PAINT = `#version 300 es
precision highp float; precision highp int; precision highp isampler2DArray; precision highp sampler2D;
in vec2 at; flat in ivec4 info; flat in float usual; out vec4 colour;
uniform isampler2DArray sheet; uniform sampler2D dust;
uniform vec4 view;
uniform vec3 tools;            // the small ones are out below this size, how hard we shake, how many looks per dot of the screen
uniform int mine; uniform vec2 hand; // the screw in your hand: where it stands now, and how far you've turned it
const float HOLE = 1e9;

float stands(ivec2 q) {
  if ((info.x & 4) != 0) q = q.yx;
  int i = (info.x & 1) == 1 ? ((q.y / 3) * info.y + q.x / 3) * 9 + (q.y % 3) * 3 + q.x % 3 : q.y * info.y + q.x, n = info.z + i;
  if (n == mine) return hand.x / usual;
  float v = float(texelFetch(sheet, ivec3(n & 2047, (n >> 11) & 2047, n >> 22), 0).r) * (4. / 127.);
  if (abs(v) * usual < tools.x) return HOLE;
  int d = (i ^ ((i >> 16) * 40503)) & 65535;
  return tools.y > 0. ? v + tools.y * texelFetch(dust, ivec2(d & 255, d >> 8), 0).r : v;
}
const vec3 WOOD = vec3(.072, .112, .108);
vec3 shade(float v) {
  if (v == HOLE) return vec3(.012, .02, .02);
  return mix(WOOD, v > 0. ? vec3(.96, .77, .27) : vec3(.45, .64, .97), 1. - exp(-abs(v) * .95));
}
// up close it's a real screw, with a slot
vec3 screw(vec2 f, float v, float turned) {
  float r = length(f), e = .8 / view.z;
  if (v == HOLE) return mix(WOOD, vec3(.008, .014, .014), smoothstep(.24 + e, .24 - e, r));
  vec3 c = (shade(v) * .86 + .1) * (1. - .8 * dot(f, vec2(.55, .8)));
  c *= 1. - .35 * smoothstep(.36, .42, r);
  float s = sin(turned), k = cos(turned);
  vec2 g = vec2(k * f.x + s * f.y, k * f.y - s * f.x);
  c *= 1. - .84 * smoothstep(.055 + e, .055 - e, abs(g.y)) * smoothstep(.37 + e, .37 - e, abs(g.x));
  return mix(WOOD * .8, c, smoothstep(.43 + e, .43 - e, r));
}
void main() {
  if ((info.x & 2) != 0) { colour = vec4(info.y == 0 ? vec3(.085, .132, .128) : info.y == 1 ? vec3(.17, .25, .24) : vec3(.94, .4, .3), 1.); return; }
  ivec2 most = ivec2(info.w & 8191, info.w >> 13);
  float wide = 1. / view.z;
  int n = clamp(int(ceil(wide)), 1, int(tools.z));
  // one dot of the screen covers many screws: how big are they, and are there more yellow or more blue ones?
  float size = 0., side = 0., there = 0.;
  for (int i = 0; i < n * n; i++) {
    vec2 q = at + ((vec2(i % n, i / n) + .5) / float(n) - .5) * wide;
    float v = stands(clamp(ivec2(floor(q)), ivec2(0), most - 1));
    if (v == HOLE) continue;
    size += abs(v), side += v, there += 1.;
  }
  float part = there / float(n * n);
  vec3 c = shade(HOLE);
  if (there > 0.) {
    float tint = clamp(side / max(size, 1e-6) * (n > 1 ? 2.4 : 1.), -1., 1.);
    vec3 thread = mix(vec3(.45, .64, .97), vec3(.96, .77, .27), tint * .5 + .5);
    c = mix(c, mix(WOOD, thread, 1. - exp(-size / there * (n > 1 ? 1.25 : .95))), part);
  }
  float near = smoothstep(6., 13., view.z);
  if (near > 0.) {
    ivec2 p = ivec2(floor(at));
    float v = stands(p);
    ivec2 q = (info.x & 4) != 0 ? p.yx : p;
    int nr = info.z + ((info.x & 1) == 1 ? ((q.y / 3) * info.y + q.x / 3) * 9 + (q.y % 3) * 3 + q.x % 3 : q.y * info.y + q.x);
    c = mix(c, screw(fract(at) - .5, v, nr == mine ? hand.y : v * 1.1), near);
  }
  colour = vec4(c, 1.);
}`;

export class ScrewMap extends Flyer {
  constructor(canvas, plan) {
    const map = lay(plan);
    super(canvas, map.across, map.down, 18);
    Object.assign(this, map);
    this.tools = { small: 0, shake: 0, out: 0 }; // the size below which they are out, how hard we shake, how many of the biggest are out
    this.mine = null; // {n, now, turned}: the screw in your hand
    this.gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!this.gl) throw new Error("no graphics card for a map this big");
    this.#prepare();
    canvas.addEventListener("webglcontextlost", (e) => (e.preventDefault(), (this.there = false)));
    canvas.addEventListener("webglcontextrestored", () => (this.#prepare(), this.onlost?.()));
  }
  get closest() {
    return Math.min(84, Math.min(this.wide, this.high) / 4);
  }
  #prepare() {
    const { gl } = this, program = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, CORNERS], [gl.FRAGMENT_SHADER, PAINT]]) {
      const s = gl.createShader(kind);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    this.at = Object.fromEntries(["view", "window", "least", "tools", "mine", "hand", "sheet", "dust"].map((n) => [n, gl.getUniformLocation(program, n)]));
    gl.uniform1i(this.at.sheet, 0);
    gl.uniform1i(this.at.dust, 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 256, 256, 0, gl.RED, gl.FLOAT, shaken);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    gl.activeTexture(gl.TEXTURE0);
    // everything on the map is a rectangle: first the boards, then the lines between them, then the pieces with the screws
    const plain = (x, y, w, h, colour) => ({ x, y, w, h, usual: 1, who: [2, colour, 0, 0] });
    const all = [...this.boards.map((b) => plain(b.x - 26, b.y - 26, b.w + 52, b.h + 52, 0)), ...this.lines.map(([x, y, w]) => plain(x, y - 9, w, 18, 1)), ...this.pieces.map((p) => ({ ...p, usual: p.usual || 1, who: [(p.three ? 1 : 0) + (p.turned ? 4 : 0), p.many, p.start, p.w + p.h * 8192] }))];
    this.rectangles = this.#list(all);
  }
  #list(all) {
    const { gl } = this, bytes = new ArrayBuffer(all.length * 36), f = new Float32Array(bytes), i = new Int32Array(bytes), way = gl.createVertexArray();
    all.forEach((r, k) => (f.set([r.x, r.y, r.w, r.h, r.usual], k * 9), i.set(r.who, k * 9 + 5)));
    gl.bindVertexArray(way);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.STATIC_DRAW);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 36, 0);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 36, 16);
    gl.vertexAttribIPointer(3, 4, gl.INT, 36, 20);
    for (const k of [1, 2, 3]) gl.enableVertexAttribArray(k), gl.vertexAttribDivisor(k, 1);
    return { way, many: all.length };
  }
  // His screws have come (he.loosen). all: a byte for each of them
  async fill({ all, usual, biggest }) {
    const { gl } = this, side = 2048, layers = all.length / side ** 2;
    this.pieces.forEach((p, k) => (p.usual = usual[k]));
    this.#prepare();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.R8I, side, side, layers);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.NEAREST);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    for (let l = 0; l < layers; l++) {
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, l, side, side, 1, gl.RED_INTEGER, gl.BYTE, all, l * side ** 2);
      await new Promise(requestAnimationFrame); // a piece per frame, so that nothing jerks
    }
    this.biggest = biggest;
    this.dots = this.#list([...biggest].map((n) => ({ ...this.where(n), w: 1, h: 1, usual: 1, who: [2, 2, 0, 0] })));
    this.there = true;
  }

  draw() {
    const { gl, canvas, view, tools, mine } = this, s = view.s * this.thick;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.063, 0.11, 0.11, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!this.there) return;
    gl.uniform4f(this.at.view, view.x, view.y, s, 0);
    gl.uniform2f(this.at.window, canvas.width, canvas.height);
    gl.uniform1f(this.at.least, 0);
    gl.uniform3f(this.at.tools, tools.small, tools.shake, this.flying ? 3 : 6);
    gl.uniform1i(this.at.mine, mine ? mine.n : -1);
    gl.uniform2f(this.at.hand, mine?.now ?? 0, mine?.turned ?? 0);
    gl.bindVertexArray(this.rectangles.way);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.rectangles.many);
    if (!tools.out) return;
    gl.uniform1f(this.at.least, 3.4 * this.thick);
    gl.bindVertexArray(this.dots.way);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(tools.out, this.dots.many));
  }

  // the board that this place of the window belongs to: all pieces of one room, one bridge ...
  board(px, py) {
    const [x, y] = this.place(px, py);
    return this.boards.find((b) => x >= b.x - 26 && x < b.x + b.w + 26 && y >= b.y - 26 && y < b.y + b.h + 26);
  }
  // screw number n (counted from 0, all pieces in one row): where is it on the map?
  where(n) {
    const p = this.pieces.findLast((q) => q.start <= n), i = n - p.start;
    let x = p.three ? (Math.floor(i / 9) % p.many) * 3 + (i % 3) : i % p.many, y = p.three ? Math.floor(i / 9 / p.many) * 3 + Math.floor((i % 9) / 3) : Math.floor(i / p.many);
    if (p.turned) [x, y] = [y, x];
    return { x: p.x + x, y: p.y + y, piece: p.k, which: i };
  }
  // and back: which screw is at this place of the window? "near" = how many dots next to it still count (the lists are only one screw high)
  screw(px, py, near = 0) {
    const [x, y] = this.place(px, py), rim = near / this.view.s;
    const p = this.pieces.find((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h) || (rim ? this.pieces.find((q) => x >= q.x && x < q.x + q.w && y >= q.y - rim && y < q.y + q.h + rim) : null);
    if (!p) return null;
    let a = Math.floor(x - p.x), b = Math.max(0, Math.min(p.h - 1, Math.floor(y - p.y)));
    if (p.turned) [a, b] = [b, a];
    const i = p.three ? (Math.floor(b / 3) * p.many + Math.floor(a / 3)) * 9 + (b % 3) * 3 + (a % 3) : b * p.many + a;
    return p.start + i;
  }
}
