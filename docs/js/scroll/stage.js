// The stage of "Just scroll": one picture, as large as the window. The graphics card draws it. Everything else only says
// what stands where, and nothing in here knows what time it is. That's why the whole film also runs backwards.

const CORNERS = `#version 300 es
in vec2 p; uniform vec4 box, lean; out vec2 at, whole; // lean: cosine and sine of the angle, and the window in dots
void main() {
  at = p; vec2 d = (p - .5) * box.zw * lean.zw;
  whole = box.xy + box.zw * .5 + vec2(lean.x * d.x - lean.y * d.y, lean.y * d.x + lean.x * d.y) / lean.zw;
  gl_Position = vec4(whole.x * 2. - 1., 1. - whole.y * 2., 0., 1.);
}`;

// a painting, or a part of one with soft edges
const SHEET = `#version 300 es
precision highp float; in vec2 at; out vec4 colour;
uniform sampler2D sheet; uniform float strength, soft; uniform vec3 tint;
void main() {
  vec2 rim = min(at, 1. - at);
  float s = soft > 0. ? smoothstep(0., soft, rim.x) * smoothstep(0., soft, rim.y) : 1.;
  colour = texture(sheet, at) * vec4(tint, 1.) * strength * s;
}`;

// The two touches of paint that are the pearl. "bare" is the same place without them (that part we painted), and what is
// different between the two pictures is the paint. So we can lift it off, or put it back touch by touch.
const DABS = `#version 300 es
precision highp float; in vec2 whole; out vec4 colour;
uniform sampler2D pearl, bare; uniform vec4 place, part; uniform vec4 one, two; uniform float grey;
float dice(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
float bristles(float x) { float i = floor(x), f = fract(x); return mix(dice(vec2(i, 3.)), dice(vec2(i + 1., 3.)), f * f * (3. - 2. * f)); }
// the difference, and how thickly the paint lies there (0 to 1)
vec4 paint(vec2 q, float blur, out vec3 under) {
  vec4 b = texture(bare, q, blur); vec3 d = texture(pearl, part.xy + q * part.zw, blur).rgb * b.a - b.rgb;
  vec2 inside = step(vec2(0), q) * step(q, vec2(1)); float in_ = inside.x * inside.y;
  under = b.rgb * in_; d *= in_;
  return vec4(d, smoothstep(.02, .3, dot(d, vec3(.34))));
}
float upper(vec2 q) { return smoothstep(.02, -.02, q.y - .53 + (q.x - .28) * .2); }
// t: how high it hovers, how far to the side, how much of it is painted, how well you can see it
vec2 back(vec2 q, vec2 middle, vec4 t, float way) {
  float s = 1. + .5 * t.x, w = way * t.x * .5; vec2 d = q - middle - vec2(t.y, -.3 * t.x); d.y *= place.w / place.z;
  d = mat2(cos(w), -sin(w), sin(w), cos(w)) * d / s; d.y /= place.w / place.z; return middle + d;
}
void main() {
  vec2 q = (whole - place.xy) / place.zw;
  vec2 inside = step(vec2(0), q) * step(q, vec2(1));
  vec4 skin = texture(bare, q) * inside.x * inside.y;
  vec2 q1 = back(q, vec2(.36, .40), one, -1.), q2 = back(q, vec2(.5, .62), two, 1.);
  vec3 u1, u2, no; vec4 d1 = paint(q1, 0., u1), d2 = paint(q2, 0., u2);
  float m1 = upper(q1) * one.w * smoothstep(0., .1, one.z * 1.3 - (q1.y - .2) / .34 - .16 * bristles(q1.x * 70.));
  float m2 = (1. - upper(q2)) * two.w * smoothstep(0., .1, two.z * 1.3 - (q2.x - .26) / .44 - .16 * bristles(q2.y * 60. + q2.x * 14.));
  // as long as a touch lies in its place, all of the difference belongs to it. In the air there is only the paint itself
  m1 *= mix(1., smoothstep(.0, .25, d1.a), min(1., one.x * 9.)); m2 *= mix(1., smoothstep(.0, .25, d2.a), min(1., two.x * 9.));
  // the shadow they throw as long as they hover
  vec2 s1 = back(q - vec2(.05, .11) * one.x, vec2(.36, .40), one, -1.), s2 = back(q - vec2(.05, .11) * two.x, vec2(.5, .62), two, 1.);
  float shade = one.w * smoothstep(0., .25, one.x) * upper(s1) * paint(s1, 4.5, no).a + two.w * smoothstep(0., .25, two.x) * (1. - upper(s2)) * paint(s2, 4.5, no).a;
  shade = clamp(shade * .7, 0., .62);
  vec4 there = vec4(skin.rgb * (1. - shade), skin.a + (1. - skin.a) * shade);
  there = there * (1. - d1.a * m1) + vec4(d1.rgb + u1 * d1.a, d1.a) * m1;
  there = there * (1. - d2.a * m2) + vec4(d2.rgb + u2 * d2.a, d2.a) * m2;
  vec3 dabs = d1.rgb * m1 + d2.rgb * m2;
  vec4 sum = vec4(vec3(.502) + dabs * .62, 1.);
  colour = mix(there, sum, grey);
}`;

