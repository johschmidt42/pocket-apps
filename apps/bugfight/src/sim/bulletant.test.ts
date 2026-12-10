import { describe, expect, test } from "vitest";
import { BULLET_ANT as BOSS } from "../content/minibosses.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { entryStart } from "./boss.ts";
import { cryLengthOf } from "./boss-bar.ts";
import {
  bulletAntDamage,
  bulletAntParts,
  isBulletAntHarmless,
  rageOf,
  sprintMark,
} from "./bulletant.ts";
import { botKeepOf, lineOf } from "./enemy-kinds.ts";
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
  test("sits on the floor, which comes with the ground; she sees Seven, lifts off, cries out: nothing hurts her before", () => {
    const { state, boss } = fight();
    expect(boss.y).toBe(entryStart(BOSS));
    step(state, NO_INPUT);
    expect(boss.state).toBe("entering");
    runUntil(state, () => boss.state === "noticing");
    expect(boss.y).toBe(BOSS.entrance.floorY);
    expect(bulletAntDamage(boss, 10)).toBe(0);
    expect(isBulletAntHarmless(boss)).toBe(true);
    const events = runUntil(state, () => boss.state === "roaring");
    expect(boss.y).toBeCloseTo(TOP, 0);
    expect(events.filter((event) => event.type === "boss-roar")).toHaveLength(1);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    runUntil(state, () => boss.state === "stalking");
    expect(cryLengthOf(boss)).toBeNull();
    expect(isBulletAntHarmless(boss)).toBe(false);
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

  test("her sprint: its line shows, then she shoots along it through the place of Seven, and pants: her weak spot", () => {
    const { state, boss } = afterEntrance();
    state.player.x = 100;
    state.player.y = -150;
    runUntil(state, () => boss.state === "aiming");
    const mark = sprintMark(boss);
    expect(mark?.sprinting).toBe(false);
    const line = lineOf(boss);
    expect(line).not.toBeNull();
    if (line === null || mark === null) return;
    // The line goes through the place of Seven, and she stops at his height.
    const across = (100 - line.x) * line.aimY - (-150 - line.y) * line.aimX;
    expect(Math.abs(across)).toBeLessThan(1);
    expect(mark.to.y).toBeCloseTo(-150);
    const events = runUntil(state, () => boss.state === "sprinting");
    expect(events.some((event) => event.type === "bullet-sprint")).toBe(true);
    expect(sprintMark(boss)?.sprinting).toBe(true);
    const brake = runUntil(state, () => boss.state !== "sprinting");
    expect(brake.some((event) => event.type === "bullet-brake")).toBe(true);
    expect(boss.state).toBe("panting");
    expect(boss.x).toBeCloseTo(mark.to.x);
    expect(boss.y).toBeCloseTo(mark.to.y);
    // She pants: her weak spot, and her sting hangs limp.
    expect(bulletAntDamage(boss, 10)).toBe(10 * BOSS.openDamage);
    expect(isBulletAntHarmless(boss)).toBe(true);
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

  test("on her way down, her sprint ends at the height of Seven, also when he is low", () => {
    const { state, boss } = afterEntrance();
    state.player.x = 0;
    state.player.y = -400;
    runUntil(state, () => boss.state === "aiming");
    expect(sprintMark(boss)?.to.y).toBeCloseTo(Math.max(-400, BOSS.sprint.lowest));
  });

  test("on her way up, she sprints past Seven, in the field", () => {
    const { state, boss } = afterEntrance();
    boss.x = 0;
    boss.y = -300;
    state.player.x = 0;
    state.player.y = 100;
    // Seven over her: her next sprint goes up, past him.
    boss.attackTicks = 1;
    runUntil(state, () => boss.state === "aiming");
    const mark = sprintMark(boss);
    expect(mark?.to.y).toBeGreaterThan(100);
    expect(mark?.to.y).toBeLessThanOrEqual(FIELD.height / 2 - BOSS.sprint.edge);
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

  test("at 2/3 of her life she rages, and then sprints twice in a row; in phase 3 three times, and her salvo has five shots", () => {
    const { state, boss } = afterEntrance();
    const events = hurtTo(state, boss, 0.6);
    expect(events.some((event) => event.type === "boss-rage")).toBe(true);
    expect(boss.state).toBe("raging");
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    runUntil(state, () => boss.state === "panting", 30);
    expect(boss.fired).toBe(2);
    hurtTo(state, boss, 0.3);
    expect(boss.phase).toBe(3);
    runUntil(state, () => boss.state === "panting", 30);
    expect(boss.fired).toBe(3);
    let shots = 0;
    runUntil(state, () => boss.state === "spraying", 30);
    while (boss.state === "spraying") {
      shots += step(state, NO_INPUT).filter((event) => event.type === "venom-shot").length;
    }
    expect(shots).toBe(BOSS.phases[3].shots);
  });

  test("dies with a shower of pollen", () => {
    const { state, boss } = afterEntrance();
    const events: SimEvent[] = [];
    hurt(state, boss, boss.hitPoints, events);
    expect(events.some((event) => event.type === "enemy-died" && event.kind === "bulletant")).toBe(
      true,
    );
    expect(state.dropped).toBeGreaterThan(0);
  });
});
