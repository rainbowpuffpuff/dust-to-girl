// Things the stage doesn't have by itself: a line that somebody draws by hand, the dark with a few lights in it, and a wall
// in the light of a lamp, with an empty place and a nail. All of them are formulas and no pictures, so they stay sharp.

const FLAT = `#version 300 es
in vec2 p; out vec2 at; void main() { at = p; gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.); }`;
const NOISE = `float dice(vec2 q) { q = fract(q * vec2(.1031, .1030)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
float cloud(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1, 1)), f.x), f.y); }`;

// ---- the line. across: -1 to 1 from one edge to the other. along: 0 to 1. grain: how many bits of chalk lie along it
const LINE_CORNERS = `#version 300 es
in vec2 p, way; uniform vec2 window; out vec2 q; void main() { q = way; gl_Position = vec4(p.x / window.x * 2. - 1., 1. - p.y / window.y * 2., 0., 1.); }`;
const LINE = `#version 300 es
precision highp float; in vec2 q; out vec4 colour; uniform vec4 ink; uniform float from, to, rough, grain, soft, taper; ${NOISE}
void main() {
  if (q.x < from || q.x > to) discard;
  float n = cloud(vec2(q.x * grain, q.y * 1.4 + 5.)), m = cloud(vec2(q.x * grain * 2.9, q.y * 3.6 + 11.)), e = 1. - abs(q.y);
  float a = smoothstep(0., soft, e + (n - .62) * 1.1 * rough) * mix(1., smoothstep(.2, .66, m * .62 + n * .38 + .22 * e), rough);
  a *= smoothstep(from, from + taper, q.x) * smoothstep(to, to - taper * .3, q.x);
  colour = vec4(ink.rgb, 1.) * ink.a * a;
}`;

// ---- the dark, and the places in it that still have light
const DARK = `#version 300 es
precision highp float; in vec2 at; out vec4 colour; uniform vec2 window; uniform vec3 tint; uniform float strength; uniform vec4 spot[3]; uniform float on[3]; ${NOISE}
void main() {
  vec2 p = at * window; float l = 0.;
  for (int i = 0; i < 3; i++) if (on[i] > 0.) { float d = length((p - spot[i].xy) / spot[i].zw); l = 1. - (1. - l) * (1. - on[i] * smoothstep(1., .28, d)); }
  float a = clamp(strength * (1. - l) + (dice(gl_FragCoord.xy) - .5) / 200. * step(.001, strength) * step(strength, .999), 0., 1.);
  colour = vec4(tint * a, a);
}`;

