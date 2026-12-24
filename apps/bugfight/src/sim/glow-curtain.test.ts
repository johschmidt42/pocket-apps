import { describe, expect, it } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { GLOW_CURTAIN, type CurtainPlan } from "../content/glow-curtain.ts";
import { fightCurtain } from "./bot-curtain.ts";
import { caveGroundOf, caveHurts } from "./cave-hazards.ts";
import type { Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import {
  areCurtainsOn,
  curtainHint,
  curtainPart,
  gapsOf,
  larvaAt,
  motherAt,
  preyAt,
  swayOf,
  touchesCurtain,
} from "./glow-curtain.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";

/** A level with these curtains at once, and no guest. The first one hangs at the height `y`. */
function level(plans: Partial<CurtainPlan>[], y = 200) {
  const wave = waveOfHazard("curtain");
  const curtains = plans.map((plan) => ({ at: 0, style: "still", spans: 5, ...plan }));
  const state = createState(1, { ...wave, glowCurtain: { curtains, crowds: [] } as never });
  Object.assign(state.player, { x: 700, y: -420 });
  run(state, (plans.length + 1) / TICKS_PER_SECOND);
  const { glowCurtain } = state.attacks;
  for (const curtain of glowCurtain.curtains) curtain.y = y;
  return { state, glowCurtain, curtain: glowCurtain.curtains[0]! };
}

function run(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++)
    events.push(...step(state, NO_INPUT));
  return events;
}

/** A stone of Seven at this place. */
function shoot(state: GameState, { x, y }: Point, damage = 999): SimEvent[] {
  state.seeds.push({
    ...{ x, y: y - 10, prevX: x, prevY: y - 10, speedX: 0, speedY: 900, radius: 6, damage },
    ...{ id: state.nextId++, hits: 0, pierce: 0, struck: [], ticks: 0 },
  } as never);
  return step(state, NO_INPUT);
}

function enemyAt(state: GameState, x: number, y: number): number {
  const id = state.nextId++;
  state.enemies.push({
    ...{ id, kind: "ant", x, y, prevX: x, prevY: y, hitPoints: 30, state: "floating" },
    ...{
      flash: 0,
      burn: 0,
      slot: 0,
      column: 0,
      row: 0,
      burning: 0,
      ticks: 0,
      speedX: 0,
      speedY: 0,
    },
  } as never);
  return id;
}

const types = (events: readonly SimEvent[]) => events.map(({ type }) => type);

