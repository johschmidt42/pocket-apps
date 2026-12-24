import { Group, PlaneGeometry } from "three";
import { CAVE_CRICKET, TRAPDOOR } from "../content/cave-jumpers.ts";
import { clamp, ease } from "../models/pose.ts";
import { feelersOf, feelersOut, leapPart, onArc, type Feeler } from "../sim/cavecrickets.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { heightOfSpringtail } from "../sim/springtails.ts";
import type { CaveCricket, GameState, Springtail, TrapdoorSpider } from "../sim/state.ts";
import { burrowShown, isInBurrow, lidOpen, threadEnd } from "../sim/trapdoors.ts";
import { between } from "./between.ts";
import { createInstances, MARK_VERTEX } from "./mark-instances.ts";
import { LAYER } from "./stage.ts";

/**
 * What the springtails, the cave crickets and the trapdoor spiders have besides their figures, all in one draw call on the
 * floor: the shades, the lids with their holes and trip threads, the very long feelers, and the arc of the next leap.
 */
export type CaveJumpersView = {
  /** On the floor, under the enemies. */
  object: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

/** The most marks: a shade for each enemy, and the lids, threads, feelers and dots. */
const MOST = 420;

/** `look.x`: the kind of the mark. */
const SHADE = 0;
const LID = 1;
const THREAD = 2;
const FEELER = 3;
const DOT = 4;

/** The square of a lid is this many times as wide as its hole: the open lid lies behind it. */
const LID_ROOM = 2.5;

/**
 * `look`: its kind, and three values. LID: how far it is open, how much of it is there, how much it trembles. THREAD: a
 * number of its own, its heat, its strength. FEELER: its bend, its heat, its strength. DOT: its place in the arc, its age,
 * its strength. The picture goes through the color space of the screen: `paint()` gives the color of the screen.
 */
const FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  vec3 paint(vec3 color) { return pow(color, vec3(2.2)); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 part = fract(p);
    part = part * part * (3.0 - 2.0 * part);
    return mix(
      mix(hash(cell), hash(cell + vec2(1.0, 0.0)), part.x),
      mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), part.x),
      part.y);
  }
  const vec3 PINK = vec3(0.98, 0.4, 0.6);
  void main() {
    vec2 at = (vUv - 0.5) * 2.0;
    float kind = vLook.x;
    float strength = vLook.w;
    if (kind < 0.5) {
      gl_FragColor = vec4(0.02, 0.02, 0.025, strength * smoothstep(1.0, 0.2, length(at)));
      return;
    }
    if (kind < 1.5) {
      // The burrow, its front to the right. All lengths are in radii of the hole. The hinge of the lid is at x = -1.
      vec2 p = at * ${LID_ROOM.toFixed(1)};
      float open = vLook.y;
      float shown = vLook.z;
      float shake = vLook.w;
      float grain = noise(p * 5.0) * 0.6 + noise(p * 13.0) * 0.4;
      float rough = length(p) + (noise(p * 3.2 + 7.0) - 0.5) * 0.12;
      // A low wall of crumbs around the hole: lit at one side, in the shade at the other one.
      float wall = smoothstep(1.42, 1.08, rough) * smoothstep(0.86, 1.04, rough);
      vec3 earth = mix(vec3(0.27, 0.23, 0.2), vec3(0.47, 0.4, 0.33), grain);
      vec4 color = vec4(paint(earth), wall * mix(0.3, 0.75, open));
      // The hole: dark, with a pale lining of silk at its rim.
      float hole = smoothstep(1.04, 0.92, length(p)) * smoothstep(0.02, 0.2, open);
      vec3 lining = mix(vec3(0.03, 0.025, 0.03), vec3(0.4, 0.4, 0.36), smoothstep(0.66, 0.98, length(p)) * 0.55);
      color = mix(color, vec4(paint(lining), 1.0), hole);
      // The lid turns around its hinge: first it gets narrow, then it lies behind the hole and shows its silk side.
      float angle = open * 2.35;
      float wide = cos(angle);
      vec2 on = vec2((p.x + 1.0 - wide) / max(abs(wide), 0.09), p.y * (1.0 - 0.12 * sin(angle)));
      float edge = length(on) + (noise(on * 4.0 + 3.0) - 0.5) * 0.07;
      float lid = smoothstep(1.03, 0.93, edge);
      float back = step(wide, 0.0);
      vec3 top = mix(vec3(0.2, 0.19, 0.17), vec3(0.37, 0.34, 0.29), grain);
      // Rings of old silk under the earth, and a rim: that is all that a careful eye sees of a closed lid.
      top *= 0.98 + 0.04 * sin(edge * 15.0);
      top *= mix(1.0, 0.55, smoothstep(0.8, 1.0, edge));
      top += 0.1 * smoothstep(0.35, -0.7, (on.x + on.y) * 0.5) * smoothstep(1.0, 0.7, edge);
      vec3 under = mix(vec3(0.46, 0.44, 0.38), vec3(0.6, 0.57, 0.48), noise(on * 6.0)) * (1.08 - 0.45 * smoothstep(0.5, 1.0, edge));
      vec3 lidColor = mix(top, under, back);
      // The warning: a pink glow comes out of the gap around the lid.
      float beat = 0.6 + 0.4 * sin(time * 26.0);
      float gap = smoothstep(0.16, 0.0, abs(length(p) - 1.0)) * shake * beat;
      color = mix(color, vec4(paint(lidColor), 1.0), lid * mix(0.62, 1.0, smoothstep(0.0, 0.3, open)));
      color = mix(color, vec4(paint(PINK), 1.0), gap * 0.75);
      gl_FragColor = vec4(color.rgb, color.a * shown);
      return;
    }
    if (kind < 2.5) {
      // A trip thread, from the lid (left) to its end: dull green gray, with grains of sand on it.
      float along = vUv.x * vSize.x;
      float heat = vLook.z;
      float swing = sin(along * 0.05 + vLook.y * 9.0) * 1.6 + sin(along * 0.16 - time * 60.0) * 3.0 * heat;
      float away = abs((vUv.y - 0.5) * vSize.y - swing);
      float line = smoothstep(1.9 + heat, 0.4, away);
      float glow = smoothstep(9.0, 0.0, away) * heat * 0.4;
      float bead = smoothstep(0.72, 1.0, sin(along * 0.31 + vLook.y * 20.0)) * smoothstep(3.6, 1.0, away);
      float ends = smoothstep(0.0, 14.0, along) * smoothstep(0.0, 34.0, vSize.x - along);
      vec3 color = mix(vec3(0.58, 0.63, 0.54), PINK, heat);
      gl_FragColor = vec4(paint(color), strength * ends * max(max(line, bead) , glow));
      return;
    }
    if (kind < 3.5) {
      // A feeler, from its root (left): it bends more and more, it gets thin, and its tip shines a little.
      float part = vUv.x;
      float bend = vLook.y;
      float heat = vLook.z;
      float middle = vSize.x * bend * part * part;
      float slope = 2.0 * bend * part;
      float side = ((vUv.y - 0.5) * vSize.y - middle) / sqrt(1.0 + slope * slope);
      // Small waves run out to the tip: it is alive.
      side += sin(part * 17.0 - time * 3.4) * 5.0 * part;
      float thick = mix(3.4, 0.7, sqrt(part)) + heat * 0.7 * part;
      float line = smoothstep(thick + 0.8, thick - 0.8, abs(side));
      float finds = smoothstep(0.4, 0.62, part);
      float glow = smoothstep(11.0, 0.0, abs(side)) * finds * (0.07 + 0.33 * heat);
      vec3 pale = mix(vec3(0.62, 0.43, 0.33), vec3(0.93, 0.8, 0.66), finds);
      // Lit at its upper side, in the shade at the lower one.
      vec3 color = mix(pale * (0.94 + 0.16 * clamp(side / thick, -1.0, 1.0)), PINK, heat * finds);
      float ends = smoothstep(0.0, 0.01, part) * smoothstep(1.0, 0.86, part);
      gl_FragColor = vec4(paint(color), strength * max(line * mix(0.95, 0.8, part), glow) * ends);
      return;
    }
    // An arrow of dust in the arc of the next leap: a light runs along the arc.
    float run = fract(vLook.y * 2.0 - time * 2.2);
    float light = smoothstep(0.0, 0.5, run) * smoothstep(1.0, 0.6, run);
    float arrow = abs(at.x + abs(at.y) * 0.8 - 0.35);
    float shape = smoothstep(0.42, 0.12, arrow) * smoothstep(0.95, 0.6, abs(at.y));
    float grown = smoothstep(vLook.y - 0.05, vLook.y + 0.12, vLook.z * 1.2);
    gl_FragColor = vec4(paint(PINK), strength * shape * grown * (0.4 + 0.6 * light));
  }
