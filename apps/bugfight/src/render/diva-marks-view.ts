import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";
import { DIVA } from "../content/diva.ts";
import { clamp, ease } from "../models/pose.ts";
import { divaPhase, isBroken, sinceBeat } from "../sim/diva-body.ts";
import { onDivaWay } from "../sim/diva-attacks.ts";
import { choirOf, choirRingPart } from "../sim/diva-choir.ts";
import {
  breathPart,
  gapPetals,
  petalAngle,
  SHADOW,
  shieldAt,
  shieldNow,
  wallRadius,
} from "../sim/diva-song.ts";
import { divaOpening } from "../sim/diva.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import type { Diva, DivaRing, GameState } from "../sim/state.ts";
import { textureOf } from "./canvas-of.ts";
import { ringStrip } from "./ring-strip.ts";
import {
  BLOSSOM_REACH,
  HEART_RADIUS,
  paintDivaBlossom,
  paintDivaPetal,
  PETAL_PICTURE,
} from "./diva-painter.ts";
import {
  BEAM_FRAGMENT,
  BLOSSOM_FRAGMENT,
  DIVA_RING_VERTEX,
  LANE_FRAGMENT,
  LANE_VERTEX,
  MOTE_FRAGMENT,
  NOTE_FRAGMENT,
  NOTE_VERTEX,
  PETAL_FRAGMENT,
  ringFragment,
} from "./diva-shaders.ts";
import { createInstances, MARK_VERTEX, type Instances } from "./mark-instances.ts";
import { LAYER } from "./stage.ts";

/**
 * The stage of the Diva (`sim/diva.ts`) and the signs of her song:
 * - the three blossoms. They come with the ground. The one under her sinks, and it nods when she lands. The petal of the
 *   next gap lights up. At the start, one blossom is a closed bud over her: its petals open like a hand;
 * - the rings of her aria, their echoes, and the small rings of the chorus;
 * - the high note: a pink veil over all that it will hit, the petal that hangs in the air with its safe shadow, and the dust
 *   that her breath draws in. Then the wall of sound;
 * - the lane of a dive.
 * Each group is one draw call, and it draws only while it is there.
 */
export type DivaMarksView = {
  object: Group;
  /** `arrival`: the way of the ground that is still to come, in field units. */
  update: (state: GameState, arrival: number, seconds: number) => void;
  /** A new game: the blossoms stand still. */
  reset: () => void;
  dispose: () => void;
};

const PETALS = DIVA.petals;
const MOST_RINGS = 28;
const MOTES = 46;
/** The lane of a dive has this many parts along it. */
const LANE_PARTS = 40;
/** The petal that hangs in the air: over the enemies and under the shots. */
const SHIELD_LAYER = 70;
/** The closed petals of the bud: over her. */
const BUD_LAYER = 120;

/** The strip of a lane: its points move with each new way. */
function laneStrip(): BufferGeometry {
  const geometry = new BufferGeometry();
  const positions = new BufferAttribute(new Float32Array((LANE_PARTS + 1) * 6), 3);
  positions.setUsage(DynamicDrawUsage);
  const uvs: number[] = [];
  const index: number[] = [];
  for (let part = 0; part <= LANE_PARTS; part++) {
    uvs.push(part / LANE_PARTS, 0, part / LANE_PARTS, 1);
    if (part === LANE_PARTS) continue;
    const at = part * 2;
    index.push(at, at + 2, at + 1, at + 1, at + 2, at + 3);
  }
  geometry.setAttribute("position", positions);
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  return geometry;
}

function shaderOf(
  vertexShader: string,
  fragmentShader: string,
  uniforms: ShaderMaterial["uniforms"],
): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    // The strip of a lane can turn its back to the camera.
    side: DoubleSide,
  });
}

