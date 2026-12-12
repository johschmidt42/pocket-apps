import { describe, expect, test } from "vitest";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { BULLET_ANT as BOSS } from "../content/minibosses.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { entryStart } from "./boss.ts";
import { cryLengthOf } from "./boss-bar.ts";
import { bulletAntDamage, bulletAntParts, exitOf, rageOf, sprintMark } from "./bulletant.ts";
import { botKeepOf, lineOf, simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type BulletAnt, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const TOP = BOSS_WAVES.bulletant.bulletAnt!.top;

const bossOf = (state: GameState): BulletAnt =>
  state.enemies.find((enemy): enemy is BulletAnt => enemy.kind === "bulletant")!;

/** A boss fight. Nothing can hurt Seven. */
function fight(): { state: GameState; boss: BulletAnt } {
  const state = createState(1, BOSS_WAVES.bulletant);
  state.player.immortal = true;
  return { state, boss: bossOf(state) };
}

/** A boss fight after the entrance and the roar: she stalks Seven. */
function afterEntrance(): { state: GameState; boss: BulletAnt } {
  const { state, boss } = fight();
  runUntil(state, () => boss.state === "stalking");
  return { state, boss };
}

/** Takes hit points from the boss until her hit points are at this part of the full hit points. */
function hurtTo(state: GameState, boss: BulletAnt, part: number): SimEvent[] {
  const events: SimEvent[] = [];
  hurt(state, boss, boss.hitPoints - BOSS.hitPoints * part, events);
  return events;
}

describe("the bullet ant", () => {
  test("lurks in her burrow, which comes with the ground; she sees Seven, bursts out, cries out: nothing hurts her before", () => {
    const { state, boss } = fight();
    expect(boss.y).toBe(entryStart(BOSS));
    step(state, NO_INPUT);
    expect(boss.state).toBe("entering");
    runUntil(state, () => boss.state === "noticing");
    expect(boss.y).toBe(BOSS.entrance.floorY);
    // She bursts out of her burrow.
    const burst = runUntil(state, () => boss.state === "rising");
    expect(burst.filter((event) => event.type === "burrow-burst")).toHaveLength(1);
    expect(bulletAntDamage(boss, 10)).toBe(0);
    expect(simOf("bulletant").harmless?.(boss)).toBe(true);
    const events = runUntil(state, () => boss.state === "roaring");
    expect(boss.y).toBeCloseTo(TOP, 0);
    expect(events.filter((event) => event.type === "boss-roar")).toHaveLength(1);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    runUntil(state, () => boss.state === "stalking");
    expect(cryLengthOf(boss)).toBeNull();
    expect(simOf("bulletant").harmless?.(boss)).toBe(false);
    expect(bulletAntDamage(boss, 10)).toBe(10 * BOSS.closedDamage);
  });

  test("stalks Seven from a place to his side and over him, and looks at him; the bot keeps away from her", () => {
    const { state, boss } = afterEntrance();
    state.player.x = -100;
    state.player.y = -200;
    for (let tick = 0; tick < 0.5 * TICKS_PER_SECOND; tick++) step(state, NO_INPUT);
    expect(boss.y).toBeGreaterThan(state.player.y);
    expect(Math.hypot(boss.aimX, boss.aimY)).toBeCloseTo(1);
    // She looks down at Seven.
    expect(boss.aimY).toBeLessThan(0);
    expect(botKeepOf(boss)).toBe(BOSS.stalk.keep);
  });

  test("her sprint: a lane from edge to edge through Seven; it follows him until it locks; she runs out of the field", () => {
    const { state, boss } = afterEntrance();
    state.player.x = 100;
    state.player.y = -150;
    runUntil(state, () => boss.state === "aiming");
    const before = sprintMark(boss);
    expect(before?.locked).toBe(false);
    expect(before?.sprinting).toBe(false);
    // The lane follows Seven while it is not locked.
    state.player.x = 0;
    step(state, NO_INPUT);
    const line = lineOf(boss)!;
    const across = (0 - line.x) * line.aimY - (-150 - line.y) * line.aimX;
    expect(Math.abs(across)).toBeLessThan(1);
    // The lane reaches the edge of the field.
    const mark = sprintMark(boss)!;
    const edge =
      Math.abs(mark.to.x) >= FIELD.width / 2 - 1 || Math.abs(mark.to.y) >= FIELD.height / 2 - 1;
    expect(edge).toBe(true);
    runUntil(state, () => sprintMark(boss)?.locked === true);
    // A locked lane does not follow him.
    const locked = { aimX: boss.aimX, aimY: boss.aimY };
    state.player.x = 400;
    step(state, NO_INPUT);
    expect(boss.aimX).toBe(locked.aimX);
    const events = runUntil(state, () => boss.state === "sprinting");
    expect(events.some((event) => event.type === "bullet-sprint")).toBe(true);
    runUntil(state, () => boss.state !== "sprinting");
    // She is out of the field, and she comes back in at the same edge for her next sprint.
    expect(Math.abs(boss.x) > FIELD.width / 2 || Math.abs(boss.y) > FIELD.height / 2).toBe(true);
    expect(boss.state).toBe("turning");
    expect(botKeepOf(boss)).toBe(BOSS.stalk.keep);
    const brake = runUntil(state, () => boss.state === "aiming");
    expect(brake.some((event) => event.type === "bullet-brake")).toBe(true);
    expect(Math.abs(boss.x)).toBeLessThanOrEqual(FIELD.width / 2 - BOSS.sprint.inset + 0.5);
    expect(Math.abs(boss.y)).toBeLessThanOrEqual(FIELD.height / 2 - BOSS.sprint.inset + 0.5);
  });

  test("after her run of sprints she comes in over the top, shoots a salvo, and pants near the top, away from Seven", () => {
    const { state, boss } = afterEntrance();
    state.player.x = 300;
    state.player.y = -250;
    runUntil(state, () => boss.state === "returning", 30);
    expect(boss.y).toBeGreaterThan(FIELD.height / 2);
    expect(boss.x).toBe(-BOSS.sprint.pantSide);
    runUntil(state, () => boss.state === "rearing");
    expect(boss.y).toBeCloseTo(BOSS.sprint.pantY);
    let shots = 0;
    while (boss.state !== "panting") {
      shots += step(state, NO_INPUT).filter((event) => event.type === "venom-shot").length;
    }
    expect(shots).toBe(BOSS.phases[1].shots);
    // She pants: her weak spot. Her body still hurts, but she is far from Seven, and the bot keeps away.
    expect(bulletAntDamage(boss, 10)).toBe(10 * BOSS.openDamage);
    expect(simOf("bulletant").harmless?.(boss)).toBe(false);
    expect(botKeepOf(boss)).toBe(BOSS.stalk.keep);
    expect(lineOf(boss)).toBeNull();
    runUntil(state, () => boss.state === "stalking");
  });

  test("her sting costs two spots", () => {
    const state = createState(1, BOSS_WAVES.bulletant);
    const boss = bossOf(state);
    runUntil(state, () => boss.state === "stalking");
    const spots = state.player.spots;
    state.player.x = boss.x;
    state.player.y = boss.y;
    step(state, NO_INPUT);
    expect(state.player.spots).toBe(spots - BOSS.stingSpots);
  });

  test("her head and her sting reach out of the circle of her body", () => {
    const { boss } = afterEntrance();
    boss.aimX = 0;
    boss.aimY = -1;
    const [head, tail] = bulletAntParts(boss);
    expect(head?.y).toBeCloseTo(boss.y - BOSS.parts.head);
    expect(tail?.y).toBeCloseTo(boss.y + BOSS.parts.tail);
  });

  test("a way leaves the field at its edge, a little past it", () => {
    expect(exitOf({ x: 0, y: 0 }, 1, 0, 50)).toEqual({ x: FIELD.width / 2 + 50, y: 0 });
    expect(exitOf({ x: 0, y: 0 }, 0, -1, 0)).toEqual({ x: 0, y: -FIELD.height / 2 });
  });

  test("her salvo: she turns her back on Seven, and drops of venom fly from her sting at him", () => {
    const { state, boss } = afterEntrance();
    state.player.x = 0;
    state.player.y = -200;
    runUntil(state, () => boss.state === "rearing", 30);
    runUntil(state, () => boss.state === "spraying");
    // Her head points away from Seven.
    expect(boss.aimY).toBeGreaterThan(0);
    const shots: SimEvent[] = [];
    while (boss.state === "spraying") {
      shots.push(...step(state, NO_INPUT).filter((event) => event.type === "venom-shot"));
    }
    expect(shots).toHaveLength(BOSS.phases[1].shots);
    for (const drop of state.drops) expect(drop.speedY).toBeLessThan(0);
  });

  test("her rage: the less life, the faster", () => {
    const { state, boss } = afterEntrance();
    expect(rageOf(boss)).toBe(1);
    hurtTo(state, boss, 0.5);
    expect(rageOf(boss)).toBeCloseTo(1 + BOSS.rage * 0.5);
  });

  test("at 2/3 of her life she rages; then her runs have more sprints, and in phase 3 her salvo more shots", () => {
    const { state, boss } = afterEntrance();
    const events = hurtTo(state, boss, 0.6);
    expect(events.some((event) => event.type === "boss-rage")).toBe(true);
    expect(boss.state).toBe("raging");
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    const sprintsOfRun = () => {
      let sprints = 0;
      while (boss.state !== "returning") {
        sprints += step(state, NO_INPUT).filter((event) => event.type === "bullet-sprint").length;
      }
      return sprints;
    };
    expect(sprintsOfRun()).toBe(BOSS.phases[2].sprints);
    hurtTo(state, boss, 0.3);
    expect(boss.phase).toBe(3);
    runUntil(state, () => boss.state === "aiming", 30);
    expect(sprintsOfRun()).toBe(BOSS.phases[3].sprints);
    let shots = 0;
    runUntil(state, () => boss.state === "spraying", 30);
    while (boss.state === "spraying") {
      shots += step(state, NO_INPUT).filter((event) => event.type === "venom-shot").length;
    }
    expect(shots).toBe(BOSS.phases[3].shots);
  });

  test("dies, and its shower of pollen falls only when it bursts", () => {
    const { state, boss } = afterEntrance();
    const events: SimEvent[] = [];
    hurt(state, boss, boss.hitPoints, events);
    expect(events.some((event) => event.type === "enemy-died" && event.kind === "bulletant")).toBe(
      true,
    );
    expect(state.dropped).toBe(0);
    state.over = "won";
    runUntil(state, () => state.dropped > 0, BOSS_DEATH.blastSeconds + 0.1);
  });
});
