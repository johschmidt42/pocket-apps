import { describe, expect, it } from "vitest";
import { GREEN_KNIGHT as BOSS } from "../content/greenknight.ts";
import type { SimEvent } from "./events.ts";
import {
  breakKnightPlate,
  greenKnightDamage,
  greenKnightSparks,
  hitKnight,
  isKnightWeak,
  knightPlatesLeft,
  plateStage,
  wearKnight,
} from "./greenknight-armor.ts";
import { knightPlatePlace, swordCircles } from "./greenknight-body.ts";
import { greenKnightAttack, greenKnightFight, greenKnightPhase } from "./greenknight-testing.ts";
import type { GreenKnight } from "./state.ts";
import { runUntil } from "./testing.ts";

const knight = (): GreenKnight => greenKnightPhase(1).boss;

/** The damage of a hit of 100 on this plate. */
function damageOn(boss: GreenKnight, plate: Parameters<typeof knightPlatePlace>[1]): number {
  hitKnight(boss, knightPlatePlace(boss, plate), 100);
  return greenKnightDamage(boss, 100);
}

describe("the armor of the Green Knight", () => {
  it("a whole plate takes a half of a hit and makes sparks: his bare body takes more", () => {
    const boss = knight();
    expect(damageOn(boss, "helm")).toBeCloseTo(100 * BOSS.damage.plate);
    breakKnightPlate(boss, "helm", []);
    expect(damageOn(boss, "helm")).toBeCloseTo(100 * BOSS.damage.bare);
    expect(greenKnightSparks(boss)).toBe(false);
    expect(knightPlatesLeft(boss)).toBe(4);
  });

  it("a plate cracks two times, and then it breaks off", () => {
    const boss = knight();
    const events: SimEvent[] = [];
    const stages: number[] = [];
    for (let hit = 0; hit < 5; hit++) {
      hitKnight(boss, knightPlatePlace(boss, "croup"), BOSS.plates.croup.hitPoints * 0.21);
      wearKnight(boss, events);
      stages.push(plateStage(boss, "croup"));
    }
    expect(stages).toEqual([0, 1, 1, 2, 3]);
    expect(events.map(({ type }) => type)).toEqual([
      "greenknight-crack",
      "greenknight-crack",
      "greenknight-plate",
    ]);
    // More hits there change nothing.
    hitKnight(boss, knightPlatePlace(boss, "croup"), 500);
    wearKnight(boss, events);
    expect(events).toHaveLength(3);
  });

  it("one hit wears a plate one time", () => {
    const boss = knight();
    hitKnight(boss, knightPlatePlace(boss, "left"), 100);
    wearKnight(boss, []);
    wearKnight(boss, []);
    expect(boss.plates.left.wear).toBe(100);
  });

  it("nothing finds him in his entrance", () => {
    const { boss } = greenKnightFight();
    expect(damageOn(boss, "helm")).toBe(0);
    expect(greenKnightSparks(boss)).toBe(false);
    wearKnight(boss, []);
    expect(boss.plates.helm.wear).toBe(0);
  });

  it("in a ride his back is open, but not his head", () => {
    const { state, boss } = greenKnightAttack(1, "joust");
    runUntil(state, () => boss.state === "riding");
    expect(damageOn(boss, "croup")).toBeCloseTo(100 * BOSS.damage.behind);
    expect(damageOn(boss, "collar")).toBeCloseTo(100 * BOSS.damage.plate);
    runUntil(state, () => boss.state === "returning");
    expect(damageOn(boss, "collar")).toBeCloseTo(100 * BOSS.damage.tired);
  });

  it("while he sings his wings are up: his back is open", () => {
    const { state, boss } = greenKnightAttack(2, "song");
    runUntil(state, () => boss.state === "singing");
    expect(damageOn(boss, "left")).toBeCloseTo(100 * BOSS.damage.song);
    expect(damageOn(boss, "helm")).toBeCloseTo(100 * BOSS.damage.plate);
  });

  it("high in the air a hit counts little", () => {
    const boss = knight();
    boss.air = 0.5;
    expect(damageOn(boss, "helm")).toBeCloseTo(100 * BOSS.damage.air);
    expect(greenKnightSparks(boss)).toBe(true);
  });

  it("a stone on his blade counts for the parry, but not while the blade sticks", () => {
    const { state, boss } = greenKnightAttack(1, "sword");
    runUntil(state, () => boss.state === "winding");
    const tip = () => swordCircles(boss).at(-1)!;
    hitKnight(boss, tip(), 100);
    expect(greenKnightDamage(boss, 100)).toBeCloseTo(100 * BOSS.damage.sword);
    wearKnight(boss, []);
    expect(boss.parried).toBe(100);
    boss.parried = 0;
    runUntil(state, () => boss.state === "stuck");
    hitKnight(boss, tip(), 100);
    wearKnight(boss, []);
    expect(boss.parried).toBe(0);
    expect(isKnightWeak(boss)).toBe(false);
  });
});
