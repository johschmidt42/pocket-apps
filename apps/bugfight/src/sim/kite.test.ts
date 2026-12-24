import { describe, expect, it } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { KITE, KITE_POLLEN } from "../content/kite.ts";
import { fightAutumn } from "./bot-autumn.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { bringMoths } from "./kite-moths.ts";
import { knotOfBow, knotsOf, speedOfKnot, whipForce } from "./kite-tail.ts";
import {
  isKiteFlying,
  kiteHint,
  kiteHits,
  kiteHurts,
  kitePart,
  kitePlay,
  onPaper,
} from "./kite.ts";
import { createState, type GameState, type Kite } from "./state.ts";

/** A level with only the crowds, gusts and moths that the test wants. */
function level(more: Partial<NonNullable<ReturnType<typeof waveOfHazard>["kite"]>> = {}) {
  const state = createState(2, {
    ...waveOfHazard("kite"),
    kite: { crowds: [], gusts: [{ at: 1000, side: 1 }], moths: [], ...more },
  });
  kitePlay(state, []);
  return { state, kite: state.kite! };
}

function run(state: GameState, seconds: number, each: () => void = () => undefined): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    each();
    kiteHits(state, events);
    const now: SimEvent[] = [];
    kitePlay(state, now);
    events.push(...now);
    state.tick += 1;
  }
  return events;
}

function stoneAt(state: GameState, at: { x: number; y: number }, damage = 20): void {
  const stone = { ...at, prevX: at.x, prevY: at.y - 10, speedX: 0, speedY: 1700, radius: 7 };
  state.seeds.push({ ...stone, damage, pierce: 0, hit: [] } as never);
}

const typesOf = (events: SimEvent[]) => new Set(events.map(({ type }) => type));
/** Hits this side of the kite `count` times. */
function hits(state: GameState, kite: Kite, side: -1 | 1, count = 1): SimEvent[] {
  const events: SimEvent[] = [];
  for (let index = 0; index < count; index++) {
    stoneAt(state, { x: kite.x + side * 45, y: kite.y });
    kiteHits(state, events);
  }
  return events;
}

describe("the kite on its string", () => {
  it("swings to the other side of a stone, and comes home again", () => {
    for (const side of [-1, 1] as const) {
      const { state, kite } = level();
      expect(typesOf(hits(state, kite, side, 3))).toContain("kite-push");
      expect(state.seeds).toHaveLength(0);
      run(state, 0.4);
      expect(kite.x * side).toBeLessThan(-60);
      // It leans into its way.
      expect(kite.turn * side).toBeGreaterThan(0.1);
      run(state, 9);
      expect(Math.abs(kite.x)).toBeLessThan(220);
    }
  });

  it("goes on in its way after a stone in its middle, and lets a stone beside it pass", () => {
    const { state, kite } = level();
    kite.speedX = -300;
    stoneAt(state, { x: kite.x, y: kite.y });
    stoneAt(state, { x: kite.x + 80, y: kite.y - 100 });
    kiteHits(state, []);
    expect(kite.speedX).toBeLessThan(-300);
    expect(state.seeds).toHaveLength(1);
    expect(onPaper(kite, { x: kite.x - 41, y: kite.y })).toBeCloseTo(-0.5, 1);
  });

  it("jerks back at the end of its string with a crack", () => {
    const { state, kite } = level();
    Object.assign(kite, { x: KITE.across - 5, speedX: 900 });
    expect(typesOf(run(state, 0.1))).toContain("kite-crack");
    expect(kite.speedX).toBeLessThan(0);
  });

  it("flies a looping after many stones, and looks straight again after it", () => {
    const { state, kite } = level();
    hits(state, kite, -1, KITE.loop.charge + 1);
    expect(typesOf(run(state, 0.1))).toContain("kite-loop");
    const { x, y } = kite.loop!;
    run(state, KITE.loop.seconds / 2);
    expect(kite.y).toBeLessThan(y - KITE.loop.radius);
    expect(Math.abs(kite.x - x)).toBeLessThan(90);
    run(state, KITE.loop.seconds / 2);
    expect(kite.loop).toBeNull();
    expect(Math.abs(kite.turn)).toBeLessThan(1.5);
    expect(kite.speedX).toBeGreaterThan(0);
  });

  it("is blown away by a special weapon, and by a gust after its warning", () => {
    const { state, kite } = level({ gusts: [{ at: 0.5, side: -1 }] });
    state.specialBursts.push({ x: kite.x + 60, y: kite.y, size: 1, power: 1 } as never);
    kiteHits(state, []);
    expect(kite.speedX).toBe(-KITE.fastest);
    state.specialBursts = [];
    Object.assign(kite, { speedX: 0, x: 0 });
    const events = run(state, 2.6);
    expect(typesOf(events)).toContain("kite-warn");
    expect(typesOf(events)).toContain("kite-gust");
    expect(kite.x).toBeLessThan(-100);
  });
});