// ---- the wall. lamp: where the light comes from, and how far it reaches. place: where a picture used to hang
const ROOM = `#version 300 es
precision highp float; in vec2 at; out vec4 colour;
uniform vec2 window, moved; uniform vec3 lamp, nail; uniform vec4 place; uniform float light, bare, hung, thick, scale; ${NOISE}
float plaster(vec2 p) { vec2 k = vec2(p.x * .94 + p.y * .34, p.y * .94 - p.x * .34), m = vec2(p.x * .82 - p.y * .57, p.y * .82 + p.x * .57); return .60 * cloud(p * .0046) + .25 * cloud(p * vec2(.010, .013) + 7.) + .045 * cloud(k * vec2(.012, .085) + 19.) + .035 * cloud(m * vec2(.011, .07) + 31.) + .07 * cloud(p * .41 + 3.); }
void main() {
  vec2 p = at * window, w = (p - moved) / scale;
  float h = plaster(w); vec2 slope = vec2(plaster(w + vec2(1.4, 0)) - h, plaster(w + vec2(0, 1.4)) - h);
  vec2 d = p - lamp.xy; float far = length(d) / lamp.z, l = light * (.78 * exp(-far * far * 3.4) + .22 * exp(-far * 1.5));
  vec2 away = normalize(d + 1e-3);
  // the wall itself is dark and a little green, the lamp is warm. Where its light falls flat along the wall, you see how it was plastered
  float relief = 1. - 2.6 * dot(slope, away) * light;
  vec3 own = mix(vec3(13., 19., 18.), vec3(15., 15., 13.), light) / 255.;
  vec3 c = own * (1. + light * (.5 * (h - .5))) + vec3(.90, .62, .315) * l * .30 * (.70 + .60 * h) * relief;
  // the empty place: the wall has kept its colour there, and around it lies the dust of the years
  vec2 inside = abs(p - place.xy) - place.zw * .5; float edge = max(inside.x, inside.y), px = 1. / thick;
  float in_ = smoothstep(1.6 * px + .6, -1.6 * px - .6, edge);
  c += bare * in_ * (vec3(.045) * (1. - light) + c * vec3(.30, .34, .42) * light);
  c *= 1. - bare * light * .30 * exp(-max(edge, 0.) / (5. * scale)) * (1. - in_);
  c += bare * light * vec3(1., .8, .52) * .05 * smoothstep(2.2, 0., abs(edge)) * l;
  // the nail, and the shadow it throws on the wall
  if (hung > 0.) {
    float r = nail.z; vec2 q = (p - nail.xy) / r, to = mix(vec2(.42, 1.25), away * 2.1, light);
    float u = clamp(dot(q, to) / dot(to, to), 0., 1.), stem = length(q - to * u) - .30, head = length(q - to) - .92;
    float shade = max(.75 * smoothstep(.55 + .5 * u, -.35, stem) * smoothstep(-.1, .5, u), smoothstep(.95, -.75, head));
    c *= 1. - .72 * shade * hung;
    float ball = length(q);
    if (ball < 1. + 2. / (r * thick)) {
      float z = sqrt(max(0., 1. - min(1., ball * ball) * .92)); vec3 n = normalize(vec3(q * .95, z)), L = normalize(vec3(mix(vec2(-.35, -.75), -away * .85, light), .75));
      float lit = max(0., dot(n, L)), spec = pow(max(0., dot(n, normalize(L + vec3(0, 0, 1)))), 46.), rim = smoothstep(.72, 1., ball);
      vec3 brass = mix(vec3(.20, .145, .07), vec3(.93, .74, .40), lit) * (.62 + .55 * max(light, .45)) + vec3(1., .93, .76) * spec * .95;
      brass *= 1. - .45 * rim * (1. - lit); brass += .05 * (cloud(q * 9. + 3.) - .5);
      c = mix(c, brass, hung * smoothstep(1. + 1. / (r * thick), 1. - 1. / (r * thick), ball));
    }
  }
  colour = vec4(c + (dice(gl_FragCoord.xy + 17.) - .5) * 1.5 / 255., 1.);
}`;

const kits = new WeakMap();
export function ink(stage) {
  let kit = kits.get(stage);
  // if the graphics card has forgotten everything, the stage has built its programs again, and so do we
  if (kit?.belongs !== stage.sheets) kits.set(stage, (kit = new Ink(stage)));
  return kit;
}

