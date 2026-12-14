import { describe, expect, test } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import {
  COAL,
  COAL_POLLEN,
  type CoalLoad,
  type CoalStuff,
  type FossilName,
  type LumpSize,
  type LumpStart,
} from "../content/coal.ts";
import { wakeParts } from "./coal-fossils.ts";
import { aimOf, lumpBodyOf, lumpsOf, newLump } from "./coal-lumps.ts";
import { chutesNow, coalHint, coalPart, isCoalComing } from "./coal.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { lessonHint } from "./lesson.ts";
import { createState, type GameState, type Lump } from "./state.ts";
import { runUntil } from "./testing.ts";

const CHUTE = { side: "top", at: 0, wide: 200 } as const;
const LATE: LumpStart = { at: 90, chute: 0, stuff: "coal", size: "big" };

/** A game with this load. Seven waits at the right, where no lump rolls. The load goes on: a late lump comes after it. */
function coalGame(load: Partial<CoalLoad> = {}): GameState {
  const state = createState(1, {
    coal: { loads: [{ chutes: [CHUTE], most: 99, lumps: [LATE], ...load }] },
  });
  state.round.budget = COAL_POLLEN;
  state.player.x = 740;
  state.player.y = -400;
  return state;
}
const run = (state: GameState, seconds: number) => {
  const end = state.tick + seconds * TICKS_PER_SECOND;
  return runUntil(state, () => state.tick >= end, seconds + 1);
};
/** Puts a lump into the field. It stands still, if it has no speed. */
function put(
  state: GameState,
  look: { stuff?: CoalStuff; size?: LumpSize; fossil?: FossilName },
  at: { x?: number; y?: number; speedX?: number; speedY?: number } = {},
): Lump {
  const lump = newLump(
    state,
    { stuff: "coal", size: "middle", fossil: null, ...look },
    { x: 0, y: 0, speedX: 0, speedY: 0, ...at },
    false,
  );
  state.enemies.push(lump);
  return lump;
}
/** A stone flies up into the lump, this far beside its middle. */
function shoot(state: GameState, { x, y }: Lump, { beside = 0, damage = 5000 } = {}) {
  state.seeds.push({
    ...{ x: x + beside, y, prevX: x + beside, prevY: y - 6, speedX: 0, speedY: 1700 },
    ...{ radius: 7, damage, kind: "stone", pierce: 0, hit: [], finale: false },
  });
}

