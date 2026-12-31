// The first ten seconds of the film: she fills the picture, an old TV comes along and would like to look, and a cloth falls over her just in time.
// Then the wall of everything he was allowed to see, then the question on a slip. And then the cloth comes off, for us only.
// Only in a film: rec/says.mjs brings the seconds of the words along (fly.hid@...). The page itself begins with the painting.

import { make } from "../ui.js";
import { ease, mix, part, smooth, zoom } from "./time.js";
import { portraits } from "./portraits.js";
import { tool } from "./stage.js";

tool("cloth", `#version 300 es
precision highp float; in vec2 at; out vec4 colour;
uniform float fall, swing, strength; uniform vec2 size; // fall: how far down the hem is (0 to 1). swing: how much it still moves. size: in dots, for soft edges
float fold(vec2 p) { return sin(p.x * 41. + 1.5 * sin(p.y * 2.6 + p.x * 6.) + swing * 2.6 * p.y) * .55 + .45 * sin(p.x * 19. + 1.7 + p.y * 1.4 - swing * 3. * p.y * p.y) + .18 * sin(p.x * 97. + p.y * 5.); }
void main() {
  vec2 p = at; float soft = 1.6 / size.x, wave = .010 * sin(p.y * 7. + swing * 5.) + .05 * swing * p.y;
  float f = fold(p), hem = fall * (.972 + .012 * f + .03 * swing * sin(p.x * 8.)), side = min(p.x - .035 - wave, .965 + wave - p.x);
  float in_ = smoothstep(-soft, soft, side) * smoothstep(-soft, soft, hem - p.y) * step(.0001, fall);
  float d = fold(p + vec2(.004, 0.)) - f, deep = .5 + .5 * f, top = smoothstep(.0, .05, p.y);
  vec3 red = mix(vec3(.17, .018, .030), vec3(.56, .070, .090), clamp(deep * .85 + d * 1.3, 0., 1.)); red += vec3(.30, .13, .12) * pow(clamp(deep + d * 1.6, 0., 1.), 7.) * .55;
  red *= (.72 + .28 * top) * (1.06 - .34 * p.y); red *= 1. - .5 * smoothstep(.02, .0, hem - p.y); // the hem is sewn, a dark line
  float under = .55 * smoothstep(.0, -.045, side) * 0.; colour = vec4(red, 1.) * in_ * strength + vec4(0., 0., 0., under);
}`);

const TV = { dust: "bet dust", wd: 1 };
export const intro = {
  at: null,
  // "fly.hid@0_1.4_2.3_5_7.2_8.6_10.9": he hears "from my AI", "He learned", "So what", "a girl", "But first", and then the old beginning
  hear(says) { this.at = [...(says ?? [])].map((x) => x.split("@")).find(([name]) => name === "fly.hid")?.[1].split("_").map(Number) ?? null; },
  on(t) { return !!this.at && t < this.at[6] - 1e-6; },
  async load(world) {
    if (!this.at) return;
    await portraits.load(world, [0, 1, 2, 3]), await document.fonts.load("600 60px Recursive");
    const c = make("canvas", { width: 900, height: 150 }), g = c.getContext("2d");
    g.fillStyle = "#f2d95c", g.fillRect(0, 0, 900, 150), (g.fillStyle = "rgb(255 255 255 / .16)"), g.fillRect(0, 0, 900, 26);
    (g.fillStyle = "#1d1a10"), (g.font = '600 74px Recursive, "Trebuchet MS", sans-serif'), (g.textAlign = "center"), (g.textBaseline = "middle"), g.fillText("a girl with a pearl", 450, 80);
    world.stage.sheet("first wish", c);
  },
  // place: where the whole painting hangs when the old beginning takes over [x, y, wide, high]
  draw(world, t, place) {
    const { stage, wide, high } = world, [, ai, he, so, girl, but, end] = this.at, ratio = place[2] / place[3];
    const back = ease(t, ai - 0.35, ai + 0.45), wall = ease(t, he - 0.1, he + 0.9) * (1 - ease(t, so - 0.25, so + 0.25)), ask = ease(t, so - 0.35, so + 0.35), home = ease(t, but - 0.3, but + 0.4);
    // ---- everything he was allowed to see
    if (wall > 0 && portraits.size) {
      portraits.draw(stage, zoom(high / 4.2, high / 30, smooth(part(t, he - 0.1, so + 0.2))), wide * 0.5, high * 0.5, { strength: 1, nail: 0, some: t < so - 0.3 ? ease(t, he - 0.1, he + 0.8) : 1 });
      stage.veil([13, 19, 18], 1 - (1 - ease(t, so - 0.25, so + 0.25)));
    }
    // ---- him
    const come = ease(t, ai - 0.45, ai + 0.3), shy = t > ai + 0.45 ? Math.exp(-5 * (t - ai - 0.45)) * Math.sin(22 * (t - ai - 0.45)) : 0;
    const w = mix(mix(0.27, 0.3, part(t, ai, so)), 0.4, ask) * wide * (1 - 0.35 * home);
    const x = mix(mix(-0.2, 0.3, come) + 0.012 * shy, 0.5, ask) * wide - home * wide * 0.75, y = high * (0.5 - 0.03 * ask);
    // ---- her
    const face = { h: high * (2.6 + 0.16 * part(t, 0, ai)), x: wide * 0.5 + 0.08 * high * 2.6 * ratio, y: high * 0.77 }, small = { h: high * 0.72, x: wide * 0.735, y: high * 0.5 }, goal = { h: place[3], x: place[0] + place[2] / 2, y: place[1] + place[3] / 2 };
    let h = zoom(face.h, small.h, back), cx = mix(face.x, small.x, back) + ask * wide * 0.6, cy = mix(face.y, small.y, back);
    if (home > 0) (h = goal.h), (cx = goal.x + (1 - home) * wide * 0.75), (cy = goal.y);
    const pw = h * ratio, drop = part(t, ai + 0.12, ai + 0.5) ** 1.8, off = ease(t, but + 0.75, but + 1.35), fall = drop * (1 - off), swing = t > ai + 0.5 ? Math.exp(-2.6 * (t - ai - 0.5)) * Math.sin(7 * (t - ai - 0.5)) : 0;
    if (cx - pw < wide) {
      if (wall > 0) stage.put("white", cx - pw * 0.57, cy - h * 0.55, pw * 1.14, h * 1.1, { tint: [0.02, 0.03, 0.03], strength: 0.6 * wall, soft: 0.06 });
      stage.put("whole", cx - pw / 2, cy - h / 2, pw, h);
      if (fall > 0) stage.stroke("cloth", cx - pw * 0.58, cy - h * 0.535, pw * 1.16, h * 1.1, { fall, swing: swing + 0.6 * off * (1 - off), strength: 1, size: [pw * 1.16 * stage.thick, h * 1.1 * stage.thick] });
    }
    if (come > 0 && home < 1) {
      world.tv([[1, TV]], { x, y, wide: w });
      const on = ease(t, girl - 0.25, girl + 0.12), sw = w * 0.78;
      if (on > 0) stage.put("first wish", x - sw / 2, y + w * 0.47 - (sw / 6) / 2 + (1 - on) * high * 0.4, sw, sw / 6, { lean: -0.035 + 0.12 * (1 - on) });
    }
    world.shade = [0, 0], (world.number = [0, 0]);
    return true;
  },
};