class Ink {
  constructor(stage) {
    const { gl } = (this.stage = stage);
    this.belongs = stage.sheets;
    const build = (corners, paint, names = ["p"]) => {
      const program = gl.createProgram();
      for (const [kind, text] of [[gl.VERTEX_SHADER, corners], [gl.FRAGMENT_SHADER, paint]]) {
        const s = gl.createShader(kind);
        gl.shaderSource(s, text), gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(program, s);
      }
      names.forEach((n, i) => gl.bindAttribLocation(program, i, n));
      gl.linkProgram(program);
      const where = {}, n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) || 0;
      for (let i = 0; i < n; i++) { const { name } = gl.getActiveUniform(program, i); where[name] = gl.getUniformLocation(program, name); }
      return { program, where };
    };
    (this.lines = build(LINE_CORNERS, LINE, ["p", "way"])), (this.darks = build(FLAT, DARK)), (this.rooms = build(FLAT, ROOM));
    const was = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
    (this.strip = gl.createVertexArray()), (this.heap = gl.createBuffer());
    gl.bindVertexArray(this.strip), gl.bindBuffer(gl.ARRAY_BUFFER, this.heap);
    for (const i of [0, 1]) gl.enableVertexAttribArray(i), gl.vertexAttribPointer(i, 2, gl.FLOAT, false, 16, i * 8);
    gl.bindVertexArray(null), gl.bindBuffer(gl.ARRAY_BUFFER, was);
  }
  // points: [[x, y, how thick (1)], ...] in dots of the page. from, to: which part of it has been drawn (0 to 1, measured along the line)
  line(points, { wide = 3, colour = [250, 228, 172], strength = 1, from = 0, to = 1, rough = 0.6, soft = 0.45, taper = 0.012, grain = 900 } = {}) {
    if (strength <= 0 || to <= from || points.length < 2) return;
    const { gl, stage } = { gl: this.stage.gl, stage: this.stage }, n = points.length, far = [0];
    for (let i = 1; i < n; i++) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    const data = new Float32Array(n * 8), half = Math.max(wide, 1.2 / stage.thick) / 2, all = far[n - 1] || 1;
    for (let i = 0; i < n; i++) {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = half * (points[i][2] ?? 1), x = (-(b[1] - a[1]) / d) * h, y = ((b[0] - a[0]) / d) * h;
      data.set([points[i][0] - x, points[i][1] - y, far[i] / all, -1, points[i][0] + x, points[i][1] + y, far[i] / all, 1], i * 8);
    }
    const { program, where } = this.lines, was = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
    gl.useProgram(program), gl.bindVertexArray(this.strip), gl.bindBuffer(gl.ARRAY_BUFFER, this.heap), gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.uniform2f(where.window, stage.wide, stage.high);
    gl.uniform4f(where.ink, colour[0] / 255, colour[1] / 255, colour[2] / 255, Math.min(1, strength));
    for (const [k, v] of Object.entries({ from, to, rough, grain, soft, taper: Math.max(taper, 1e-5) })) gl.uniform1f(where[k], v);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, n * 2);
    gl.bindVertexArray(null), gl.bindBuffer(gl.ARRAY_BUFFER, was);
  }
  // lights: [[x, y, half as wide, half as high, how bright], ...], at most three
  dark(strength, lights = [], tint = [13, 19, 18]) {
    if (strength <= 0) return;
    const { gl, wide, high } = this.stage, { program, where } = this.darks;
    gl.useProgram(program);
    gl.uniform2f(where.window, wide, high), gl.uniform3f(where.tint, ...tint.map((v) => v / 255)), gl.uniform1f(where.strength, Math.min(1, strength));
    gl.uniform4fv(where["spot[0]"], [0, 1, 2].flatMap((i) => lights[i]?.slice(0, 4) ?? [0, 0, 1, 1]));
    gl.uniform1fv(where["on[0]"], [0, 1, 2].map((i) => lights[i]?.[4] ?? 0));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // the whole wall, from edge to edge. It covers everything that was there before
  room({ lamp = [0, 0, 1000], light = 0, place = [0, 0, 1, 1], bare = 0, nail = [0, 0, 5], hung = 0, moved = [0, 0], scale = 1 } = {}) {
    const { gl, wide, high, thick } = this.stage, { program, where } = this.rooms;
    gl.useProgram(program);
    gl.uniform2f(where.window, wide, high), gl.uniform2f(where.moved, ...moved), gl.uniform3f(where.lamp, ...lamp), gl.uniform3f(where.nail, ...nail), gl.uniform4f(where.place, ...place);
    for (const [k, v] of Object.entries({ light, bare, hung, thick, scale })) gl.uniform1f(where[k], v);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
