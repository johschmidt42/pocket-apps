import { Group, PlaneGeometry } from "three";
import { CRANE_FLY, IVY_BEE } from "../content/ivy-guests.ts";
import { kickWarning, shedLegClear } from "../sim/craneflies.ts";
import type { CraneFly, GameState, IvyBee, ShedLeg } from "../sim/state.ts";
import { between } from "./between.ts";
import { createInstances, MARK_VERTEX } from "./mark-instances.ts";
import { LAYER } from "./stage.ts";

/**
 * What the ivy bees and the crane flies have besides their figures, in two draw calls: under the enemies their shades,
 * the dark, humming middle of a ball of bees and the legs that the crane flies threw off, and over a ball its soft shade.
 */
export type IvyGuestsView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

/** The most marks: a shade for each enemy, two for each ball, and the legs. */
const MOST = 160;
const BALLS = 8;
/** Over the figures of a wave with all their depths, under the shots (`LAYER.shots`). */
const OVER_BEES = 140;

/** `look.x`: the kind of the mark. */
const SHADE = 0;
const BALL = 1;
const LEG = 2;
const DUSK = 3;

/** The picture of a ball is this many times as wide as the ball: the air around it hums. */
const BALL_ROOM = 1.5;
/** The room around a leg on the floor, for its glow. */
const LEG_ROOM = 34;

/**
 * `look`: its kind, and three values. SHADE: its strength (the last one). BALL: how full its coat is, how hard it bounced a
 * moment ago. LEG: its bend, how near its kick is, how clear it is. DUSK: its strength (the last one).
 */
const FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  vec3 paint(vec3 color) { return pow(color, vec3(2.2)); }
  const vec3 PINK = vec3(1.0, 0.36, 0.58);
  float toLine(vec2 p, vec2 a, vec2 b) {
    vec2 way = b - a;
    return length(p - a - way * clamp(dot(p - a, way) / dot(way, way), 0.0, 1.0));
  }
  void main() {
    vec2 at = (vUv - 0.5) * 2.0;
    float kind = vLook.x;
    if (kind < 0.5) {
      gl_FragColor = vec4(0.02, 0.012, 0.008, vLook.w * smoothstep(1.0, 0.15, length(at)));
      return;
    }
    if (kind < 1.5) {
      vec2 p = at * ${BALL_ROOM.toFixed(2)};
      float far = length(p);
      float angle = atan(p.y, p.x);
      // The dark middle: all that shows between the bees. Its edge is furry.
      float fur = sin(angle * 31.0 + time * 9.0) * 0.014 + sin(angle * 17.0 - time * 13.0) * 0.018;
      float inside = smoothstep(0.97, 0.86, far + fur);
      float light = clamp(0.5 - 0.34 * p.x + 0.42 * p.y, 0.0, 1.0);
      vec3 middle = mix(vec3(0.1, 0.055, 0.04), vec3(0.36, 0.22, 0.13), light * light);
      // The hum: broken rings of air tremble around the ball.
      float beat = sin(time * 34.0);
      float ring = smoothstep(0.022, 0.0, abs(far - 1.1 - 0.012 * beat))
        + 0.6 * smoothstep(0.018, 0.0, abs(far - 1.24 + 0.012 * beat));
      float broken = smoothstep(0.1, 0.6, sin(angle * 5.0 + time * 1.7) * sin(angle * 3.0 - time * 1.1));
      float hum = ring * broken * (0.2 + 0.2 * vLook.y + 0.4 * vLook.z);
      vec3 air = vec3(0.86, 0.78, 0.62);
      float alpha = max(inside * 0.94, hum);
      gl_FragColor = vec4(paint(mix(air, middle, inside)), alpha);
      return;
    }
    if (kind > 2.5) {
      // The far side of a ball, over its bees: soft shade at the bottom right.
      float dusk = smoothstep(-0.35, 1.0, 0.72 * at.x - 0.72 * at.y);
      gl_FragColor = vec4(0.03, 0.012, 0.012, 0.62 * vLook.w * dusk * smoothstep(1.0, 0.8, length(at)));
      return;
    }
    // A leg: the hip at the left, the foot at the right, its knee to one side. All lengths in field units.
    vec2 p = (vUv - 0.5) * vSize;
    float half_ = ${CRANE_FLY.shed.half.toFixed(1)};
    vec2 hip = vec2(-half_, 0.0);
    vec2 knee = vec2(0.0, 15.0 * vLook.y);
    vec2 foot = vec2(half_, 0.0);
    float thigh = toLine(p, hip, knee);
    float shin = toLine(p, knee, foot);
    float away = min(thigh, shin);
    float part = p.x / half_;
    float thick = mix(2.9, 1.9, smoothstep(-1.0, 1.0, part));
    float line = smoothstep(thick + 0.9, thick - 0.7, away);
    float joints = smoothstep(5.0, 3.6, length(p - knee)) + smoothstep(4.4, 3.0, length(p - foot))
      + smoothstep(5.2, 3.6, length(p - hip));
    float heat = vLook.z;
    float pulse = 0.5 + 0.5 * sin(time * 9.0);
    // It hurts: a pink glow lies around it, brighter before it kicks.
    float near = smoothstep(17.0, 0.0, away);
    float glow = near * near * (0.5 + 0.12 * pulse + 0.4 * heat);
    glow = max(glow, smoothstep(22.0, 2.0, length(p - foot)) * heat * 0.85);
    vec3 straw = vec3(0.84, 0.72, 0.54) * (0.92 + 0.2 * clamp((p.y - 15.0 * vLook.y * (1.0 - abs(part))) / thick, -1.0, 1.0));
    vec3 body = mix(straw, vec3(0.36, 0.26, 0.2), clamp(joints, 0.0, 1.0) * 0.85);
    body = mix(body, PINK, heat * 0.7);
    float solid = max(line, clamp(joints, 0.0, 1.0));
    gl_FragColor = vec4(paint(mix(PINK, body, solid)), max(solid, glow) * vLook.w);
  }
