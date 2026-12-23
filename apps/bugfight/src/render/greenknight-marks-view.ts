import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture } from "three";
import { GREEN_KNIGHT as BOSS, type KnightPlateName } from "../content/greenknight.ts";
import { KNIGHT_SIZE } from "../models/greenknight.ts";
import { clamp, smooth } from "../sim/curves.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import {
  greenKnightOf,
  hasShadowStopped,
  isInField,
  knightHead,
  landsIn,
  rideIn,
  windSecondsOf,
} from "../sim/greenknight-body.ts";
import { squiresOf } from "../sim/greenknight-court.ts";
import type { GameState, GreenKnight } from "../sim/state.ts";
import { between } from "./between.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { paintDiscCrack, PLATE_SIZES } from "./greenknight-painter.ts";
import { createInstances, MARK_VERTEX, type Instances } from "./mark-instances.ts";
import { pictureTexture } from "./pictures.ts";
import { LAYER } from "./stage.ts";

/**
 * The marks of the Green Knight (`sim/greenknight.ts`) and his shots:
 * - on the disc, in one draw call: his shadow and the shadows of his squires, the lane of a ride, the arc of his sword, and
 *   the place of a landing;
 * - the cracks that his landings leave, and the plates of his armor that broke off: they lie on the disc for a while;
 * - over the fight, in one draw call: the seeds that fly up, and the fences of his song.
 */
export type GreenKnightMarksView = {
  object: Group;
  update: (state: GameState, events: SimEvent[], seconds: number, alpha: number) => void;
  /** Takes all marks away: a new game. */
  reset: () => void;
  dispose: () => void;
};

/** The marks of the shader, by their number in `look.x`. */
const MARK = { shadow: 0, lane: 1, arc: 2, landing: 3 } as const;

/** The most marks on the disc, and the most shots: a song of five fences and three rings of seeds. */
const MOST = { floor: 40, shots: 420 } as const;

/**
 * The marks on the disc. `vLook`: the kind, how clear it is, a part from 0 to 1 (how far the warning is), and a flash.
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
    if (vLook.x < 0.5) {
      // A shadow: an oval with a soft edge.
      float far = length((vUv - 0.5) * 2.0);
      float shade = 1.0 - smoothstep(0.4, 1.0, far);
      gl_FragColor = vec4(0.012, 0.005, 0.008, shade * clear);
    } else if (vLook.x < 1.5) {
      // The lane: a dark band, two pink lines for his two lances, and arrows that run along it.
      float across = abs(at.y) / (vSize.y * 0.5);
      float edge = 1.0 - smoothstep(0.0, 0.11, abs(across - 0.68));
      float body = 1.0 - smoothstep(0.62, 1.0, across);
      float run = fract((at.x - abs(at.y) * -0.9 - time * 620.0) / 130.0);
      float arrow = smoothstep(0.0, 0.08, run) * (1.0 - smoothstep(0.2, 0.34, run)) * (1.0 - smoothstep(0.35, 0.6, across));
      float ends = smoothstep(0.0, 0.05, vUv.x);
      float glow = edge * (0.62 + 0.38 * part) + arrow * (0.18 + 0.3 * part) + flash * body * 0.3;
      vec3 color = mix(vec3(0.1, 0.02, 0.05), mix(PINK, PALE, flash * 0.6), clamp(glow * 1.5, 0.0, 1.0));
      gl_FragColor = vec4(color, ends * clear * clamp(body * 0.34 + glow, 0.0, 0.92));
    } else if (vLook.x < 2.5) {
      // The arc of his sword: from the start of the swing (part of the turn in x) it fills with the time.
      float far = length(at) / (vSize.x * 0.5);
      // A clear value under 0: the swing goes the other way round.
      float angle = atan(at.y, at.x) * sign(clear);
      float half_ = ${(BOSS.sword.arc + 0.12).toFixed(3)};
      float inside = 1.0 - smoothstep(half_ - 0.03, half_, abs(angle));
      float ring = smoothstep(0.36, 0.44, far) * (1.0 - smoothstep(0.97, 1.0, far));
      float rim = smoothstep(0.9, 0.95, far) + smoothstep(half_ - 0.05, half_ - 0.02, abs(angle));
      float swept = (angle / half_ + 1.0) * 0.5;
      float filled = 1.0 - smoothstep(part - 0.04, part + 0.02, swept);
      float rays = 0.5 + 0.5 * sin(far * 46.0 - time * 9.0);
      float glow = 0.1 + 0.17 * filled + 0.6 * clamp(rim, 0.0, 1.0) + 0.05 * rays + 0.3 * flash;
      gl_FragColor = vec4(mix(PINK, PALE, flash * 0.5), inside * ring * abs(clear) * glow);
    } else {
      // The place of a landing: a pink ring that closes, and a jagged burst in it.
      float far = length(at) / (vSize.x * 0.5);
      float angle = atan(at.y, at.x);
      float jag = 0.86 + 0.06 * sin(angle * 11.0 + time * 3.0);
      float edge = 1.0 - smoothstep(0.0, 0.07, abs(far - jag));
      float close = 1.0 - smoothstep(0.0, 0.05, abs(far - mix(jag, 0.16, part)));
      float fill = (1.0 - smoothstep(jag - 0.06, jag, far)) * (0.16 + 0.3 * part);
      gl_FragColor = vec4(mix(PINK, PALE, part * 0.4), clear * clamp(edge * 0.9 + close * 0.8 + fill, 0.0, 0.95));
    }
    #include <colorspace_fragment>
  }
`;

/**
 * His shots. `vLook`: 0 a seed or 1 a post of a fence, how clear it is, a number of its own (it moves out of step), and free.
 * Both have the hot pink of all enemy shots.
 */
