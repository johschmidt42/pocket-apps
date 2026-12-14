import { describe, expect, test } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { CANDLES, CANDLES_POLLEN, type CandleGroup } from "../content/candles.ts";
import {
  blowsOn,
  burning,
  candleHits,
  candleLength,
  candlePart,
  candlesHurt,
  chandelierOf,
  crackOf,
  darkPart,
  doCandlesBurn,
  draftHalf,
  draftPhase,
  dropHeight,
  firstChandelier,
  isShielded,
  nightOf,
  wheelPlace,
  wheelTurn,
} from "./candles.ts";
import type { Candle } from "./cellar-hazards-state.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { darkOf, lightRadius } from "./lamps.ts";
import { lessonHint } from "./lesson.ts";
import { createState, type GameState, type Hawkmoth, type Seed } from "./state.ts";
import { step } from "./step.ts";

const EMPTY: CandleGroup = { moths: [], drafts: [], drops: [], chimes: [], gust: 90 };

function candleGame(group: Partial<CandleGroup> = {}): GameState {
  const state = createState(1, { candles: { ...EMPTY, ...group }, lamps: CANDLES.lamps });
  state.round.budget = CANDLES_POLLEN;
  return state;
}
function run(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  const end = state.tick + Math.round(seconds * TICKS_PER_SECOND);
  while (state.tick < end) events.push(...step(state, NO_INPUT));
  return events;
}
/** A game in which all candles burn. */
function lit(group: Partial<CandleGroup> = {}): GameState {
  const state = candleGame(group);
  run(state, 3);
  return state;
}
const typesOf = (events: SimEvent[]) => events.map(({ type }) => type);
const candlesOf = (state: GameState) => state.attacks.hawkmoth.candles;
function candleAt(state: GameState, id: number): Candle {
  const candle = candlesOf(state)[id];
  if (candle === undefined) throw new Error("No candle.");
  return candle;
}
const mothsOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is Hawkmoth => enemy.kind === "hawkmoth");
/** Puts out all candles but these. */
function only(state: GameState, ...ids: number[]): void {
  for (const candle of candlesOf(state)) if (!ids.includes(candle.id)) candle.flame = 0;
}
const stone = (x: number, y: number, more: Partial<Seed> = {}): Seed => ({
  ...{ x, y, prevX: x, prevY: y, speedX: 0, speedY: 900, radius: 7, damage: 30 },
  ...{ kind: "stone", pierce: 0, hit: [], finale: false, ...more },
});

describe("the wheel with the candles", () => {
  test("is not there in other levels", () => {
    const state = createState(1);
    expect(chandelierOf(state)).toBeNull();
    expect(doCandlesBurn(state)).toBe(false);
    expect(candlePart(state)).toBe(0);
    expect(candlesHurt(state)).toBe(false);
    expect(darkOf(state)).toBe(0);
  });

  test("one candle after the other begins to burn, and the hint shows", () => {
    const state = candleGame();
    const events = run(state, 1.2);
    expect(burning(state)).toHaveLength(2);
    expect(lessonHint(state)).toBe("candles");
    events.push(...run(state, 1.8));
    expect(typesOf(events).filter((type) => type === "candle-lit")).toHaveLength(6);
    expect(burning(state)).toHaveLength(6);
    run(state, CANDLES.hintSeconds);
    expect(lessonHint(state)).toBeNull();
  });

  test("turns as a clock, and each candle keeps its place on it", () => {
    const top = wheelPlace(0, 0);
    expect(top.y).toBeCloseTo(CANDLES.wheel.y + CANDLES.wheel.radius);
    expect(wheelPlace(0, 0.3).x).toBeGreaterThan(top.x);
    const state = lit();
    const { angle } = state.attacks.hawkmoth;
    expect(angle).toBeCloseTo(firstChandelier().angle + 3 * CANDLES.wheel.turn, 1);
    expect(candleAt(state, 2)).toMatchObject(wheelPlace(2, angle));
  });

  test("the candles are the lamps: a dead one gives no light, and with fewer flames it is darker", () => {
    const state = lit();
    const bright = darkOf(state);
    expect(state.lamps).toHaveLength(6);
    const [lamp] = state.lamps;
    expect(lamp === undefined ? 0 : lightRadius(lamp)).toBeGreaterThan(100);
    only(state, 1, 2);
    run(state, 0.1);
    const [dead] = state.lamps;
    expect(dead === undefined ? 1 : lightRadius(dead)).toBe(0);
    expect(nightOf(state)).toBeGreaterThan(bright);
    only(state);
    expect(nightOf(state)).toBeCloseTo(CANDLES.night.most);
  });
});

