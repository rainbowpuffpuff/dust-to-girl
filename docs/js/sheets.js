// Large pictures that you can move and zoom without a jerk. The graphics card keeps them, we only say where they go.

const CORNERS = `#version 300 es
in vec2 p; uniform vec4 box; out vec2 at;
void main() { at = p; vec2 q = box.xy + p * box.zw; gl_Position = vec4(q.x * 2. - 1., 1. - q.y * 2., 0., 1.); }`;
const PAINT = `#version 300 es
precision highp float; in vec2 at; out vec4 colour;
uniform sampler2D sheet; uniform float strength, soft;
void main() {
  vec2 rim = min(at, 1. - at);
  float s = soft > 0. ? smoothstep(0., soft, rim.x) * smoothstep(0., soft, rim.y) : 1.;
  colour = texture(sheet, at) * strength * s;
}`;

export class Sheets {
  constructor(canvas) {
    this.canvas = canvas;
    this.all = {};
    const gl = (this.gl = canvas.getContext("webgl2", { alpha: false, antialias: false }));
    if (gl) this.#prepare();
    else this.flat = canvas.getContext("2d");
    canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", () => {
      this.#prepare();
      for (const [name, { image }] of Object.entries(this.all)) this.add(name, image);
      this.onback?.();
    });
  }
  #prepare() {
    const { gl } = this, program = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, CORNERS], [gl.FRAGMENT_SHADER, PAINT]]) {
      const s = gl.createShader(kind);
      gl.shaderSource(s, text);
      gl.compileShader(s);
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
    this.where = Object.fromEntries(["box", "strength", "soft"].map((n) => [n, gl.getUniformLocation(program, n)]));
  }
  add(name, image) {
    const { gl } = this, sheet = { image };
    this.all[name] = sheet;
    if (!gl) return;
    sheet.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, sheet.texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  // rgb from 0 to 255
  clear(r, g, b) {
    const { gl, flat, canvas } = this;
    if (gl) return gl.viewport(0, 0, canvas.width, canvas.height), gl.clearColor(r / 255, g / 255, b / 255, 1), gl.clear(gl.COLOR_BUFFER_BIT);
    flat.fillStyle = `rgb(${r} ${g} ${b})`;
    flat.fillRect(0, 0, canvas.width, canvas.height);
  }
  // x, y, w, h: 0 to 1 is the whole canvas. soft: how much of the rim fades out
  put(name, x, y, w, h, strength = 1, soft = 0) {
    const sheet = this.all[name], { gl, flat, canvas } = this;
    if (!sheet || strength <= 0) return;
    if (gl) {
      gl.bindTexture(gl.TEXTURE_2D, sheet.texture);
      gl.uniform4f(this.where.box, x, y, w, h);
      gl.uniform1f(this.where.strength, Math.min(1, strength));
      gl.uniform1f(this.where.soft, soft);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else {
      flat.globalAlpha = Math.min(1, strength);
      flat.drawImage(sheet.image, x * canvas.width, y * canvas.height, w * canvas.width, h * canvas.height);
      flat.globalAlpha = 1;
    }
  }
}