describe("the glowing curtain", () => {
  it("does nothing in other levels", () => {
    const state = createState(1);
    expect(caveHurts(state)).toBe(false);
    expect(curtainPart(state)).toBe(0);
    expect(curtainHint(state)).toBeNull();
    expect(areCurtainsOn(state)).toBe(false);
    expect(caveGroundOf(state)).toBeNull();
    expect(touchesCurtain(state, { x: 0, y: 0 }, 9)).toBe(false);
    expect(fightCurtain(state, { x: 0, y: 0 }, 900)).toBeUndefined();
  });

  it("comes toward Seven, and its glue hurts him", () => {
    const { state, glowCurtain, curtain } = level([{}]);
    expect(curtainHint(state)).toBe("curtain");
    const from = curtain.y;
    expect(types(run(state, 0.5))).not.toContain("player-hit");
    expect(curtain.y).toBeCloseTo(from - GLOW_CURTAIN.speed / 2, 0);
    expect(caveGroundOf(state)!.travelled).toBeGreaterThan(0);
    curtain.y = -440;
    expect(types(run(state, 0.1))).toContain("player-hit");
    expect(glowCurtain.bitten).toBe(true);
  });

  it("opens a gap where Seven shoots a larva, and he flies through", () => {
    const { state, curtain } = level([{}]);
    const [, , middle] = curtain.spans;
    const events = shoot(state, larvaAt(curtain, middle!));
    expect(types(events)).toEqual(expect.arrayContaining(["curtain-hit", "curtain-falls"]));
    run(state, 0.2);
    const [gap] = gapsOf(curtain);
    expect(gap!.to - gap!.from).toBeCloseTo(middle!.half * 2);
    state.player.x = 0;
    curtain.y = -440;
    expect(types(run(state, 1))).not.toContain("player-hit");
  });

  it("makes one wide gap of two neighbors", () => {
    const { state, curtain } = level([{}]);
    for (const index of [1, 2, 4]) shoot(state, larvaAt(curtain, curtain.spans[index]!));
    run(state, 0.2);
    expect(gapsOf(curtain)).toHaveLength(2);
  });

  it("the threads that fall hit the enemies under them", () => {
    const { state, curtain } = level([{}]);
    const at = larvaAt(curtain, curtain.spans[2]!);
    const caught = enemyAt(state, at.x + 60, at.y + 60);
    const free = enemyAt(state, at.x + 600, at.y + 60);
    const events = [...shoot(state, at), ...run(state, 0.2)];
    expect(events).toContainEqual(
      expect.objectContaining({ type: "curtain-catches", killed: true }),
    );
    expect(state.enemies.map(({ id }) => id)).toEqual([free]);
    expect(caught).not.toBe(free);
  });

  it("frees a midge with a stone or with its larva, and pays for enough of them", () => {
    const { state, glowCurtain, curtain } = level([{ midges: [1, 2, 3] }]);
    expect(types(shoot(state, preyAt(curtain, curtain.spans[1]!)))).toContain("curtain-freed");
    expect(curtain.spans[1]!.fallTicks).toBeNull();
    shoot(state, larvaAt(curtain, curtain.spans[2]!));
    expect(glowCurtain.freed).toBe(2);
    glowCurtain.freed = GLOW_CURTAIN.goal - 1;
    glowCurtain.clock = 60 * TICKS_PER_SECOND;
    expect(types(shoot(state, preyAt(curtain, curtain.spans[3]!)))).toContain("curtain-goal");
    expect(curtainHint(state)).toBe("curtainGoal");
  });

  it("a firefly bursts, and all threads and enemies near it are gone", () => {
    const { state, curtain } = level([{ fireflies: [2] }, { fireflies: [2] }]);
    const near = preyAt(curtain, curtain.spans[2]!);
    enemyAt(state, near.x, near.y + 200);
    const events = shoot(state, near);
    // The burst reaches the firefly of the other curtain: it bursts too.
    expect(types(events).filter((type) => type === "curtain-burst")).toHaveLength(2);
    expect(types(events).filter((type) => type === "curtain-falls").length).toBeGreaterThan(3);
    expect(state.enemies).toHaveLength(0);
  });

  it("sways to both sides", () => {
    const { state, curtain } = level([{ style: "sway", side: -1 }]);
    run(state, 0.5);
    expect(swayOf(curtain)).toBeLessThan(-10);
    expect(swayOf({ ...curtain, style: "still" })).toBe(0);
  });

  it("closes a gap again, but never fully", () => {
    const { state, curtain } = level([{ style: "close" }], 400);
    shoot(state, larvaAt(curtain, curtain.spans[2]!));
    run(state, 1);
    const wide = () => {
      const [gap] = gapsOf(curtain);
      return gap!.to - gap!.from;
    };
    const open = wide();
    run(state, 6);
    expect(wide()).toBeCloseTo(open * (1 - GLOW_CURTAIN.close.most));
  });

  it("the big larva spins the threads again, until she is gone with her whole curtain", () => {
    const { state, glowCurtain, curtain } = level([{ mother: true }], 400);
    glowCurtain.clock = 40 * TICKS_PER_SECOND;
    expect(curtainHint(state)).toBe("curtainMother");
    const span = curtain.spans[3]!;
    shoot(state, larvaAt(curtain, span));
    const events = run(state, 7.5);
    expect(types(events)).toContain("curtain-spins");
    expect(span.fallTicks).toBeNull();
    expect(span.hitPoints).toBeLessThan(GLOW_CURTAIN.larva.hitPoints);
    const falls = shoot(state, motherAt(curtain, curtain.mother!));
    expect(types(falls)).toContain("curtain-mother-falls");
    expect(curtain.spans.every(({ fallTicks }) => fallTicks !== null)).toBe(true);
  });

  it("a larva swells and flings a drop of glue at Seven", () => {
    const { state, curtain } = level([{}], 100);
    state.player.x = 0;
    curtain.dripTicks = 1;
    run(state, 0.05);
    expect(curtain.spans[2]!.swellTicks).not.toBeNull();
    const events = run(state, GLOW_CURTAIN.drip.warn);
    expect(types(events)).toContain("curtain-flings");
    expect(state.drops[0]!.speedY).toBeLessThan(0);
  });

  it("asks for the midges after the first hint, and is won after the last curtain", () => {
    const { state, glowCurtain, curtain } = level([{}]);
    glowCurtain.clock = 8 * TICKS_PER_SECOND;
    expect(curtainHint(state)).toBe("curtainPrey");
    glowCurtain.clock = 20 * TICKS_PER_SECOND;
    expect(curtainHint(state)).toBeNull();
    expect(curtainPart(state)).toBeLessThan(1);
    curtain.y = -640;
    expect(types(run(state, 0.1))).toContain("curtain-ends");
    expect(curtainHint(state)).toBe("curtainEnds");
    expect(curtainPart(state)).toBe(1);
    run(state, 12);
    expect(state.over).toBe("won");
    expect(areCurtainsOn(state)).toBe(false);
  });

  it("the bot flies to a midge, to the big larva, and through a gap", () => {
    const { state, curtain } = level([{ midges: [1] }], 300);
    state.player.x = -300;
    const want = { x: 0, y: -140 };
    expect(fightCurtain(state, want, 900)!.x).toBeCloseTo(preyAt(curtain, curtain.spans[1]!).x, -2);
    expect(touchesCurtain(state, larvaAt(curtain, curtain.spans[1]!), 9)).toBe(true);
    shoot(state, larvaAt(curtain, curtain.spans[3]!));
    run(state, 0.3);
    curtain.y = -170;
    const [gap] = gapsOf(curtain);
    const { x } = fightCurtain(state, want, 900)!;
    expect(x).toBeGreaterThan(gap!.from);
    expect(x).toBeLessThan(gap!.to);
    const other = level([{ mother: true }], 400);
    expect(fightCurtain(other.state, want, 900)!.x).toBeLessThan(0);
    // No curtain is there yet.
    other.glowCurtain.curtains = [];
    expect(fightCurtain(other.state, { x: 700, y: 0 }, 900)!.x).toBeCloseTo(700, -2);
  });
});