`;

/** The shade of an enemy in the air lies this far to its bottom right, at its full height. */
const FAR = { x: 26, y: -38 };
/** The arrows of the arc of a leap, and those of the line of a trapdoor spider. */
const ARC_DOTS = 20;
const LINE_STEP = 38;
const DOT_SIZE = 32;
/** The feelers come out of the head: their root is a little in front of the middle of the cricket. */
const FEELER_ROOM = 44;

export function createCaveJumpersView(): CaveJumpersView {
  const object = new Group();
  object.name = "cave-jumpers";
  object.position.z = LAYER.mark - 3;
  const plane = new PlaneGeometry(1, 1);
  const time = { value: 0 };
  const marks = createInstances(plane, MOST, MARK_VERTEX, FRAGMENT, time);
  object.add(marks.mesh);

  const addShade = (
    x: number,
    y: number,
    size: readonly [number, number],
    turn: number,
    high: number,
    strength: number,
  ) => {
    const small = 1 - 0.25 * high;
    marks.add(
      [x + 4 + FAR.x * high, y - 6 + FAR.y * high, size[0] * small, size[1] * small],
      turn,
      [SHADE, 0, 0, strength * (1 - 0.4 * high)],
    );
  };

  const addSpringtail = (tail: Springtail, x: number, y: number, alpha: number) => {
    addShade(x, y, [46, 40], 0, heightOfSpringtail(tail, tail.stateTicks + alpha), 0.6);
  };

  const addFeeler = (feeler: Feeler, heat: number) => {
    const { x, y, angle, length, bend } = feeler;
    if (length < 20) return;
    marks.add(
      [
        x + (Math.cos(angle) * length) / 2,
        y + (Math.sin(angle) * length) / 2,
        length,
        2 * length * Math.abs(bend) + FEELER_ROOM,
      ],
      angle,
      [FEELER, bend, heat, 0.95],
    );
  };

  const addCricket = (cricket: CaveCricket, x: number, y: number, alpha: number) => {
    const ticks = cricket.stateTicks + alpha;
    const high = cricket.state === "leaping" ? Math.sin(leapPart(cricket, ticks) * Math.PI) : 0;
    addShade(x, y, [118, 96], Math.atan2(cricket.aimY, cricket.aimX), high * 0.9, 0.62);
    const sweep = cricket.sweepTicks + (cricket.state === "feeling" ? alpha : 0);
    const crouched = cricket.state === "crouching";
    const heat = crouched && cricket.found ? ease(ticks / 14) : 0;
    for (const feeler of feelersOf(cricket, sweep, feelersOut(cricket, ticks)))
      addFeeler(feeler, heat);
    if (!crouched && cricket.state !== "leaping") return;
    const warning = clamp(ticks / (CAVE_CRICKET.leap.crouchSeconds * TICKS_PER_SECOND), 0, 1);
    const flown = crouched ? 0 : leapPart(cricket, ticks);
    for (let index = 1; index <= ARC_DOTS; index++) {
      const part = index / (ARC_DOTS + 1);
      // The leap eats the arrows.
      if (part < flown) continue;
      const from = onArc(cricket, part - 0.01);
      const to = onArc(cricket, part + 0.01);
      const turn = Math.atan2(to.y - from.y, to.x - from.x);
      marks.add([to.x, to.y, DOT_SIZE, DOT_SIZE], turn, [
        DOT,
        part,
        crouched ? warning * 1.7 : 2,
        crouched ? 0.9 : 0.5,
      ]);
    }
  };

  const addTrapdoor = (spider: TrapdoorSpider, x: number, y: number, alpha: number) => {
    const ticks = spider.stateTicks + alpha;
    const shown = burrowShown(spider, ticks);
    if (shown <= 0) return;
    // The burrow glides with the ground: between two ticks too.
    const burrowY = spider.burrowY - (TRAPDOOR.groundSpeed * alpha) / TICKS_PER_SECOND;
    const trembling = spider.state === "trembling";
    const heat = trembling ? ease(ticks / 12) : 0;
    const shake = trembling ? Math.sin(ticks * 1.9) * 2.6 : 0;
    const open = lidOpen(spider, ticks);
    for (let index = 0; index < TRAPDOOR.threads.count; index++) {
      const end = threadEnd(spider, index);
      const long = Math.hypot(end.x, end.y) * shown;
      const angle = Math.atan2(end.y, end.x);
      const start = TRAPDOOR.burrow.lid * 0.9;
      marks.add(
        [
          spider.burrowX + Math.cos(angle) * ((start + long) / 2),
          burrowY + Math.sin(angle) * ((start + long) / 2),
          long - start,
          26,
        ],
        angle,
        [THREAD, index * 0.37, heat * (spider.lured ? 1 : 0.45), (0.5 + 0.4 * heat) * shown],
      );
    }
    const size = TRAPDOOR.burrow.lid * 2 * LID_ROOM;
    const aim = Math.atan2(spider.aimY, spider.aimX);
    // The hinge is behind the spider. A closed lid keeps its turn: only an open one shows it.
    marks.add([spider.burrowX + shake, burrowY, size, size], aim, [LID, open, shown, heat]);
    if (trembling && spider.lured) {
      const long = Math.hypot(spider.goalX - spider.x, spider.goalY - spider.y);
      for (let way = LINE_STEP * 1.6; way < long + 20; way += LINE_STEP)
        marks.add(
          [spider.burrowX + spider.aimX * way, burrowY + spider.aimY * way, DOT_SIZE, DOT_SIZE],
          aim,
          [DOT, way / (long + 60), heat * 1.6, 0.9],
        );
    }
    if (isInBurrow(spider)) return;
    // The thread of silk on which it goes back.
    const dx = x - spider.burrowX;
    const dy = y - burrowY;
    const far = Math.hypot(dx, dy);
    if (far > 40)
      marks.add([spider.burrowX + dx / 2, burrowY + dy / 2, far, 26], Math.atan2(dy, dx), [
        THREAD,
        0.2,
        0,
        0.9,
      ]);
    addShade(x, y, [132, 122], 0, 0.12, 0.62 * open);
  };

  return {
    object,
    update(state, alpha, seconds) {
      time.value += seconds;
      marks.clear();
      for (const enemy of state.enemies) {
        if (enemy.state === "waiting") continue;
        if (enemy.kind === "trapdoor") {
          const { x, y } = between(enemy, alpha);
          addTrapdoor(enemy, x, y, alpha);
        } else if (enemy.kind === "cavecricket") {
          const { x, y } = between(enemy, alpha);
          addCricket(enemy, x, y, alpha);
        } else if (enemy.kind === "springtail") {
          const { x, y } = between(enemy, alpha);
          addSpringtail(enemy, x, y, alpha);
        }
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