const SHOT_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  const vec3 PINK = vec3(1.0, 0.027, 0.246);
  void main() {
    vec2 at = (vUv - 0.5) * 2.0;
    vec3 color;
    float alpha;
    if (vLook.x < 0.5) {
      // A seed of the sunflower: a drop with a point in front, black and white stripes, in a thick pink glow.
      vec2 seed = vec2(at.x * (1.0 + 0.5 * at.y), at.y * 0.74) / 0.52;
      float far = length(seed);
      float stripe = smoothstep(0.35, 0.6, abs(fract(seed.x * 1.7 + 0.5) - 0.5) * 2.0);
      float core = 1.0 - smoothstep(0.62, 0.72, far);
      float rim = 1.0 - smoothstep(0.98, 1.1, far);
      float halo = 1.0 - smoothstep(0.6, 1.9, far);
      vec3 shell = mix(vec3(0.09, 0.05, 0.06), vec3(1.0, 0.86, 0.84), stripe);
      color = mix(PINK, shell, core);
      alpha = max(rim, halo * halo * 0.75);
    } else {
      // A post of sound: a pink spindle that trembles, with a bright heart. The posts of a fence make one line.
      float wave = 0.16 * sin(at.y * 7.0 + time * 26.0 + vLook.z);
      float across = abs(at.x + wave * (1.0 - at.y * at.y));
      float wide = 0.34 * sqrt(max(1.0 - at.y * at.y, 0.0));
      float body = 1.0 - smoothstep(wide * 0.7, wide + 0.04, across);
      float heart = 1.0 - smoothstep(wide * 0.12, wide * 0.5, across);
      float halo = max(1.0 - length(at), 0.0);
      color = mix(PINK, vec3(1.0, 0.86, 0.92), heart);
      alpha = max(body, halo * 0.7);
    }
    gl_FragColor = vec4(color, alpha * vLook.y);
    #include <colorspace_fragment>
  }