describe("the fire of the stones", () => {
  test("a stone takes fire in a flame and lights the dead wick behind it", () => {
    const state = lit();
    only(state, 2);
    const from = candleAt(state, 2);
    const dead = candleAt(state, 0);
    const seed = stone(from.x, from.y);
    state.seeds = [seed];
    candleHits(state, []);
    expect(seed).toMatchObject({ burning: true, coat: "chili" });
    Object.assign(seed, { x: dead.x, y: dead.y });
    const events: SimEvent[] = [];
    candleHits(state, events);
    expect(events).toContainEqual(expect.objectContaining({ type: "candle-lit", number: 2 }));
    expect(dead.flame).toBe(CANDLES.flame.fresh);
  });

  test("a cold stone lights nothing", () => {
    const state = lit();
    only(state, 2);
    const dead = candleAt(state, 0);
    state.seeds = [stone(dead.x, dead.y)];
    candleHits(state, []);
    expect(burning(state)).toHaveLength(1);
  });

  test("the beam of the burning glass lights the wicks on its line, and it boils a drop away", () => {
    const state = lit();
    only(state, 2);
    const dead = candleAt(state, 0);
    state.beam = { x: dead.x, fromY: -300, toY: 450, halfWidth: 5 } as never;
    state.attacks.hawkmoth.drops = [{ id: 1, x: dead.x, y: 0, ticks: 0, hitPoints: 1 }];
    const events: SimEvent[] = [];
    candleHits(state, events);
    expect(dead.flame).toBeGreaterThan(0);
    expect(typesOf(events)).toContain("vault-spray");
  });
});

describe("the moths", () => {
  test("fly to a flame each, and fan it out", () => {
    const state = lit({ moths: [{ at: 3.1, from: -1, count: 2 }] });
    const events = run(state, 5);
    expect(typesOf(events)).toContain("moths-squeak");
    const goals = mothsOf(state).map(({ candle }) => candle);
    expect(new Set(goals).size).toBe(2);
    expect(typesOf([...events, ...run(state, 4)])).toContain("candle-out");
    expect(burning(state).length).toBeLessThan(6);
  });

  test("come from the top too, and with no flame at all they fly around in the wheel", () => {
    const state = lit({ moths: [{ at: 3.1, from: 0, count: 1 }] });
    run(state, 0.3);
    expect(mothsOf(state)[0]?.y).toBeGreaterThan(430);
    only(state);
    run(state, 1);
    expect(mothsOf(state)[0]?.candle).toBeNull();
  });

  test("a flame without a moth grows again", () => {
    const state = lit();
    const candle = candleAt(state, 0);
    candle.flame = 0.3;
    run(state, 1);
    expect(candle.flame).toBeCloseTo(0.8, 1);
  });

  test("a shot one gives its grains", () => {
    const state = lit({ moths: [{ at: 3.1, from: 0, count: 1 }] });
    run(state, 1);
    const [moth] = mothsOf(state);
    if (moth !== undefined) moth.hitPoints = 1;
    state.seeds = [stone(moth?.x ?? 0, (moth?.y ?? 0) - 10)];
    const events = run(state, 0.1);
    expect(events).toContainEqual(
      expect.objectContaining({ type: "enemy-died", kind: "hawkmoth" }),
    );
    expect(state.dropped).toBe(CANDLES.pollen.moth);
  });
});