function create() {
  const time = { value: 0 };
  const square = new PlaneGeometry(1, 1);
  const strip = ringStrip(160);
  const blossomMap = textureOf(paintDivaBlossom());
  const petalMap = textureOf(paintDivaPetal());
  const at = (instances: Instances, layer: number, name: string) => {
    instances.mesh.position.z = layer;
    instances.mesh.name = name;
    return instances;
  };
  const petalsOf = (most: number, layer: number, name: string) => {
    const petals = createInstances(square, most, MARK_VERTEX, PETAL_FRAGMENT, time);
    petals.mesh.material.uniforms.map = { value: petalMap };
    return at(petals, layer, name);
  };
  const blossoms = at(
    createInstances(square, 3, MARK_VERTEX, BLOSSOM_FRAGMENT, time),
    LAYER.mark + 1,
    "blossoms",
  );
  blossoms.mesh.material.uniforms.map = { value: blossomMap };
  const petals = petalsOf(3 * PETALS, LAYER.mark + 2, "petals");
  const bud = petalsOf(PETALS, BUD_LAYER, "bud");
  const shield = petalsOf(1, SHIELD_LAYER, "shield");
  const beams = at(
    createInstances(square, 4, MARK_VERTEX, BEAM_FRAGMENT, time),
    LAYER.mark + 3,
    "beams",
  );
  const { hole } = DIVA.song;
  const rings = at(
    createInstances(
      strip,
      MOST_RINGS,
      DIVA_RING_VERTEX,
      ringFragment(hole.at, hole.half, DIVA.echo.gap),
      time,
    ),
    LAYER.mark + 6,
    "rings",
  );
  const motes = at(
    createInstances(square, MOTES, MARK_VERTEX, MOTE_FRAGMENT, time),
    LAYER.mark + 7,
    "motes",
  );
  const field = new PlaneGeometry(FIELD.width + 400, FIELD.height + 300);
  const noteUniforms = {
    time,
    middle: { value: new Vector2() },
    shade: { value: new Vector3() },
    note: { value: new Vector3() },
  };
  const note = new Mesh(field, shaderOf(NOTE_VERTEX, NOTE_FRAGMENT, noteUniforms));
  note.position.z = LAYER.mark + 5;
  note.name = "note";
  const laneUniforms = { time, lane: { value: new Vector3() } };
  const lane = new Mesh(laneStrip(), shaderOf(LANE_VERTEX, LANE_FRAGMENT, laneUniforms));
  lane.position.z = LAYER.mark + 4;
  lane.name = "lane";
  lane.frustumCulled = false;
  return {
    ...{ time, square, strip, field, blossomMap, petalMap },
    ...{ blossoms, petals, bud, shield, beams, rings, motes, note, noteUniforms, lane },
    laneUniforms,
  };
}
type Parts = ReturnType<typeof create>;

/** The motion of a blossom: how far it sinks (1: she sits on it), and its speed. It nods as a spring. */
type Nod = { sink: number; speed: number };

/** The light of the petal of a blossom: 1 for the gap of the next ring, less for the one after it. */
function lightsOf(boss: Diva): Map<number, number> {
  const lights = new Map<number, number>();
  if (boss.state !== "singing") return lights;
  const { beatSeconds, beats } = divaPhase(boss);
  if (boss.fired >= beats) return lights;
  const since = sinceBeat(boss);
  // The light of the last gap goes on for a short time, the one of the next gap comes at once.
  const part = since < 0 ? 1 + since / DIVA.song.leadSeconds : since / beatSeconds;
  if (boss.fired + 1 < beats)
    for (const petal of gapPetals(boss, boss.fired + 1)) lights.set(petal, 0.3 * part);
  for (const petal of gapPetals(boss, boss.fired)) lights.set(petal, 0.55 + 0.45 * part);
  return lights;
}

/** A number of its own for a petal, from 0 to 1. */
const ownOf = (blossom: number, petal: number) =>
  ((((blossom * 31 + petal * 17) * 0.618) % 1) + 1) % 1;

/** Puts the three blossoms with their petals. `opening`: 0 is the closed bud, 1 is open. */
function showStage(
  parts: Parts,
  boss: Diva,
  nods: readonly Nod[],
  arrival: number,
  opening: number,
): void {
  const { blossoms, petals, bud, beams, time } = parts;
  for (const group of [blossoms, petals, bud, beams]) group.clear();
  const lights = lightsOf(boss);
  const breath = breathPart(boss);
  const lostPetal =
    boss.state === "breathing" || boss.state === "belting"
      ? Math.round((boss.shield + Math.PI / 2) / ((2 * Math.PI) / PETALS))
      : null;
  DIVA.blossoms.forEach((home, number) => {
    const { sink } = nods[number] ?? { sink: 0 };
    const x = home.x;
    const y = home.y + arrival - 7 * sink;
    const size = 1 - 0.045 * sink;
    const hers = number === boss.blossom;
    const wide = BLOSSOM_REACH * 2 * size;
    blossoms.add([x, y, wide, wide], 0.03 * sink, [clamp(sink, 0, 1), 0, 0, 0]);
    for (let petal = 0; petal < PETALS; petal++) {
      const own = ownOf(number, petal);
      const angle = petalAngle(petal);
      const light = hers ? (lights.get(petal > PETALS / 2 ? petal - PETALS : petal) ?? 0) : 0;
      const isLost = hers && lostPetal !== null && (petal - lostPetal + PETALS) % PETALS === 0;
      const alpha = isLost ? 1 - clamp(breath * 6, 0, 1) : 1;
      // Each petal of the bud opens a little later than the one before.
      const open = hers && opening < 1 ? ease((opening - 0.08 - 0.12 * own) / 0.3) * 2 - 1 : 1;
      const wind = 0.025 * Math.sin(time.value * 1.1 + own * 6.3);
      const closed = Math.max(-open, 0);
      // The closed petals are fuller: they cover all of her.
      const length =
        PETAL_PICTURE.width * (0.93 + 0.14 * own + 0.12 * closed) * (1 + 0.1 * light) * size;
      const from = (HEART_RADIUS - 14 + 26 * closed) * size;
      const middle = from + (length * open) / 2;
      const place = [
        x + Math.cos(angle + wind) * middle,
        y + Math.sin(angle + wind) * middle,
        Math.max(length * Math.abs(open), 1),
        PETAL_PICTURE.height * (1 + 0.14 * (1 - Math.abs(open))) * size,
      ] as const;
      const turn = angle + wind + (open < 0 ? Math.PI : 0);
      // The outer side of a closed petal is green.
      const green = open < 0 ? 0.75 : 0;
      (open < 0 ? bud : petals).add(place, turn, [light, own, green, alpha]);
      if (light > 0.35) {
        const reach = 250;
        const far = DIVA.blossomRadius + reach / 2;
        beams.add([x + Math.cos(angle) * far, y + Math.sin(angle) * far, reach, 150], angle, [
          light,
          0,
          0,
          0,
        ]);
      }
    }
  });
  for (const group of [blossoms, petals, bud, beams]) group.done();
}