// The wall of the museum with all the girls that people have sent in: 76 columns and 47 rows, minus an empty place of 9 by 10,
// that makes 3,482. The real ones belong to the people who sent them. So in the frames hang girls that our own painter has made (flipbook/girls.webp,
// 380 of them, 20 in a row). Only in the frame with the picture out of the machine there is dust, a formula, so it stays sharp however close we fly.
const WALL = `#version 300 es
precision highp float; in vec2 at; out vec4 colour;
uniform float open, dim, alone, strength, hung; uniform vec2 five[5]; uniform float grain; uniform sampler2D girls;
float dice(vec2 q) { q = fract(q * vec2(.1031, .1030)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
vec3 dust(vec2 q) { return clamp(vec3(.42) + .3 * sqrt(-2. * log(1. - vec3(dice(q), dice(q + 41.), dice(q + 83.)) * .9999)) * cos(6.283 * vec3(dice(q + 11.), dice(q + 23.), dice(q + 57.))), 0., 1.); }
void main() {
  vec2 q = at * vec2(76., 47.), cell = floor(q), f = fract(q) - .5; vec2 px = fwidth(q); float soft = max(px.x, .002);
  if (cell.x >= 33. && cell.x < 42. && cell.y >= 18. && cell.y < 28.) discard;
  float r = dice(cell + 3.), far = length((cell - vec2(37., 22.5)) / vec2(1., 1.)), here = smoothstep(open + 1.5, open - 1.5, far + r * 3.);
  bool mine = false; for (int i = 0; i < 5; i++) if (cell == five[i]) mine = true;
  if (cell == five[0]) r = .3;
  if (!mine) here *= 1. - alone;
  vec2 half_ = vec2(.355, .425) * (cell == five[0] ? 1. : .8 + .2 * dice(cell + 9.));
  float rim = .052, out_ = max(abs(f.x) - half_.x, abs(f.y) - half_.y), in_ = max(abs(f.x) - half_.x + rim, abs(f.y) - half_.y + rim);
  vec3 wood = r < .5 ? vec3(.60, .44, .20) : r < .75 ? vec3(.30, .19, .11) : r < .9 ? vec3(.16, .15, .15) : vec3(.80, .78, .72);
  float edge = abs(f.x) - half_.x > abs(f.y) - half_.y ? sign(f.x) * .5 : sign(f.y);
  float bow = sin(clamp(-out_ / rim, 0., 1.) * 3.1416);
  wood *= (.70 + .55 * bow) * (1. - .22 * edge);
  float deep = clamp(-out_ / rim, 0., 1.); wood *= 1. - .45 * smoothstep(.07, .0, abs(deep - .74)) * smoothstep(.004, .0012, px.x); wood += vec3(.16, .13, .07) * smoothstep(.10, .0, abs(deep - .40)) * smoothstep(.02, .004, px.x);
  vec2 inside = half_ - rim, uv = (f + inside) / (2. * inside), dots = vec2(64., 78.);
  // from far away many dots of dust are one dot of the screen, then we show fewer and larger ones
  float lod = max(1., exp2(ceil(log2(max(1., px.x / (2. * inside.x) * dots.x * .9)))));
  vec3 inner = dust(floor(uv * dots / lod) + cell * vec2(97., 131.) + lod);
  if (hung > 0. && cell != five[0]) { // which girl: no two alike near each other, every other one looks the other way
    float k = mod(cell.x * 7. + cell.y * 53., 380.), thick = log2(max(px.x / (2. * inside.x) * 104., px.y / (2. * inside.y) * 128.)) - .35, half_dot = .5 * exp2(max(thick, 0.));
    vec2 on = clamp(uv, 0., 1.); if (dice(cell + 21.) < .5) on.x = 1. - on.x; on = clamp(on, half_dot / vec2(104., 128.), 1. - half_dot / vec2(104., 128.));
    inner = textureLod(girls, (vec2(mod(k, 20.), floor(k / 20.)) + on) / vec2(20., 19.), max(thick, 0.)).rgb * 1.04;
  }
  float shade = smoothstep(0., .03, -in_); inner *= .55 + .45 * shade;
  vec3 c = mix(inner, wood, smoothstep(-soft, soft, in_ + soft * .5));
  float a = smoothstep(soft, -soft, out_) * here, drop = .5 * smoothstep(.09, -.02, max(abs(f.x) - half_.x, abs(f.y - .03) - half_.y)) * here;
  float bright = mine ? 1. + .12 * dim : 1. - .86 * dim;
  c *= bright; a *= 1.; drop *= mine ? 1. : 1. - .7 * dim;
  colour = (vec4(c, 1.) * a + vec4(0., 0., 0., drop) * (1. - a)) * strength;
}`;

