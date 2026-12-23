import { Group, PlaneGeometry } from "three";
import { CLICK_BEETLE, LOCUST } from "../content/hoppers.ts";
import { clamp, ease } from "../models/pose.ts";
import { heightOfClickBeetle, isOnBack } from "../sim/clickbeetles.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { courseLength, onCourse } from "../sim/locust-river.ts";
import { heightOfLocust } from "../sim/locusts.ts";
import type { ClickBeetle, Locust, LocustFlock } from "../sim/state-hoppers.ts";
import type { GameState } from "../sim/state.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import { between } from "./between.ts";
import { createInstances, MARK_VERTEX } from "./mark-instances.ts";
import { LAYER } from "./stage.ts";

/**
 * What the locusts and the click beetles have besides their figures, all in one draw call on the floor: the shade of each
 * one, the shade of a flock that runs along its course before the river comes, the lane of a dive, and the ring of a click
 * with its gap.
 */
export type HoppersView = {
  /** On the floor, under the enemies. */
  object: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

/** The most marks: a shade for each enemy, and the parts of the shades of two flocks along their courses. */
const MOST = 460;

/** `look.x`: the kind of the mark. */
const SHADE = 0;
const BAND = 1;
const WINGED = 2;
const LANE = 3;
const RING = 4;

/**
 * `look`: its kind; a number of its own; its age from 0 to 1; its strength. The picture goes through the color space of the
 * screen: `paint()` gives the color of the screen.
 */
const FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  vec3 paint(vec3 color) { return pow(color, vec3(2.2)); }
  void main() {
    vec2 at = (vUv - 0.5) * 2.0;
    float kind = vLook.x;
    float own = vLook.y;
    float age = vLook.z;
    float strength = vLook.w;
    if (kind < 1.5) {
      // A soft round shade. A band is a row of them, so close that they are one.
      float edge = length(at);
      if (kind < 0.5) {
        gl_FragColor = vec4(0.05, 0.035, 0.03, strength * smoothstep(1.0, 0.25, edge));
        return;
      }
      // The band has dust in the color of straw in its middle: thus it also shows on a dark floor.
      float dust = 0.75 + 0.25 * sin(own * 0.7 - time * 6.0);
      vec3 straw = paint(vec3(0.86, 0.68, 0.36));
      gl_FragColor = vec4(mix(vec3(0.05, 0.035, 0.03), straw, 0.75 * smoothstep(0.75, 0.0, edge) * dust), strength * smoothstep(1.0, 0.0, edge));
      return;
    }
    if (kind < 2.5) {
      // The shade of a locust in flight, its head to the right: a slim body and four wings that beat.
      float beat = 0.86 + 0.14 * sin(time * 40.0 + own * 6.3);
      float body = smoothstep(1.0, 0.45, length(at / vec2(0.8, 0.15)));
      vec2 wing = vec2(at.x - 0.05 + abs(at.y) * 0.28, abs(at.y) / beat - 0.45);
      float wings = smoothstep(1.0, 0.45, length(wing / vec2(0.26, 0.5)));
      // Before the river comes, it is a pale ghost (its age is 1): a dark floor would hide a dark shade.
      vec3 color = mix(vec3(0.05, 0.035, 0.03), paint(vec3(0.95, 0.8, 0.5)), age);
      gl_FragColor = vec4(color, strength * max(body, wings * 0.85));
      return;
    }
    vec3 pink = vec3(0.98, 0.4, 0.6);
    if (kind < 3.5) {
      // The lane of a dive, from the beetle (left) to the place where it crashes: soft arrows run along it.
      float along = vUv.x * vSize.x;
      float side = 1.0 - smoothstep(0.1, 1.0, abs(at.y));
      float run = fract((along - abs(at.y) * -18.0 - time * 300.0) / 90.0);
      float arrow = smoothstep(0.0, 0.4, run) * smoothstep(1.0, 0.5, run);
      float ends = smoothstep(0.0, 46.0, along) * smoothstep(0.0, 26.0, vSize.x - along);
      // The lane grows out of the beetle.
      float out_ = smoothstep(age + 0.02, age - 0.12, vUv.x * 0.9);
      gl_FragColor = vec4(paint(pink), strength * side * ends * out_ * (0.24 + 0.4 * arrow));
      return;
    }
    // The ring of a click: a pink ring that closes in as the bow gets tighter, open at the right (the gap).
    float edge = length(at);
    float angle = abs(atan(at.y, at.x));
    float radius = mix(0.92, 0.66, age);
    float open = smoothstep(own * 0.5 - 0.06, own * 0.5 + 0.1, angle);
    float beads = 0.62 + 0.38 * smoothstep(-0.2, 0.4, cos(angle * 20.0));
    float line = smoothstep(0.1, 0.0, abs(edge - radius)) * beads;
    float glow = smoothstep(radius, 0.2, edge) * 0.2;
    gl_FragColor = vec4(paint(pink), strength * open * (line * 0.85 + glow));
  }
`;

/** The shade of an enemy in the air lies this far to its bottom right, at its full height. */
const FAR = { x: 24, y: -34 };
/** The shade of a flock along its course: a band of soft spots this far apart, and some locusts in its front. */
const BAND_STEP = 26;
const BAND_SIZE = LOCUST.river.width * 2.7;
const WINGED_STEP = 40;
const WINGED_COUNT = 24;
const WINGED_LANES = [0.1, -0.7, 0.62, -0.28];
/** The shade runs along the whole course in this part of the time of the warning: then the player has a moment to go. */
const RUN = 0.78;
/** The lane of a dive is this wide. */
const LANE_WIDTH = CLICK_BEETLE.radius * 2 + 22;
/** The size of the ring of a click. */
const RING_SIZE = 220;

export function createHoppersView(): HoppersView {
  const object = new Group();
  object.name = "hoppers";
  object.position.z = LAYER.mark - 3;
  const plane = new PlaneGeometry(1, 1);
  const time = { value: 0 };
  const marks = createInstances(plane, MOST, MARK_VERTEX, FRAGMENT, time);
  object.add(marks.mesh);

  /** The shade of a flock runs along its course. When the river comes, the rest of the shade before its head fades. */
  const addWarning = (flock: LocustFlock) => {
    if (flock.phase === "resting" || flock.size === 0) return;
    const length = courseLength(flock.course);
    const warning = LOCUST.pass.warnSeconds * TICKS_PER_SECOND;
    const part = flock.phase === "warning" ? flock.ticks / warning : 1;
    const front = Math.min(part / RUN, 1.35) * length;
    const flowing = flock.phase === "flowing" ? flock.ticks / TICKS_PER_SECOND : 0;
    // The course stays a little visible until the river flows over it.
    const rest = clamp(1 - flowing / 1.6, 0, 1);
    const appear = ease(part / 0.12);
    for (let way = 0; way < Math.min(front, length); way += BAND_STEP) {
      if (flock.phase === "flowing" && way < flock.way) continue;
      const { x, y } = onCourse(flock.course, way);
      const behind = clamp((front - way) / 260, 0, 1);
      marks.add([x, y, BAND_SIZE, BAND_SIZE], 0, [
        BAND,
        way / BAND_STEP,
        0,
        0.17 * appear * behind * rest,
      ]);
    }
    if (flock.phase !== "warning") return;
    const flying = Math.min(WINGED_COUNT, flock.size);
    for (let index = 0; index < flying; index++) {
      const way = front - index * WINGED_STEP;
      if (way < 0 || way > length) continue;
      const lane = WINGED_LANES[index % WINGED_LANES.length] ?? 0;
      const { x, y, aimX, aimY } = onCourse(flock.course, way);
      const aside = lane * LOCUST.river.width;
      const strength = 0.55 * appear * (1 - index / (flying + 6));
      marks.add([x - aimY * aside, y + aimX * aside, 46, 46], Math.atan2(aimY, aimX), [
        WINGED,
        index * 0.37,
        1,
        strength,
      ]);
    }
  };

  const addLocust = (locust: Locust, x: number, y: number) => {
    const high = heightOfLocust(locust);
    const turn = Math.atan2(locust.aimY, locust.aimX);
    if (high < 0.5) {
      marks.add([x + 4 + FAR.x * high, y - 6 + FAR.y * high, 46, 34], turn, [SHADE, 0, 0, 0.5]);
      return;
    }
    marks.add([x + FAR.x * high, y + FAR.y * high, 44, 44], turn, [
      WINGED,
      locust.phase,
      0,
      0.3 * high,
    ]);
  };

  const addBeetle = (beetle: ClickBeetle, x: number, y: number, seven: Point, alpha: number) => {
    const ticks = beetle.stateTicks + alpha;
    const toss = heightOfClickBeetle(beetle, ticks);
    // It hovers low. In a toss, its shade leaves it and gets smaller.
    const high = isOnBack(beetle) ? 0 : 0.35 + toss * 2.2;
    const size = 1 - 0.3 * toss;
    const turn = Math.atan2(beetle.aimY, beetle.aimX);
    marks.add([x + 5 + FAR.x * high, y - 8 + FAR.y * high, 136 * size, 80 * size], turn, [
      SHADE,
      0,
      0,
      0.6 - 0.25 * toss,
    ]);
    if (beetle.state === "aiming") {
      const part = clamp(ticks / (CLICK_BEETLE.dive.aimSeconds * TICKS_PER_SECOND), 0, 1);
      // As far as it will dive.
      const long = Math.hypot(seven.x - x, seven.y - y) + CLICK_BEETLE.dive.past;
      marks.add(
        [x + (beetle.aimX * long) / 2, y + (beetle.aimY * long) / 2, long, LANE_WIDTH],
        turn,
        [LANE, 0, ease(part * 1.6), 0.75 * ease(part * 3)],
      );
    }
    if (beetle.state === "bending") {
      const part = clamp(ticks / (CLICK_BEETLE.click.bendSeconds * TICKS_PER_SECOND), 0, 1);
      marks.add([x, y, RING_SIZE, RING_SIZE], beetle.gap, [
        RING,
        CLICK_BEETLE.click.gap,
        part,
        0.35 + 0.6 * ease(part),
      ]);
    }
  };

  return {
    object,
    update(state, alpha, seconds) {
      time.value += seconds;
      marks.clear();
      for (const flock of state.attacks.locust.flocks) addWarning(flock);
      for (const enemy of state.enemies) {
        if (enemy.state === "waiting") continue;
        if (enemy.kind !== "locust" && enemy.kind !== "clickbeetle") continue;
        const { x, y } = between(enemy, alpha);
        if (enemy.kind === "locust") addLocust(enemy, x, y);
        else addBeetle(enemy, x, y, state.player, alpha);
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
