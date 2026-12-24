import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  type CanvasTexture,
} from "three";
import { DRILL_LOG, DRILLMASTER } from "../content/drillmaster.ts";
import {
  canJam,
  drillAfter,
  drillHeight,
  drillmasterOf,
  drillPart,
  isInWood,
} from "../sim/drillmaster-body.ts";
import { drillLogsOf, grubsOf, logSpec, trunkX } from "../sim/drillmaster-things.ts";
import { TRACK_SECONDS } from "../sim/drillmaster-wood.ts";
import { lidCut } from "../sim/drillmaster.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import type { Drillmaster, DrillSeam, GameState } from "../sim/state.ts";
import { textureOf } from "./canvas-of.ts";
import {
  DECK_SHADE,
  DECK_WIDE,
  paintDrillBurl,
  paintDrillCrack,
  paintDrillDeck,
  paintDrillHole,
  paintDrillResin,
  paintDrillStar,
  paintDrillTip,
} from "./drillmaster-painter.ts";
import { context2d } from "./paint-canvas.ts";
import { LAYER } from "./stage.ts";

/**
 * The arena and the marks of the Drillmaster (`sim/drillmaster.ts`) on the ground, under the enemies:
 * - the deck of great logs. It comes with the ground. Its top log rolls away in phase 3;
 * - his holes. They glow while a stone can jam his drill, and resin fills the old ones;
 * - the cracks behind the tip of his drill, the tip itself, and the star of cracks where he comes out;
 * - the seams: pink dots show the line and the burls show the safe places, then the wood splits;
 * - the lanes of the logs that roll, and the ring and the shadow of his dive.
 *
 * All marks of one kind are one draw. The pictures are painted one time, at his first fight.
 */
export type DrillMarksView = {
  object: Group;
  /** `away`: how far the ground is from its place while it arrives, in field units. */
  update: (state: GameState, away: number, seconds: number) => void;
  /** A new game: the arena is gone. */
  reset: () => void;
  dispose: () => void;
};

/** The color of all enemy danger (see `drops-view.ts`). */
const HOT_PINK = "#ff2e88";
const MOST = { holes: 12, cracks: 110, dots: 260, burls: 24, glows: 40, splits: 80, puffs: 90 };

/** A puff of dust that lies on the ground for a time. */
type Puff = { x: number; y: number; age: number; size: number };
const PUFF_SECONDS = 0.8;
const PUFF_GAP = 0.045;

/** A soft white disc: full in its middle, clear at its edge. */
function softDisc(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = context2d(canvas);
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.45, "rgba(255, 255, 255, 0.7)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return textureOf(canvas);
}