// The TV set. A smooth curve through 4 x 4 dots (Mitchell and Netravali, 1988) draws his picture, the dust are sharp little
// squares, one per number: the same sum as in screen.js. Around it the wood, the black rim, the glass and its light.
const SET = `#version 300 es
precision highp float; precision highp sampler2D; precision highp sampler2DArray;
in vec2 at; out vec4 colour;
uniform sampler2DArray film; uniform sampler2D dust;
uniform float size, grain, some, bare, strength, fine; uniform vec4 weight; uniform vec2 pages; uniform vec3 light; uniform vec4 born;
vec4 curve(float x) { float a = x * x, b = a * x; return vec4(1. - 3. * x + 3. * a - b, 0, 0, 0) / 18. + vec4(0, 16. - 36. * a + 21. * b, 1. + 9. * x + 27. * a - 21. * b, -6. * a + 7. * b) / 18. + vec4(-6. * x + 12. * a - 6. * b, 0, 0, 0) / 18.; }
vec3 smoothly(float page, vec2 at) {
  vec2 q = at * size - .5, f = fract(q); ivec2 i = ivec2(floor(q)), m = ivec2(int(size) - 1);
  vec4 cx = curve(f.x), cy = curve(f.y); vec3 sum = vec3(0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) sum += cx[x] * cy[y] * texelFetch(film, ivec3(clamp(i + ivec2(x - 1, y - 1), ivec2(0), m), int(page)), 0).rgb;
  return sum * 2. - 1.;
}
float dice(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
float round_(vec2 p, float half_, float r) { vec2 q = abs(p) - half_ + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main() {
  vec2 p = (at - .5) * 1.7; float px = fwidth(p.x) * .75;
  float wood = round_(p, .5, .075), rim = round_(p, .464, .064), glass = round_(p, .439, .054);
  vec2 uv = p / .878 + .5;
  vec3 v = vec3(0);
  if (glass < px) {
    if (weight.x != 0.) v += weight.x * smoothly(pages.x, uv);
    if (weight.y != 0.) v += weight.y * smoothly(pages.y, uv);
    ivec2 dot_ = clamp(ivec2(uv * grain), ivec2(0), ivec2(int(grain) - 1));
    float all = px / .75 / .878 * grain; // so many dots of dust lie in one dot of the screen
    if (fine > 0. && all < 1. && weight.z != 0.) {
      // In a film the TV may grow very slowly. There a dot of the screen that two dots of dust share gets a bit of both, otherwise the edges would jump
      vec2 q = uv * grain, f = floor(q + .5), u = clamp((q - f) / all + .5, 0., 1.); ivec2 last = ivec2(int(grain) - 1), i = clamp(ivec2(f) - 1, ivec2(0), last), k = clamp(ivec2(f), ivec2(0), last);
      vec3 a = clamp((v + weight.z * texelFetch(dust, i, 0).rgb) * .5 + .5, 0., 1.), b = clamp((v + weight.z * texelFetch(dust, ivec2(k.x, i.y), 0).rgb) * .5 + .5, 0., 1.);
      vec3 c = clamp((v + weight.z * texelFetch(dust, ivec2(i.x, k.y), 0).rgb) * .5 + .5, 0., 1.), d = clamp((v + weight.z * texelFetch(dust, k, 0).rgb) * .5 + .5, 0., 1.);
      v = mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
    } else {
      if (weight.z != 0.) v += weight.z * texelFetch(dust, dot_, 0).rgb;
      v = clamp(v * .5 + .5, 0., 1.);
    }
    if (born.a < 1.) { float r = dice(vec2(dot_)) * .9; v = mix(born.rgb, v, smoothstep(r, r + .1, born.a)); }
    v *= 1. - .5 * exp(min(glass, 0.) / .016) * (1. - bare);
    vec2 s = (uv - vec2(.22, -.08)) / vec2(1.3, .78);
    v += (1. - v) * .11 * clamp(1. - length(s) / .46, 0., 1.) * (1. - bare);
  }
  float t = dot(p, vec2(.208, .978)) + .5;
  vec3 w = t < .42 ? mix(vec3(.659, .408, .235), vec3(.514, .286, .165), t / .42) : mix(vec3(.514, .286, .165), vec3(.357, .184, .102), (t - .42) / .58);
  w *= 1. + .05 * (dice(vec2(floor(p.y * 260. + sin(p.x * 5.) * 5.), 1.)) - .5);
  w = mix(w, vec3(1., .933, .839), .3 * (1. - smoothstep(0., .09, p.y + .5)));
  w *= 1. - .34 * smoothstep(.38, .5, p.y);
  vec3 black = mix(vec3(.114, .102, .094), vec3(.043, .039, .039), p.y + .5) * (1. - .55 * exp(min(rim, 0.) / .008));
  float a = clamp(.5 - wood / px, 0., 1.), b = clamp(.5 - rim / px, 0., 1.), c = clamp(.5 - glass / px, 0., 1.);
  if (some < 1.) { float r = dice(floor(uv * grain) + 7.) * .92; colour = vec4(v, 1.) * c * smoothstep(r, r + .08, some) * strength; return; }
  vec3 set = mix(mix(w, black, b), v, c);
  float far = max(wood, 0.), shade = .5 * smoothstep(.1, -.03, round_(p - vec2(0., .035), .5, .075));
  vec3 glow = light * .42 * exp(-far * far * 60.) * smoothstep(.85, .6, max(abs(p.x), abs(p.y)));
  colour = vec4(mix(glow, set, a), mix(shade, 1., a)) * strength;
}`;

