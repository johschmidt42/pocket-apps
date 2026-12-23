import { describe, expect, it, vi } from "vitest";
import { BALES, BALES_POLLEN, riderCount, type BaleStart } from "../content/bales.ts";
import { waveOfHazard } from "../content/campaign.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import {
  areBalesRolling,
  baleBody,
  balesHint,
  balesPart,
  balesPlay,
  baleStormOf,
  isUnder,
  pushBale,
} from "./bales.ts";
import type { Bale } from "./bales-state.ts";
import { fightBales } from "./bot-bales.ts";
import { createBot } from "./bot.ts";
import type { SimEvent } from "./events.ts";
import { SIDE_FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { toughnessOf } from "./play-testing.ts";

// Some tests play the whole level.
vi.setConfig({ testTimeout: 60_000 });

/** A level with only these bales, and no guests. Seven is safe in a corner. */
function levelWith(bales: BaleStart[], guests: typeof BALES.guests = []): GameState {
  const wave = waveOfHazard("bales");
  const state = createState(
    1,
    { ...wave, bales: { bales, guests } },
    { view: "side", ...toughnessOf("chapter7") },
  );
  state.player.immortal = true;
  return state;
}

function run(state: GameState, seconds: number, input: Input = NO_INPUT): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick++) events.push(...step(state, input));
  return events;
}
const typesOf = (events: SimEvent[]) => new Set(events.map(({ type }) => type));

/** The first bale of the level, after its warning. */
function rolled(state: GameState): { bale: Bale; events: SimEvent[] } {
  const events = run(state, BALES.warn + 0.1);
  const [bale] = baleStormOf(state)!.bales;
  return { bale: bale!, events };
}

/** An ant that stands at a place of the field. */
function antAt(state: GameState, x: number, y: number) {
  const [ant] = createState(1, { ants: { ...FIRST_ANTS, columns: 1, rows: 1 } }).enemies;
  const placed = { ...ant!, id: state.nextId, x, y, guest: true as const };
  Object.assign(placed, { state: "formation" });
  state.nextId += 1;
  state.enemies.push(placed);
  return placed;
}

const SMALL: BaleStart = { at: 0, lane: 0, size: "small" };
const BIG: BaleStart = { at: 0, lane: 0, size: "big" };

describe("the bales of the storm", () => {
  it("are not in other levels", () => {
    const state = createState(1);
    expect(baleStormOf(state)).toBeNull();
    expect(areBalesRolling(state)).toBe(false);
    expect(balesPart(state)).toBe(0);
    expect(balesHint(state)).toBeNull();
    expect(fightBales(state, { x: 0, y: 0 }, 900)).toBeUndefined();
  });

  it("show their lane with dust first, then they roll from the right to the left and leave", () => {
    const state = levelWith([{ ...SMALL, lane: "seven" }]);
    const warning = run(state, 0.5);
    expect(typesOf(warning)).toContain("bale-gust");
    expect(baleStormOf(state)!.lanes).toHaveLength(1);
    expect(baleStormOf(state)!.lanes[0]!.x).toBeCloseTo(state.player.x);
    expect(baleStormOf(state)!.bales).toHaveLength(0);
    expect(typesOf(run(state, 1))).toContain("bale-rolls");
    const [bale] = baleStormOf(state)!.bales;
    const { y, turn } = bale!;
    run(state, 0.5);
    expect(bale!.y).toBeLessThan(y - 150);
    expect(bale!.turn).toBeGreaterThan(turn + 2);
    run(state, 5);
    expect(baleStormOf(state)!.bales).toHaveLength(0);
  });

  it("roll over Seven: one spot for one bale", () => {
    const state = levelWith([{ ...BIG, lane: "seven" }]);
    state.player.immortal = false;
    const { spots } = state.player;
    const events = run(state, 7);
    expect(events.filter(({ type }) => type === "player-hit")).toHaveLength(1);
    expect(state.player.spots).toBe(spots - 1);
  });
});