describe("the tail", () => {
  it("keeps its length, and its end gets much faster than the kite", () => {
    const { state, kite } = level();
    hits(state, kite, -1, 5);
    let fastest = 0;
    run(state, 0.7);
    hits(state, kite, 1, 9);
    run(state, 0.9, () => {
      fastest = Math.max(fastest, ...kite.tail.map((knot) => speedOfKnot(knot)));
    });
    expect(fastest).toBeGreaterThan(KITE.whip.hurts);
    kite.tail.slice(1).forEach((knot, index) => {
      const before = kite.tail[index]!;
      expect(Math.hypot(knot.x - before.x, knot.y - before.y)).toBeLessThan(KITE.tail.piece * 1.5);
    });
    expect(whipForce(0)).toBe(0);
    expect(whipForce(5000)).toBe(1);
  });

  /** Makes a knot fast at this place. */
  const crack = (kite: Kite, at: { x: number; y: number }, speed = 1000) => {
    for (const knot of kite.tail)
      Object.assign(knot, { ...at, prevX: at.x - speed / TICKS_PER_SECOND, prevY: at.y });
  };

  it("sweeps the pests out, counts them, and pays two times their pollen", () => {
    const { state, kite } = level({ crowds: [KITE.crowds[0]!] });
    kite.clock = 4 * TICKS_PER_SECOND;
    run(state, 0.02);
    expect(state.enemies.length).toBeGreaterThan(20);
    const [first, second, ...others] = state.enemies;
    for (const other of others) other.y = 5000;
    Object.assign(first!, { state: "formation", x: kite.x, y: kite.y - 110, hitPoints: 1 });
    Object.assign(second!, { state: "formation", x: kite.x, y: kite.y - 110, hitPoints: 9000 });
    crack(kite, { x: kite.x, y: kite.y - 110 });
    const events = run(state, 1 / TICKS_PER_SECOND);
    expect(events).toContainEqual(
      expect.objectContaining({ type: "kite-hit", killed: true, count: 1 }),
    );
    expect(events).toContainEqual(expect.objectContaining({ type: "kite-hit", killed: false }));
    expect(kite.swept).toBe(1);
    // A stone kills the other one a moment later: the tail gets it too.
    const died: SimEvent[] = [
      { type: "enemy-died", id: second!.id, kind: second!.kind, x: 0, y: 0 },
      { type: "enemy-died", id: others[0]!.id, kind: others[0]!.kind, x: 0, y: 0 },
    ];
    kitePlay(state, died);
    expect(kite.swept).toBe(2);
    run(state, 1);
    expect(kite.chain.count).toBe(0);
  });

  it("hurts Seven only when it is fast", () => {
    const { state, kite } = level();
    const { x, y } = kite.tail[8]!;
    Object.assign(state.player, { x, y });
    kitePlay(state, []);
    expect(kiteHurts(state)).toBe(false);
    kite.tail.forEach((knot, index) => {
      const y = kite.y - 108 - index * KITE.tail.piece;
      Object.assign(knot, { x: kite.x, y, prevX: kite.x - 9, prevY: y });
    });
    kitePlay(state, []);
    expect(kiteHurts(state)).toBe(true);
    // The bot gets away from it.
    const way = fightAutumn(state, { x: 0, y: -140 }, 700)!;
    expect(way.fire).toBe(true);
  });
});

