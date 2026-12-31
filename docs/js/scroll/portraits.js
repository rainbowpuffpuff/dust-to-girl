// The wall of his school with all 95,222 portraits: four sheets that lie inside each other, and one camera in front of them.
// Scene 5 and scene 12 stand in front of the same wall. In the one we have our nose on the paint, in the other we step back.

import { make } from "../ui.js";
import { clamp } from "./time.js";
import { tool } from "./stage.js";

let plan = null;

// The wall opens portrait by portrait over whatever stands there already
const OPEN = tool("portraits", `#version 300 es
precision highp float; in vec2 whole; out vec4 colour;
uniform sampler2D a, b, c, d; uniform vec4 places[4], sharp; uniform vec4 view; uniform vec4 grid; uniform float some;
float dice(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
void lay(inout vec4 v, sampler2D s, vec4 place, float much, vec2 q) {
  vec2 u = (q - place.xy) / place.zw; vec4 t = texture(s, u); vec2 in_ = step(vec2(0), u) * step(u, vec2(1)); float k = much * in_.x * in_.y;
  v = t * k + v * (1. - t.a * k);
}
void main() {
  vec2 q = whole * view.xy / grid.x - view.zw; float r = dice(floor(q)) * .92; vec4 v = vec4(0);
  lay(v, a, places[0], sharp.x, q); lay(v, b, places[1], sharp.y, q); lay(v, c, places[2], sharp.z, q); lay(v, d, places[3], sharp.w, q);
  colour = v * smoothstep(r, r + .08, some);
}`);

// the nail that she has left behind
export function theNail(stage) {
  if (stage.has("nail")) return;
  const c = make("canvas", { width: 64, height: 64 }), g = c.getContext("2d");
  const shadow = g.createRadialGradient(35, 42, 1, 35, 42, 17), head = g.createRadialGradient(28, 25, 1, 31, 29, 12);
  shadow.addColorStop(0, "rgb(0 0 0 / .75)"), shadow.addColorStop(1, "rgb(0 0 0 / 0)"), head.addColorStop(0, "#fff6dc"), head.addColorStop(0.35, "#cdb98c"), head.addColorStop(1, "#59482c");
  (g.fillStyle = shadow), g.fillRect(0, 0, 64, 64), (g.fillStyle = head), g.beginPath(), g.arc(31, 29, 9.5, 0, 7), g.fill();
  stage.sheet("nail", c);
}

export const portraits = {
  get gap() { return plan?.gap; },
  get size() { return plan && [plan.across, plan.down]; },
  async load({ sheet, stage }, levels) {
    theNail(stage), stage.brush("portraits", OPEN);
    plan ??= await (await fetch("flipbook/wall.json")).json();
    await Promise.all(levels.map((i) => sheet("wall " + i, "flipbook/" + plan.sheets[i].file)));
  },
  // cell: how wide one portrait is on the screen. x, y: where the middle of the empty nail stands
  // some: only this many of the portraits hang there already (0 to 1). For that all the sheets have to be loaded
  draw(stage, cell, x, y, { strength = 1, nail = 1, some = 1 } = {}) {
    if (!plan) return;
    const { gap, sheets } = plan, sharp = sheets.map((_, i) => {
      const before = i ? sheets[i - 1].size[0] / sheets[i - 1].across : 0;
      return !before || !stage.has("wall " + (i - 1)) ? 1 : clamp((cell * stage.thick) / before - 0.6);
    });
    if (some < 1) {
      stage.stroke("portraits", 0, 0, stage.wide, stage.high, { a: "wall 0", b: "wall 1", c: "wall 2", d: "wall 3", some, sharp, places: new Float32Array(sheets.flatMap((s) => [s.left, s.top, s.across, s.down])), grid: [cell, 0, 0, 0], view: [stage.wide, stage.high, x / cell - gap[0] - 0.5, y / cell - gap[1] - 0.5] });
      strength *= clamp(some * 5 - 4);
    } else sheets.forEach((s, i) => stage.put("wall " + i, x + (s.left - gap[0] - 0.5) * cell, y + (s.top - gap[1] - 0.5) * cell, s.across * cell, s.down * cell, { strength: strength * sharp[i] }));
    // the empty place: a bit of wall, and the nail
    if (cell > 24) {
      const h = cell / 2, n = Math.max(6, cell * 0.17);
      stage.put("white", x - h, y - h, cell, cell, { strength: 0.05 * strength, soft: 0.03 });
      stage.put("nail", x - n / 2, y - h * 0.62 - n / 2, n, n, { strength: strength * nail * clamp(cell / 40 - 0.6) });
    }
  },
};