describe("a stone on a bale", () => {
  it("in its middle, it only brakes it, and never stops it", () => {
    const { bale } = rolled(levelWith([BIG]));
    const { speed } = baleBody("big");
    pushBale(bale, { x: bale.x, y: bale.y - 80 }, 40);
    expect(bale.speedX).toBeCloseTo(0);
    expect(-bale.speedY).toBeLessThan(speed);
    pushBale(bale, { x: bale.x, y: bale.y - 80 }, 100_000);
    expect(-bale.speedY).toBeCloseTo(speed * BALES.push.slowest);
  });

  it("at one end, it turns it to the other side, a small bale more than a big one", () => {
    const sideOf = (start: BaleStart) => {
      const { bale } = rolled(levelWith([start]));
      const half = baleBody(start.size).wide / 2;
      pushBale(bale, { x: bale.x - half, y: bale.y }, 30);
      return bale.speedX;
    };
    expect(sideOf(BIG)).toBeGreaterThan(5);
    expect(sideOf(SMALL)).toBeGreaterThan(sideOf(BIG));
  });

  it("goes no farther, and many of them burst the bale: it pays its pollen", () => {
    const state = levelWith([SMALL]);
    Object.assign(state.player, { weapon: "seeds", primary: "seeds", level: 7 });
    rolled(state);
    const events = run(state, 3, { ...NO_INPUT, fire: true });
    expect(typesOf(events)).toContain("bale-hit");
    const burst = events.find(({ type }) => type === "bale-burst");
    expect(burst).toMatchObject({ size: "small" });
    expect(state.loot.length + state.score).toBeGreaterThan(0);
    expect(baleStormOf(state)!.burst).toBe(1);
  });

  it("a chestnut rocket bursts at it, and breaks most of it", () => {
    const state = levelWith([BIG]);
    const { bale } = rolled(state);
    const { hitPoints } = bale;
    Object.assign(state.player, { special: "rocket", charges: 1, y: bale.y - 450 });
    run(state, 1 / TICKS_PER_SECOND, { ...NO_INPUT, special: true });
    expect(typesOf(run(state, 2))).toContain("rocket-burst");
    expect(bale.hitPoints).toBeLessThan(hitPoints - 500);
  });
});

describe("a bale that rolls to the side", () => {
  it("bounces off the edge of the field", () => {
    const { bale } = (() => {
      const state = levelWith([{ ...SMALL, lane: 370 }]);
      const first = rolled(state);
      first.bale.speedX = 300;
      run(state, 0.5);
      return first;
    })();
    expect(bale.speedX).toBeLessThan(0);
    expect(bale.x).toBeLessThan(SIDE_FIELD.right);
  });

  it("rolls over the enemies in its way, and four of them are a strike", () => {
    const state = levelWith([BIG]);
    const { bale } = rolled(state);
    bale.speedX = 200;
    const ants = [-60, -20, 20, 60].map((x) => antAt(state, bale.x + x, bale.y));
    const events: SimEvent[] = [];
    balesPlay(state, events);
    const flat = events.filter(({ type }) => type === "bale-flattened");
    expect(flat).toHaveLength(4);
    expect(typesOf(events)).toContain("strike");
    expect(balesHint(state)).toBe("baleStrike");
    expect(state.enemies.some(({ id }) => ants.some((ant) => ant.id === id))).toBe(false);
  });

  it("but one that rolls straight goes by under them", () => {
    const state = levelWith([BIG]);
    const { bale } = rolled(state);
    antAt(state, bale.x, bale.y);
    const events: SimEvent[] = [];
    balesPlay(state, events);
    expect(typesOf(events)).not.toContain("bale-flattened");
  });

  it("knocks the next bale out of its lane, and a bale behind another one pushes it", () => {
    const state = levelWith([
      { ...BIG, lane: -150 },
      { ...SMALL, lane: 60 },
    ]);
    const { bale } = rolled(state);
    const [, other] = baleStormOf(state)!.bales;
    bale.speedX = 300;
    expect(typesOf(run(state, 0.4))).toContain("bale-knock");
    expect(other!.speedX).toBeGreaterThan(50);
    Object.assign(other!, { x: bale.x, y: bale.y + 130, speedX: 0, speedY: -390 });
    Object.assign(bale, { speedX: 0, speedY: -150 });
    run(state, 2 / TICKS_PER_SECOND);
    expect(bale.speedY).toBeLessThan(-300);
    // The turn of a bale changes where its body is.
    expect(isUnder({ ...bale, yaw: Math.PI / 2 }, { x: bale.x, y: bale.y + 90 }, 5)).toBe(true);
    expect(isUnder({ ...bale, yaw: 0 }, { x: bale.x, y: bale.y + 90 }, 5)).toBe(false);
  });
});