/** The number of a ring for its shader: its kind and its holes. */
function ringCode(boss: Diva, ring: DivaRing): number {
  const holes =
    ring.gaps.length > 0 ? (isBroken(boss, 1) ? 1 : 0) + (isBroken(boss, -1) ? 2 : 0) : 0;
  return (ring.echo ? 1 : 0) + holes * 10;
}

function showRings({ rings }: Parts, boss: Diva, state: GameState): void {
  rings.clear();
  for (const ring of boss.rings) {
    const holes = Math.floor(ringCode(boss, ring) / 10);
    const own = ring.gaps.slice(0, ring.gaps.length - (holes === 3 ? 2 : holes > 0 ? 1 : 0));
    const [first, second] = own;
    rings.add([ring.x, ring.y, ring.radius, 52], ringCode(boss, ring), [
      first?.angle ?? 0,
      first?.half ?? 0,
      second?.angle ?? 0,
      second?.half ?? 0,
    ]);
  }
  for (const shell of choirOf(state)) {
    if (shell.ring > 0)
      rings.add([shell.x, shell.y, shell.ring, 32], 2, [choirRingPart(shell), 0, 0, 0]);
  }
  rings.done();
}

/** The high note: the veil, the petal in the air, and the dust that flies to her mouth. */
function showNote(parts: Parts, boss: Diva, time: number): void {
  const { note, noteUniforms, shield, motes } = parts;
  const breath = breathPart(boss);
  shield.clear();
  motes.clear();
  note.visible = breath > 0;
  if (breath > 0) {
    const angle = shieldNow(boss);
    const seconds = boss.stateTicks * TICK_SECONDS;
    const belts = boss.state === "belting";
    const left = belts ? clamp((divaPhase(boss).holdSeconds - seconds) / 0.12, 0, 1) : 1;
    noteUniforms.middle.value.set(boss.x, boss.y);
    noteUniforms.shade.value.set(angle, SHADOW, DIVA.note.shieldFar);
    noteUniforms.note.value.set(breath, belts ? wallRadius(seconds) : 0, left);
    // The petal comes off its blossom and turns broadside.
    const off = ease(breath * 3.2);
    const to = shieldAt(boss, angle);
    const from = HEART_RADIUS + 50;
    const far = from + (DIVA.note.shieldFar - from) * off;
    const wave = 4 * Math.sin(time * 2.3);
    const shake = belts ? 2.2 * Math.sin(time * 90) : 0;
    const length = PETAL_PICTURE.width * (1 + 0.32 * off);
    shield.add(
      [
        boss.x + ((to.x - boss.x) * far) / DIVA.note.shieldFar + shake,
        boss.y + ((to.y - boss.y) * far) / DIVA.note.shieldFar + wave,
        length,
        PETAL_PICTURE.height * (1 + 0.25 * off),
      ],
      angle + (Math.PI / 2) * off + 0.04 * Math.sin(time * 1.7),
      [0.45 * off, 0.8, 0, 1],
    );
    if (!belts) {
      for (let index = 0; index < MOTES; index++) {
        const own = (index * 0.618) % 1;
        const way = (time * (0.75 + 0.5 * own) + own * 7) % 1;
        const turn = index * 2.4 + 0.5 * way;
        const away = 60 + 560 * (1 - way) ** 1.6;
        const size = (index % 5 === 0 ? 26 : 11) * (0.5 + 0.5 * (1 - way));
        motes.add(
          [
            boss.x + Math.cos(turn) * away,
            boss.y - 60 + Math.sin(turn) * away,
            size * (1 + 1.2 * way),
            size * 0.6,
          ],
          turn,
          [Math.sin(way * Math.PI) * 0.75 * breath, index % 5 === 0 ? 0 : 1, 0, 0],
        );
      }
    }
  }
  shield.done();
  motes.done();
}

