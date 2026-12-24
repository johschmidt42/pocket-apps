import { describe, expect, it } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { CHESTNUTS, CHESTNUTS_POLLEN, type NutKind } from "../content/chestnuts.ts";
import { fightAutumn } from "./bot-autumn.ts";
import { addBall, speedOf } from "./chestnut-balls.ts";
import { startFeast } from "./chestnut-feasts.ts";
import { addNut, nutBody, placeOfNut } from "./chestnut-nuts.ts";
import {
  areChestnutsFalling,
  chestnutHits,
  chestnutsHint,
  chestnutsHurt,
  chestnutsPart,
  chestnutsPlay,
  giantBristles,
} from "./chestnuts.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { createState, type Chestnuts, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { NO_INPUT } from "./input.ts";

const { giant: GIANT } = CHESTNUTS;

/** A level with no gusts and no pests of its own: the test puts them in. */
function level(): { state: GameState; level: Chestnuts } {
  const wave = waveOfHazard("chestnuts");
  const state = createState(3, {
    ...wave,
    chestnuts: { ...wave.chestnuts!, gusts: [], feasts: [], guests: [] },
  });
  chestnutsPlay(state, []);
  return { state, level: state.chestnuts! };
}

function run(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    chestnutHits(state, events);
    chestnutsPlay(state, events);
  }
  return events;
}

function stoneAt(state: GameState, at: { x: number; y: number }, damage = 30): void {
  const stone = { ...at, prevX: at.x, prevY: at.y - 10, speedX: 0, speedY: 1700, radius: 7 };
  state.seeds.push({ ...stone, damage, pierce: 0, hit: [] } as never);
}

const typesOf = (events: SimEvent[]) => new Set(events.map(({ type }) => type));

/** A crowd that sits at its food. */
function crowd(state: GameState, book: Chestnuts, x: number, y: number, count = 8): void {
  startFeast(state, book, { at: 0, kind: "ant", count, x, y, grains: 4 });
  for (const one of book.feasters) {
    Object.assign(one, { x, y, nerve: 1 });
    const enemy = state.enemies.find(({ id }) => id === one.id)!;
    Object.assign(enemy, { x, y, prevX: x, prevY: y });
  }
}

describe("the things in the air", () => {
  it.each(["husk", "chestnut", "acorn", "twig"] satisfies NutKind[])(
    "a %s falls to its shade, and hits Seven there",
    (kind) => {
      const { state, level: rain } = level();
      Object.assign(state.player, { x: 0, y: -150 });
      addNut(state, rain, kind, { x: 0, y: -150 });
      expect(nutBody(rain.nuts[0]!).y).toBeGreaterThan(-100);
      let bitten = false;
      for (let tick = 0; tick < CHESTNUTS.nuts[kind].fall * 130 && !bitten; tick++) {
        chestnutsPlay(state, []);
        bitten = chestnutsHurt(state);
      }
      expect(bitten).toBe(true);
      expect(rain.nuts).toHaveLength(0);
      expect(rain.balls).toHaveLength(kind === "husk" || kind === "chestnut" ? 1 : 0);
      expect(rain.shells).toHaveLength(kind === "husk" ? 2 : 0);
    },
  );

  it("a stone on the left half sends a chestnut up and to the right, onto the pests", () => {
    const { state, level: rain } = level();
    crowd(state, rain, 40, 200);
    addNut(state, rain, "chestnut", { x: 0, y: -40 }, { height: 0.5, prevHeight: 0.5 });
    const body = nutBody(rain.nuts[0]!);
    stoneAt(state, { x: body.x - 12, y: body.y - 10 });
    const events = run(state, 0.1);
    expect(typesOf(events)).toContain("chestnuts-hit");
    expect(rain.nuts[0]).toMatchObject({ knocked: true });
    expect(rain.nuts[0]!.speedX).toBeGreaterThan(20);
    expect(rain.nuts[0]!.speedY).toBeGreaterThan(150);
    expect(typesOf(run(state, 2.5))).toContain("chestnuts-struck");
    expect(rain.struck).toBeGreaterThan(2);
  });

  it("a husk and a twig that break in the air throw spines and what is in them", () => {
    const { state, level: rain } = level();
    crowd(state, rain, 0, 60, 4);
    for (const kind of ["husk", "twig", "acorn"] satisfies NutKind[]) {
      addNut(state, rain, kind, { x: 0, y: 0 }, { height: 0.5, prevHeight: 0.5, turn: 0 });
      stoneAt(state, nutBody(rain.nuts.at(-1)!), 100_000);
      const events: SimEvent[] = [];
      chestnutHits(state, events);
      expect(events).toContainEqual(
        expect.objectContaining({ type: "chestnuts-burst", nut: kind }),
      );
      expect(rain.spines.length).toBeGreaterThan(0);
      expect(rain.nuts.map((nut) => nut.kind)).toEqual(
        { husk: ["chestnut"], twig: ["acorn", "acorn"], acorn: [] }[kind],
      );
      rain.nuts = [];
      run(state, 1);
      expect(rain.spines).toHaveLength(0);
    }
    expect(rain.struck).toBeGreaterThan(0);
  });

  it("falls where its aim says, and bounces off the edges", () => {
    const { state, level: rain } = level();
    Object.assign(state.player, { x: 200, y: -200 });
    expect(placeOfNut(state, rain, "seven")).toEqual({ x: 200, y: -200 });
    expect(Math.abs(placeOfNut(state, rain, "near").x - 200)).toBeLessThan(170);
    expect(placeOfNut(state, rain, { x: 5, y: 6 })).toEqual({ x: 5, y: 6 });
    expect(placeOfNut(state, rain, "pests")).toEqual({ x: 0, y: 0 });
    crowd(state, rain, -100, 220);
    expect(placeOfNut(state, rain, "pests")).toEqual({ x: -100, y: 50 });
    expect(Math.abs(placeOfNut(state, rain, "any").x)).toBeLessThan(state.field.right);
    const fast = { speedX: 900, speedY: 900 };
    addNut(state, rain, "chestnut", { x: state.field.right - 45, y: 400 }, fast);
    run(state, 0.1);
    expect(rain.nuts[0]!.speedX).toBeLessThan(0);
    expect(rain.nuts[0]!.speedY).toBeLessThan(0);
  });
});