describe("the drafts", () => {
  const draft = { side: -1, y: 95 } as const;

  test("show their way first, then they blow the candles out on it", () => {
    const state = lit({ drafts: [{ at: 3.1, ...draft }] });
    const events = run(state, 0.5);
    expect(typesOf(events)).toContain("draft-warn");
    expect(lessonHint(state)).toBe("candles");
    const [now] = state.attacks.hawkmoth.drafts;
    expect(now === undefined ? "" : draftPhase(now)).toBe("warn");
    expect(burning(state)).toHaveLength(6);
    events.push(...run(state, 4));
    expect(typesOf(events)).toContain("draft-blows");
    expect(typesOf(events)).toContain("candle-out");
    expect(burning(state).length).toBeLessThan(6);
    run(state, 0.5);
    expect(state.attacks.hawkmoth.drafts).toEqual([]);
  });

  test("the first one has its hint", () => {
    const state = candleGame({ drafts: [{ at: 7, ...draft }] });
    run(state, 7.5);
    expect(lessonHint(state)).toBe("draft");
  });

  test("Seven keeps the air off what is behind him, and it does not push him", () => {
    const state = lit({ drafts: [{ at: 3.1, ...draft }] });
    const place = { x: crackOf(draft).x + 130, y: draft.y };
    Object.assign(state.player, place);
    run(state, 4.8);
    expect(burning(state)).toHaveLength(6);
    expect(state.player).toMatchObject(place);
  });

  test("the shadow of Seven is behind him and not in front", () => {
    const player = { x: 0, y: 95 };
    expect(isShielded(draft, player, { x: 200, y: 95 })).toBe(true);
    expect(isShielded(draft, player, { x: -200, y: 95 })).toBe(false);
    expect(isShielded(draft, player, { x: 200, y: 300 })).toBe(false);
    expect(draftHalf(800)).toBeGreaterThan(draftHalf(0));
    const state = lit();
    expect(blowsOn(state, { id: 1, ...draft, ticks: 0 }, { x: 0, y: 95 })).toBe(false);
    expect(blowsOn(state, { id: 1, ...draft, ticks: 300 }, { x: 0, y: 95 })).toBe(true);
  });
});

describe("the drops of water", () => {
  test("one falls to the place where a burning candle will be, and puts it out", () => {
    const state = lit({ drops: [{ at: 3.1, to: "candle" }] });
    const events = run(state, 0.5);
    expect(typesOf(events)).toContain("vault-drip");
    const [drop] = state.attacks.hawkmoth.drops;
    expect(drop === undefined ? 0 : dropHeight(drop)).toBeGreaterThan(0.5);
    events.push(...run(state, 2.2));
    expect(typesOf(events)).toContain("vault-splash");
    expect(burning(state)).toHaveLength(5);
  });

  test("one for Seven hurts him if he stays, and a drop without a candle falls on him too", () => {
    const state = lit({
      drops: [
        { at: 3.1, to: "seven" },
        { at: 5, to: "candle" },
      ],
    });
    const spots = state.player.spots;
    run(state, 1.8);
    only(state);
    run(state, 0.3);
    expect(state.attacks.hawkmoth.drops.at(-1)).toMatchObject({ x: state.player.x });
    run(state, 0.5);
    expect(state.player.spots).toBe(spots - 1);
  });

  test("the stones break one after some hits", () => {
    const state = lit();
    state.attacks.hawkmoth.drops = [{ id: 1, x: 0, y: 0, ticks: 0, hitPoints: 40 }];
    const events: SimEvent[] = [];
    state.seeds = [stone(0, 0)];
    candleHits(state, events);
    expect(typesOf(events)).toEqual(["vault-drop-hit"]);
    expect(state.seeds).toEqual([]);
    state.seeds = [stone(0, 0)];
    candleHits(state, events);
    expect(typesOf(events)).toContain("vault-spray");
    expect(state.attacks.hawkmoth.drops).toEqual([]);
  });

  test("a burst breaks the drops near it", () => {
    const state = lit();
    const far = { id: 2, x: 600, y: 0, ticks: 0, hitPoints: 40 };
    state.attacks.hawkmoth.drops = [{ ...far, id: 1, x: 0 }, far];
    state.specialBursts = [{ kind: "rocket", x: 20, y: 0, size: 1, power: 1 }];
    candleHits(state, []);
    expect(state.attacks.hawkmoth.drops).toEqual([far]);
  });
});