// Brushes that a chapter will need later: tool("screws", a fragment shader) at the top of its file. They are all made at the very
// beginning, one per picture of the screen, while the first painting stands still. Making one can take 50 ms, and then the film would stumble
const next = () => new Promise((ok) => { const late = setTimeout(ok, 250); requestAnimationFrame(() => (clearTimeout(late), ok())); }); // the next picture of the screen
// the light of one small picture: its middle colour, -1 to 1
const middle = (all, at, side) => {
  const sum = [0, 0, 0];
  let n = 0;
  for (let q = side >> 5; q < side; q += Math.ceil(side / 21)) for (let p = side >> 5; p < side; p += Math.ceil(side / 21)) for (let k = (n++, 0); k < 3; k++) sum[k] += all[at + (q * side + p) * 4 + k];
  return sum.map((v) => v / n / 127.5 - 1);
};
const tools = [];
export const tool = (name, paint) => (tools.push([name, paint]), paint);

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.kept = new Map(); // everything we have given to the graphics card, in case it forgets
    this.coming = new Map(); // films on their way to it
    this.here = new Map();
    this.gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
    if (!this.gl) return;
    this.#prepare();
    canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
    canvas.addEventListener("webglcontextrestored", () => {
      this.#prepare();
      for (const again of this.kept.values()) again();
      this.onback?.();
    });
  }
  #prepare() {
    const { gl } = this;
    this.life = (this.life || 0) + 1;
    this.here.clear();
    const build = (paint, corners = CORNERS) => {
      const program = gl.createProgram();
      for (const [kind, text] of [[gl.VERTEX_SHADER, corners], [gl.FRAGMENT_SHADER, paint]]) {
        const s = gl.createShader(kind);
        gl.shaderSource(s, text);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(program, s);
      }
      gl.bindAttribLocation(program, 0, "p");
      gl.linkProgram(program);
      const where = {}, n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) || 0;
      for (let i = 0; i < n; i++) {
        const { name } = gl.getActiveUniform(program, i);
        where[name] = gl.getUniformLocation(program, name);
      }
      return { program, where };
    };
    this.build = build;
    this.sheets = build(SHEET);
    this.dabs_ = build(DABS);
    this.sets = build(SET);
    this.walls = build(WALL);
    gl.bindBuffer(gl.ARRAY_BUFFER, (this.corners = gl.createBuffer()));
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.#sheet("white", new ImageData(new Uint8ClampedArray([255, 255, 255, 255]), 1, 1));
    // a soft spot of light
    const light = new ImageData(64, 64);
    for (let i = 0; i < 4096; i++) light.data.set([255, 255, 255, 255 * Math.max(0, 1 - Math.hypot((i % 64) - 31.5, (i >> 6) - 31.5) / 31.5) ** 2], i * 4);
    this.#sheet("light", light);
    this.#dust("no dust", new Float32Array(3), 1);
    this.#film("nothing", new Uint8Array(4), 1, 1, 1, 1);
  }

  // ---- what lies ready: paintings, films (many small pictures one behind the other), handfuls of dust
  has(name) {
    return this.here.has(name);
  }
  sheet(name, image) {
    this.kept.set(name, () => this.#sheet(name, image));
    this.#sheet(name, image);
  }
  #sheet(name, image) {
    const { gl } = this, texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.here.set(name, { texture });
  }
  // a drawing that changes all the time: always the same place on the graphics card, nothing piles up
  live(name, canvas) {
    const { gl } = this, old = this.here.get(name), same = old?.live && old.wide === canvas.width && old.high === canvas.height;
    if (!same) {
      if (old) gl.deleteTexture(old.texture);
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, canvas.width, canvas.height);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      this.here.set(name, { texture, live: true, wide: canvas.width, high: canvas.height });
    }
    gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, this.here.get(name).texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  // A large painting goes to the graphics card in strips, one strip per picture of the screen and one painting after the other.
  // All at once would make the film stumble. Comes back when it is there
  slowly(name, image) {
    const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height, rows = Math.max(64, Math.floor(1.6e6 / w)), { gl } = this;
    if (!gl) return Promise.resolve();
    this.kept.set(name, () => this.#sheet(name, image));
    if (h <= rows || !window.createImageBitmap) return Promise.resolve(this.#sheet(name, image));
    const bring = async () => {
      const life = this.life, texture = gl.createTexture(), on = () => (gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, texture));
      on(), gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.floor(Math.log2(Math.max(w, h))), gl.RGBA8, w, h);
      for (let y = 0; y < h; y += rows) {
        const strip = await createImageBitmap(image, 0, y, w, Math.min(rows, h - y), { premultiplyAlpha: "premultiply" });
        await next();
        if (life !== this.life) return; // the card has forgotten everything in the meantime, and then it gets it all in one go
        on(), gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, gl.RGBA, gl.UNSIGNED_BYTE, strip), strip.close();
      }
      await next();
      if (life !== this.life) return;
      on(), gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      this.here.set(name, { texture });
    };
    return (this.turn = (this.turn ?? Promise.resolve()).then(bring).catch(() => this.#sheet(name, image)));
  }
  // The same for a film: one row of its small pictures after the other. Everything else as in film()
  filmSlowly(name, image, count, side = 128, across = 10) {
    const { gl } = this, w = image.naturalWidth || image.width, n = Math.min(across, count);
    if (!gl) return Promise.resolve();
    if (this.coming.has(name)) return this.coming.get(name); // two chapters may ask for the same one
    this.kept.set(name, () => this.film(name, image, count, side, across));
    const bring = async () => {
      const life = this.life, texture = gl.createTexture(), light = [], row = side * 4, on = () => (gl.activeTexture(gl.TEXTURE1), gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture));
      const g = Object.assign(document.createElement("canvas"), { width: w, height: side }).getContext("2d", { willReadFrequently: true });
      on(), gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, side, side, count);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
      for (let first = 0; first < count; first += n) {
        await next();
        if (life !== this.life) return;
        const many = Math.min(n, count - first), pages = new Uint8Array(side * row * many);
        g.clearRect(0, 0, w, side), g.drawImage(image, 0, (first / n) * side, w, side, 0, 0, w, side);
        const { data } = g.getImageData(0, 0, w, side);
        for (let i = 0; i < many; i++) {
          for (let q = 0; q < side; q++) pages.set(data.subarray((q * w + i * side) * 4, (q * w + i * side) * 4 + row), (i * side + q) * row);
          light.push(middle(pages, i * side * row, side));
        }
        on(), gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, first, side, side, many, gl.RGBA, gl.UNSIGNED_BYTE, pages);
      }
      this.here.set(name, { texture, light, count, side });
    };
    this.turn = (this.turn ?? Promise.resolve()).then(bring).catch(() => this.film(name, image, count, side, across)).then(() => void this.coming.delete(name));
    this.coming.set(name, this.turn);
    return this.turn;
  }
  // image: a sheet with small pictures, "across" of them in a row
  film(name, image, count, side = 128, across = 10) {
    const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height, c = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(image, 0, 0);
    const { data } = g.getImageData(0, 0, w, h);
    this.kept.set(name, () => this.#film(name, data, count, side, Math.min(across, count), w));
    this.#film(name, data, count, side, Math.min(across, count), w);
  }
  #film(name, data, count, side, across, wide) {
    const { gl } = this, texture = gl.createTexture(), light = [], all = new Uint8Array(side * side * 4 * count), row = side * 4;
    for (let i = 0; i < count; i++) {
      const x = (i % across) * side, y = Math.floor(i / across) * side, at = i * side * row;
      for (let q = 0; q < side; q++) all.set(data.subarray(((y + q) * wide + x) * 4, ((y + q) * wide + x) * 4 + row), at + q * row);
      light.push(middle(all, at, side));
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, side, side, count);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, side, side, count, gl.RGBA, gl.UNSIGNED_BYTE, all);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    this.here.set(name, { texture, light, count, side });
  }
  // numbers: first all the red ones, then the green ones, then the blue ones
  dust(name, numbers, side = 128) {
    this.kept.set(name, () => this.#dust(name, numbers, side));
    this.#dust(name, numbers, side);
  }
  #dust(name, numbers, side) {
    const { gl } = this, n = side * side, rgba = new Float32Array(n * 4), texture = gl.createTexture();
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) rgba[i * 4 + k] = numbers[i + k * n];
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, side, side, 0, gl.RGBA, gl.FLOAT, rgba);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.here.set(name, { texture, side });
  }

  // ---- drawing. All places in dots of the page (CSS), from the upper left corner
  fit(wide, high) {
    const thick = Math.min(window.devicePixelRatio || 1, 2, (this.most || 2800) / wide), { canvas } = this, w = Math.round(wide * thick), h = Math.round(high * thick);
    if (canvas.width !== w || canvas.height !== h) (canvas.width = w), (canvas.height = h);
    (this.wide = wide), (this.high = high), (this.thick = thick);
  }
  clear(r, g, b) {
    const { gl, canvas } = this;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(r / 255, g / 255, b / 255, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  #quad({ program, where }, x, y, w, h, lean = 0) {
    const { gl } = this;
    gl.useProgram(program);
    gl.uniform4f(where.lean, Math.cos(lean), Math.sin(lean), this.wide, this.high);
    gl.uniform4f(where.box, x / this.wide, y / this.high, w / this.wide, h / this.high);
    return where;
  }
  put(name, x, y, w, h, { strength = 1, soft = 0, tint = [1, 1, 1], lean = 0 } = {}) {
    const sheet = this.here.get(name), { gl } = this;
    if (!sheet || strength <= 0 || x > this.wide || y > this.high || x + w < 0 || y + h < 0) return;
    const where = this.#quad(this.sheets, x, y, w, h, lean);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sheet.texture);
    gl.uniform1i(where.sheet, 0);
    gl.uniform1f(where.strength, Math.min(1, strength));
    gl.uniform1f(where.soft, soft);
    gl.uniform3f(where.tint, ...tint);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  veil([r, g, b], strength) {
    this.put("white", 0, 0, this.wide, this.high, { strength, tint: [r / 255, g / 255, b / 255] });
  }
  // place: where the bare spot lies. part: where it lies in the picture with the paint (0 to 1)
  dabs({ x, y, w, h, part, one, two, grey = 0 }) {
    const pearl = this.here.get("pearl"), bare = this.here.get("bare"), { gl } = this;
    if (!pearl || !bare) return;
    const where = grey > 0 ? this.#quad(this.dabs_, 0, 0, this.wide, this.high) : this.#quad(this.dabs_, x - w * 0.9, y - h * 0.9, w * 2.8, h * 2.2);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, pearl.texture);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, bare.texture);
    gl.uniform1i(where.pearl, 0);
    gl.uniform1i(where.bare, 2);
    gl.uniform4f(where.place, x / this.wide, y / this.high, w / this.wide, h / this.high);
    gl.uniform4f(where.part, ...part);
    gl.uniform4f(where.one, ...one);
    gl.uniform4f(where.two, ...two);
    gl.uniform1f(where.grey, grey);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // A chapter may bring a brush of its own: brush("screws", a fragment shader). It gets "in vec2 at" (0 to 1 in its own rectangle) and
  // "in vec2 whole" (0 to 1 in the window), and gives back "out vec4 colour", already multiplied by its alpha.
  // Then stroke("screws", x, y, wide, high, {...}): numbers and lists go to the uniforms of the same name, a text is the name of a
  // sheet, a film or a handful of dust, and a Float32Array is a list of vec4.
  brush(name, paint) {
    if (!this.gl || this.kept.has("brush " + name)) return;
    const again = () => this.here.set("brush " + name, this.build(paint));
    this.kept.set("brush " + name, again);
    again();
  }
  async sharpen() {
    for (const [name, paint] of tools) {
      await new Promise((ok) => setTimeout(ok, 0));
      this.brush(name, paint);
    }
  }
  stroke(name, x, y, w, h, uniforms = {}, lean = 0) {
    const { gl } = this, brush = this.here.get("brush " + name);
    if (!brush || (!lean && (x > this.wide || y > this.high || x + w < 0 || y + h < 0))) return;
    const where = this.#quad(brush, x, y, w, h, lean);
    this.#fill(where, uniforms);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  #fill(where, uniforms) {
    const { gl } = this;
    let unit = 3; // the first three belong to the others
    for (const [k, v] of Object.entries(uniforms)) {
      const at = where[k] ?? where[k + "[0]"];
      if (at === undefined) continue;
      if (typeof v === "string") {
        const lies = this.here.get(v) || this.here.get("white");
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(lies.count ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, lies.texture);
        gl.uniform1i(at, unit++);
      } else if (typeof v === "number") gl.uniform1f(at, v);
      else if (v instanceof Float32Array) gl.uniform4fv(at, v);
      else gl[`uniform${v.length}f`](at, ...v);
    }
  }
  // Very many small things at once, all in one go: swarm("heap", vertex shader, fragment shader, numbers, how many belong to one thing).
  // The vertex shader gets "in vec2 p" (location 0, the corner, 0 to 1) and the numbers of its thing in vec4s (location 1, 2, ...).
  // Then scatter("heap", how many, {...}). "window" and "thick" come by themselves
  swarm(name, corners, paint, numbers, each) {
    if (!this.gl) return;
    const again = () => {
      const { gl } = this, it = this.build(paint, corners), room = gl.createVertexArray();
      gl.bindVertexArray(room);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.corners);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, numbers, gl.STATIC_DRAW);
      for (let k = 0; k < each / 4; k++) {
        gl.enableVertexAttribArray(k + 1);
        gl.vertexAttribPointer(k + 1, 4, gl.FLOAT, false, each * 4, k * 16);
        gl.vertexAttribDivisor(k + 1, 1);
      }
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.corners);
      this.here.set("swarm " + name, { ...it, room, all: numbers.length / each });
    };
    this.kept.set("swarm " + name, again);
    again();
  }
  scatter(name, count, uniforms = {}) {
    const { gl } = this, it = this.here.get("swarm " + name), n = Math.min(count, it?.all ?? 0);
    if (n <= 0) return;
    gl.useProgram(it.program);
    this.#fill(it.where, { window: [this.wide, this.high], thick: this.thick, ...uniforms });
    gl.bindVertexArray(it.room);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    gl.bindVertexArray(null);
  }
  // the 3,482 frames. open: how far from the middle they already hang. five: these stay bright when the others get dim
  wall({ x, y, w, h, open = 99, dim = 0, alone = 0, five, strength = 1 }) {
    const { gl } = this, where = this.#quad(this.walls, x, y, w, h);
    gl.uniform1f(where.open, open);
    gl.uniform1f(where.dim, dim);
    gl.uniform1f(where.alone, alone);
    gl.uniform1f(where.strength, strength);
    gl.uniform2fv(where["five[0]"], five.flat());
    gl.activeTexture(gl.TEXTURE0), gl.bindTexture(gl.TEXTURE_2D, this.here.get(this.here.has("girls") ? "girls" : "white").texture);
    gl.uniform1i(where.girls, 0), gl.uniform1f(where.hung, this.here.has("girls") ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // the light that a picture throws into the room (0 to 1 for red, green, blue)
  light({ film, a = 0, b = 0, wa = 0, wb = 0 }) {
    const f = this.here.get(film), last = f ? f.count - 1 : 0, of = (i, k) => f?.light[Math.max(0, Math.min(last, i))]?.[k] || 0;
    return [0, 1, 2].map((k) => Math.max(0, Math.min(1, (of(a, k) * wa + of(b, k) * wb) * 0.5 + 0.5)));
  }
  // A TV set, "wide" dots wide, with its middle at x, y. On it: page a of a film times wa, plus page b times wb, plus the dust times wd.
  // some: only this many of the dots are drawn (and no wood). That's how one picture turns into the next, dot by dot.
  // glow: how much of its light it throws into the room. Two sets in the same place would glow twice, so the one that is just coming out starts with 0
  set({ x, y, wide, film = "nothing", a = 0, b = 0, wa = 0, wb = 0, dust = "no dust", wd = 0, some = 1, born = null, bare = 0, light = null, strength = 1, glow = 1 }) {
    const { gl } = this, f = this.here.get(film) || this.here.get("nothing"), d = this.here.get(dust), quad = wide * 1.7;
    if (!this.here.has(film)) wa = wb = 0;
    const where = this.#quad(this.sets, x - quad / 2, y - quad / 2, quad, quad), last = f.count - 1;
    (a = Math.max(0, Math.min(last, a))), (b = Math.max(0, Math.min(last, b)));
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, f.texture);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, (d || this.here.get("no dust")).texture);
    gl.uniform1i(where.film, 1);
    gl.uniform1i(where.dust, 2);
    gl.uniform1f(where.size, f.side);
    gl.uniform1f(where.grain, d?.side > 1 ? d.side : f.side > 1 ? f.side : 128); // a clean picture changes dot by dot, too
    gl.uniform1f(where.bare, bare);
    gl.uniform1f(where.some, some);
    gl.uniform1f(where.strength, strength);
    gl.uniform1f(where.fine, this.fine || 0); // 1 only in a film
    gl.uniform4f(where.weight, wa, wb, d ? wd : 0, 0);
    gl.uniform2f(where.pages, a, b);
gl.uniform3f(where.light, ...(light || this.light({ film, a, b, wa, wb })).map((v) => v * glow));
    gl.uniform4f(where.born, ...(born ? [born[0] / 255, born[1] / 255, born[2] / 255, born[3]] : [0, 0, 0, 1]));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