describe("the chestnuts on the ground", () => {
  it("a stone pushes a chestnut, and it bowls the pests over", () => {
    const { state, level: rain } = level();
    crowd(state, rain, 0, 200);
    addBall(state, rain, { x: 0, y: -50 }, { x: 0, y: 0 });
    stoneAt(state, { x: 0, y: -60 });
    const events = run(state, 1.4);
    expect(typesOf(events)).toContain("chestnuts-push");
    expect(rain.struck).toBeGreaterThan(1);
  });

  it("two chestnuts knock each other, and one rolls out at the bottom", () => {
    const { state, level: rain } = level();
    addBall(state, rain, { x: -100, y: 0 }, { x: 400, y: 0 });
    addBall(state, rain, { x: 0, y: 0 }, { x: 0, y: 0 });
    expect(typesOf(run(state, 0.5))).toContain("chestnuts-knock");
    expect(rain.balls[1]!.speedX).toBeGreaterThan(200);
    rain.balls = [];
    addBall(state, rain, { x: 700, y: -400 }, { x: 600, y: -600 });
    expect(typesOf(run(state, 1))).toContain("chestnuts-knock");
    expect(rain.balls).toHaveLength(0);
    for (let index = 0; index < CHESTNUTS.ball.most + 3; index++)
      addBall(state, rain, { x: index * 90 - 500, y: 0 }, { x: 0, y: 0 });
    expect(rain.balls).toHaveLength(CHESTNUTS.ball.most);
    // They rot away.
    run(state, CHESTNUTS.ball.rests + 0.5);
    expect(rain.balls).toHaveLength(0);
  });

  it("a fast one hurts Seven, but not one that he pushed a moment ago", () => {
    const { state, level: rain } = level();
    const { x, y } = state.player;
    addBall(state, rain, { x, y: y + 10 }, { x: 0, y: -400 });
    chestnutsPlay(state, []);
    expect(chestnutsHurt(state)).toBe(true);
    rain.balls[0]!.hitTicks = 0;
    chestnutsPlay(state, []);
    expect(chestnutsHurt(state)).toBe(false);
  });

  it("a special weapon throws all things away from its burst", () => {
    const { state, level: rain } = level();
    addBall(state, rain, { x: 50, y: 0 }, { x: 0, y: 0 });
    addNut(state, rain, "husk", { x: -50, y: 0 });
    addNut(state, rain, "husk", { x: -700, y: 0 });
    state.specialBursts.push({ x: 0, y: 0, size: 1, power: 1 } as never);
    chestnutHits(state, []);
    expect(speedOf(rain.balls[0]!)).toBeGreaterThan(400);
    expect(rain.nuts[0]!.speedX).toBeLessThan(0);
    expect(rain.nuts[1]!.speedX).toBe(0);
  });
});

describe("the pests at their food", () => {
  it("run in, run from a shade, and leave when they are full", () => {
    const { state, level: rain } = level();
    const kinds = ["ant", "fireant", "woodant", "carpenter"] as const;
    for (const [index, kind] of kinds.entries())
      startFeast(state, rain, { at: 0, kind, count: 3, x: index * 200 - 300, y: 200, grains: 3 });
    expect(new Set(state.enemies.map(({ kind }) => kind))).toEqual(new Set(kinds));
    run(state, 5);
    const [first] = rain.feasters;
    expect(Math.hypot(first!.x + 300, first!.y - 200)).toBeLessThan(120);
    first!.nerve = 0;
    addNut(state, rain, "husk", { x: first!.x + 10, y: first!.y }, { height: 0.9 });
    const before = { x: first!.x, y: first!.y };
    run(state, 0.5);
    expect(Math.hypot(first!.x - before.x, first!.y - before.y)).toBeGreaterThan(40);
    run(state, CHESTNUTS.feast.eats + CHESTNUTS.feast.leaves + 3);
    expect(rain.feasters).toHaveLength(0);
    expect(state.enemies).toHaveLength(0);
  });
});

