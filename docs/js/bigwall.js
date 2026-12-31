// A wall with 95,000 portraits that you can walk along, up close and far away. The graphics card draws it.
// Far away it takes one picture with 8 x 8 dots per portrait. Close by it fetches the portraits with 64 x 64 dots, but only
// those that you can see right now.

import { Flyer } from "./flyer.js";

const CORNERS = `#version 300 es
in vec2 p; uniform vec4 box, view; uniform vec2 room; out vec2 at, place;
void main() { at = p; place = box.xy + p * box.zw; vec2 q = (place - view.xy) * view.z / room; gl_Position = vec4(q.x * 2., -q.y * 2., 0., 1.); }`;
const PAINT = `#version 300 es
precision highp float; in vec2 at, place; out vec4 colour;
uniform sampler2D sheet, lights; uniform vec4 view; uniform vec2 many; uniform float strength, lit;
void main() {
  vec3 c = texture(sheet, at, -.35).rgb;
  // up close there is a thin dark gap between the frames
  vec2 f = fract(place), rim = min(f, 1. - f) * view.z;
  float gap = smoothstep(16., 70., view.z), wide = 1. + view.z * .012;
  c *= 1. - gap * (1. - smoothstep(wide * .4, wide * 1.4, min(rim.x, rim.y)));
  if (lit > 0.) {
    float l = texelFetch(lights, clamp(ivec2(place), ivec2(0), ivec2(many) - 1), 0).r;
    c = mix(c, c * (.13 + 1.1 * l) + vec3(1., .82, .42) * l * l * .3, lit);
  }
  colour = vec4(c * strength, strength);
}`;

export class BigWall extends Flyer {
  constructor(canvas, info, base) {
    super(canvas, info.across, info.down);
    this.info = info;
    this.base = base;
    this.tiles = new Map();
    this.lit = 0;
    this.gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!this.gl) throw new Error("no graphics card for a wall this big");
    this.#prepare();
    canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", () => {
      this.tiles.clear();
      this.#prepare();
      if (this.farImage) this.#farther(this.farImage);
      if (this.lights) this.light(this.lights);
      this.onnews?.();
    });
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
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.at = Object.fromEntries(["box", "view", "room", "many", "strength", "lit"].map((n) => [n, gl.getUniformLocation(program, n)]));
    gl.uniform1i(gl.getUniformLocation(program, "sheet"), 0);
    gl.uniform1i(gl.getUniformLocation(program, "lights"), 1);
    gl.uniform2f(this.at.many, this.info.across, this.info.down);
    this.lamp = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.lamp);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.activeTexture(gl.TEXTURE0);
  }
  #hang(image) {
    const { gl } = this, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  #farther(image) {
    this.farImage = image;
    this.far = this.#hang(image);
  }
  async load() {
    const img = new Image();
    img.src = new URL("far.webp", this.base).href;
    await img.decode();
    this.#farther(img);
    this.onnews?.();
  }
  // numbers from 0 to 1, one per portrait: how bright it stays
  light(list) {
    const { gl } = this, bytes = list instanceof Uint8Array ? list : Uint8Array.from(list, (v) => v * 255);
    this.lights = bytes;
    gl.activeTexture(gl.TEXTURE1);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, this.info.across, this.info.down, 0, gl.RED, gl.UNSIGNED_BYTE, bytes);
    gl.activeTexture(gl.TEXTURE0);
  }

  // ---- the portraits up close
  file(x, y) {
    const { across, down, tile } = this.info, name = [x, y].map((v) => String(v).padStart(2, "0")).join("-");
    return { name, url: new URL(`tiles/${name}.webp`, this.base).href, box: [x * tile, y * tile, Math.min(tile, across - x * tile), Math.min(tile, down - y * tile)] };
  }
  #visible(rim = 0) {
    const { tile, across, down } = this.info, { x, y, s } = this.view, w = this.wide / s / 2 + rim, h = this.high / s / 2 + rim, out = [];
    for (let j = Math.max(0, Math.floor((y - h) / tile)); j <= Math.min(Math.ceil(down / tile) - 1, Math.floor((y + h) / tile)); j++)
      for (let i = Math.max(0, Math.floor((x - w) / tile)); i <= Math.min(Math.ceil(across / tile) - 1, Math.floor((x + w) / tile)); i++) out.push([i, j, Math.hypot((i + 0.5) * tile - x, (j + 0.5) * tile - y)]);
    return out.sort((a, b) => a[2] - b[2]);
  }
  #fetchNeeded(want) {
    let busy = 0;
    for (const t of this.tiles.values()) if (!t.sheet) busy++;
    for (const [i, j] of want) {
      const f = this.file(i, j);
      if (this.tiles.has(f.name) || busy >= 5) continue;
      busy++;
      const t = { ...f, since: 0, used: 0 };
      this.tiles.set(f.name, t);
      (async () => {
        try {
          const image = await createImageBitmap(await (await fetch(t.url)).blob());
          // one at a time, so that nothing jerks
          this.line = (this.line || Promise.resolve()).then(() => new Promise((go) => requestAnimationFrame(() => {
            if (this.tiles.get(f.name) === t) (t.sheet = this.#hang(image)), (t.since = performance.now());
            image.close();
            this.onnews?.();
            go();
          })));
        } catch {
          setTimeout(() => (this.tiles.delete(f.name), this.onnews?.()), 3000); // the line is down, try again
        }
      })();
    }
  }
  // which ones can go? Those that nobody has looked at for the longest time
  #tidy(most) {
    const there = [...this.tiles.values()].filter((t) => t.sheet).sort((a, b) => a.used - b.used);
    for (const t of there.slice(0, Math.max(0, there.length - most))) this.gl.deleteTexture(t.sheet), this.tiles.delete(t.name);
  }

  // Draws everything. Gives back true if something is still fading in.
  draw() {
    const { gl, canvas, info, view } = this, thick = this.thick;
    if (!this.far) return false;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.055, 0.078, 0.075, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(this.at.view, view.x, view.y, view.s * thick, 0);
    gl.uniform2f(this.at.room, canvas.width, canvas.height);
    gl.uniform1f(this.at.lit, this.lit);
    const put = (sheet, box, strength) => {
      gl.bindTexture(gl.TEXTURE_2D, sheet);
      gl.uniform4f(this.at.box, ...box);
      gl.uniform1f(this.at.strength, strength);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    put(this.far, [0, 0, info.across, info.down], 1);
    if (view.s * thick < 11) return false;
    const now = performance.now(), want = this.#visible();
    let fading = false;
    if (want.length > 30) return false;
    for (const [i, j] of want) {
      const t = this.tiles.get(this.file(i, j).name);
      if (!t?.sheet) continue;
      const u = Math.min(1, (now - t.since) / 180);
      t.used = now;
      put(t.sheet, t.box, u);
      if (u < 1) fading = true;
    }
    if (!this.hasty) this.#fetchNeeded(want), this.#tidy(34);
    return fading;
  }
  // which portrait is there?
  number(px, py) {
    const [x, y] = this.place(px, py).map(Math.floor), { across, down } = this.info;
    return x >= 0 && y >= 0 && x < across && y < down ? y * across + x : -1;
  }
}
