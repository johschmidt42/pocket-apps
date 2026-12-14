import {
  CircleGeometry,
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
} from "three";
import { CREAM_GLOB, FLYLORD } from "../content/flylord.ts";
import { globPart } from "../sim/cream-globs.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import { flopMark, flylordOf, flylordRadius } from "../sim/flylord.ts";
import { waysLeft } from "../sim/flylord-ways.ts";
import type { CreamGlob, Flylord, GameState } from "../sim/state.ts";
import { GLOW, LAYER } from "./stage.ts";

/**
 * The marks of the Lord of the Flies (`sim/flylord.ts`):
 * - his belly flop: his shadow grows on the floor, and a ring in the pink of the enemy shots closes on the place where he
 *   lands. The ring is as wide as the splash that hurts;
 * - his roll: a dark lane as wide as his body along the whole way, with pink dots that run along it;
 * - his dash: a dotted zigzag, as a child draws the flight of a fly. The dots come one after the other in his order;
 * - his blobs of cream: balls of cream that grow in their high flight, with a pink ring at the place of their burst.
 */
export type FlylordMarksView = {
  object: Group;
  update: (state: GameState) => void;
  dispose: () => void;
};

/** The color of all enemy danger (see `drops-view.ts`). */
const HOT_PINK = "#ff2e88";
const CREAM = "#fdf1dc";
const CREAM_SHADE = "#d8bf98";

const MOST_LANES = 4;
const MOST_GLOBS = 8;
const MOST_DOTS = 160;
/** One dot in each `DOT_GAP` units of a way. */
const DOT_GAP = 46;
/** At the top of its flight, a blob looks this much larger: it is near the camera. */
const GLOB_HIGH = 1.1;

