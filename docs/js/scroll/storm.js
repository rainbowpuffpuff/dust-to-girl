// A storm comes out of the dust, in the empty place on our wall. It is a real forecast: storm Dennis on 16 February 2020, by GenCast (Google
// DeepMind), made one day before. That AI starts with dust, too. The dust here is the handful of the bet, and the wind in the picture is the wind of the
// forecast (src_weather/draw.py). In a film it only comes when the voice speaks about the weather: scroll.html?film&says=nail.weather
import { tool } from "./stage.js";
import { calm } from "../ui.js";

const PAGES = 8;
const STORM = tool("storm", `#version 300 es
precision highp float; precision highp sampler2DArray; in vec2 at; out vec4 colour;
uniform sampler2DArray film; uniform sampler2D dust; uniform float flow, clean, here, bright; uniform vec2 part;
vec4 curve(float x) { float a = x * x, b = a * x; return vec4(1. - 3. * x + 3. * a - b, 0, 0, 0) / 18. + vec4(0, 16. - 36. * a + 21. * b, 1. + 9. * x + 27. * a - 21. * b, -6. * a + 7. * b) / 18. + vec4(-6. * x + 12. * a - 6. * b, 0, 0, 0) / 18.; }
vec3 page(float n, vec2 uv) {
  vec2 q = uv * 384. - .5, f = fract(q); ivec2 i = ivec2(floor(q)); vec4 cx = curve(f.x), cy = curve(f.y); vec3 sum = vec3(0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) sum += cx[x] * cy[y] * texelFetch(film, ivec3(clamp(i + ivec2(x - 1, y - 1), ivec2(0), ivec2(383)), int(mod(n, ${PAGES}.))), 0).rgb;
  return sum;
}
float dice(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 uv = vec2(.5 + (at.x - .5) * part.x, .5 + (at.y - .5) * part.y), rim = smoothstep(vec2(0), vec2(.012), at) * smoothstep(vec2(0), vec2(.012), 1. - at), dot = floor(uv * 128.);
  float k = floor(flow), r = dice(dot) * .86; vec3 wind = mix(page(k, uv), page(k + 1., uv), flow - k) * 2. - 1.;
  vec3 c = clamp((wind * sin(clean * 1.5708) + texelFetch(dust, ivec2(dot), 0).rgb * cos(clean * 1.5708)) * .5 + .5, 0., 1.);
  colour = vec4(c * bright, 1.) * smoothstep(r, r + .14, here) * rim.x * rim.y;
}`);

export const storm = {
  async load({ stage, image }) {
    stage.brush("storm", STORM);
    await stage.filmSlowly("storm", await image("corinth/storm.webp"), PAGES, 384, 4);
  },
  // here: how many of its dots are there. clean: 0 = only dust, 1 = only the storm. The wind blows with the clock
  draw(stage, [x, y, w, h], { here, clean, now }) {
    stage.stroke("storm", x - w / 2, y - h / 2, w, h, { film: "storm", dust: "bet dust", flow: calm() ? 0 : (now * 0.0065) % PAGES, clean, here, bright: 0.94, part: w < h ? [w / h, 1] : [1, h / w] });
  },
};