describe("the loads", () => {
  test("are five, with at most 110 grains of pollen", () => {
    expect(COAL.loads).toHaveLength(5);
    expect(COAL_POLLEN).toBeGreaterThan(99);
    expect(COAL_POLLEN).toBeLessThanOrEqual(110);
    for (const { lumps } of COAL.loads) {
      const times = lumps.map(({ at }) => at);
      expect(Math.min(...times)).toBeGreaterThan(1.2);
    }
    expect(waveOfHazard("coal").lamps?.places).toHaveLength(3);
  });

  test("come down a chute that rattles first, and no stone hits a lump in its chute", () => {
    const state = coalGame({ lumps: [{ ...LATE, at: 1.5 }, LATE] });
    const warning = run(state, 1);
    expect(warning.some(({ type }) => type === "chute-rattle")).toBe(true);
    expect(chutesNow(state)).toEqual([{ ...CHUTE, out: 1, shake: 1 }]);
    expect(lessonHint(state)).toBe("coal");
    expect(lumpsOf(state)).toHaveLength(0);
    run(state, 1);
    const [lump] = lumpsOf(state);
    expect(lump).toBeDefined();
    if (lump === undefined) return;
    shoot(state, lump);
    run(state, 0.1);
    expect(lumpsOf(state)).toHaveLength(1);
    run(state, 1.2);
    shoot(state, lumpsOf(state)[0] ?? lump);
    run(state, 0.1);
    expect(lumpsOf(state).length).toBeGreaterThan(1);
    expect(isCoalComing(state)).toBe(true);
    expect(coalPart(state)).toBeGreaterThan(0);
  });

  test("come from the sides too, and a lump can aim at Seven", () => {
    const load = {
      chutes: [
        { side: "left", at: 0, wide: 130 },
        { side: "right", at: 0, wide: 130 },
      ],
      lumps: [
        { at: 0.1, chute: 0, stuff: "coal", size: "middle", aims: true },
        { at: 0.1, chute: 1, stuff: "coal", size: "middle" },
        LATE,
      ],
    } as const;
    const state = coalGame(load);
    state.player.x = 0;
    state.player.y = -270;
    run(state, 1);
    expect(lumpsOf(state).map(({ speedX }) => Math.sign(speedX))).toEqual([1, -1]);
    const events = run(state, 6);
    expect(events.some(({ type }) => type === "player-hit")).toBe(true);
  });

  test("the way of an aimed lump is higher than the straight one", () => {
    const { speed } = COAL.sizes.middle;
    const turn = aimOf(
      { x: -800, y: 0 },
      { x: 0, y: -200 },
      { straight: 0, speed, fast: speed * 1.3 },
    );
    expect(turn).toBeGreaterThan(Math.atan2(-200, 800));
  });

  test("a clean floor gives a bonus, each lump that rolls past takes a part of it", () => {
    const clean = coalGame({ lumps: [{ at: 0.1, chute: 0, stuff: "coal", size: "small" }] });
    run(clean, 1.6);
    const [only] = lumpsOf(clean);
    expect(only?.last).toBe(true);
    if (only !== undefined) shoot(clean, only);
    const events = run(clean, 0.3);
    expect(events.find(({ type }) => type === "load-done")).toMatchObject({ perfect: true });
    expect(coalHint(clean)).toBe("cleanFloor");
    expect(clean.dropped).toBe(COAL.pollen.last + COAL.pollen.clean);
    run(clean, 6);
    expect(isCoalComing(clean)).toBe(false);
    expect(chutesNow(clean)).toEqual([]);
    expect(coalPart(clean)).toBe(1);

    const past = coalGame({ lumps: [{ at: 0.1, chute: 0, stuff: "coal", size: "small" }] });
    const late = runUntil(past, () => past.attacks.lump.restTicks !== null, 12);
    expect(late.find(({ type }) => type === "load-done")).toMatchObject({ perfect: false });
    expect(past.dropped).toBe(COAL.pollen.clean - 1);
  });

  test("a load ends after its longest time, also with coal in the field", () => {
    const state = coalGame({ most: 1, lumps: [{ at: 0.1, chute: 0, stuff: "coal", size: "big" }] });
    const events = run(state, 1.2);
    expect(state.attacks.lump.restTicks).not.toBeNull();
    expect(events.some(({ type }) => type === "load-done")).toBe(false);
  });

  test("other levels have no coal", () => {
    const state = createState(1, {});
    expect(isCoalComing(state)).toBe(false);
    expect(coalPart(state)).toBe(0);
  });
});

describe("a lump", () => {
  test("breaks across the way of the stone: big, middle, small, dust", () => {
    const state = coalGame();
    shoot(state, put(state, { size: "big" }));
    run(state, 0.05);
    const pieces = lumpsOf(state);
    expect(pieces.map(({ size }) => size)).toEqual(["middle", "middle", "middle"]);
    const ways = pieces.map(({ speedX }) => Math.sign(Math.round(speedX / 20)));
    expect(ways.toSorted((one, other) => one - other)).toEqual([-1, 0, 1]);
    // Away from Seven: the stone flew up.
    expect(pieces.every(({ speedY }) => speedY > 0)).toBe(true);
    run(state, 0.3);
    const [first] = lumpsOf(state);
    if (first !== undefined) shoot(state, first);
    run(state, 0.3);
    const small = lumpsOf(state).filter(({ size }) => size === "small");
    expect(small).toHaveLength(2);
    if (small[0] !== undefined) shoot(state, small[0]);
    run(state, 0.1);
    expect(lumpsOf(state)).toHaveLength(3);
  });

  test("flies to the right when the stone hits its left side", () => {
    const speedOf = (beside: number) => {
      const state = coalGame();
      shoot(state, put(state, {}), { beside });
      run(state, 0.05);
      return lumpsOf(state).reduce((sum, { speedX }) => sum + speedX, 0);
    };
    expect(speedOf(-25)).toBeGreaterThan(80);
    expect(speedOf(25)).toBeLessThan(-80);
  });

  test("breaks to dust when the field is full", () => {
    const state = coalGame();
    for (let index = 0; index < COAL.mostLumps; index++)
      put(
        state,
        { size: "small" },
        { x: -700 + (index % 40) * 8, y: 200 + Math.floor(index / 40) * 50 },
      );
    const lump = put(state, {}, { x: 300, y: 0 });
    const before = lumpsOf(state).length;
    shoot(state, lump);
    run(state, 0.05);
    expect(lumpsOf(state)).toHaveLength(before - 1);
  });

  test("bounces off the walls and off another lump, and it leaves at the bottom", () => {
    const state = coalGame();
    const left = put(state, {}, { x: -740, y: 0, speedX: -200 });
    const top = put(state, { size: "big" }, { x: 300, y: 360, speedY: 200 });
    const heavy = put(state, { size: "big" }, { x: 0, y: 0, speedX: 100 });
    const light = put(state, { size: "small" }, { x: 120, y: 0, speedX: -100 });
    const events = run(state, 0.8);
    expect(left.speedX).toBeGreaterThan(0);
    expect(top.speedY).toBeLessThan(0);
    expect(light.speedX).toBeGreaterThan(50);
    expect(heavy.speedX).toBeGreaterThan(0);
    expect(events.some(({ type }) => type === "lump-bounce")).toBe(true);
    const low = put(state, {}, { x: -300, y: -440, speedY: -150 });
    run(state, 0.6);
    expect(lumpsOf(state)).not.toContain(low);
    expect(state.attacks.lump.escaped).toBe(1);
  });

  test("hurts Seven when it rolls into him", () => {
    const state = coalGame();
    put(state, {}, { x: state.player.x, y: state.player.y + 90, speedY: -200 });
    expect(run(state, 0.6).some(({ type }) => type === "player-hit")).toBe(true);
  });
});

