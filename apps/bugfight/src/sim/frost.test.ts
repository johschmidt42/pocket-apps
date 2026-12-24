import { describe, expect, it } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { FROST, FROST_POLLEN } from "../content/frost.ts";
import { fightAutumn } from "./bot-autumn.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import {
  bandOf,
  blowIce,
  breakPlate,
  crackPlate,
  growIce,
  iceAt,
  iceShare,
  meltAround,
} from "./frost-ice.ts";
import { PLATES, plateAt } from "./frost-plates.ts";
import {
  frostHint,
  frostHits,
  frostHurts,
  frostPart,
  frostPlay,
  isFrostOn,
  mouthOf,
} from "./frost.ts";
import { createState, type Enemy, type Frost, type GameState } from "./state.ts";

type Wanted = Partial<NonNullable<ReturnType<typeof waveOfHazard>["frost"]>>;

/** A level with only the pests, breaths and warm things that the test wants. */
function level(more: Wanted = {}): { state: GameState; frost: Frost } {
  const state = createState(2, {
    ...waveOfHazard("frost"),
    frost: { guests: [], waves: [], warm: [], ...more },
  });
  Object.assign(state.player, { x: 700, y: -400 });
  frostPlay(state, []);
  return { state, frost: state.frost! };
}

function run(state: GameState, seconds: number, each: () => void = () => undefined): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    each();
    const now: SimEvent[] = [];
    frostHits(state, now);
    frostPlay(state, now);
    events.push(...now);
  }
  return events;
}

function stoneAt(state: GameState, at: { x: number; y: number }, damage = 30): void {
  const stone = { ...at, prevX: at.x, prevY: at.y - 10, speedX: 0, speedY: 1700, radius: 7 };
  state.seeds.push({ ...stone, damage, pierce: 0, hit: [] } as never);
}

const ANT = createState(1).enemies.find(({ kind }) => kind === "ant")!;
/** An ant that flies in its block at this place. */
function antAt(state: GameState, { x, y }: { x: number; y: number }): Enemy {
  const ant = structuredClone(ANT);
  const place = { x, y, prevX: x, prevY: y };
  Object.assign(ant, { ...place, id: state.nextId, state: "formation" });
  state.nextId += 1;
  state.enemies.push(ant);
  return ant;
}

