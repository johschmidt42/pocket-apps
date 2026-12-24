import { describe, expect, it } from "vitest";
import { FIRST_ANTS } from "../content/waves.ts";
import { SEED_SHOOTER, seedsOf } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import type { Gun } from "./play-testing.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";

const { rapid, drawn } = SEED_SHOOTER.triggers;
const FIRE = { ...NO_INPUT, fire: true };
const PLAIN_DAMAGE = seedsOf(1).damage;

/** A game with no enemy near Seven, and this gun. */
function gameWith(gun: Gun): GameState {
  const state = createState(1, { ants: FIRST_ANTS });
  Object.assign(state.player, { primary: "seeds", weapon: "seeds", immortal: true, ...gun });
  state.enemies = [];
  return state;
}

/** Plays this time with the button held or not. The drum stays full with `full`. Returns the events. */
function run(state: GameState, seconds: number, fire: boolean, full = false): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    if (full) state.player.gauges.seeds.rounds = 20;
    state.enemies = [];
    events.push(...step(state, fire ? FIRE : NO_INPUT));
  }
  return events;
}

const shotsOf = (events: SimEvent[]) => events.filter(({ type }) => type === "seed-shot").length;
const typesOf = (events: SimEvent[]) => events.map(({ type }) => type);

/** One column of ants in front of Seven: the nearest one has the first number of hit points. */
function gameWithAnts(gun: Gun, hitPoints: readonly number[]) {
  const state = createState(1, {
    ants: { ...FIRST_ANTS, columns: 1, rows: hitPoints.length, swayDistance: 0 },
  });
  Object.assign(state.player, { primary: "seeds", weapon: "seeds", immortal: true, ...gun });
  for (const ant of state.enemies) Object.assign(ant, { state: "formation" });
  step(state, NO_INPUT);
  const column = [...state.enemies].sort((a, b) => a.y - b.y);
  column.forEach((ant, index) => {
    ant.hitPoints = hitPoints[index]!;
  });
  state.player.x = column[0]!.x;
  return state;
}

describe("the rapid fire", () => {
  it("fires faster the longer Seven fires, and more with each step", () => {
    const shots = (gun: Gun) => {
      const state = gameWith(gun);
      const first = shotsOf(run(state, 2, true, true));
      return { first, warm: shotsOf(run(state, 4, true, true)) / 2, state };
    };
    const plain = shots({});
    const one = shots({ trigger: "rapid", triggerStep: 1 });
    const three = shots({ trigger: "rapid", triggerStep: 3 });
    expect(plain.warm).toBeCloseTo(plain.first, 0);
    expect(one.warm).toBeGreaterThan(one.first);
    expect(one.warm / plain.warm).toBeGreaterThan(1.08);
    expect(three.warm).toBeGreaterThan(one.warm);
    expect(three.warm / plain.warm).toBeLessThan(1 + rapid.faster[2]! + 0.05);
    expect(three.state.player.triggerPull).toBe(1);
  });

  it("is cold again soon after a pause, and an empty drum is a pause", () => {
    const state = gameWith({ trigger: "rapid", triggerStep: 1 });
    run(state, rapid.warmSeconds, true, true);
    expect(state.player.triggerPull).toBeCloseTo(1);
    run(state, rapid.coldSeconds, false);
    expect(state.player.triggerPull).toBeCloseTo(0);
    run(state, rapid.warmSeconds, true, true);
    let emptied = false;
    while (!emptied) emptied = typesOf(run(state, 1 / 60, true)).includes("drum-empty");
    run(state, 0.3, true);
    expect(state.player.triggerPull).toBeLessThan(0.7);
  });

  it("does not multiply with the rush of sugar: the faster one counts", () => {
    const shots = (gun: Gun) => {
      const state = gameWith(gun);
      state.player.triggerPull = 1;
      state.player.rushTicks = 600;
      return shotsOf(run(state, 3, true, true));
    };
    expect(shots({ trigger: "rapid", triggerStep: 3 })).toBe(shots({}));
  });

  it("lets its stones glow when the gun is warm, and a stone with a glow of its own keeps it", () => {
    const state = gameWith({ trigger: "rapid", triggerStep: 1 });
    run(state, 0.2, true, true);
    expect(state.seeds[0]!.glow).toBeUndefined();
    run(state, 2, true, true);
    expect(state.seeds.at(-1)!.glow).toMatchObject({ kind: "warm" });
  });
});