/** A warm ring of light: dark in its middle, so that the hole stays deep. */
function hotRing(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 96;
  const context = context2d(canvas);
  const gradient = context.createRadialGradient(48, 48, 0, 48, 48, 48);
  gradient.addColorStop(0, "rgba(255, 255, 255, 0)");
  gradient.addColorStop(0.3, "rgba(255, 255, 255, 0.1)");
  gradient.addColorStop(0.46, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.62, "rgba(255, 255, 255, 0.34)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 96, 96);
  return textureOf(canvas);
}

function create() {
  const square = new PlaneGeometry(1, 1);
  const disc = new CircleGeometry(0.5, 20);
  const hoop = new RingGeometry(0.44, 0.5, 48);
  const soft = softDisc();
  const hot = hotRing();
  const pictures = {
    deck: textureOf(paintDrillDeck("deck")),
    top: textureOf(paintDrillDeck("top")),
    hole: textureOf(paintDrillHole()),
    resin: textureOf(paintDrillResin()),
    crack: textureOf(paintDrillCrack()),
    star: textureOf(paintDrillStar()),
    burl: textureOf(paintDrillBurl()),
    tip: textureOf(paintDrillTip()),
  };
  const material = (map: CanvasTexture | null, color: string | Color = "#ffffff", opacity = 1) =>
    new MeshBasicMaterial({ color, map, opacity, transparent: true, depthWrite: false });
  const one = (map: CanvasTexture | null, z: number, color?: string | Color, opacity?: number) => {
    const mesh = new Mesh(square, material(map, color, opacity));
    mesh.position.z = LAYER.mark + z;
    return mesh;
  };
  const many = (
    shape: PlaneGeometry | CircleGeometry,
    look: MeshBasicMaterial,
    count: number,
    z: number,
  ) => {
    const mesh = new InstancedMesh(shape, look, count);
    mesh.frustumCulled = false;
    mesh.position.z = LAYER.mark + z;
    mesh.count = 0;
    return mesh;
  };
  const { rows, thick } = DRILLMASTER.deck;
  const deck = one(pictures.deck, -8);
  deck.scale.set(DECK_WIDE, (rows.length - 1) * thick + 2 * DECK_SHADE, 1);
  const top = one(pictures.top, -8);
  top.scale.set(DECK_WIDE, thick + 2 * DECK_SHADE, 1);
  // Lights, not colors on top: the dark hole and the bark show through them.
  const warm = material(hot, "#ff7a2c", 0.6);
  warm.blending = AdditiveBlending;
  const heat = material(soft, "#ff6a20", 0.75);
  heat.blending = AdditiveBlending;
  const pale = material(soft, "#8f8468", 0.42);
  pale.blending = AdditiveBlending;
  const ring = new Mesh(hoop, material(null, new Color(HOT_PINK).multiplyScalar(1.2), 0.8));
  ring.position.z = LAYER.mark + 9;
  return {
    shapes: [square, disc, hoop],
    textures: [soft, hot, ...Object.values(pictures)],
    deck,
    top,
    star: one(pictures.star, 2),
    lid: one(pictures.star, 2),
    tip: one(pictures.tip, 8),
    tipShade: one(soft, 7, "#120c08", 0.7),
    shadow: one(soft, 6, "#0d0907", 0.5),
    ring,
    // The order of the layers from the ground up.
    cracks: many(square, material(pictures.crack), MOST.cracks, 1),
    splits: many(square, material(pictures.crack), MOST.splits, 1.4),
    holes: many(square, material(pictures.hole), MOST.holes, 3),
    resins: many(square, material(pictures.resin), MOST.holes, 4),
    burls: many(square, material(pictures.burl), MOST.burls, 4.4),
    glows: many(square, warm, MOST.glows, 5),
    heats: many(square, heat, MOST.holes, 5.1),
    gaps: many(square, pale, 1, 5.1),
    lanes: many(square, material(soft, "#100a07", 0.36), MOST.glows, 5.2),
    puffs: many(square, material(soft, "#a08c76", 0.34), MOST.puffs, 6.4),
    dots: many(disc, material(null, HOT_PINK, 0.85), MOST.dots, 7.4),
  };
}
type Parts = ReturnType<typeof create>;

const layersOf = (parts: Parts) => [
  parts.cracks,
  parts.splits,
  parts.holes,
  parts.resins,
  parts.burls,
  parts.glows,
  parts.heats,
  parts.gaps,
  parts.lanes,
  parts.puffs,
  parts.dots,
];
const singlesOf = (parts: Parts) => [
  parts.deck,
  parts.top,
  parts.star,
  parts.lid,
  parts.tip,
  parts.tipShade,
  parts.shadow,
  parts.ring,
];

const place = new Object3D();

/** Puts the next picture of this kind: `wide` x `high` field units. At its limit, nothing more comes. */
function put(mesh: InstancedMesh, at: Point, wide: number, high = wide, angle = 0): void {
  if (mesh.count >= mesh.instanceMatrix.count || wide <= 0.01 || high <= 0.01) return;
  place.position.set(at.x, at.y, 0);
  place.rotation.z = angle;
  place.scale.set(wide, high, 1);
  place.updateMatrix();
  mesh.setMatrixAt(mesh.count, place.matrix);
  mesh.count += 1;
}

const soften = (part: number): number => {
  const t = Math.min(Math.max(part, 0), 1);
  return t * t * (3 - 2 * t);
};

/** The deck lies there from the start of the fight on. Its top log is gone in phase 3. */
function showDeck({ deck, top }: Parts, away: number, broken: number): void {
  const { thick } = DRILLMASTER.deck;
  deck.position.set(0, -thick / 2 + away, LAYER.mark - 8);
  // The top log rolls away down the screen, and gets dark.
  top.visible = broken < 1;
  top.position.set(0, FIELD.height / 2 - thick / 2 + away, LAYER.mark - 8.2);
  top.scale.y = (thick + 2 * DECK_SHADE) * (1 - 0.3 * broken);
  top.material.opacity = 1 - soften(broken);
}

/** His holes, with their glow while a stone can jam the drill, and the resin in the old ones. */
function showHoles(
  parts: Parts,
  boss: Drillmaster,
  time: number,
  jams: boolean,
  grubs: readonly Point[],
): void {
  boss.holes.forEach((hole, number) => {
    const born = soften((hole.ticks * TICK_SECONDS) / 0.25);
    put(parts.holes, hole, 128 * (0.6 + 0.4 * born), undefined, number * 1.7);
    if (hole.closing > 0) {
      const full = (hole.closing * TICK_SECONDS) / DRILLMASTER.holes.closeSeconds;
      put(parts.resins, hole, 84 * soften(full));
    } else if (jams && !grubs.some((grub) => grub.x === hole.x && grub.y === hole.y)) {
      // The fuller of stones the passage is, the hotter it glows.
      const hot = Math.min(boss.jam / DRILLMASTER.jam.need, 1);
      const pulse = 0.5 + 0.5 * Math.sin(time * 9 + number);
      put(parts.glows, hole, 128 + 14 * pulse + 40 * hot);
      if (hot > 0) put(parts.heats, hole, 14 + 62 * hot);
    }
  });
}

/** The cracks behind the tip of his drill: they close slowly. */
function showTracks({ cracks }: Parts, boss: Drillmaster): void {
  for (const track of boss.tracks) {
    const old = (track.ticks * TICK_SECONDS) / TRACK_SECONDS;
    const born = soften((track.ticks * TICK_SECONDS) / 0.12);
    const open = born * (1 - 0.86 * soften((old - 0.35) / 0.65));
    put(cracks, track, 54, 74 * open, track.angle);
  }
}

/** The tip of his drill: it cuts through the bark as the fin of a shark. */
function showTip({ tip, tipShade, star, lid }: Parts, state: GameState, boss: Drillmaster): void {
  const time = state.tick * TICK_SECONDS;
  const cuts = boss.state === "tunneling" || (boss.state === "seaming" && Math.abs(boss.x) < 800);
  const arrival = boss.state === "entering" ? lidCut(state, boss) : 0;
  tip.visible = cuts || (arrival > 0 && arrival < 1);
  tipShade.visible = tip.visible;
  if (tip.visible) {
    // In his entrance, the tip runs around the lid.
    const angle = arrival * Math.PI * 2 + Math.PI / 2;
    const at = cuts
      ? { x: boss.x, y: boss.y }
      : { x: boss.x + Math.cos(angle) * 62, y: boss.y + Math.sin(angle) * 58 };
    const size = cuts ? 100 : 52;
    tip.position.set(at.x, at.y, tip.position.z);
    tip.rotation.z = -time * 26;
    tip.scale.setScalar(size * (1 + 0.05 * Math.sin(time * 70)));
    tipShade.position.set(at.x + 8, at.y - 12, tipShade.position.z);
    tipShade.scale.setScalar(size * 1.6);
  }
  // The bark breaks open where he comes out.
  star.visible = boss.state === "bulging" || boss.state === "jamming";
  if (star.visible) {
    const seconds =
      boss.attack === "hops" ? DRILLMASTER.hops.bulgeSeconds : DRILLMASTER.bore.bulgeSeconds;
    const part = drillPart(boss, seconds);
    const jump = Math.sin(time * 60) * 3 * part;
    const at = boss.state === "jamming" ? { x: boss.exitX, y: boss.exitY } : boss;
    star.position.set(at.x + jump, at.y, star.position.z);
    star.scale.setScalar(190 * (0.35 + 0.75 * soften(part)));
    star.material.opacity = Math.min(part * 5, 1);
  }
  lid.visible = arrival > 0;
  lid.position.set(boss.x, boss.y, lid.position.z);
  lid.scale.setScalar(70 + 110 * arrival);
  lid.material.opacity = arrival;
}

/** A seam: its line with pink dots at the places where splinters come, burls at the safe ones, then the split. */
function showSeam(parts: Parts, boss: Drillmaster, seam: DrillSeam, time: number): void {
  const newest = boss.seams.at(-1) === seam && boss.state === "seaming";
  const { warnSeconds, apart } = DRILLMASTER.seam;
  const shown = newest ? drillPart(boss, warnSeconds * 0.6) : 1;
  const angle = Math.atan2(seam.toY - seam.fromY, seam.toX - seam.fromX);
  const over = seam.knots.every((knot) => knot.ticks === 0);
  seam.knots.forEach((knot, number) => {
    const born = soften(shown * 4 - (number / seam.knots.length) * 3);
    const split = seam.cut >= number * apart && seam.cut > 0;
    if (knot.burl) {
      put(parts.burls, knot, 92 * born, undefined, number);
      return;
    }
    if (split) put(parts.splits, knot, 78, over ? 34 : 66, angle);
    // The dots: before the split, the line runs. After it, they beat until the splinter flies.
    if (knot.ticks !== 0) {
      const beat = split ? 1.5 + 0.5 * Math.sin(time * 40) : 1 + 0.3 * Math.sin(time * 12 - number);
      put(parts.dots, knot, 11 * beat * born);
      for (const side of [-1, 1])
        put(
          parts.dots,
          {
            x: knot.x - Math.sin(angle) * side * 26,
            y: knot.y + Math.cos(angle) * side * 26,
          },
          6 * beat * born,
        );
    }
  });
}

/** The lanes of the logs: dots run down each lane while a log rocks. The lane with the gap stays free. */
function showLanes(parts: Parts, state: GameState, time: number): void {
  for (const log of drillLogsOf(state)) {
    // Its shade on the deck.
    put(
      parts.lanes,
      { x: log.x + 14, y: log.y - 22 },
      logSpec(log).half * 2.5,
      DRILL_LOG.radius * 3.6,
      Math.atan2(log.aimX, -log.aimY),
    );
    if (log.state !== "rocking") continue;
    const { half, warnSeconds } = logSpec(log);
    const part = Math.min((log.stateTicks * TICK_SECONDS) / (warnSeconds * 0.5), 1);
    const reach = 1000 * soften(part);
    const gap = log.piece === "core" ? 62 : 96;
    for (let way = 60 + ((time * 240) % gap); way < reach; way += gap) {
      const middle = { x: log.x + log.aimX * way, y: log.y + log.aimY * way };
      if (Math.abs(middle.y) > FIELD.height / 2 || Math.abs(middle.x) > FIELD.width / 2) continue;
      for (const side of log.piece === "core" ? [-1, 1] : [-0.55, 0.55])
        put(
          parts.dots,
          {
            x: middle.x - log.aimY * side * half * 0.8,
            y: middle.y + log.aimX * side * half * 0.8,
          },
          9,
        );
    }
  }
}

/** The free lane of a row of trunks: a soft pale light shows the way through. */
function showGap(parts: Parts, state: GameState, boss: Drillmaster): void {
  const [gap] = boss.gaps;
  const waits = drillLogsOf(state).some((log) => log.piece === "solid" && log.state === "rocking");
  if (boss.state !== "breaking" || gap === undefined || !waits) return;
  put(parts.gaps, { x: trunkX(gap), y: 0 }, DRILL_LOG.trunk.half * 2.2, FIELD.height * 1.5);
}

/** His shadow, and the ring of his dive. */
function showShadow({ shadow, ring }: Parts, boss: Drillmaster, time: number): void {
  const { aimSeconds, lockSeconds, reach } = DRILLMASTER.dive;
  const dives = boss.state === "aiming" || boss.state === "diving";
  ring.visible = dives;
  shadow.visible = !isInWood(boss) && boss.state !== "waiting";
  if (dives) {
    const part = boss.state === "diving" ? 1 : drillPart(boss, aimSeconds);
    const locked = drillAfter(boss, aimSeconds - lockSeconds) || boss.state === "diving";
    ring.position.set(boss.markX, boss.markY, ring.position.z);
    ring.scale.setScalar(reach * 2 * (locked ? 1 : 1.7 - 0.7 * part));
    ring.material.opacity = locked ? 0.75 + 0.25 * Math.sin(time * 45) : 0.35 + 0.35 * part;
    shadow.position.set(boss.markX, boss.markY, shadow.position.z);
    shadow.scale.set(reach * (1.1 + 1.3 * part), reach * (1.1 + 1.3 * part), 1);
    shadow.rotation.z = 0;
    shadow.material.opacity = 0.35 + 0.35 * part;
    return;
  }
  const size = drillHeight(boss);
  shadow.position.set(
    boss.x - boss.aimX * 34 + 20 + 60 * boss.air,
    boss.y - boss.aimY * 34 - 34 - 90 * boss.air,
    shadow.position.z,
  );
  shadow.rotation.z = Math.atan2(boss.aimY, boss.aimX) - Math.PI / 2;
  shadow.scale.set(150 * size, 330 * size, 1);
  shadow.material.opacity = 0.5 * (1 - 0.6 * boss.air);
}

export function createDrillMarksView(): DrillMarksView {
  const object = new Group();
  object.name = "drillmaster-marks";
  object.visible = false;
  let parts: Parts | null = null;
  let puffs: Puff[] = [];
  let since = 0;
  let broken = 0;
  /** After his death, his arena stays: the deck and the holes of his last moment. */
  let last: Drillmaster | null = null;

  /** The pictures are painted for his first fight, not for each game. */
  const ready = (): Parts => {
    if (parts !== null) return parts;
    parts = create();
    // The names are for the tests and for the tools of the browser.
    for (const [name, part] of Object.entries(parts)) if (part instanceof Mesh) part.name = name;
    object.add(...singlesOf(parts), ...layersOf(parts));
    return parts;
  };

  /** Dust rises where his drill cuts, and behind the logs. */
  const leavePuffs = (state: GameState, boss: Drillmaster | undefined, seconds: number) => {
    since += seconds;
    if (since < PUFF_GAP || seconds === 0) return;
    since = 0;
    const uneven = Math.sin(state.tick * 1.7) * 16;
    const leave = (at: Point, size: number) => {
      puffs.push({ x: at.x + uneven, y: at.y + uneven * 0.6, age: 0, size });
    };
    if (boss?.state === "tunneling" || boss?.state === "seaming") leave(boss, 92);
    for (const log of drillLogsOf(state))
      if (log.state === "rolling" && (log.id + state.tick) % 3 === 0)
        leave({ x: log.x + uneven * 3, y: log.y - log.aimY * 44 }, 84);
    if (puffs.length > MOST.puffs) puffs = puffs.slice(-MOST.puffs);
  };

  return {
    object,
    update(state, away, seconds) {
      const boss = drillmasterOf(state);
      if (state.wave.drillmaster === undefined) {
        object.visible = false;
        return;
      }
      if (boss !== undefined) last = boss;
      object.visible = last !== null;
      if (last === null) return;
      const shown = ready();
      const time = state.tick * TICK_SECONDS;
      for (const mesh of layersOf(shown)) mesh.count = 0;
      for (const mesh of singlesOf(shown)) mesh.visible = false;
      shown.deck.visible = true;
      if (last.broken) broken = Math.min(broken + seconds / 0.6, 1);
      showDeck(shown, away, broken);
      for (const puff of puffs) puff.age += seconds;
      puffs = puffs.filter((puff) => puff.age < PUFF_SECONDS);
      leavePuffs(state, boss, seconds);
      for (const puff of puffs) {
        const part = puff.age / PUFF_SECONDS;
        put(shown.puffs, puff, puff.size * (0.5 + part) * Math.min((1 - part) * 2, 1));
      }
      showHoles(shown, last, time, boss !== undefined && canJam(boss), grubsOf(state));
      if (boss !== undefined) {
        showTracks(shown, boss);
        showTip(shown, state, boss);
        for (const seam of boss.seams) showSeam(shown, boss, seam, time);
        showGap(shown, state, boss);
        showShadow(shown, boss, time);
      }
      showLanes(shown, state, time);
      for (const mesh of layersOf(shown)) {
        mesh.visible = mesh.count > 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    reset() {
      puffs = [];
      since = 0;
      broken = 0;
      last = null;
      object.visible = false;
    },
    dispose() {
      if (parts === null) return;
      for (const shape of parts.shapes) shape.dispose();
      for (const texture of parts.textures) texture.dispose();
      for (const mesh of singlesOf(parts)) mesh.material.dispose();
      for (const mesh of layersOf(parts)) {
        mesh.material.dispose();
        mesh.dispose();
      }
      parts = null;
    },
  };
}