`;

export function createIvyGuestsView(): IvyGuestsView {
  const object = new Group();
  object.name = "ivy-guests";
  object.position.z = LAYER.mark - 2;
  const plane = new PlaneGeometry(1, 1);
  const time = { value: 0 };
  const marks = createInstances(plane, MOST, MARK_VERTEX, FRAGMENT, time);
  object.add(marks.mesh);
  // The shade of a ball lies over its bees.
  const dusks = createInstances(plane, BALLS, MARK_VERTEX, FRAGMENT, time);
  dusks.mesh.position.z = OVER_BEES - object.position.z;
  object.add(dusks.mesh);

  const addShade = (x: number, y: number, wide: number, high: number, strength: number) => {
    marks.add([x, y, wide, high], 0, [SHADE, 0, 0, strength]);
  };

  const addBee = (bee: IvyBee, alpha: number) => {
    if (bee.state === "waiting" || bee.state === "clinging") return;
    const { x, y } = between(bee, alpha);
    if (!bee.core) {
      addShade(x + 13, y - 18, 58, 52, 0.42);
      return;
    }
    const wide = bee.size * 2;
    addShade(x + bee.size * 0.24, y - bee.size * 0.32, wide * 1.42, wide * 1.36, 0.72);
    const full = Math.min(bee.coat / IVY_BEE.ball.most, 1);
    const picture = wide * BALL_ROOM;
    if (bee.coat > 0) marks.add([x, y, picture, picture], 0, [BALL, full, 0, 1]);
    if (bee.coat > 2)
      dusks.add([x, y, wide * 1.24, wide * 1.24], 0, [DUSK, 0, 0, Math.min(full * 2, 1)]);
  };

  const addFly = (fly: CraneFly, alpha: number) => {
    if (fly.state === "waiting") return;
    const { x, y } = between(fly, alpha);
    addShade(x + 20, y - 28, 84, 78, 0.38);
  };

  const addLeg = (leg: ShedLeg, alpha: number) => {
    const { x, y } = between(leg, alpha);
    const angle = leg.prevAngle + (leg.angle - leg.prevAngle) * alpha;
    const heat = kickWarning(leg);
    // It trembles before it kicks.
    const shake = heat * Math.sin(leg.ticks * 1.7) * 0.07;
    const { half } = CRANE_FLY.shed;
    marks.add([x, y, 2 * half + LEG_ROOM, 30 + LEG_ROOM], angle + shake, [
      LEG,
      leg.bend,
      heat,
      shedLegClear(leg),
    ]);
  };

  return {
    object,
    update(state, alpha, seconds) {
      time.value += seconds;
      marks.clear();
      dusks.clear();
      for (const leg of state.shedLegs) addLeg(leg, alpha);
      for (const enemy of state.enemies) {
        if (enemy.kind === "ivybee") addBee(enemy, alpha);
        else if (enemy.kind === "cranefly") addFly(enemy, alpha);
      }
      marks.done();
      dusks.done();
      marks.mesh.visible = marks.mesh.geometry.instanceCount > 0;
      dusks.mesh.visible = dusks.mesh.geometry.instanceCount > 0;
    },
    dispose() {
      marks.dispose();
      dusks.dispose();
      plane.dispose();
    },
  };
}