`;

/** A plate that broke off: it flies in a bow, and then it lies on the disc for a while. */
type LostPlate = {
  name: KnightPlateName;
  mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  angle: number;
  spin: number;
  age: number;
};
const LOST = { flySeconds: 0.75, staySeconds: 13, fadeSeconds: 2.5, far: 190 } as const;

/** The size of the picture of a crack in the units of its painter, and in the field: the player must see the trap. */
const CRACK_SIZE = 230;
const CRACK_FIELD_SIZE = 340;

/** The shadow of his body in the air is this far from him when he is highest: the low sun comes from the top left. */
const SHADOW_OFF = { x: 130, y: -170 };

type Parts = {
  plane: PlaneGeometry;
  floor: Instances;
  shots: Instances;
  crackTexture: CanvasTexture;
  cracks: Mesh<PlaneGeometry, MeshBasicMaterial>[];
};

function createParts(object: Group, time: { value: number }): Parts {
  const plane = new PlaneGeometry(1, 1);
  const floor = createInstances(plane, MOST.floor, MARK_VERTEX, FLOOR_FRAGMENT, time);
  floor.mesh.position.z = LAYER.mark;
  const shots = createInstances(plane, MOST.shots, MARK_VERTEX, SHOT_FRAGMENT, time);
  shots.mesh.position.z = LAYER.shots;
  const crackTexture = textureOf(canvasOf(CRACK_SIZE, CRACK_SIZE, 1.6, paintDiscCrack));
  const cracks = Array.from({ length: BOSS.crack.most }, () => {
    const mesh = new Mesh(
      plane,
      new MeshBasicMaterial({ map: crackTexture, transparent: true, depthWrite: false }),
    );
    mesh.position.z = LAYER.mark - 4;
    mesh.visible = false;
    return mesh;
  });
  object.add(...cracks, floor.mesh, shots.mesh);
  return { plane, floor, shots, crackTexture, cracks };
}

/**
 * The shadow of his figure: his body, his two long lances and his sword. In his entrance it is huge and comes from the low sun,
 * then it meets his feet. In a leap it stays on the disc alone: it hunts Seven.
 */
function addShadow(floor: Instances, boss: GreenKnight, alpha: number): void {
  if (boss.state === "waiting" || !isInField(boss, -260)) return;
  const { air } = boss;
  const enters = boss.state === "entering";
  const soars = boss.state === "soaring";
  // Before he comes, no shadow is there. It gets clear while he comes down.
  const clear = enters ? 0.85 * smooth((1 - air) / 0.35) : soars ? 0.85 : 0.6;
  if (clear <= 0) return;
  const at = between(boss, alpha);
  const off = enters ? air : soars ? 0 : air * 0.35;
  const grow = 1 + (enters ? 1.3 : 0.2) * air;
  const x = at.x + SHADOW_OFF.x * off;
  const y = at.y + SHADOW_OFF.y * off;
  const oval = (along: number, across: number, long: number, wide: number, turn = 0) => {
    const { aimX, aimY } = boss;
    floor.add(
      [
        x + (aimX * along - aimY * across) * grow,
        y + (aimY * along + aimX * across) * grow,
        long * grow,
        wide * grow,
      ],
      Math.atan2(aimY, aimX) + turn,
      [MARK.shadow, clear, 0, 0],
    );
  };
  oval(0, 0, 440, 170);
  // Under his feet, his body hides the rest.
  if (air < 0.1) return;
  oval(-250, 0, 220, 34);
  for (const side of [-1, 1]) {
    oval(310, side * 130, 460, 26, side * 0.62);
    oval(-120, side * 110, 260, 44, side * -0.5);
  }
}

/** The lane of his ride (also of the throw of his shield), from his head to far out of the field. */
function addLane(floor: Instances, boss: GreenKnight): void {
  const { lane } = boss;
  if (lane === null || boss.state === "riding") return;
  const rides = boss.state === "leveling";
  const seconds = boss.stateTicks * TICK_SECONDS;
  const all = rides ? BOSS.phases[boss.phase].levelSeconds : BOSS.shield.aimSeconds;
  const left = rideIn(boss) ?? all - seconds;
  const lock = rides ? BOSS.ride.lockSeconds : 0.12;
  const flash = left < lock ? clamp(1 - (lock - left) / 0.14, 0, 1) : 0;
  const head = knightHead(boss);
  const long = 2000;
  floor.add(
    [head.x + (lane.aimX * long) / 2, head.y + (lane.aimY * long) / 2, long, 2 * (rides ? 72 : 64)],
    Math.atan2(lane.aimY, lane.aimX),
    [MARK.lane, smooth(seconds / 0.16), left < lock ? 1 : 0.35 * (1 - left / all), flash],
  );
}

/** The arc of his sword. */
function addArc(floor: Instances, boss: GreenKnight): void {
  const winds = boss.state === "winding";
  if (!winds && boss.state !== "swinging") return;
  const seconds = boss.stateTicks * TICK_SECONDS;
  const part = winds ? seconds / windSecondsOf(boss) : 1;
  const clear = winds ? smooth(seconds / 0.14) : 1 - seconds / BOSS.sword.swingSeconds;
  const size = 2 * (BOSS.sword.to + BOSS.sword.radius);
  // The sword swings against the clock or with it: a clear value under 0 turns the picture over.
  floor.add([boss.x, boss.y, size, size], boss.swingAt, [
    ...([MARK.arc, clear * boss.side, part, winds ? 0 : clear] as const),
  ]);
}

/** The place of his landing, after his shadow stopped. */
function addLanding(floor: Instances, boss: GreenKnight): void {
  const left = landsIn(boss);
  if (left === null) return;
  const size = 2.3 * BOSS.leap.radius;
  if (!hasShadowStopped(boss)) {
    // While it hunts, a faint ring shows how wide the landing will be.
    const hunts = smooth((boss.stateTicks * TICK_SECONDS) / 0.4);
    floor.add([boss.x, boss.y, size, size], 0, [MARK.landing, 0.3 * hunts, 0, 0]);
    return;
  }
  const part = 1 - left / BOSS.leap.stopSeconds;
  floor.add([boss.x, boss.y, size, size], 0, [
    MARK.landing,
    0.3 + 0.7 * smooth(part / 0.18),
    part,
    0,
  ]);
}

export function createGreenKnightMarksView(): GreenKnightMarksView {
  const object = new Group();
  object.name = "greenknight-marks";
  object.visible = false;
  const time = { value: 0 };
  let parts: Parts | null = null;
  let lost: LostPlate[] = [];

  const losePlate = (
    plane: PlaneGeometry,
    event: Extract<SimEvent, { type: "greenknight-plate" }>,
  ) => {
    const { width, height } = PLATE_SIZES[event.plate];
    const mesh = new Mesh(
      plane,
      new MeshBasicMaterial({
        map: pictureTexture(`knight-${event.plate}-2`),
        transparent: true,
        depthWrite: false,
      }),
    );
    mesh.scale.set(width * KNIGHT_SIZE, height * KNIGHT_SIZE, 1);
    object.add(mesh);
    // Each plate flies to its own side.
    const side = { helm: 0.5, collar: 2.4, right: 3.6, left: 5.6, croup: 1.5 }[event.plate];
    const way = event.angle + side;
    lost.push({
      ...{ name: event.plate, mesh, fromX: event.x, fromY: event.y },
      toX: clamp(event.x + Math.cos(way) * LOST.far, -700, 700),
      toY: clamp(event.y + Math.sin(way) * LOST.far, -330, 380),
      ...{ angle: event.angle + Math.PI / 2, spin: side > 3 ? -7 : 6, age: 0 },
    });
  };

  const showLost = (seconds: number) => {
    for (const plate of lost) {
      plate.age += seconds;
      const part = Math.min(plate.age / LOST.flySeconds, 1);
      const high = Math.sin(Math.PI * part);
      const { width, height } = PLATE_SIZES[plate.name];
      const { mesh } = plate;
      mesh.position.set(
        plate.fromX + (plate.toX - plate.fromX) * part,
        plate.fromY + (plate.toY - plate.fromY) * part,
        part < 1 ? LAYER.shots - 20 : LAYER.mark + 1,
      );
      mesh.rotation.z = plate.angle + plate.spin * LOST.flySeconds * part;
      const size = KNIGHT_SIZE * (1 + 0.5 * high) * (part < 1 ? 1 : 0.94);
      mesh.scale.set(width * size, height * size, 1);
      const left = LOST.flySeconds + LOST.staySeconds - plate.age;
      mesh.material.opacity = clamp(left / LOST.fadeSeconds, 0, 1) * (part < 1 ? 1 : 0.8);
    }
    const gone = lost.filter(({ age }) => age > LOST.flySeconds + LOST.staySeconds);
    for (const { mesh } of gone) {
      object.remove(mesh);
      mesh.material.dispose();
    }
    if (gone.length > 0) lost = lost.filter((plate) => !gone.includes(plate));
  };

  const showCracks = (now: Parts, boss: GreenKnight | undefined) => {
    now.cracks.forEach((mesh, index) => {
      const crack = boss?.cracks[index];
      mesh.visible = crack !== undefined;
      if (crack === undefined) return;
      mesh.position.x = crack.x;
      mesh.position.y = crack.y;
      // Each crack has its own turn: it comes from its place.
      mesh.rotation.z = crack.x * 0.013 + crack.y * 0.021;
      const age = BOSS.crack.seconds - crack.ticks * TICK_SECONDS;
      mesh.scale.setScalar(CRACK_FIELD_SIZE * (0.55 + 0.45 * smooth(age / 0.16)));
      mesh.material.opacity = clamp((crack.ticks * TICK_SECONDS) / 2, 0, 1);
    });
  };

  const showShots = (shots: Instances, state: GameState, alpha: number) => {
    shots.clear();
    for (const drop of state.drops) {
      if (drop.look !== "knightseed" && drop.look !== "knightsound") continue;
      const at = between(drop, alpha);
      const turn = Math.atan2(drop.speedY, drop.speedX) - Math.PI / 2;
      if (drop.look === "knightseed")
        shots.add([at.x, at.y, drop.radius * 3.6, drop.radius * 3.6], turn, [0, 1, 0, 0]);
      else {
        // The posts of a fence lie side by side in one row, across its way.
        const across = turn + Math.PI / 2;
        shots.add([at.x, at.y, drop.radius * 4.4, BOSS.song.apart * 1.16], across, [
          ...([1, 1, (at.x + at.y * 3) * 0.05, 0] as const),
        ]);
      }
    }
    shots.done();
  };

  const clearLost = () => {
    for (const { mesh } of lost) {
      object.remove(mesh);
      mesh.material.dispose();
    }
    lost = [];
  };

  return {
    object,
    update(state, events, seconds, alpha) {
      const boss = greenKnightOf(state);
      const flies = state.drops.some(({ look }) => look === "knightseed" || look === "knightsound");
      object.visible = boss !== undefined || flies || lost.length > 0;
      if (!object.visible) return;
      parts ??= createParts(object, time);
      time.value += seconds;
      for (const event of events)
        if (event.type === "greenknight-plate") losePlate(parts.plane, event);
      showLost(seconds);
      showCracks(parts, boss);
      const { floor } = parts;
      floor.clear();
      if (boss !== undefined) {
        addShadow(floor, boss, alpha);
        addLane(floor, boss);
        addArc(floor, boss);
        addLanding(floor, boss);
      }
      for (const squire of squiresOf(state)) {
        const at = between(squire, alpha);
        floor.add(
          [at.x + 26 * squire.air, at.y - 34 * squire.air, 74, 50],
          Math.atan2(squire.aimY, squire.aimX),
          [MARK.shadow, 0.42 - 0.12 * squire.air, 0, 0],
        );
      }
      floor.done();
      showShots(parts.shots, state, alpha);
    },
    reset: clearLost,
    dispose() {
      clearLost();
      if (parts === null) return;
      parts.plane.dispose();
      parts.floor.dispose();
      parts.shots.dispose();
      parts.crackTexture.dispose();
      for (const { material } of parts.cracks) material.dispose();
    },
  };
}
