import { describe, expect, it } from "vitest";
import { KNIGHT_SHIELD, KNIGHT_SQUIRE } from "../content/greenknight.ts";
import type { SimEvent } from "./events.ts";
import {
  callSquires,
  isShieldHarmless,
  isShieldStowed,
  isSquireHarmless,
  moveShield,
  moveSquire,
  shieldClear,
  shieldOf,
  squiresOf,
  takeShield,
  throwShield,
} from "./greenknight-court.ts";
import { greenKnightAttack, greenKnightPhase } from "./greenknight-testing.ts";
import { hurt } from "./hits.ts";
import type { KnightShield } from "./state.ts";
import { runUntil } from "./testing.ts";

/** Phase 4, with his shield. The boss does nothing for a while. */
function withShield() {
  const { state, boss } = greenKnightPhase(4);
  const shield = shieldOf(state)!;
  return { state, boss, shield };
}

/** Moves the shield until this is true. Returns the events. */
function fly(
  state: Parameters<typeof moveShield>[0],
  shield: KnightShield,
  done: () => boolean,
): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < 4000; tick++) {
    if (done()) return events;
    moveShield(state, shield, events);
  }
  throw new Error("The shield did not get there.");
}

describe("the squires of the Green Knight", () => {
  it("leap in from both sides, salute one time, and then leap at Seven again and again", () => {
    const { state } = greenKnightPhase(3);
    const events: SimEvent[] = [];
    callSquires(state, events);
    const [first, second] = squiresOf(state);
    expect([first!.x < -800, second!.x > 800]).toEqual([true, true]);
    expect(events).toHaveLength(4);
    // Seven is not at rest for the squires: they are close now.
    const seen = new Set<string>();
    const run = (until: () => boolean) => {
      for (let tick = 0; tick < 2000 && !until(); tick++) {
        first!.stateTicks += 1;
        moveSquire(state, first!, events);
        seen.add(`${first!.state}${isSquireHarmless(first!) ? " high" : ""}`);
      }
    };
    run(() => first!.state === "saluting");
    run(() => first!.state === "hopping");
    const before = Math.hypot(first!.x - state.player.x, first!.y - state.player.y);
    run(() => first!.state === "resting");
    const after = Math.hypot(first!.x - state.player.x, first!.y - state.player.y);
    expect(after).toBeLessThan(before);
    run(() => first!.state === "hopping");
    expect([...seen].sort()).toEqual(["hopping", "hopping high", "resting", "saluting"]);
  });

  it("wait for their turn, and never more than four are there", () => {
    const { state } = greenKnightPhase(3);
    callSquires(state, []);
    callSquires(state, []);
    const squires = squiresOf(state);
    expect(squires).toHaveLength(4);
    const last = squires.at(-1)!;
    const { delayTicks, x } = last;
    moveSquire(state, last, []);
    expect(last.delayTicks).toBe(delayTicks - 1);
    expect(last.x).toBe(x);
  });

  it("a squire exactly at the place of Seven leaps on the spot", () => {
    const { state } = greenKnightPhase(3);
    callSquires(state, []);
    const squire = squiresOf(state)[0]!;
    Object.assign(squire, { state: "resting", x: state.player.x, y: state.player.y });
    squire.stateTicks = KNIGHT_SQUIRE.restSeconds * 1000;
    moveSquire(state, squire, []);
    expect([squire.state, squire.toX]).toEqual(["hopping", state.player.x]);
    squire.state = "waiting";
    moveSquire(state, squire, []);
    expect(squire.state).toBe("waiting");
  });
});

describe("the shield of the Green Knight", () => {
  it("is in front of him while he stands, and on his back in his other moments", () => {
    const { state, boss, shield } = withShield();
    moveShield(state, shield, []);
    expect(shield.state).toBe("held");
    expect(Math.hypot(shield.x - boss.x, shield.y - boss.y)).toBeCloseTo(200);
    expect([isShieldStowed(shield), isShieldHarmless(shield)]).toEqual([false, true]);
    expect(shieldClear(shield)).toBe(0);
    boss.state = "singing";
    moveShield(state, shield, []);
    expect(shield.state).toBe("stowed");
    expect([shield.x, shield.y]).toEqual([boss.x, boss.y]);
    expect([isShieldStowed(shield), shieldClear(shield)]).toEqual([true, 1]);
    shield.stateTicks = 100;
    expect(shieldClear(shield)).toBe(0);
    takeShield(state, boss);
    expect(state.enemies.filter(({ kind }) => kind === "knightshield")).toHaveLength(1);
    shield.state = "waiting";
    moveShield(state, shield, []);
    expect(isShieldStowed(shield)).toBe(true);
  });

  it("bounces off the edges, a little to Seven each time, and comes back to him", () => {
    const { state, boss, shield } = withShield();
    moveShield(state, shield, []);
    const events: SimEvent[] = [];
    throwShield(state, boss, events);
    expect([isShieldHarmless(shield), shieldClear(shield)]).toEqual([false, 1]);
    events.push(...fly(state, shield, () => shield.state === "homing"));
    const bounces = events.filter(({ type }) => type === "greenknight-ricochet");
    expect(bounces).toHaveLength(KNIGHT_SHIELD.bounces + 1);
    // Out of the field he cannot take it: it waits.
    const { x } = boss;
    boss.x = 2000;
    const before = shield.x;
    moveShield(state, shield, events);
    expect(shield.x).toBe(before);
    boss.x = x;
    const caught = fly(state, shield, () => shield.state === "stowed");
    expect(caught.map(({ type }) => type)).toContain("greenknight-catch");
  });

  it("does not turn to Seven at a bounce near him: that is not fair", () => {
    const { state, shield } = withShield();
    Object.assign(state.player, { x: 600, y: -100 });
    Object.assign(shield, { state: "flying", x: 735, y: 0, aimX: 1, aimY: 0, bounces: 0 });
    fly(state, shield, () => shield.bounces === 1);
    expect([shield.aimX, shield.aimY]).toEqual([-1, 0]);
    Object.assign(shield, { x: 0, y: 385, aimX: 0, aimY: 1 });
    fly(state, shield, () => shield.bounces === 2);
    expect(shield.aimX).toBeGreaterThan(0.2);
    expect(shield.aimY).toBeLessThan(0);
  });

  it("breaks in front of him: he staggers", () => {
    const { state, boss } = greenKnightAttack(4, "shield");
    runUntil(state, () => boss.state === "aiming" && shieldOf(state)?.state === "held");
    const events: SimEvent[] = [];
    hurt(state, shieldOf(state)!, 100_000, events);
    expect(events.map(({ type }) => type)).toContain("greenknight-shield");
    expect(boss.state).toBe("reeling");
    runUntil(state, () => boss.state === "guarding");
    expect(shieldOf(state)).toBeUndefined();
  });

  it("breaks in its throw while he sings: he does not stagger", () => {
    const { state, boss, shield } = withShield();
    throwShield(state, boss, []);
    boss.state = "singing";
    hurt(state, shield, 100_000, []);
    expect(boss.state).toBe("singing");
  });

  it("without him or without a shield, nothing moves", () => {
    const { state, boss, shield } = withShield();
    state.enemies = [shield];
    const { x } = shield;
    moveShield(state, shield, []);
    expect(shield.x).toBe(x);
    hurt(state, shield, 100_000, []);
    state.enemies = [];
    const events: SimEvent[] = [];
    throwShield(state, boss, events);
    expect(events).toHaveLength(0);
  });
});