describe("the other things in the coal", () => {
  test("a briquette that a stone hits breaks the coal around it, and it hurts nobody", () => {
    const state = coalGame();
    const bomb = put(state, { stuff: "briquette" });
    put(state, {}, { x: 120 });
    put(state, { size: "big" }, { x: -150 });
    const hard = put(state, { stuff: "anthracite" }, { y: 130 });
    shoot(state, bomb);
    const events = run(state, 0.1);
    expect(events.find(({ type }) => type === "briquette-burst")).toMatchObject({ wild: false });
    expect(lumpsOf(state).filter(({ stuff }) => stuff === "coal")).toHaveLength(3);
    expect(hard.speedY).toBeGreaterThan(200);
    expect(state.drops).toHaveLength(0);
    expect(state.dropped).toBe(3);
  });

  test("a briquette bursts by itself after its fuse, and its embers fly out", () => {
    const state = coalGame();
    const bomb = put(state, { stuff: "briquette" }, { y: 300 });
    bomb.fuseTicks = 5;
    const events = run(state, 0.1);
    expect(events.find(({ type }) => type === "briquette-burst")).toMatchObject({ wild: true });
    expect(state.drops).toHaveLength(COAL.briquette.embers.count);
  });

  test("a stone pushes the anthracite, and the anthracite smashes the coal", () => {
    const state = coalGame();
    const hard = put(state, { stuff: "anthracite" });
    put(state, { size: "big" }, { y: 140 });
    const events = Array.from({ length: 12 }, () => {
      shoot(state, hard, { damage: 10 });
      return run(state, 0.06);
    }).flat();
    expect(hard.speedY).toBeGreaterThan(150);
    expect(events.some((event) => event.type === "lump-break" && event.size === "big")).toBe(true);
    expect(lumpsOf(state)).toContain(hard);
    for (let shot = 0; shot < 30; shot++) {
      shoot(state, hard, { damage: 1, beside: 20 });
      run(state, 0.02);
    }
    expect(Math.hypot(hard.speedX, hard.speedY)).toBeLessThanOrEqual(COAL.anthracite.fastest + 1);
    shoot(state, hard);
    run(state, 0.05);
    expect(lumpsOf(state)).not.toContain(hard);
  });

  test("pyrite breaks into sparks that fly as stones of Seven, never down at him", () => {
    const state = coalGame();
    shoot(state, put(state, { stuff: "pyrite" }));
    run(state, 0.03);
    const sparks = state.seeds.filter(({ kind }) => kind === "splinter");
    expect(sparks).toHaveLength(COAL.pyrite.sparks);
    expect(sparks.every(({ speedY }) => speedY > -300)).toBe(true);
  });

  test("no weapon breaks the rock: the stones stop there, and it goes its way", () => {
    const state = coalGame();
    const rock = put(state, { stuff: "rock", size: "block" }, { speedY: -50 });
    shoot(state, rock);
    run(state, 0.2);
    expect(lumpsOf(state)).toContain(rock);
    expect(state.seeds).toHaveLength(0);
    put(state, {}, { x: 140, speedX: -150 });
    run(state, 0.5);
    expect(rock.x).toBe(0);
    expect(rock.speedY).toBe(-50);
  });

  test("the boot has help in it", () => {
    const state = coalGame();
    shoot(state, put(state, { stuff: "boot" }));
    const events = run(state, 0.1);
    expect(events.some(({ type }) => type === "boot-squeak")).toBe(true);
    expect(state.loot.some(({ kind }) => kind !== "pollen")).toBe(true);
    expect(state.dropped).toBe(COAL.pollen.boot);
  });
});