describe("the giant husk", () => {
  const falls = () => {
    const { state, level: rain } = level();
    rain.clock = GIANT.at * TICKS_PER_SECOND;
    const events = run(state, 0.1);
    expect(typesOf(events)).toContain("chestnuts-giant");
    expect(chestnutsHint(state)).toBe("chestnutGiant");
    Object.assign(state.player, { x: 600, y: -300 });
    return { state, rain, giant: rain.giant! };
  };

  it("falls, shoots its spines, calls the last crowds and cracks into three chestnuts", () => {
    const { state, rain, giant } = falls();
    crowd(state, rain, GIANT.x, GIANT.y, 3);
    stoneAt(state, GIANT);
    // In the air, no stone hits it.
    expect(typesOf(run(state, 0.02))).not.toContain("chestnuts-giant-hit");
    expect(giantBristles(giant)).toBe(0);
    const landing = run(state, GIANT.fall + 1);
    expect(typesOf(landing)).toContain("chestnuts-giant-lands");
    expect(rain.struck).toBe(3);
    const shooting = run(state, GIANT.each);
    expect(typesOf(shooting)).toContain("chestnuts-giant-shoots");
    expect(state.drops).toHaveLength(GIANT.ring);
    expect(chestnutsPart(state)).toBeCloseTo(0.8);
    giant.hitPoints = GIANT.hitPoints * 0.4;
    run(state, 0.05);
    expect(rain.feasters).toHaveLength(40);
    stoneAt(state, GIANT, 100_000);
    const cracks = run(state, 0.02);
    expect(typesOf(cracks)).toContain("chestnuts-giant-cracks");
    expect(rain.balls.filter(({ radius }) => radius === GIANT.ballRadius)).toHaveLength(3);
    expect(state.drops).toHaveLength(0);
    // The end comes only with no pest left.
    expect(rain.endTicks).toBeNull();
    state.enemies = [];
    expect(typesOf(run(state, 0.02))).toContain("chestnuts-calm");
    expect(chestnutsHint(state)).toBe("chestnutsOver");
    expect(chestnutsPart(state)).toBe(1);
    expect(areChestnutsFalling(state)).toBe(true);
    state.loot = [];
    run(state, CHESTNUTS.endSeconds);
    expect(areChestnutsFalling(state)).toBe(false);
  });

  it("hits Seven under it, and a special weapon hurts it", () => {
    const { state, giant } = falls();
    Object.assign(state.player, { x: GIANT.x, y: GIANT.y });
    Object.assign(giant, { height: 0, ticks: 5 });
    state.specialBursts.push({ x: GIANT.x, y: GIANT.y, size: 1, power: 1 } as never);
    chestnutHits(state, []);
    expect(giant.hitPoints).toBeLessThan(GIANT.hitPoints);
    chestnutsPlay(state, []);
    expect(chestnutsHurt(state)).toBe(true);
    // The bot gets out from under it.
    const way = fightAutumn(state, { x: 0, y: -140 }, 700)!;
    expect(way.y).toBeLessThan(GIANT.y);
  });
});

describe("the level", () => {
  it("shows its hint, gives pollen for the goal, and is over in other levels", () => {
    const { state, level: rain } = level();
    expect(chestnutsHint(state)).toBe("chestnuts");
    rain.clock = (CHESTNUTS.hintSeconds + 1) * TICKS_PER_SECOND;
    expect(chestnutsHint(state)).toBeNull();
    rain.struck = CHESTNUTS.goal;
    expect(typesOf(run(state, 0.02))).toContain("chestnuts-goal");
    expect(chestnutsHint(state)).toBe("chestnutGoal");
    const other = createState(1);
    other.chestnuts = rain;
    chestnutsPlay(other, []);
    expect(other.chestnuts).toBeNull();
    expect(chestnutsHint(other)).toBeNull();
    expect(chestnutsPart(other)).toBe(0);
    expect(areChestnutsFalling(other)).toBe(false);
    expect(fightAutumn(other, { x: 0, y: 0 }, 700)).toBeUndefined();
    chestnutHits(other, []);
  });

  it("starts with a feast and a gust, and never gives more than its pollen", () => {
    const state = createState(1, waveOfHazard("chestnuts"), { budget: CHESTNUTS_POLLEN });
    const seen: SimEvent[] = [];
    for (let tick = 0; tick < 6 * TICKS_PER_SECOND; tick++) seen.push(...step(state, NO_INPUT));
    expect(typesOf(seen)).toContain("chestnuts-gust");
    expect(typesOf(seen)).toContain("chestnuts-fall");
    expect(state.enemies.length).toBeGreaterThan(10);
    expect(CHESTNUTS_POLLEN).toBeLessThan(130);
  });
});