describe("the drawn shot", () => {
  it("is ready after a rest, tells it once, and its next stone is large and strong", () => {
    const state = gameWith({ trigger: "drawn", triggerStep: 1 });
    const events = run(state, drawn.restSeconds + 1, false);
    expect(typesOf(events).filter((type) => type === "trigger-drawn")).toHaveLength(1);
    const shot = run(state, 1 / 60, true);
    expect(typesOf(shot)).toEqual(expect.arrayContaining(["drawn-shot", "seed-shot"]));
    const [big] = state.seeds;
    expect(big).toMatchObject({ drawn: true });
    expect(big!.damage).toBeCloseTo(PLAIN_DAMAGE * drawn.damage[0]!);
    expect(big!.radius).toBeCloseTo(seedsOf(1).radius * drawn.size);
    // The next stones are plain ones: he does not rest.
    expect(typesOf(run(state, 1, true, true))).not.toContain("drawn-shot");
    expect(state.seeds.at(-1)!.damage).toBeCloseTo(PLAIN_DAMAGE);
  });

  it("does more damage with each step", () => {
    const damageAt = (triggerStep: number) => {
      const state = gameWith({ trigger: "drawn", triggerStep });
      run(state, 2, false);
      run(state, 1 / 60, true);
      return state.seeds[0]!.damage / PLAIN_DAMAGE;
    };
    expect([1, 2, 3].map((triggerStep) => Math.round(damageAt(triggerStep)))).toEqual(drawn.damage);
  });

  it("is ready when an empty drum is full again, also while he holds the button", () => {
    const state = gameWith({ trigger: "drawn", triggerStep: 1 });
    let events: SimEvent[] = [];
    while (!typesOf(events).includes("drum-empty")) events = run(state, 1 / 60, true);
    const after = typesOf(run(state, 6, true));
    expect(after.indexOf("trigger-drawn")).toBeGreaterThanOrEqual(0);
    expect(after.indexOf("drawn-shot")).toBeGreaterThanOrEqual(after.indexOf("trigger-drawn"));
  });

  it("flies on through the enemies that it kills, and stops at one that stands", () => {
    const state = gameWithAnts({ trigger: "drawn", triggerStep: 1 }, [1, 1, 4000]);
    state.player.triggerPull = 1;
    step(state, FIRE);
    for (let tick = 0; tick < 70 && state.seeds.length > 0; tick++) step(state, NO_INPUT);
    expect(state.enemies).toHaveLength(1);
    expect(state.enemies[0]!.hitPoints).toBeCloseTo(4000 - PLAIN_DAMAGE * drawn.damage[0]!);
    expect(state.seeds).toEqual([]);
  });

  it("splits only at the first enemy that stands", () => {
    const state = gameWithAnts(
      { trigger: "drawn", triggerStep: 1, core: "split", coreStep: 1 },
      [1, 4000],
    );
    state.player.triggerPull = 1;
    step(state, FIRE);
    const types: string[] = [];
    let splinters = 0;
    for (let tick = 0; tick < 70 && splinters === 0; tick++) {
      types.push(...typesOf(step(state, NO_INPUT)));
      splinters = state.seeds.filter(({ kind }) => kind === "splinter").length;
    }
    // The first ant is dead, and the stone flew on through it.
    expect(state.enemies).toHaveLength(1);
    expect(types).toContain("seed-pierce");
    expect(splinters).toBeGreaterThan(0);
  });

  it("is never a power shot of the long barrel, and the count of the power shots waits for it", () => {
    const { step: last, every } = SEED_SHOOTER.barrels.long.power;
    const state = gameWith({ trigger: "drawn", triggerStep: 1, barrel: "long", barrelStep: last });
    state.player.powerCount = every - 1;
    state.player.triggerPull = 1;
    expect(typesOf(run(state, 1 / 60, true, true))).not.toContain("power-shot");
    expect(state.player.powerCount).toBe(every - 1);
    const next = typesOf(run(state, 1, true, true));
    expect(next).toContain("power-shot");
    expect(next).not.toContain("drawn-shot");
  });

  it("leaves a blast stone of the finale drum as it is, and the small stones of the fan stay plain", () => {
    const blast = gameWith({ trigger: "drawn", triggerStep: 1, drum: "finale", drumStep: 1 });
    blast.player.gauges.seeds.rounds = 1;
    blast.player.triggerPull = 1;
    expect(typesOf(step(blast, FIRE))).not.toContain("drawn-shot");
    expect(blast.seeds[0]).toMatchObject({ finale: true });
    const fan = gameWith({ trigger: "drawn", triggerStep: 1, top: "fan", topStep: 1 });
    fan.player.triggerPull = 1;
    step(fan, FIRE);
    expect(fan.seeds.filter((seed) => seed.drawn === true)).toHaveLength(1);
    expect(fan.seeds.filter((seed) => seed.side === true)).toHaveLength(2);
  });
});

it("the plain trigger never pulls", () => {
  const state = gameWith({});
  expect(typesOf(run(state, 3, false))).not.toContain("trigger-drawn");
  run(state, 1, true);
  expect(state.player.triggerPull).toBe(0);
});