export function createFlylordMarksView(): FlylordMarksView {
  const object = new Group();
  object.name = "flylord-marks";
  object.visible = false;

  const disc = new CircleGeometry(1, 48);
  const ringShape = new RingGeometry(0.93, 1, 64);
  const square = new PlaneGeometry(1, 1);
  const ball = new SphereGeometry(1, 18, 12);
  const clear = (color: string | Color) =>
    new MeshBasicMaterial({ color, transparent: true, depthWrite: false });
  const shade = clear("#1c0410");
  const laneShade = clear("#2a0614");
  const pink = clear(HOT_PINK);
  const edge = clear(HOT_PINK);
  const dotPink = clear(new Color(HOT_PINK).multiplyScalar(GLOW * 0.6));
  const cream = new MeshBasicMaterial({ color: CREAM });
  const creamShade = new MeshBasicMaterial({ color: CREAM_SHADE });
  const rim = new MeshBasicMaterial({ color: HOT_PINK });

  // The belly flop.
  const flop = new Group();
  flop.position.z = LAYER.mark + 4;
  const shadow = new Mesh(disc, shade);
  const ring = new Mesh(ringShape, pink);
  const reach = new Mesh(ringShape, edge);
  ring.position.z = 1;
  reach.position.z = 1;
  flop.add(shadow, ring, reach);

  // The lanes of the roll: each one is a band with round ends.
  const lanes = Array.from({ length: MOST_LANES }, () => {
    const band = new Mesh(square, laneShade);
    band.position.z = LAYER.mark + 1;
    return band;
  });
  const dots = new InstancedMesh(disc, dotPink, MOST_DOTS);
  dots.position.z = LAYER.mark + 3;
  dots.frustumCulled = false;

  const globs = Array.from({ length: MOST_GLOBS }, () => {
    const mark = new Mesh(ringShape, clear(HOT_PINK));
    const spot = new Mesh(disc, clear("#1c0410"));
    mark.position.z = LAYER.mark + 5;
    spot.position.z = LAYER.mark + 4;
    const blob = new Group();
    const body = new Mesh(ball, cream);
    const low = new Mesh(ball, creamShade);
    low.scale.set(0.96, 0.96, 0.8);
    low.position.set(0.1, -0.14, -0.4);
    const glowing = new Mesh(ball, rim);
    glowing.scale.setScalar(1.16);
    glowing.position.z = -2.4;
    const peak = new Mesh(ball, cream);
    peak.scale.setScalar(0.5);
    peak.position.set(-0.5, 0.55, 0.3);
    blob.add(glowing, low, body, peak);
    object.add(spot, mark, blob);
    return { mark, spot, blob };
  });
  object.add(flop, ...lanes, dots);

  const place = new Object3D();

  const showFlop = (boss: Flylord, time: number) => {
    const mark = flopMark(boss);
    flop.visible = mark !== null;
    if (mark === null) return;
    const wide = FLYLORD.flop.reach;
    flop.position.x = mark.x;
    flop.position.y = mark.y;
    shadow.scale.setScalar(wide * (0.35 + 0.5 * mark.part));
    shade.opacity = 0.2 + 0.35 * mark.part;
    reach.scale.setScalar(wide);
    edge.opacity = mark.locked ? 0.75 + 0.25 * Math.sin(time * 60) : 0.45;
    ring.scale.setScalar(wide * (1.9 - 0.9 * mark.part));
    pink.opacity = 0.3 + 0.7 * mark.part;
  };

  /** Puts dots along the ways, from the first one to the part `until` of all. They run along it with `run`. */
  const showDots = (
    ways: { from: Point; to: Point }[],
    until: number,
    run: number,
    size: number,
  ) => {
    const long = ways.map(({ from, to }) => Math.hypot(to.x - from.x, to.y - from.y));
    const end = long.reduce((sum, each) => sum + each, 0) * until;
    let count = 0;
    let before = 0;
    let next = run;
    ways.forEach(({ from, to }, index) => {
      const length = long[index] ?? 0;
      while (next < before + length && next < end && count < MOST_DOTS) {
        const part = (next - before) / Math.max(length, 1);
        place.position.set(from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part, 0);
        // The dots of a fly: each third one is bigger.
        place.scale.setScalar(size * (count % 3 === 0 ? 1.35 : 1));
        place.updateMatrix();
        dots.setMatrixAt(count, place.matrix);
        count += 1;
        next += DOT_GAP;
      }
      before += length;
    });
    dots.count = count;
    dots.visible = count > 0;
    dots.instanceMatrix.needsUpdate = true;
  };

  const showWays = (boss: Flylord, time: number) => {
    const rolls = boss.state === "tucking" || boss.state === "rolling";
    const dashes = boss.state === "twitching" || boss.state === "dashing";
    for (const lane of lanes) lane.visible = false;
    if (!rolls && !dashes) {
      dots.visible = false;
      return;
    }
    const warns = boss.state === "tucking" || boss.state === "twitching";
    const { tuckSeconds } = FLYLORD.roll;
    const { twitchSeconds } = FLYLORD.dash;
    const part = warns
      ? Math.min((boss.stateTicks * TICK_SECONDS) / (rolls ? tuckSeconds : twitchSeconds), 1)
      : 1;
    const ways = waysLeft(boss);
    dotPink.opacity = warns ? 0.55 + 0.35 * Math.sin(time * (10 + 14 * part)) : 0.75;
    if (rolls) {
      const wide = flylordRadius(boss) * 2;
      laneShade.opacity = 0.14 + 0.24 * part;
      ways.slice(0, MOST_LANES).forEach(({ from, to }, index) => {
        const lane = lanes[index];
        if (lane === undefined) return;
        lane.visible = true;
        lane.position.x = (from.x + to.x) / 2;
        lane.position.y = (from.y + to.y) / 2;
        lane.rotation.z = Math.atan2(to.y - from.y, to.x - from.x);
        const length = Math.hypot(to.x - from.x, to.y - from.y);
        lane.scale.set(length + wide * 0.5, wide * Math.min(0.4 + part * 2, 1), 1);
      });
      showDots(ways, 1, warns ? (time * 260) % DOT_GAP : 0, 9);
    } else {
      // The zigzag comes fast, in his order: then the player has time to read it.
      showDots(ways, Math.min(part * 2.2, 1), 0, 8);
    }
  };

  const showGlob = (index: number, glob: CreamGlob | undefined) => {
    const now = globs[index];
    if (now === undefined) return;
    const part = glob === undefined ? 1 : globPart(glob);
    const shows = glob !== undefined && part < 1;
    now.mark.visible = shows;
    now.spot.visible = shows;
    now.blob.visible = shows;
    if (glob === undefined || !shows) return;
    now.mark.position.x = glob.toX;
    now.mark.position.y = glob.toY;
    now.spot.position.x = glob.toX;
    now.spot.position.y = glob.toY;
    now.mark.scale.setScalar(CREAM_GLOB.reach * (1.5 - 0.5 * part));
    now.mark.material.opacity = 0.35 + 0.6 * part;
    now.spot.scale.setScalar(CREAM_GLOB.reach * (0.3 + 0.6 * part));
    now.spot.material.opacity = 0.12 + 0.3 * part;
    const high = Math.sin(Math.PI * part);
    const wobble = 0.1 * Math.sin(glob.ticks * 0.2);
    const size = CREAM_GLOB.radius * (1 + GLOB_HIGH * high);
    now.blob.position.set(
      glob.fromX + (glob.toX - glob.fromX) * part,
      glob.fromY + (glob.toY - glob.fromY) * part,
      LAYER.shots - 20,
    );
    now.blob.rotation.z = glob.ticks * 0.03;
    now.blob.scale.set(size * (1 + wobble), size * (1 - wobble), size);
  };

  return {
    object,
    update(state) {
      const boss = flylordOf(state);
      object.visible = boss !== undefined && boss.state !== "waiting";
      if (boss === undefined || !object.visible) return;
      const time = state.tick * TICK_SECONDS;
      showFlop(boss, time);
      showWays(boss, time);
      globs.forEach((_, index) => {
        showGlob(index, boss.globs[index]);
      });
    },
    dispose() {
      for (const geometry of [disc, ringShape, square, ball]) geometry.dispose();
      for (const material of [shade, laneShade, pink, edge, dotPink, cream, creamShade, rim])
        material.dispose();
      for (const { mark, spot } of globs) {
        mark.material.dispose();
        spot.material.dispose();
      }
      dots.dispose();
    },
  };
}
