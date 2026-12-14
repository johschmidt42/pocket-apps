import { describe, expect, it } from "vitest";
import { SEED_SHOOTER, type SeedBarrel } from "../content/weapons.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import { sideStones } from "./attachment.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import type { Gun } from "./play-testing.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";

const FIRE: Input = { ...NO_INPUT, fire: true };
const { fan, crank } = SEED_SHOOTER;

/** A game with some ants that do not move, and Seven with this gun far at the side of them. */
function game(gun: Partial<GameState["player"]>, ants = 1): GameState {
  const state = createState(1, {
    ants: { ...FIRST_ANTS, columns: ants, rows: 1, swayDistance: 0 },
  });
  for (const ant of state.enemies) ant.state = "formation";
  step(state, NO_INPUT);
  Object.assign(state.player, { primary: "seeds", weapon: "seeds", x: 600, ...gun });
  return state;
}

function run(state: GameState, seconds: number, input: Input = FIRE): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    events.push(...step(state, input));
  }
  return events;
}

const shots = (events: SimEvent[]) => events.filter(({ type }) => type === "seed-shot").length;

describe("the fan on the barrel", () => {
  /** The stones of one shot: the ones of the barrel, and the two of the fan. */
  const shot = (gun: Gun) => {
    const state = game({ top: "fan", ...gun });
    const { rounds } = state.player.gauges.seeds;
    step(state, FIRE);
    expect(state.player.gauges.seeds.rounds).toBe(rounds - 1);
    return {
      main: state.seeds.filter(({ side }) => side !== true),
      side: state.seeds.filter(({ side }) => side === true),
    };
  };

  it.each([1, 2, 3])("throws two small stones to the sides with each shot (step %i)", (topStep) => {
    const { main, side } = shot({ topStep });
    expect(main).toHaveLength(1);
    expect(side).toHaveLength(2);
    for (const stone of side) {
      expect(stone.damage).toBeCloseTo(main[0]!.damage * fan.damage[topStep - 1]!);
      expect(stone.radius).toBeCloseTo(main[0]!.radius * fan.size);
      expect(Math.abs(Math.atan2(stone.speedX, stone.speedY))).toBeCloseTo(fan.angle);
    }
    expect(side[0]!.speedX).toBeCloseTo(-side[1]!.speedX);
  });

  it("gives the same two stones to each barrel, also to the two stones of a double one", () => {
    const damage = (barrel: SeedBarrel) => {
      const { main, side } = shot({ barrel, barrelStep: 3 });
      expect(side).toHaveLength(2);
      return { main: main.length, side: side[0]!.damage };
    };
    const single = damage("single");
    expect(damage("double")).toEqual({ main: 2, side: single.side });
    expect(damage("long")).toEqual({ main: 1, side: single.side });
  });

  it("gives them the kind and the coating of his stones, but at the first step of the kind", () => {
    const piercing = shot({ core: "pierce", coreStep: 3, coat: "chili", coatStep: 3 });
    expect(piercing.main[0]).toMatchObject({ kind: "piercer", coat: "chili", pierce: 3 });
    expect(piercing.side[0]).toMatchObject({ kind: "piercer", coat: "chili", pierce: 1 });
    const splitting = shot({ core: "split", coreStep: 3 });
    expect(splitting.side[0]).toMatchObject({ kind: "splitter", pierce: 0 });
    expect(splitting.side[0]).not.toHaveProperty("coat");
  });

  it("never gives them a pearl or a blast stone", () => {
    const state = game({ top: "fan", drum: "finale", drumStep: 3, talismans: ["pearl"], x: -500 });
    state.player.gauges.seeds.rounds = 3;
    run(state, 0.5);
    const side = state.seeds.filter((seed) => seed.side === true);
    expect(side.length).toBeGreaterThan(3);
    for (const stone of side) {
      expect(stone.finale).toBe(false);
      expect(stone).not.toHaveProperty("pearl");
    }
    expect(state.seeds.some(({ finale }) => finale)).toBe(true);
  });

  it("splits into two splinters, and gives the refill drum no stone back: they cost no round", () => {
    const back = (side: boolean) => {
      const state = game({ drum: "refill", core: "split", coreStep: 3 }, 4);
      state.player.gauges.seeds.rounds = 10;
      const ant = state.enemies[0]!;
      ant.hitPoints = 1;
      state.seeds.push({
        ...{ x: ant.x, y: ant.y, prevX: ant.x, prevY: ant.y, speedX: 0, speedY: 10 },
        ...{ radius: 4, damage: 5, kind: "splitter", pierce: 0, finale: false, hit: [], side },
      });
      const events = step(state, NO_INPUT);
      return {
        stones: events.flatMap((event) => (event.type === "stones-back" ? [event.stones] : [])),
        splinters: state.seeds.map((seed) => seed.side === true),
      };
    };
    expect(back(false)).toEqual({ stones: [1], splinters: [false, false, false, false] });
    expect(back(true)).toEqual({ stones: [], splinters: [true, true] });
  });

  it("throws nothing without the fan", () => {
    const stone = { kind: "stone", damage: 1, radius: 1, y: 0, speed: 1 } as const;
    expect(sideStones({ top: "crank", topStep: 3, x: 0 }, stone)).toEqual([]);
  });
});

describe("the crank on the barrel", () => {
  it.each([1, 2, 3])("gives up to its shots more while he holds the fire (step %i)", (topStep) => {
    const fired = (gun: Gun) => {
      const state = game(gun);
      run(state, crank.seconds);
      state.player.gauges.seeds.rounds = 1000;
      return shots(run(state, 10));
    };
    const plain = fired({});
    const faster = fired({ top: "crank", topStep });
    // Also a part of a tick counts: the number of the shots is exact.
    expect(faster / plain).toBeCloseTo(1 + crank.faster[topStep - 1]!, 1);
    expect(faster).toBeGreaterThanOrEqual(Math.floor(plain * (1 + crank.faster[topStep - 1]!)) - 1);
  });

  it("gets to its full speed in its time, and a pause slowly stops it", () => {
    const state = game({ top: "crank" });
    run(state, crank.seconds / 2);
    expect(state.player.crank).toBeCloseTo(0.5, 1);
    run(state, crank.seconds / 2 + 0.1);
    expect(state.player.crank).toBe(1);
    run(state, crank.stopSeconds / 2, NO_INPUT);
    expect(state.player.crank).toBeCloseTo(0.5, 1);
    run(state, crank.stopSeconds / 2 + 0.05, NO_INPUT);
    expect(state.player.crank).toBe(0);
  });

  it("loses a part of its speed while the empty drum fills again, also with the fire held", () => {
    const state = game({ top: "crank" });
    run(state, crank.seconds + 0.2);
    state.player.gauges.seeds.rounds = 1;
    run(state, 0.8);
    expect(state.player.gauges.seeds.locked).toBe(true);
    expect(state.player.crank).toBeLessThan(0.7);
  });

  it("adds nothing to the rush of sugar", () => {
    const fired = (gun: Gun) => {
      const state = game({ ...gun, rushTicks: 100_000 });
      return shots(run(state, 6));
    };
    expect(fired({ top: "crank", topStep: 3 })).toBe(fired({}));
  });

  it("does not turn without the crank", () => {
    const state = game({});
    run(state, 1);
    expect(state.player).toMatchObject({ crank: 0, crankRest: 0 });
  });
});