/** The lane of the next dive: it follows her way. */
function showLane({ lane, laneUniforms }: Parts, boss: Diva): void {
  lane.visible = boss.state === "aiming" || boss.state === "diving";
  if (!lane.visible) return;
  const { aimSeconds, lockSeconds, half } = DIVA.tour;
  const seconds = boss.stateTicks * TICK_SECONDS;
  const aims = boss.state === "aiming";
  laneUniforms.lane.value.set(
    aims ? clamp(seconds / (aimSeconds - lockSeconds), 0, 1) : 1,
    aims && seconds < aimSeconds - lockSeconds ? 0 : 1,
    aims ? 1 : clamp(1 - seconds / 0.35, 0, 1),
  );
  const positions = lane.geometry.getAttribute("position");
  for (let part = 0; part <= LANE_PARTS; part++) {
    const at = part / LANE_PARTS;
    const here = onDivaWay(boss, at);
    const before = onDivaWay(boss, Math.max(at - 0.01, 0));
    const next = onDivaWay(boss, Math.min(at + 0.01, 1));
    const length = Math.max(Math.hypot(next.x - before.x, next.y - before.y), 0.001);
    const sideX = (-(next.y - before.y) / length) * half;
    const sideY = ((next.x - before.x) / length) * half;
    positions.setXYZ(part * 2, here.x + sideX, here.y + sideY, 0);
    positions.setXYZ(part * 2 + 1, here.x - sideX, here.y - sideY, 0);
  }
  positions.needsUpdate = true;
}

/** The states in which her weight is on her blossom. */
function sitsOn(boss: Diva, number: number): boolean {
  if (number !== boss.blossom) return false;
  return !["lifting", "flying", "diving", "waiting", "entering"].includes(boss.state);
}

/** Moves the blossoms for `seconds`: a spring to their rest, or down under her weight. */
function moveNods(nods: Nod[], boss: Diva, seconds: number): void {
  const step = Math.min(seconds, 1 / 30);
  nods.forEach((nod, number) => {
    const goal = sitsOn(boss, number) ? 1 : 0;
    nod.speed += ((goal - nod.sink) * 130 - nod.speed * 7) * step;
    nod.sink += nod.speed * step;
  });
}

const stillNods = (): Nod[] => DIVA.blossoms.map(() => ({ sink: 0, speed: 0 }));

export function createDivaMarksView(): DivaMarksView {
  const object = new Group();
  object.name = "diva-marks";
  object.visible = false;
  let parts: Parts | null = null;
  let nods = stillNods();
  /** The blossoms stay after her death: her last state in the field shows them. */
  let last: Diva | null = null;
  return {
    object,
    update(state, arrival, seconds) {
      const boss = state.enemies.find((enemy): enemy is Diva => enemy.kind === "diva");
      if (state.wave.diva === undefined) last = null;
      else if (boss !== undefined) last = boss;
      object.visible = last !== null;
      if (last === null) return;
      if (parts === null) {
        // The pictures are painted only for her fight.
        parts = create();
        const { blossoms, petals, bud, shield, beams, rings, motes, note, lane } = parts;
        for (const each of [blossoms, petals, bud, shield, beams, rings, motes])
          object.add(each.mesh);
        object.add(note, lane);
      }
      const shown: Diva = boss ?? {
        ...last,
        state: "resting",
        stateTicks: 0,
        blossom: -1,
        rings: [],
      };
      const time = state.tick * TICK_SECONDS;
      parts.time.value = time;
      moveNods(nods, shown, seconds);
      showStage(parts, shown, nods, arrival, divaOpening(state, shown));
      showRings(parts, shown, state);
      showNote(parts, shown, time);
      showLane(parts, shown);
    },
    reset() {
      nods = stillNods();
      last = null;
    },
    dispose() {
      if (parts === null) return;
      const { blossoms, petals, bud, shield, beams, rings, motes, note, lane } = parts;
      for (const each of [blossoms, petals, bud, shield, beams, rings, motes]) each.dispose();
      for (const mesh of [note, lane]) {
        mesh.material.dispose();
        mesh.geometry.dispose();
      }
      for (const thing of [parts.square, parts.strip, parts.blossomMap, parts.petalMap])
        thing.dispose();
    },
  };
}