const typesOf = (events: SimEvent[]) => new Set(events.map(({ type }) => type));
const timesOf = (events: SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;
/** Full ice on all plates in this circle. Nothing else grows. */
function iceOn(frost: Frost, at: { x: number; y: number }, reach: number): number[] {
  const plates = PLATES.flatMap(({ x, y }, index) =>
    Math.hypot(x - at.x, y - at.y) < reach ? [index] : [],
  );
  frost.plates.forEach((plate, index) => {
    if (plates.includes(index)) Object.assign(plate, { growth: 1, hitPoints: FROST.hitPoints });
    else plate.bareTicks = 1_000_000;
  });
  return plates;
}
const MIDDLE = { x: 0, y: 100 };

describe("the plates of the ice", () => {
  it("cover the field without a hole, and know their neighbors", () => {
    PLATES.forEach(({ x, y, corners, neighbors }, index) => {
      expect(plateAt({ x, y })).toBe(index);
      expect(corners.length).toBeGreaterThan(2);
      for (const other of neighbors) expect(PLATES[other]?.neighbors).toContain(index);
    });
    const areaOf = ({ corners }: (typeof PLATES)[number]) =>
      corners.reduce((sum, { x, y }, index) => {
        const next = corners[(index + 1) % corners.length]!;
        return sum + (x * next.y - next.x * y) / 2;
      }, 0);
    expect(PLATES.reduce((sum, plate) => sum + areaOf(plate), 0)).toBeCloseTo(1660 * 960, -2);
  });
});

describe("the ice", () => {
  it("grows from the edges to the middle, and leaves a part of the field free", () => {
    const { state, frost } = level();
    run(state, 1);
    expect(iceShare(frost)).toBeGreaterThan(0.1);
    expect(PLATES.every(({ edge }, index) => edge || frost.plates[index]!.growth === 0)).toBe(true);
    run(state, 17);
    const { first, last } = FROST.grow.most;
    expect(iceShare(frost)).toBeGreaterThan(first);
    expect(iceShare(frost)).toBeLessThan(last);
  });

  it("stops a stone, cracks, and breaks. Nothing grows there for a while", () => {
    const { state, frost } = level();
    const [plate] = iceOn(frost, PLATES[50]!, 5);
    const at = PLATES[50]!;
    stoneAt(state, at, 25);
    stoneAt(state, { x: 650, y: -300 });
    const events: SimEvent[] = [];
    frostHits(state, events);
    expect(typesOf(events)).toEqual(new Set(["frost-crack"]));
    // The stone beside the ice flies on.
    expect(state.seeds).toHaveLength(1);
    state.fluffs.push({ ...at, damage: 500 } as never);
    frostHits(state, events);
    expect(events.at(-1)).toMatchObject({ type: "frost-break", count: 1 });
    expect(iceAt(frost, at)).toBeUndefined();
    expect(frost.plates[plate!]!.bareTicks).toBeGreaterThan(200);
    expect(crackPlate(frost, 9999, 5, at, events)).toEqual([]);
  });

  it("breaks in one piece where it is cracked", () => {
    const { frost } = level();
    const plates = iceOn(frost, MIDDLE, 260);
    const first = plateAt(MIDDLE);
    expect(breakPlate(frost, first, 1)).toEqual([first]);
    iceOn(frost, MIDDLE, 260);
    for (const index of plates) frost.plates[index]!.hitPoints = FROST.runs;
    expect(breakPlate(frost, first, 1)).toHaveLength(plates.length);
  });

  it("melts in a circle, also with a special weapon", () => {
    const { state, frost } = level();
    iceOn(frost, MIDDLE, 400);
    const before = iceShare(frost);
    expect(meltAround(frost, MIDDLE, 120).length).toBeGreaterThan(1);
    expect(iceShare(frost)).toBeLessThan(before);
    iceOn(frost, MIDDLE, 400);
    const ant = antAt(state, MIDDLE);
    run(state, 0.7);
    state.specialBursts.push({ ...MIDDLE, size: 1, power: 1 } as never);
    const events: SimEvent[] = [];
    frostHits(state, events);
    expect([...typesOf(events)]).toEqual(expect.arrayContaining(["frost-break", "frost-shatter"]));
    expect(state.enemies).not.toContain(ant);
  });

  it.each(["left", "right", "top"] as const)("shoots in from the %s with a cold breath", (side) => {
    const { state, frost } = level({ waves: [{ at: 0.1, side }] });
    for (const plate of frost.plates) plate.growth = 0;
    const events = run(state, FROST.breath.warn + 0.3);
    expect(timesOf(events, "frost-warn")).toBe(1);
    expect(timesOf(events, "frost-breath")).toBe(1);
    const breath = frost.breath!;
    const band = bandOf(breath);
    expect(band.length).toBeGreaterThan(8);
    const mouth = mouthOf(breath);
    expect(Math.abs(mouth.x) === 800 || mouth.y === 450).toBe(true);
    run(state, FROST.breath.seconds + 0.2);
    expect(frost.breath).toBeNull();
    for (const { index } of band) expect(frost.plates[index]!.growth).toBeGreaterThan(0);
  });

  it("lets a full or a bare plate be in a breath", () => {
    const { frost } = level();
    const breath = { side: "left", at: 0, ticks: 0 } as const;
    const [one, other] = bandOf(breath);
    Object.assign(frost.plates[one!.index]!, { growth: 1 });
    Object.assign(frost.plates[other!.index]!, { growth: 0, bareTicks: 50 });
    blowIce(frost, breath);
    growIce(frost);
    expect(frost.plates[one!.index]!.growth).toBe(1);
    expect(frost.plates[other!.index]!.breath).toBe(0);
  });
});

describe("the pests over the ice", () => {
  it("freeze, and bend themselves free after a time", () => {
    const { state, frost } = level();
    iceOn(frost, MIDDLE, 200);
    const cold = antAt(state, MIDDLE);
    antAt(state, { x: 600, y: 100 });
    expect(typesOf(run(state, 0.7))).toContain("frost-freeze");
    expect(state.cocoons).toEqual([expect.objectContaining({ id: cold.id, ice: true })]);
    const events = run(state, FROST.freeze.frozen);
    expect(timesOf(events, "frost-free")).toBe(1);
    expect(state.cocoons[0]?.wrapTicks).toBe(0);
    expect(iceAt(frost, MIDDLE)).toBeUndefined();
    // It is warm for a while: it does not freeze again at once.
    iceOn(frost, MIDDLE, 200);
    expect(typesOf(run(state, 1))).not.toContain("frost-freeze");
  });

  it("get free when their ice is gone", () => {
    const { state, frost } = level();
    iceOn(frost, MIDDLE, 200);
    antAt(state, MIDDLE);
    run(state, 0.7);
    state.cocoons = [];
    meltAround(frost, MIDDLE, 300);
    expect(typesOf(run(state, 0.02))).toContain("frost-free");
  });

  it("burst into shards that burst the next ones: a chain", () => {
    const { state, frost } = level();
    iceOn(frost, MIDDLE, 420);
    const first = antAt(state, MIDDLE);
    for (const x of [-150, -75, 75, 150]) for (const y of [40, 100, 160]) antAt(state, { x, y });
    run(state, 0.7);
    stoneAt(state, first, 500);
    const events = run(state, 0.7);
    expect(timesOf(events, "frost-shatter")).toBeGreaterThan(3);
    expect(events.filter(({ type }) => type === "frost-shatter").at(-1)).toMatchObject({
      count: frost.burst,
    });
    run(state, 1);
    expect(frost.chain).toMatchObject({ count: 0, key: 1 });
    expect(frost.shards).toHaveLength(0);
  });

  it("the shards kill free pests too, and crack the ice", () => {
    const { state, frost } = level();
    const [plate] = iceOn(frost, PLATES[60]!, 5);
    const ants = [0, 1].map(() => antAt(state, { x: 300, y: 100 }));
    ants[1]!.hitPoints = 100_000;
    const shard = { prevX: 0, prevY: 0, speedX: 0, speedY: 0, ticks: 0 };
    for (let count = 0; count < 9; count++) frost.shards.push({ ...shard, x: 300, y: 100 });
    const { x, y } = PLATES[60]!;
    for (let count = 0; count < 9; count++) frost.shards.push({ ...shard, x, y });
    run(state, 0.3);
    expect(state.enemies).toEqual([ants[1]]);
    expect(ants[1]!.hitPoints).toBeLessThan(100_000);
    expect(frost.plates[plate!]!.growth).toBe(0);
  });
});

describe("the warm things", () => {
  it.each(["lantern", "ember"] as const)("a %s sinks, melts its way, and bursts", (kind) => {
    const { state, frost } = level({ warm: [{ at: 0.1, kind, x: 0 }] });
    iceOn(frost, MIDDLE, 500);
    const start = iceShare(frost);
    expect(typesOf(run(state, 4))).toContain("frost-warm");
    const [warm] = frost.warm;
    expect(warm!.y).toBeLessThan(330);
    expect(iceShare(frost)).toBeLessThan(start);
    iceOn(frost, MIDDLE, 500);
    frost.chill = 0.8;
    Object.assign(state.player, { x: warm!.x, y: warm!.y - 90 });
    const events: SimEvent[] = [];
    stoneAt(state, warm!, 5);
    frostHits(state, events);
    stoneAt(state, warm!, 500);
    frostHits(state, events);
    expect([...typesOf(events)]).toEqual(["frost-warm-hit", "frost-warm-bursts"]);
    expect(frost.warm).toHaveLength(0);
    // Seven is warm again.
    expect(frost.chill).toBe(0);
    expect(iceAt(frost, warm!)).toBeUndefined();
  });

  it("leave the field, or burst with a special weapon", () => {
    const warm = [{ at: 0, kind: "ember", x: 0 }] as const;
    const { state, frost } = level({ warm });
    run(state, 0.5);
    state.specialBursts.push({ ...frost.warm[0]!, size: 1, power: 1 } as never);
    frostHits(state, []);
    expect(frost.warm).toHaveLength(0);
    const other = level({ warm });
    run(other.state, 11);
    expect(other.frost.warm).toHaveLength(0);
  });
});

describe("the cold", () => {
  it("bites Seven who stays over the ice, and goes away beside it", () => {
    const { state, frost } = level();
    iceOn(frost, MIDDLE, 200);
    Object.assign(state.player, MIDDLE);
    run(state, FROST.chill.after * 0.7);
    expect(frostHurts(state)).toBe(false);
    let bites = 0;
    const events = run(state, 0.4, () => {
      bites += frostHurts(state) ? 1 : 0;
    });
    expect(bites).toBe(1);
    expect(timesOf(events, "frost-bite")).toBe(1);
    Object.assign(state.player, { x: 700, y: -400 });
    run(state, 0.6);
    expect(frost.chill).toBe(0);
    // The bot shoots, and stays in the free place.
    const way = fightAutumn(state, { x: 0, y: -140 }, 700)!;
    expect(way.fire).toBe(true);
    expect(iceAt(frost, way)).toBeUndefined();
    state.over = "lost";
    Object.assign(state.player, MIDDLE);
    run(state, 0.5);
    expect(frost.chill).toBe(0);
  });
});

describe("the end", () => {
  it("the sun breaks all ice and bursts the frozen pests, and the level is won", () => {
    const { state, frost } = level();
    frost.clock = (FROST.sun.at - 1) * TICKS_PER_SECOND;
    iceOn(frost, MIDDLE, 300);
    antAt(state, MIDDLE);
    antAt(state, { x: 600, y: 300 });
    const strong = antAt(state, { x: 620, y: 300 });
    strong.hitPoints = 100_000;
    expect(frostPart(state)).toBeGreaterThan(0.9);
    expect(typesOf(run(state, 1.1))).toContain("frost-sun");
    expect(frostHint(state)).toBe("frostSun");
    expect(iceShare(frost)).toBeGreaterThan(0);
    expect(typesOf(run(state, FROST.sun.rises))).toContain("frost-thaw");
    expect(iceShare(frost)).toBe(0);
    expect(state.enemies).toEqual([strong]);
    expect(isFrostOn(state)).toBe(true);
    state.enemies = [];
    run(state, FROST.endSeconds + 0.1);
    expect(frostPart(state)).toBe(1);
    state.loot = [];
    expect(isFrostOn(state)).toBe(false);
  });

  it("shows its hints in time, and nothing in other levels", () => {
    const { state, frost } = level({ warm: [{ at: 9, kind: "ember", x: 0 }] });
    expect(frostHint(state)).toBe("frost");
    frost.clock = 10 * TICKS_PER_SECOND;
    expect(frostHint(state)).toBe("frostWarm");
    frost.clock = 20 * TICKS_PER_SECOND;
    expect(frostHint(state)).toBeNull();
    const plain = level();
    plain.frost.clock = 20 * TICKS_PER_SECOND;
    expect(frostHint(plain.state)).toBeNull();
    const other = createState(1);
    other.frost = frost;
    frostPlay(other, []);
    expect(other.frost).toBeNull();
    frostHits(other, []);
    expect(frostHint(other)).toBeNull();
    expect(frostPart(other)).toBe(0);
    expect(isFrostOn(other)).toBe(false);
    expect(frostHurts(other)).toBe(false);
    // Before its first tick, the level is on.
    const fresh = createState(1, waveOfHazard("frost"));
    expect(isFrostOn(fresh)).toBe(true);
    expect(frostHint(fresh)).toBe("frost");
    expect(FROST_POLLEN).toBeLessThan(135);
  });
});