describe("the block", () => {
  test("loses two big lumps at each quarter of its life, gets smaller, and breaks into four", () => {
    const state = coalGame();
    const block = put(state, { size: "block", fossil: "dragonfly" });
    const { radius, hitPoints } = lumpBodyOf(block);
    shoot(state, block, { damage: hitPoints * 0.3 });
    expect(run(state, 0.1).some(({ type }) => type === "block-crack")).toBe(true);
    expect(lumpsOf(state)).toHaveLength(3);
    expect(lumpBodyOf(block).radius).toBeLessThan(radius);
    expect(block.fossil).toBe("dragonfly");
    const bomb = put(state, { stuff: "briquette" }, { y: -235 });
    shoot(state, bomb);
    const before = block.hitPoints;
    run(state, 0.05);
    expect(block.hitPoints).toBe(before - COAL.briquette.blockDamage);
    state.enemies = [block];
    shoot(state, block, { damage: hitPoints });
    run(state, 0.05);
    const heart = lumpsOf(state);
    expect(heart.map(({ size }) => size)).toEqual(["big", "big", "big", "big"]);
    expect(heart.filter(({ fossil }) => fossil === "dragonfly")).toHaveLength(1);
  });

  test("a burst can break its rest, and it slides in fast", () => {
    const state = coalGame();
    const block = put(state, { size: "block" }, { y: 400, speedY: -60 });
    run(state, 0.5);
    expect(block.y).toBeLessThan(340);
    block.hitPoints = 10;
    const bomb = put(state, { stuff: "briquette" }, { y: block.y - 190 });
    shoot(state, bomb);
    run(state, 0.1);
    expect(lumpsOf(state).filter(({ size }) => size === "big")).toHaveLength(4);
  });
});

describe("a fossil", () => {
  test("stays in the piece that flies ahead, and its slab gets free at the end", () => {
    const state = coalGame();
    shoot(state, put(state, { size: "big", fossil: "fern" }));
    run(state, 0.3);
    const [piece, ...others] = lumpsOf(state).filter(({ fossil }) => fossil === "fern");
    expect(others).toHaveLength(0);
    if (piece !== undefined) shoot(state, piece);
    const events = run(state, 0.1);
    expect(events.some(({ type }) => type === "fossil-free")).toBe(true);
    expect(state.attacks.lump.slabs).toHaveLength(1);
    expect(coalHint(state)).toBe("fossil");
    run(state, 12);
    expect(state.attacks.lump.slabs).toHaveLength(0);
  });

  test.each(["fern", "millipede", "dragonfly"] as const)(
    "the %s wakes when Seven catches its slab, and it crushes the coal on its way",
    (fossil) => {
      const state = coalGame();
      const { x, y } = { x: 0, y: -60 };
      Object.assign(state.player, { x, y: y - 120 });
      state.attacks.lump.slabs.push({ id: 900, fossil, x, y, prevX: x, prevY: y, ticks: 0 });
      for (let index = 0; index < 7; index++)
        put(state, { size: "big" }, { x: -660 + index * 220, y: 130 });
      const rock = put(state, { stuff: "rock", size: "block" }, { y: 300 });
      const events = run(state, 2.2);
      expect(events.some(({ type }) => type === "fossil-wake")).toBe(true);
      const left = lumpsOf(state).filter(({ stuff }) => stuff === "coal");
      expect(left.length).toBeLessThan(7);
      expect(left.every(({ size }) => size === "big")).toBe(true);
      expect(lumpsOf(state)).toContain(rock);
      expect(state.dropped).toBeGreaterThanOrEqual(COAL.pollen[fossil]);
      run(state, 3);
      expect(state.attacks.lump.wakes).toHaveLength(0);
    },
  );

  test("the parts of the millipede follow its head", () => {
    const parts = wakeParts({ id: 1, fossil: "millipede", ticks: 240, side: 1, x: 0, y: 0 });
    expect(parts).toHaveLength(COAL.wake.millipede.parts);
    const xs = parts.map(({ x }) => x);
    expect(xs).toEqual(xs.toSorted((one, other) => other - one));
  });
});