describe("the dark", () => {
  test("comes when no candle burns, bites once, and then a candle burns again", () => {
    const state = lit();
    only(state);
    const spots = state.player.spots;
    const events = run(state, 0.8);
    expect(typesOf(events)).toContain("dark-comes");
    expect(darkPart(state)).toBeGreaterThan(0.4);
    events.push(...run(state, 0.8));
    expect(typesOf(events)).toContain("dark-bites");
    expect(state.player.spots).toBe(spots - 1);
    expect(burning(state)).toHaveLength(1);
    expect(darkPart(state)).toBe(0);
  });
});

describe("the end of the level", () => {
  test("each burning candle gives a grain at the end of a wave", () => {
    const state = lit({ chimes: [3.2] });
    only(state, 1, 2, 3);
    const events = run(state, 0.5);
    expect(events).toContainEqual(expect.objectContaining({ type: "candle-chime", count: 3 }));
    expect(state.dropped).toBe(3);
  });

  test("the great gust leaves one candle, and the wheel turns faster", () => {
    const state = lit({ gust: 3.2 });
    const slow = wheelTurn(state.attacks.hawkmoth);
    const events = run(state, 0.5);
    expect(typesOf(events)).toContain("great-gust");
    expect(lessonHint(state)).toBeNull();
    run(state, CANDLES.great.warn + CANDLES.great.blow);
    expect(burning(state)).toHaveLength(1);
    expect(lessonHint(state)).toBe("relight");
    expect(wheelTurn(state.attacks.hawkmoth)).toBeGreaterThan(slow);
  });

  test("with all candles again, the flames stand high, the moths burn, and the level is won", () => {
    const state = lit({ gust: 3.2, moths: [{ at: 6, from: 0, count: 1 }] });
    run(state, 3.5);
    for (const candle of candlesOf(state)) candle.flame = 1;
    const events = run(state, 0.2);
    expect(events).toContainEqual(expect.objectContaining({ type: "candle-blaze", count: 6 }));
    expect(mothsOf(state)).toEqual([]);
    expect(lessonHint(state)).toBe("blaze");
    expect(candlePart(state)).toBe(1);
    expect(wheelTurn(state.attacks.hawkmoth)).toBe(CANDLES.wheel.turn);
    expect(state.dropped).toBe(6 * CANDLES.pollen.end + CANDLES.pollen.all);
    expect(doCandlesBurn(state)).toBe(true);
    run(state, CANDLES.endSeconds + 3);
    expect(state.over).toBe("won");
  });

  test("without all candles, the end comes after some time, with less pollen and no blaze words", () => {
    const state = lit({ gust: 3.2 });
    run(state, 3.5);
    const events = run(state, CANDLES.again.seconds);
    const blaze = events.find(({ type }) => type === "candle-blaze");
    expect(blaze).toMatchObject({ count: 1 });
    expect(lessonHint(state)).toBeNull();
    expect(state.dropped).toBe(CANDLES.pollen.end);
  });

  test("the way to the goal grows with the time", () => {
    const state = candleGame({ gust: 63 });
    run(state, 10);
    expect(candlePart(state)).toBeCloseTo(10 / candleLength({ gust: 63 }), 1);
  });

  test("has its wave with the old wheel as its lamps", () => {
    const wave = waveOfHazard("candles");
    expect(wave.lamps?.kind).toBe("candle");
    expect(chandelierOf(createState(1, wave))).not.toBeNull();
  });
});
