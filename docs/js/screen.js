// The screen of the TV set. It gets two layers of numbers: the picture so far and the dust that still lies on it.
// The picture is drawn smoothly, the dust as sharp little squares, one per number. Nothing is painted over or made nicer.

const CORNERS = `#version 300 es
in vec2 p; out vec2 at; void main() { at = p * .5 + .5; at.y = 1. - at.y; gl_Position = vec4(p, 0., 1.); }`;

const PAINT = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 at; out vec4 colour;
uniform sampler2D picture, dust, tint;
uniform float size, grey, tinted, middle;
// a smooth curve through 4 x 4 dots (Mitchell and Netravali, 1988): neither blocks nor hard edges
vec4 curve(float x) { float a = x * x, b = a * x; return vec4(1. - 3. * x + 3. * a - b, 0, 0, 0) / 18. + vec4(0, 16. - 36. * a + 21. * b, 1. + 9. * x + 27. * a - 21. * b, -6. * a + 7. * b) / 18. + vec4(-6. * x + 12. * a - 6. * b, 0, 0, 0) / 18.; }
vec3 smoothly(sampler2D s, vec2 at) {
  vec2 q = at * size - .5, f = fract(q); ivec2 i = ivec2(floor(q)), m = ivec2(int(size) - 1);
  vec4 cx = curve(f.x), cy = curve(f.y); vec3 sum = vec3(0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) sum += cx[x] * cy[y] * texelFetch(s, clamp(i + ivec2(x - 1, y - 1), ivec2(0), m), 0).rgb;
  return sum;
}
void main() {
  vec3 v = smoothly(picture, at) + texelFetch(dust, ivec2(at * size), 0).rgb;
  v = clamp(v * .5 + .5, 0., 1.);
  if (middle > .5) v = v; // a difference: grey means "no change"
  else if (grey > .5) v = mix(vec3(.129, .114, .173), vec3(.988, .965, .91), v.r); // ink on paper, for painters without colours
  if (tinted > .5) { vec4 t = texture(tint, at); v = mix(v, t.rgb, t.a); }
  colour = vec4(v, 1.);
}`;

// Draws the two layers with the graphics card, as large as you like.
class Press {
  constructor(canvas, size, channels) {
    this.canvas = canvas;
    this.size = size;
    this.channels = channels;
    this.gl = canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true });
    if (this.gl) this.prepare();
  }
  prepare() {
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
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    this.at = Object.fromEntries(["size", "grey", "middle", "tinted"].map((n) => [n, gl.getUniformLocation(program, n)]));
    this.sheets = ["picture", "dust", "tint"].map((name, i) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      const f = name === "tint" ? gl.LINEAR : gl.NEAREST;
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.uniform1i(gl.getUniformLocation(program, name), i);
      return t;
    });
    gl.uniform1f(this.at.size, this.size);
    gl.uniform1f(this.at.grey, this.channels === 1 ? 1 : 0);
  }
  print(pack, width, height, { middle, tint }) {
    const { gl } = this;
    pack.forEach((data, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this.sheets[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, this.size, this.size, 0, gl.RGBA, gl.FLOAT, data);
    });
    gl.uniform1f(this.at.middle, middle ? 1 : 0);
    gl.uniform1f(this.at.tinted, tint ? 1 : 0);
    gl.viewport(0, this.canvas.height - height, width, height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

// A browser only has a few places for pictures like that (often 16). So only the big screens get a place of their own ("own").
// All the others share one: there the picture is drawn, and then it is copied over.
let shared = null;

export class Screen {
  constructor(canvas, man, own = false) {
    this.canvas = canvas;
    this.size = man.size;
    this.channels = man.channels;
    this.pack = [new Float32Array(man.size * man.size * 4), new Float32Array(man.size * man.size * 4)];
    this.none = new Float32Array(man.dots);
    this.average = [128, 128, 128];
    if (own) {
      const press = new Press(canvas, man.size, man.channels);
      if (press.gl) {
        this.press = press;
        canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
        canvas.addEventListener("webglcontextrestored", () => (press.prepare(), this.again()));
        return;
      }
    }
    if (!shared) {
      shared = new Press(document.createElement("canvas"), man.size, man.channels);
      shared.canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
      shared.canvas.addEventListener("webglcontextrestored", () => shared.prepare());
    }
    this.flat = canvas.getContext("2d", { alpha: false });
  }

  // picture and dust: lists of numbers around -1 to 1, first all red ones, then all green ones, then all blue ones
  draw(picture, dust = this.none, { middle = false } = {}) {
    this.shown = [picture, dust, { middle }];
    const side = this.size * this.size, c = this.channels, sum = [0, 0, 0];
    [picture, dust].forEach((layer, l) => {
      const to = this.pack[l];
      for (let i = 0, o = 0; i < side; i++, o += 4) {
        to[o] = layer[i];
        to[o + 1] = c === 1 ? layer[i] : layer[i + side];
        to[o + 2] = c === 1 ? layer[i] : layer[i + 2 * side];
      }
    });
    const [a, b] = this.pack;
    for (let o = 0; o < a.length; o += 28) for (let k = 0; k < 3; k++) sum[k] += Math.max(-1, Math.min(1, a[o + k] + b[o + k]));
    this.average = sum.map((v) => Math.round((v / (a.length / 28) + 1) * 127.5));
    const { width, height } = this.canvas, how = { middle, tint: this.tint };
    if (this.press) this.press.print(this.pack, width, height, how);
    else if (shared.gl && !shared.gl.isContextLost()) {
      const c = shared.canvas;
      if (c.width < width || c.height < height) (c.width = Math.max(c.width, width)), (c.height = Math.max(c.height, height));
      shared.print(this.pack, width, height, how);
      this.flat.drawImage(c, 0, 0, width, height, 0, 0, width, height);
    } else this.#plain(middle);
  }
  // no graphics card at all
  #plain(middle) {
    const [a, b] = this.pack, small = (this.small ??= Object.assign(document.createElement("canvas"), { width: this.size, height: this.size })), c = small.getContext("2d");
    c.putImageData(toImage(this.size, (i, k) => a[i * 4 + k] + b[i * 4 + k], this.channels === 1 && !middle), 0, 0);
    this.flat.imageSmoothingQuality = "high";
    this.flat.drawImage(small, 0, 0, this.canvas.width, this.canvas.height);
  }
  again() {
    if (this.shown) this.draw(...this.shown);
  }
  // A coloured veil over the picture (for the brushes): a small canvas, or nothing.
  veil(canvas) {
    this.tint = canvas;
    if (!this.press || !canvas) return;
    const { gl, sheets } = this.press;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, sheets[2]);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  }
  // As many dots as the glass has on this screen, but not more than needed.
  fit(most = 1100) {
    const box = this.canvas.getBoundingClientRect(), n = Math.max(this.size, Math.min(most, Math.round(box.width * (window.devicePixelRatio || 1))));
    if (Math.abs(this.canvas.width - n) > 1) {
      this.canvas.width = this.canvas.height = n;
      this.again();
    }
  }
}

function toImage(size, value, grey) {
  const image = new ImageData(size, size), d = image.data;
  for (let i = 0; i < size * size; i++) {
    for (let k = 0; k < 3; k++) {
      const v = Math.max(0, Math.min(1, (value(i, k) + 1) / 2));
      d[i * 4 + k] = grey ? [33, 29, 44][k] + ([252, 246, 232][k] - [33, 29, 44][k]) * v : v * 255;
    }
    d[i * 4 + 3] = 255;
  }
  return image;
}

// Small pictures (tiles, walls, tables) don't need a graphics card. list: -1 to 1, or 0 to 255 as they come from the worker.
export function tile(canvas, list, man, { middle = false } = {}) {
  if (canvas.width !== man.size) canvas.width = canvas.height = man.size;
  const side = man.size * man.size, bytes = list instanceof Uint8Array, one = man.channels === 1;
  const value = bytes ? (i, k) => list[one ? i : i + k * side] / 127.5 - 1 : (i, k) => list[one ? i : i + k * side];
  canvas.getContext("2d").putImageData(toImage(man.size, value, one && !middle), 0, 0);
  return canvas;
}

// Any picture (photo, painting, video) -> his numbers: a square, small, from -1 to 1. box = which square of it.
export function numbers(source, man, box) {
  const c = document.createElement("canvas");
  c.width = c.height = man.size;
  const g = c.getContext("2d", { willReadFrequently: true });
  const w = source.videoWidth || source.naturalWidth || source.width, h = source.videoHeight || source.naturalHeight || source.height;
  const s = box?.s ?? Math.min(w, h), x = box?.x ?? (w - s) / 2, y = box?.y ?? (h - s) / 2;
  // shrink in halves: every dot becomes the average of everything that was there
  let from = source, fx = x, fy = y, fs = s;
  while (fs > man.size * 2) {
    const half = document.createElement("canvas"), n = Math.max(man.size, Math.round(fs / 2));
    half.width = half.height = n;
    const hg = half.getContext("2d");
    hg.imageSmoothingQuality = "high";
    hg.drawImage(from, fx, fy, fs, fs, 0, 0, n, n);
    (from = half), (fx = fy = 0), (fs = n);
  }
  g.imageSmoothingQuality = "high";
  g.fillStyle = "#777";
  g.fillRect(0, 0, man.size, man.size);
  g.drawImage(from, fx, fy, fs, fs, 0, 0, man.size, man.size);
  const d = g.getImageData(0, 0, man.size, man.size).data, side = man.size * man.size, out = new Float32Array(man.dots);
  for (let i = 0; i < side; i++) {
    if (man.channels === 1) out[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 127.5 - 1;
    else for (let k = 0; k < 3; k++) out[i + k * side] = d[i * 4 + k] / 127.5 - 1;
  }
  return out;
}