describe("the wasps on a bale", () => {
  it("ride with it, and fly off near the end of the field", () => {
    const state = levelWith([{ ...BIG, riders: 2 }]);
    const { bale } = rolled(state);
    expect(bale.riders).toHaveLength(2);
    const rider = state.enemies.find(({ id }) => id === bale.riders[0]);
    run(state, 0.5);
    expect(Math.abs(rider!.y - bale.y)).toBeLessThan(20);
    run(state, 4);
    expect(bale.riders).toHaveLength(0);
  });

  it("are angry when it bursts", () => {
    const state = levelWith([{ ...BIG, riders: 2 }]);
    const { bale } = rolled(state);
    pushBale(bale, bale, 5000);
    run(state, 1 / TICKS_PER_SECOND);
    const wasps = state.enemies.flatMap((enemy) => (enemy.kind === "wasp" ? [enemy] : []));
    expect(wasps.map(({ angry }) => angry)).toEqual([true, true]);
  });
});

describe("the level of the rolling bales", () => {
  it("shows its hints, a longer and longer bar, and ends when the storm is over", () => {
    const state = levelWith([SMALL, { at: 6, lane: 0, size: "small", riders: 1 }]);
    run(state, 0.2);
    expect(balesHint(state)).toBe("bales");
    const early = balesPart(state);
    run(state, 5.5);
    expect(balesHint(state)).toBeNull();
    run(state, 0.6);
    expect(balesHint(state)).toBe("baleRiders");
    expect(balesPart(state)).toBeGreaterThan(early);
    run(state, 1.6);
    state.enemies = [];
    const events = run(state, 5);
    expect(typesOf(events)).toContain("bales-calm");
    expect(balesHint(state)).toBe("balesCalm");
    expect(balesPart(state)).toBe(1);
    // Seven has time to collect the last pollen.
    state.loot = [];
    run(state, BALES.endSeconds + 1);
    expect(areBalesRolling(state)).toBe(false);
  });

  it("the bot flies out of a lane, and stays where it wants to be with no bale", () => {
    const state = levelWith([{ at: 0.5, lane: "seven", size: "big" }]);
    const want = { x: 10, y: -900 };
    expect(fightBales(state, want, 900)).toBe(want);
    run(state, 4);
    const away = fightBales(state, want, 900)!;
    expect(Math.abs(away.x - state.player.x)).toBeGreaterThan(baleBody("big").wide / 2);
  });

  // With the gear of the end of chapter 6, the bot won in 70 seconds with the seeds 1 to 3, without a hit, and bales rolled
  // over about 20 enemies. A player who does nothing lost after 22 seconds (2026-12-22).
  it("the bot wins it with the gear of chapter 6, and a player that does nothing loses", () => {
    const play = (control: (state: GameState) => Input) => {
      const state = createState(1, waveOfHazard("bales"), { view: "side", budget: BALES_POLLEN });
      Object.assign(state.player, {
        ...{ weapon: "seeds", primary: "seeds", hasGas: false, level: 7, spots: 7 },
        ...{ barrel: "double", barrelStep: 3, core: "pierce", coreStep: 3, coat: "chili" },
        ...{ coatStep: 3, drum: "refill", drumStep: 3, top: "fan", topStep: 3 },
        upgrades: { strength: 6, magazine: 3, charges: 0 },
      });
      let hits = 0;
      while (state.over === null && state.tick < 120 * TICKS_PER_SECOND)
        hits += step(state, control(state)).filter(({ type }) => type === "player-hit").length;
      return { state, hits };
    };
    const { state, hits } = play(createBot());
    expect(state.over).toBe("won");
    expect(hits).toBeLessThanOrEqual(3);
    expect(state.attacks.bales.flattened).toBeGreaterThan(8);
    expect(state.score).toBeGreaterThan(BALES_POLLEN * 0.25);
    expect(state.dropped).toBeLessThanOrEqual(BALES_POLLEN);
    expect(riderCount(BALES)).toBe(8);
    expect(play(() => NO_INPUT).state.over).toBe("lost");
  });
});
