import { Group, PlaneGeometry } from "three";
import { FROGHOPPER } from "../content/pests.ts";
import { clamp, ease } from "../models/pose.ts";
import { FIELD, TICKS_PER_SECOND } from "../sim/field.ts";
import { foamRadius, heightOfHopper, pounceGoal } from "../sim/froghoppers.ts";
import { COLUMN_TICKS, columnsOf, isInSoil } from "../sim/fungusgnats.ts";
import type { Froghopper, GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { createInstances, MARK_VERTEX } from "./mark-instances.ts";
import { LAYER } from "./stage.ts";

/**
 * What the pests of the greenhouse have besides their figures, all in one draw call on the floor: the soft shade of each
 * one, the loose soil where a column of fungus gnats comes up, the pink mark of a pounce of a froghopper, and the balls of
 * foam that the froghoppers leave.
 */
export type PestsView = {
  /** On the floor, under the enemies. */
  object: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

/** The most marks: a shade for each pest, and the soil, the pounces and the foam. */
const MOST = 260;

/** `look.x`: the kind of the mark. */
const SHADE = 0;
const SOIL = 1;
const POUNCE = 2;
const FOAM = 3;

/**
 * `look`: its kind; a number from 0 to 1 that is different for each mark; its age from 0 to 1 (the soil and the foam);
 * its strength. The light comes from the top left. The picture goes through the color space of the screen: `paint()` gives
 * the color of the screen.
 */
const FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec3 paint(vec3 color) { return pow(color, vec3(2.2)); }
  void main() {
    vec2 at = (vUv - 0.5) * 2.0;
    float kind = vLook.x;
    float seed = vLook.y;
    float age = vLook.z;
    float strength = vLook.w;
    if (kind < 0.5) {
      float edge = length(at);
      gl_FragColor = vec4(0.05, 0.04, 0.05, 0.5 * strength * smoothstep(1.0, 0.2, edge));
      return;
    }
    if (kind < 1.5) {
      // Loose soil: a dark, crumbly patch with small lighter crumbs on it.
      float angle = atan(at.y, at.x);
      float rim = 0.78 + 0.1 * sin(angle * 5.0 + seed * 6.3) + 0.06 * sin(angle * 11.0 + seed * 2.1);
      float edge = length(at);
      float patch_ = smoothstep(rim, rim - 0.3, edge);
      vec2 cell = floor(at * 7.0 + seed * 13.0);
      vec2 inCell = fract(at * 7.0 + seed * 13.0) - 0.5;
      float crumb = step(0.62, hash(cell)) * smoothstep(0.32, 0.12, length(inCell));
      float jump = 0.5 + 0.5 * sin(time * 26.0 + hash(cell) * 6.3);
      vec3 dark = vec3(0.25, 0.17, 0.11);
      vec3 light = vec3(0.47, 0.35, 0.24);
      vec3 color = mix(dark, light, crumb * (0.5 + 0.5 * jump) * smoothstep(0.0, 0.5, -inCell.y + inCell.x + 0.4));
      gl_FragColor = vec4(paint(color), strength * patch_ * 0.85);
      return;
    }
    if (kind < 2.5) {
      // The goal of a pounce: a soft pink ring that closes as the leap comes.
      float edge = length(at);
      float radius = mix(0.95, 0.7, age);
      float ring = smoothstep(0.16, 0.0, abs(edge - radius));
      float inside = smoothstep(radius, 0.0, edge) * 0.25;
      gl_FragColor = vec4(paint(vec3(1.0, 0.42, 0.62)), strength * (ring * 0.8 + inside));
      return;
    }
    // A ball of foam: a heap of bubbles. Each bubble has its light at the top left and its shade at the bottom right,
    // and so has the whole heap. The bubble that is nearest (in its own size) covers the others.
    vec2 heap = at * 1.15;
    float near = 10.0;
    vec2 inBubble = vec2(0.0);
    for (int i = 0; i < 8; i++) {
      float fi = float(i);
      float angle = fi * 2.39996 + seed * 6.2832 + 0.15 * sin(time * 1.3 + fi);
      float far = i == 0 ? 0.0 : 0.5 + 0.12 * sin(fi * 3.7 + seed * 9.0);
      float radius = i == 0 ? 0.5 : 0.36 + 0.08 * sin(fi * 5.1 + seed * 4.0);
      vec2 local = (heap - vec2(cos(angle), sin(angle)) * far) / radius;
      float reach = length(local);
      if (reach < near) {
        near = reach;
        inBubble = local;
      }
    }
    vec2 light_ = vec2(-0.6, 0.6);
    float lit = clamp(0.5 + 0.35 * dot(inBubble, light_) + 0.25 * dot(heap, light_) - 0.2 * near * near, 0.0, 1.0);
    vec3 shade = vec3(0.6, 0.6, 0.56);
    vec3 bright = vec3(0.86, 0.85, 0.8);
    vec3 color = mix(shade, bright, lit);
    // The thin dark seam between two bubbles, and a soft glint on each one.
    color *= 1.0 - 0.18 * smoothstep(0.72, 1.0, near);
    float glint = smoothstep(0.28, 0.05, length(inBubble - vec2(-0.36, 0.36)));
    color = mix(color, vec3(0.94, 0.93, 0.89), glint * 0.6);
    float body = smoothstep(1.0, 0.8, near);
    gl_FragColor = vec4(paint(color), strength * body * (0.88 - 0.2 * age));
  }
`;

/** The shade lies this far to the bottom right of a pest that flies high. */
const HIGH_SHADE = { x: 16, y: -24 };
/** The patch of soil of a column: its size and its height on the bottom edge. */
const SOIL_SIZE = { wide: 150, high: 84 };
const SOIL_Y = -FIELD.height / 2 + 16;
/** A patch of soil fades out in this part of its time. */
const SOIL_FADE = 0.25;

const hash = (value: number) => {
  const wild = Math.sin(value * 91.7 + 3.1) * 43758.5453;
  return wild - Math.floor(wild);
};

export function createPestsView(): PestsView {
  const object = new Group();
  object.name = "pests";
  object.position.z = LAYER.mark - 4;
  const plane = new PlaneGeometry(1, 1);
  const time = { value: 0 };
  const marks = createInstances(plane, MOST, MARK_VERTEX, FRAGMENT, time);
  object.add(marks.mesh);

  /** In its leap, the shade of a froghopper stays on the floor: it gets smaller and lies farther away. A pounce shows its goal. */
  const addHopper = (hopper: Froghopper, x: number, y: number) => {
    const high = heightOfHopper(hopper);
    const size = 62 * (1 - 0.3 * high);
    marks.add([x + 6 + 26 * high, y - 9 - 38 * high, size, size * 0.9], 0, [
      SHADE,
      0,
      0,
      0.75 - 0.3 * high,
    ]);
    const goal = pounceGoal(hopper);
    if (goal === null) return;
    const coming =
      hopper.state === "crouching"
        ? ease(hopper.stateTicks / (FROGHOPPER.crouchSeconds * TICKS_PER_SECOND))
        : 1;
    const ring = (FROGHOPPER.radius + 30) * 2;
    marks.add([goal.x, goal.y, ring, ring], 0, [POUNCE, 0, coming, 0.4 + 0.5 * coming]);
  };

  return {
    object,
    update(state, alpha, seconds) {
      time.value += seconds;
      marks.clear();
      // The soil first: the shades and the foam lie over it.
      for (const column of columnsOf(state)) {
        const part = column.ticks / COLUMN_TICKS;
        const strength = clamp(part * 8, 0, 1) * clamp((1 - part) / SOIL_FADE, 0, 1);
        marks.add([column.x, SOIL_Y, SOIL_SIZE.wide, SOIL_SIZE.high], 0, [
          SOIL,
          hash(column.id),
          part,
          strength,
        ]);
      }
      for (const enemy of state.enemies) {
        if (enemy.state === "waiting") continue;
        const { x, y } = between(enemy, alpha);
        if (enemy.kind === "fungusgnat" && !isInSoil(enemy))
          marks.add([x + HIGH_SHADE.x, y + HIGH_SHADE.y, 26, 22], 0, [SHADE, 0, 0, 0.55]);
        if (enemy.kind === "whitefly")
          marks.add([x + HIGH_SHADE.x, y + HIGH_SHADE.y, 20, 18], 0, [SHADE, 0, 0, 0.3]);
        if (enemy.kind === "froghopper") addHopper(enemy, x, y);
      }
      for (const foam of state.attacks.froghopper.foams) {
        const radius = foamRadius(foam.ticks) * 1.12;
        const age = foam.ticks / (FROGHOPPER.foam.seconds * TICKS_PER_SECOND);
        const strength = clamp(foam.ticks / 12, 0, 1);
        marks.add([foam.x, foam.y, radius * 2, radius * 2], hash(foam.id) * 6.3, [
          FOAM,
          hash(foam.id),
          age,
          strength,
        ]);
      }
      marks.done();
      object.visible = marks.mesh.geometry.instanceCount > 0;
    },
    dispose() {
      marks.dispose();
      plane.dispose();
    },
  };
}
