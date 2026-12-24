import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture } from "three";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { THORN_KING as BOSS } from "../content/thornking.ts";
import { thornKing as thornKingFigure } from "../models/thornking.ts";
import { clamp, smooth } from "../sim/curves.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import type { DropLook, GameState, ThornKing } from "../sim/state.ts";
import {
  huskPlace,
  isHuskDown,
  isRakeSet,
  laneLength,
  rakeSwing,
  rollsIn,
  thornAxis,
  thornKingOf,
  thornNose,
} from "../sim/thornking-body.ts";
import { willStepOnRake } from "../sim/thornking.ts";
import { between } from "./between.ts";
import { textureOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { createInstances, MARK_VERTEX, type Instances } from "./mark-instances.ts";
import { LAYER } from "./stage.ts";
import {
  HUSK_FILLS,
  paintRakeHandle,
  paintRakeHead,
  paintThornThings,
  RAKE_HANDLE,
  RAKE_HEAD,
  THORN_CELLS,
} from "./thornking-painter.ts";

/**
 * The marks of the Thorn King (`sim/thornking.ts`), his shots and his rake:
 * - on the ground, in one draw call: his shadow, the lane of his ball, the marks of his husks, the glow of the rake, the
 *   warning before he breaks out of the leaves, and the sign that his nose is ticklish;
 * - the rake at the edge: its teeth and its handle, which swings up and falls on him;
 * - over the fight, in one draw call: his spines, his leaves, his apples, and the husks in the air;
 * - at his end: he sleeps for the winter, under a rain of leaves.
 */
export type ThornKingMarksView = {
  object: Group;
  update: (state: GameState, events: SimEvent[], seconds: number, alpha: number) => void;
  /** Takes all marks away: a new game. */
  reset: () => void;
  dispose: () => void;
};

/** The marks of the shader, by their number in `look.x`. */
const MARK = { shadow: 0, lane: 1, husk: 2, breach: 3, teeth: 4, nose: 5 } as const;

const MOST = { floor: 40, things: 620 } as const;

/**
 * The marks on the ground. `vLook`: the kind, how clear it is, a part from 0 to 1 (how far the warning is), and a flash.
 * `vSize`: its size in field units.
 */
const FLOOR_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  const vec3 PINK = vec3(1.0, 0.09, 0.35);
  const vec3 PALE = vec3(1.0, 0.72, 0.84);
  void main() {
    vec2 at = (vUv - 0.5) * vSize;
    float clear = vLook.y;
    float part = vLook.z;
    float flash = vLook.w;
    float far = length((vUv - 0.5) * 2.0);
    float angle = atan(at.y, at.x);
    if (vLook.x < 0.5) {
      // A shadow: an oval with a soft edge.
      float shade = 1.0 - smoothstep(0.45, 1.0, far);
      gl_FragColor = vec4(0.012, 0.006, 0.008, shade * clear);
    } else if (vLook.x < 1.5) {
      // The lane of his ball: a dark band with two pink rims of spines, and bows that run along it.
      float across = abs(at.y) / (vSize.y * 0.5);
      float teeth = 0.86 + 0.05 * abs(fract(at.x / 34.0) - 0.5);
      float edge = 1.0 - smoothstep(0.0, 0.075, abs(across - teeth));
      float body = 1.0 - smoothstep(0.7, 0.92, across);
      float run = fract((at.x + across * across * 60.0 - time * 760.0) / 170.0);
      float bow = smoothstep(0.0, 0.08, run) * (1.0 - smoothstep(0.18, 0.4, run)) * (1.0 - smoothstep(0.45, 0.8, across));
      float ends = smoothstep(0.0, 0.05, vUv.x) * (1.0 - smoothstep(0.97, 1.0, vUv.x));
      float glow = edge * (0.6 + 0.4 * part) + bow * (0.2 + 0.32 * part) + flash * body * 0.32;
      vec3 color = mix(vec3(0.1, 0.02, 0.05), mix(PINK, PALE, flash * 0.6), clamp(glow * 1.5, 0.0, 1.0));
      gl_FragColor = vec4(color, ends * clear * clamp(body * 0.34 + glow, 0.0, 0.92));
    } else if (vLook.x < 2.5) {
      // The place where a husk falls: a small star of spines. A ring closes on it.
      float star = 0.62 + 0.13 * cos(angle * 8.0);
      float edge = 1.0 - smoothstep(0.02, 0.1, abs(far - star));
      float ring = 1.0 - smoothstep(0.0, 0.07, abs(far - mix(0.98, 0.2, part)));
      float fill = (1.0 - smoothstep(star - 0.1, star, far)) * (0.18 + 0.4 * part * part);
      gl_FragColor = vec4(mix(PINK, PALE, part * 0.4), clear * clamp(edge * 0.85 + ring * 0.75 + fill, 0.0, 0.95));
    } else if (vLook.x < 3.5) {
      // The heap trembles: he breaks out here. The gaps of the ring of leaves come at each second beat of the rim.
      float jag = 0.86 + 0.05 * sin(angle * 13.0 + time * 9.0);
      float edge = 1.0 - smoothstep(0.0, 0.07, abs(far - jag));
      float grow = 1.0 - smoothstep(0.0, 0.05, abs(far - jag * part));
      float fill = (1.0 - smoothstep(jag - 0.05, jag, far)) * (0.12 + 0.3 * part);
      gl_FragColor = vec4(mix(PINK, PALE, part * 0.4), clear * clamp(edge * 0.9 + grow * 0.8 + fill, 0.0, 0.95));
    } else if (vLook.x < 4.5) {
      // The teeth of the rake wait: a soft warm light around them. It beats when the lane leads over them.
      float beat = 0.6 + 0.4 * sin(time * (6.0 + 12.0 * part));
      float light = pow(max(1.0 - far, 0.0), 1.5);
      gl_FragColor = vec4(1.0, 0.5, 0.16, light * clear * (0.28 + 0.5 * part) * beat);
    } else {
      // His nose is ticklish: a ring of short rays around it. The nearer the sneeze, the more of the ring is full.
      float ring = 1.0 - smoothstep(0.05, 0.12, abs(far - 0.8));
      float rays = smoothstep(0.1, 0.5, cos(angle * 12.0 - time * 2.0));
      float turned = fract(0.25 - angle / 6.2832);
      float full = 1.0 - smoothstep(part - 0.01, part + 0.01, turned);
      vec3 color = mix(vec3(0.45, 0.33, 0.22), vec3(1.0, 0.62, 0.24), full);
      gl_FragColor = vec4(color, clear * ring * rays * (0.4 + 0.6 * full));
    }
    #include <colorspace_fragment>
  }
`;

/**
 * His shots and the things in the air. `vLook`: 0 a painted thing with a pink rim (a shot), 1 a painted thing without it, 2 a
 * spine; how clear it is; its cell in the picture; and a flash. A leaf without a rim hurts nobody.
 */
const THING_FRAGMENT = /* glsl */ `
  uniform sampler2D map;
  varying vec2 vUv;
  varying vec4 vLook;
  const vec3 PINK = vec3(1.0, 0.027, 0.246);
  vec4 thing(vec2 at) {
    // Outside of its cell is another thing.
    if (at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0) return vec4(0.0);
    float column = mod(vLook.z, 4.0);
    float row = floor(vLook.z / 4.0);
    return texture2D(map, vec2((at.x + column) / 4.0, 1.0 - (row + 1.0 - at.y) / 2.0));
  }
  void main() {
    if (vLook.x > 1.5) {
      // A spine: long and sharp, dark with a pale band, in a thick pink glow.
      vec2 at = (vUv - 0.5) * 2.0;
      float wide = 0.3 * (0.78 - at.y) * smoothstep(-0.86, -0.5, at.y);
      float core = 1.0 - smoothstep(wide * 0.62, wide * 0.8 + 0.01, abs(at.x));
      float rim = 1.0 - smoothstep(wide + 0.05, wide + 0.16, abs(at.x));
      rim *= smoothstep(-1.0, -0.86, at.y) * (1.0 - smoothstep(0.8, 1.0, at.y));
      float halo = max(1.0 - length(at * vec2(1.25, 0.95)), 0.0);
      float band = smoothstep(-0.2, -0.05, at.y) * (1.0 - smoothstep(0.2, 0.35, at.y));
      vec3 shell = mix(vec3(0.07, 0.035, 0.04), vec3(1.0, 0.78, 0.7), band);
      gl_FragColor = vec4(mix(PINK, shell, core), max(rim, halo * 0.8) * vLook.y);
    } else {
      // The picture is a little smaller than its square: the rim has room.
      vec2 at = (vUv - 0.5) * 1.34 + 0.5;
      vec4 color = thing(at);
      float solid = smoothstep(0.35, 0.65, color.a);
      if (vLook.x > 0.5) {
        gl_FragColor = vec4(color.rgb + vec3(vLook.w), solid * vLook.y);
      } else {
        float rim = 0.0;
        for (int index = 0; index < 8; index++) {
          float angle = float(index) * 0.7854;
          rim = max(rim, thing(at + 0.075 * vec2(cos(angle), sin(angle))).a);
        }
        float halo = pow(max(1.0 - length(vUv - 0.5) * 2.0, 0.0), 0.8);
        vec3 shown = mix(PINK, mix(color.rgb, PINK, 0.12) * 1.25, solid);
        gl_FragColor = vec4(shown, max(max(solid, smoothstep(0.3, 0.6, rim)), halo * 0.75) * vLook.y);
      }
    }
    #include <colorspace_fragment>
  }
`;

type Parts = {
  plane: PlaneGeometry;
  floor: Instances;
  things: Instances;
  pictures: CanvasTexture[];
  rake: Group;
  head: Mesh<PlaneGeometry, MeshBasicMaterial>;
  handle: Mesh<PlaneGeometry, MeshBasicMaterial>;
};

function createParts(object: Group, time: { value: number }): Parts {
  const plane = new PlaneGeometry(1, 1);
  const floor = createInstances(plane, MOST.floor, MARK_VERTEX, FLOOR_FRAGMENT, time);
  floor.mesh.position.z = LAYER.mark;
  const things = createInstances(plane, MOST.things, MARK_VERTEX, THING_FRAGMENT, time);
  things.mesh.position.z = LAYER.shots;
  const pictures = [paintThornThings(), paintRakeHead(), paintRakeHandle()].map(textureOf);
  const [map, headMap, handleMap] = pictures;
  things.mesh.material.uniforms.map = { value: map };
  const picture = (texture: CanvasTexture | undefined) =>
    new Mesh(
      plane,
      new MeshBasicMaterial({ map: texture ?? null, transparent: true, depthWrite: false }),
    );
  const head = picture(headMap);
  const handle = picture(handleMap);
  const rake = new Group();
  rake.name = "thorn-rake";
  rake.add(handle, head);
  object.add(floor.mesh, things.mesh, rake);
  return { plane, floor, things, pictures, rake, head, handle };
}

/** His shadow: large under his body, round under his ball, none while he is under the leaves. */
function addShadow(floor: Instances, boss: ThornKing, at: Point): void {
  const clear = 0.62 * (1 - boss.dug) * (1 - 0.5 * boss.cover);
  if (clear <= 0.01) return;
  const high = boss.state === "tumbling" ? 1.7 : 1;
  const long = 390 - 110 * boss.curl;
  const wide = 330 - 60 * boss.curl;
  floor.add([at.x + 20 * high, at.y - 26 * high, long, wide], thornAxis(boss), [
    ...([MARK.shadow, clear / high, 0, 0] as const),
  ]);
}

/** The lane of his ball. */
function addLane(floor: Instances, boss: ThornKing): void {
  const left = rollsIn(boss);
  const { lane } = boss;
  if (lane === null || left === null || boss.state === "rolling") return;
  const seconds = boss.stateTicks * TICK_SECONDS;
  const lock = boss.state === "bouncing" ? BOSS.ball.bounceSeconds : BOSS.ball.lockSeconds;
  const locked = left < lock;
  const long = laneLength(lane) + BOSS.ball.radius;
  floor.add(
    [
      lane.x + (lane.aimX * long) / 2,
      lane.y + (lane.aimY * long) / 2,
      long,
      2.24 * BOSS.ball.radius,
    ],
    Math.atan2(lane.aimY, lane.aimX),
    [
      MARK.lane,
      smooth(seconds / 0.12),
      locked ? 1 : 0.4,
      locked ? clamp(1 - (lock - left) / 0.16, 0, 1) : 0,
    ],
  );
}

function addMarks(floor: Instances, boss: ThornKing, at: Point): void {
  addShadow(floor, boss, at);
  addLane(floor, boss);
  for (const husk of boss.husks) {
    if (isHuskDown(husk)) continue;
    const seconds = husk.ticks * TICK_SECONDS;
    const size = 2.9 * BOSS.heave.burst;
    floor.add([husk.toX, husk.toY, size, size], 0, [
      ...([MARK.husk, smooth(seconds / 0.2), husk.ticks / husk.all, 0] as const),
    ]);
  }
  if (boss.state === "breaching") {
    const part = (boss.stateTicks * TICK_SECONDS) / BOSS.hunt.breachSeconds;
    floor.add([at.x, at.y, 480, 480], 0, [MARK.breach, smooth(part / 0.2), part, 0]);
  }
  if ((boss.state === "rolling" || boss.state === "bouncing") && isRakeSet(boss)) {
    const comes = willStepOnRake(boss) ? 1 : 0;
    floor.add([boss.rake.x, boss.rake.y, 280, 330], 0, [MARK.teeth, 1, comes, 0]);
  }
}

/** The size of a leaf to the radius of its shot, and of an apple. The picture has room for its rim. */
const LEAF_SIZE = 4.6;
const APPLE_SIZE = 3.2;
const SPINE_SIZE = { wide: 3.4, long: 7.4 } as const;
const isThornLook = (look: DropLook | undefined) =>
  look === "thornspine" || look === "thornleaf" || look === "thornapple";

function addShots(things: Instances, state: GameState, alpha: number): void {
  for (const drop of state.drops) {
    if (!isThornLook(drop.look)) continue;
    const at = between(drop, alpha);
    const fly = Math.atan2(drop.speedY, drop.speedX);
    if (drop.look === "thornspine") {
      const { wide, long } = SPINE_SIZE;
      things.add(
        [at.x, at.y, drop.radius * wide, drop.radius * long],
        fly - Math.PI / 2,
        [2, 1, 0, 0],
      );
      continue;
    }
    // Its turn comes from its way: so it needs no time. Each one starts with another leaf.
    const spin = 0.013 * (at.x * Math.sign(drop.speedX) + at.y);
    const apple = drop.look === "thornapple";
    const size = drop.radius * (apple ? APPLE_SIZE : LEAF_SIZE);
    const kind = Math.floor(Math.abs(fly) * 40) % 4;
    things.add([at.x, at.y, size, size], apple ? spin * 0.6 : spin, [
      ...([0, 1, apple ? THORN_CELLS.apple : THORN_CELLS.leaf + kind, 0] as const),
    ]);
  }
}

/** The husks in the air: large near the camera, and they turn. They hurt only on their marks: no pink rim. */
function addHusks(things: Instances, boss: ThornKing): void {
  for (const husk of boss.husks) {
    if (isHuskDown(husk)) continue;
    const { x, y, high } = huskPlace(husk);
    const size = ((2 * BOSS.heave.radius) / HUSK_FILLS) * 1.34 * (0.86 + 0.5 * high);
    things.add([x, y, size, size], husk.ticks * 0.035 * (husk.toX > husk.fromX ? -1 : 1), [
      ...([1, 1, THORN_CELLS.husk, 0] as const),
    ]);
  }
}

/** The rake: its teeth point to the field, its handle to the edge. A swing lifts the handle over its teeth onto him. */
function showRake({ rake, head, handle }: Parts, boss: ThornKing): void {
  const { x, y, side, state, ticks } = boss.rake;
  const flies = state === "flying";
  const part = flies ? (ticks * TICK_SECONDS) / BOSS.rake.flySeconds : 0;
  const high = Math.sin(Math.PI * clamp(part, 0, 1));
  const swing = rakeSwing(boss);
  rake.position.set(x, y, flies || swing > 0.02 ? LAYER.shots - 6 : LAYER.mark + 4);
  // The handle is on the side of the edge: the picture has it at +x.
  const over = flies && part < 0.5 ? -side : side;
  rake.rotation.z = (over === 1 ? 0 : Math.PI) + (flies ? 2 * Math.PI * smooth(part) : 0);
  rake.scale.setScalar(1 + 0.45 * high);
  head.scale.set(-RAKE_HEAD.width, RAKE_HEAD.height, 1);
  const up = Math.PI * swing;
  // From above, a handle that stands up is short and thick: it points at the camera.
  const long = Math.cos(up) * RAKE_HANDLE.width * (1 + 0.25 * Math.sin(up));
  handle.scale.set(long, RAKE_HANDLE.height * (1 + 1.1 * Math.sin(up)), 1);
  handle.position.set(20 + long / 2, 0, 1);
}

/** A leaf of the rain over his sleep. */
type RainLeaf = {
  x: number;
  from: number;
  speed: number;
  size: number;
  kind: number;
  turn: number;
};
const RAIN = { leaves: 90, comeSeconds: 0.8 } as const;

export function createThornKingMarksView(): ThornKingMarksView {
  const object = new Group();
  object.name = "thornking-marks";
  object.visible = false;
  const time = { value: 0 };
  let parts: Parts | null = null;
  let sleeper: FigureView | null = null;
  /** Where he sleeps. The pose of the figure moves the figure in it. */
  const bed = new Group();
  /** His end: where he fell, and the seconds since then. */
  let end: (Point & { seconds: number }) | null = null;
  const random = cosmeticRandom(9413);
  const rain: RainLeaf[] = Array.from({ length: RAIN.leaves }, () => ({
    x: (random() - 0.5) * FIELD.width * 1.1,
    from: random() * (FIELD.height + 160),
    speed: 70 + 90 * random(),
    size: 40 + 34 * random(),
    kind: Math.floor(random() * 4),
    turn: random() * 6,
  }));

  /** He sleeps where he fell. The leaves fall on him and around him. */
  const showSleep = (now: Parts, seconds: number) => {
    if (end === null) return;
    end.seconds += seconds;
    const slept = end.seconds - BOSS_DEATH.blastSeconds;
    if (slept < 0) return;
    if (sleeper === null) {
      sleeper = createFigureView(thornKingFigure);
      sleeper.play("sleep");
      bed.add(sleeper.object);
      object.add(bed);
    }
    bed.position.set(end.x, end.y, 0);
    sleeper.update(seconds, { lean: [0, 0], look: [0, 0], spots: 0 });
    now.floor.add([end.x + 20, end.y - 26, 390, 340], Math.PI / 2, [MARK.shadow, 0.6, 0, 0]);
    const clear = smooth(slept / RAIN.comeSeconds) * 0.9;
    const high = FIELD.height + 160;
    for (const leaf of rain) {
      const y = high / 2 - ((leaf.from + leaf.speed * end.seconds) % high);
      const sway = Math.sin(end.seconds * 1.4 + leaf.turn);
      now.things.add(
        // A leaf that falls turns over: from the side it is narrow.
        [
          leaf.x + 34 * sway,
          y,
          leaf.size,
          leaf.size * (0.45 + 0.55 * Math.abs(Math.cos(end.seconds * 1.7 + leaf.turn))),
        ],
        leaf.turn + 0.7 * sway,
        [1, clear, leaf.kind, 0],
      );
    }
  };

  const clearEnd = () => {
    end = null;
    if (sleeper === null) return;
    bed.remove(sleeper.object);
    object.remove(bed);
    sleeper.dispose();
    sleeper = null;
  };

  return {
    object,
    update(state, events, seconds, alpha) {
      const boss = thornKingOf(state);
      for (const event of events)
        if (event.type === "enemy-died" && event.kind === "thornking")
          end = { x: event.x, y: event.y, seconds: 0 };
      object.visible =
        boss !== undefined || end !== null || state.drops.some(({ look }) => isThornLook(look));
      if (!object.visible) return;
      parts ??= createParts(object, time);
      time.value += seconds;
      const { floor, things, rake } = parts;
      floor.clear();
      things.clear();
      rake.visible = boss !== undefined;
      if (boss !== undefined) {
        addMarks(floor, boss, between(boss, alpha));
        showRake(parts, boss);
        addHusks(things, boss);
        if (boss.state === "sniffing") {
          const nose = thornNose(boss);
          const clear = smooth((boss.stateTicks * TICK_SECONDS) / 0.3);
          const near = clamp(boss.tickle / BOSS.sniff.tickle, 0, 1);
          floor.add([nose.x, nose.y, 128, 128], 0, [MARK.nose, clear, near, 0]);
        }
      }
      addShots(things, state, alpha);
      showSleep(parts, seconds);
      floor.done();
      things.done();
    },
    reset: clearEnd,
    dispose() {
      clearEnd();
      if (parts === null) return;
      parts.plane.dispose();
      parts.floor.dispose();
      parts.things.dispose();
      parts.head.material.dispose();
      parts.handle.material.dispose();
      for (const picture of parts.pictures) picture.dispose();
    },
  };
}
