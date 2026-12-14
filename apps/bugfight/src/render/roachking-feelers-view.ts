import { Color, Group } from "three";
import { BOSS_DEATH } from "../content/boss-death.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import { roachKingOf } from "../sim/roachking.ts";
import type { GameState } from "../sim/state.ts";
import { createRibbons, softCurve, type Ribbons } from "./ribbons.ts";
import { feelersOf, whipTrail, type Feeler } from "./roachking-feelers.ts";
import { GLOW, LAYER } from "./stage.ts";

/**
 * Paints the two long antennas of the Cockroach King (`roachking-feelers.ts`): thick at the root and thin at the tip, with
 * rings, an outline and a soft shadow on the floor. An antenna that is a danger gets pink from its tip, and its sweep
 * leaves a trail.
 */
export type RoachKingFeelersView = {
  object: Group;
  update: (state: GameState, seconds: number) => void;
  /** A new game: the next curves show at once. */
  reset: () => void;
  dispose: () => void;
};

/** The points of one curve in the picture. */
const PLACES = 40;
/** The trail of a sweep. */
const GHOSTS = 5;
/** At rest, the antennas come out from under his head. A danger, a knot and a cover for his eyes lie over him. */
const DEPTH = { under: 9, over: 96 };
/** How fast a curve changes into the next one (per second). */
const SOFT = 15;

const OUTLINE = new Color("#1a0d10");
const BROWN = new Color("#a35a2c");
const PALE = new Color("#e6b27a");
const PINK = new Color("#ff2e88");
const HOT = PINK.clone().multiplyScalar(GLOW * 0.55);
const SHADOW = new Color("#08060a");

/** The half width of an antenna: a danger is thicker. */
const halfOf = (part: number, danger: number) => (6.4 + 2.2 * danger) * (1 - part * 0.86);

export function createRoachKingFeelersView(): RoachKingFeelersView {
  const object = new Group();
  object.name = "roachking-feelers";
  object.visible = false;
  const shadows = createRibbons(PLACES * 2);
  shadows.mesh.position.z = LAYER.mark + 6;
  const under = createRibbons(PLACES * 6);
  under.mesh.position.z = DEPTH.under;
  const over = createRibbons(PLACES * (GHOSTS + 6));
  over.mesh.position.z = DEPTH.over;
  const groups = [shadows, under, over];
  object.add(...groups.map(({ mesh }) => mesh));
  /** The curves of the last picture, from their roots. */
  const shown = new Map<number, Point[]>();
  const mixed = new Color();
  /** The antennas of the last picture. At his death, they twitch until he bursts. */
  let last: { side: number; points: Point[] }[] = [];
  let dead = 0;

  /** The curve in the picture: it follows the curve of the state softly, but its root is always on the head. */
  const follow = (feeler: Feeler, seconds: number): Point[] => {
    const target = softCurve(feeler.points, PLACES);
    const root = target[0] ?? { x: 0, y: 0 };
    const before = shown.get(feeler.side);
    const part = feeler.exact || before === undefined ? 1 : 1 - Math.exp(-SOFT * seconds);
    const now = target.map(({ x, y }, index) => {
      const [toX, toY] = [x - root.x, y - root.y];
      const from = before?.[index] ?? { x: toX, y: toY };
      return { x: from.x + (toX - from.x) * part, y: from.y + (toY - from.y) * part };
    });
    shown.set(feeler.side, now);
    return now.map(({ x, y }) => ({ x: x + root.x, y: y + root.y }));
  };

  const paint = (points: Point[], danger: number, bands: Ribbons) => {
    shadows.add(
      points.map(({ x, y }) => ({ x: x + 10, y: y - 16 })),
      (part) => ({ half: halfOf(part, danger) * 2.2, color: SHADOW, alpha: 0.42 }),
      true,
    );
    if (danger > 0)
      bands.add(
        points,
        (part) => ({
          half: 26 * Math.min((1 - part) * 5 + 0.1, 1),
          color: PINK,
          alpha: 0.5 * danger * Math.min(part * 3, 1),
        }),
        true,
      );
    bands.add(points, (part) => ({
      half: halfOf(part, danger) + 3 - 1.6 * part,
      color: OUTLINE,
      alpha: 1,
    }));
    bands.add(points, (part) => {
      // Rings: each third place is pale. The pink comes from the tip.
      mixed.copy(Math.round(part * (PLACES - 1)) % 3 === 0 ? PALE : BROWN);
      mixed.lerp(HOT, Math.min(Math.max(danger * 1.5 + part - 1, 0), 1) * 0.9);
      return { half: halfOf(part, danger), color: mixed, alpha: 1 };
    });
  };

  return {
    object,
    update(state, seconds) {
      const feelers = feelersOf(state);
      const boss = roachKingOf(state);
      dead = boss === undefined ? dead + seconds : 0;
      const dies = boss === undefined && last.length > 0 && dead < BOSS_DEATH.blastSeconds;
      object.visible = feelers.length > 0 || dies;
      if (!object.visible) {
        shown.clear();
        last = [];
        return;
      }
      for (const group of groups) group.clear();
      if (dies)
        for (const { side, points } of last)
          paint(
            points.map(({ x, y }, index) => ({
              x: x + Math.sin(dead * 40 + index * 0.5) * index * 0.7 * side,
              y: y + Math.cos(dead * 33 + index * 0.4) * index * 0.5,
            })),
            0,
            under,
          );
      if (boss !== undefined)
        whipTrail(boss, GHOSTS).forEach((points, index) => {
          const alpha = 0.34 * (1 - index / GHOSTS);
          over.add(
            softCurve(points, PLACES),
            (part) => ({ half: 17, color: PINK, alpha: alpha * Math.min(part * 1.6, 1) }),
            true,
          );
        });
      if (feelers.length > 0)
        last = feelers.map((feeler) => {
          const points = follow(feeler, seconds);
          paint(points, feeler.danger, feeler.over ? over : under);
          return { side: feeler.side, points };
        });
      for (const group of groups) group.done();
    },
    reset() {
      shown.clear();
      last = [];
    },
    dispose() {
      for (const group of groups) group.dispose();
    },
  };
}
