import { describe, expect, it } from "vitest";
import { IRON_WOODLOUSE as BOSS } from "../content/ironwoodlouse.ts";
import { blastEnemies } from "./blast-circle.ts";
import { hurt } from "./hits.ts";
import {
  addIronParts,
  discPlace,
  dropShell,
  ironBossOf,
  ironPartDied,
  ironPartRadius,
  moveIronPart,
  partsLeave,
  throwPlate,
} from "./iron-parts.ts";
import { ironPhase } from "./iron-testing.ts";
import type { Enemy, IronPart } from "./state.ts";
import { runUntil } from "./testing.ts";

const isPart = (enemy: Enemy): enemy is IronPart => enemy.kind === "ironpart";

/** The boss threw its plate 1, and its next attack is far away. */
function thrown() {
  const fight = ironPhase(2);
  fight.boss.attackTicks = 100_000;
  throwPlate(fight.state, fight.boss, 1);
  return { ...fight, disc: fight.state.enemies.find(isPart)! };
}

describe("a plate that flies as a disc", () => {
  it("flies in a loop to Seven and back to its place", () => {
    const { state, boss, disc } = thrown();
    const to = { x: disc.toX, y: disc.toY };
    const half = discPlace(disc, { x: disc.fromX, y: disc.fromY }, 0.5);
    expect(half.x).toBeCloseTo(to.x);
    expect(half.y).toBeCloseTo(to.y);
    expect(ironPartRadius(disc)).toBe(BOSS.discs.radius);
    const events = runUntil(state, () => !boss.plates[1]!.away, 3);
    expect(events.some(({ type }) => type === "iron-catch")).toBe(true);
    expect(state.enemies.some(isPart)).toBe(false);
  });

  it("keeps the wear of its plate, and brings the wear of the hits in the air back", () => {
    const { state, boss, disc } = thrown();
    hurt(state, disc, 100, []);
    runUntil(state, () => !boss.plates[1]!.away, 3);
    expect(boss.plates[1]!.wear).toBeCloseTo(100);
  });

  it("shot down, its plate is lost. The last plates it takes up again", () => {
    const { state, boss, disc } = thrown();
    hurt(state, disc, 10_000, []);
    expect(boss.plates[1]).toMatchObject({ broken: true, away: false });
    throwPlate(state, boss, 2);
    for (const plate of [3, 4, 5, 6]) boss.plates[plate]!.broken = true;
    ironPartDied(state, state.enemies.filter(isPart).at(-1)!);
    expect(boss.plates[2]).toMatchObject({ broken: false, away: false });
  });

  it("is back at once when a blast starts the cry of rage of the next phase", () => {
    const { state, boss } = thrown();
    boss.hitPoints = BOSS.phases[3].from * BOSS.hitPoints + 1;
    blastEnemies(state, { x: boss.x, y: boss.y, radius: 160 }, () => 1000, []);
    expect(boss.state).toBe("raging");
    runUntil(state, () => !state.enemies.some(isPart), 0.1);
    expect(boss.plates.every(({ away }) => !away)).toBe(true);
  });

  it("goes away without its boss", () => {
    const { state, disc } = thrown();
    state.enemies = [disc];
    moveIronPart(state, disc);
    expect(disc.x).toBeCloseTo(disc.fromX);
    ironPartDied(state, disc);
    partsLeave(state, []);
    expect(ironBossOf(state)).toBeUndefined();
    expect(state.enemies).toEqual([]);
  });

  it("there is none at the start, and no plate with a wrong number", () => {
    addIronParts();
    const { state, boss } = ironPhase(2);
    expect(throwPlate(state, boss, 9)).toBeNull();
  });
});

describe("an old shell", () => {
  it("stops the needles of rust, but no other shot", () => {
    const { state } = ironPhase(2);
    dropShell(state, { x: 100, y: 35 }, 0);
    const shell = state.enemies.find(isPart)!;
    const drop = { x: 110, y: 35, prevX: 110, prevY: 35, speedX: 0, speedY: 0, radius: 9 };
    state.drops = [{ ...drop, look: "rust" }, drop, { ...drop, x: 400, look: "rust" }];
    moveIronPart(state, shell);
    expect(state.drops).toHaveLength(2);
    expect(ironPartRadius(shell)).toBe(BOSS.shell.radius);
    ironPartDied(state, shell);
  });

  it("there are never too many: the oldest one goes", () => {
    const { state } = ironPhase(2);
    for (const x of [1, 2, 3, 4, 5]) dropShell(state, { x, y: 35 }, 0);
    expect(state.enemies.filter(isPart).map(({ x }) => x)).toEqual([3, 4, 5]);
  });
});