describe("the moths", () => {
  it("sit down on the last bows and eat them, until a stone hits them", () => {
    const { state, kite } = level({ moths: [{ at: 0, count: 2 }] });
    const coming = run(state, 9);
    expect(typesOf(coming)).toContain("kite-moth-sits");
    expect(typesOf(run(state, 5))).toContain("kite-bow-eaten");
    const left = kite.bows;
    expect(left).toBeLessThan(KITE.tail.bows);
    run(state, 3);
    const sitting = kite.moths.find(({ sits }) => sits)!;
    expect(fightAutumn(state, { x: 0, y: -140 }, 700)).toBeDefined();
    stoneAt(state, sitting, 1);
    expect(typesOf(run(state, 1 / TICKS_PER_SECOND))).toContain("kite-moth-hit");
    stoneAt(state, sitting, 5000);
    expect(typesOf(run(state, 1 / TICKS_PER_SECOND))).toContain("kite-moth-dies");
    state.specialBursts.push({ ...kite.moths[0]!, size: 2, power: 9 } as never);
    kiteHits(state, []);
    expect(kite.moths).toHaveLength(0);
  });

  it("fly at Seven when no bow is left, and come again", () => {
    const { state, kite } = level();
    kite.bows = 0;
    let bitten = 0;
    run(state, 9, () => {
      if (kiteHurts(state)) bitten += 1;
    });
    expect(bitten).toBeGreaterThan(1);
    bringMoths(state, kite, 9);
    expect(kite.moths.length).toBeLessThanOrEqual(KITE.moth.most);
  });

  it("the tail gets a bow back after some swept pests", () => {
    const { state, kite } = level();
    kite.sewn = KITE.sews;
    run(state, 0.02);
    expect(kite.bows).toBe(KITE.tail.bows);
    kite.bows = 3;
    expect(typesOf(run(state, 0.02))).toContain("kite-bow-sewn");
    expect(kite.bows).toBe(4);
    expect(knotsOf(4)).toBeGreaterThan(knotOfBow(3));
  });
});

describe("the end", () => {
  it("each bow pays, the string breaks, and the level is won", () => {
    const { state, kite } = level({ gusts: [], moths: [{ at: 0, count: 1 }] });
    kite.bows = 5;
    expect(kitePart(state)).toBe(1);
    const events = run(state, KITE.breaks + 0.1);
    expect(events.filter(({ type }) => type === "kite-bow-pays")).toHaveLength(5);
    expect(typesOf(events)).toContain("kite-breaks");
    expect(kiteHint(state)).toBe("kiteFlies");
    expect(isKiteFlying(state)).toBe(true);
    // The kite cannot be hit any more.
    expect(hits(state, kite, 1)).toHaveLength(0);
    state.loot = [];
    run(state, KITE.endSeconds);
    state.loot = [];
    expect(isKiteFlying(state)).toBe(false);
  });

  it("shows its hints in time, and nothing in other levels", () => {
    const { state, kite } = level({ moths: [{ at: 9, count: 1 }], crowds: KITE.crowds });
    expect(kiteHint(state)).toBe("kite");
    kite.clock = 10 * TICKS_PER_SECOND;
    expect(kiteHint(state)).toBe("kiteMoths");
    kite.clock = 20 * TICKS_PER_SECOND;
    expect(kiteHint(state)).toBeNull();
    expect(kitePart(state)).toBeGreaterThan(0.2);
    const other = createState(1);
    other.kite = kite;
    kitePlay(other, []);
    expect(other.kite).toBeNull();
    kiteHits(other, []);
    expect(kiteHint(other)).toBeNull();
    expect(kitePart(other)).toBe(0);
    expect(isKiteFlying(other)).toBe(false);
    expect(KITE_POLLEN).toBeLessThan(135);
  });
});
