import { describe, expect, test } from "vitest";
import { CAVEIN, CLOD, ROOF } from "../content/enemies.ts";
import { BOSS_WAVES, FIRST_ANTS } from "../content/waves.ts";
import {
  caveinHazard,
  caveinPart,
  patternHint,
  clodImpactRadius,
  clodRadius,
  fallHurts,
  inShadow,
  isCaveinRunning,
  isCollapsing,
  rumbleOf,
  showsCaveinHint,
} from "./cavein.ts";
import { simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import { roundProgress } from "./round.ts";
import {
  createState,
  PLAYER_HIT_RADIUS,
  type AntQueen,
  type Clod,
  type Fall,
  type GameState,
} from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const SECONDS = 38;

/** A game of a cave-in. Nothing can hurt Seven. */
function game(): GameState {
  const state = createState(1, { cavein: { kind: "hazard", seconds: SECONDS } });
  state.player.immortal = true;
  return state;
}

const clodsOf = (state: GameState): Clod[] =>
  state.enemies.filter((enemy): enemy is Clod => enemy.kind === "clod");

/** Runs the game until the next pattern starts: the roof cracks over Seven. Returns the new crumbs of the pattern. */
function nextPattern(state: GameState): Fall[] {
  for (let tick = 0; tick < 10 * TICKS_PER_SECOND; tick++) {
    const before = new Set(state.falls);
    const events = step(state, NO_INPUT);
    const { x, y } = state.player;
    if (events.some((event) => event.type === "roof-crack" && event.x === x && event.y === y)) {
      return state.falls.filter((fall) => !before.has(fall));
    }
  }
  throw new Error("No pattern came.");
}

/** A crumb that lands now at (0, 0). */
function landing(): Fall {
  return { x: 0, y: 0, radius: 40, ticks: 10, fallTicks: 10, look: 0 };
}

describe("the cave-in", () => {
  test("starts calm: in its first seconds, nothing falls, and the hint shows", () => {
    const state = game();
    runUntil(state, () => state.tick >= (CAVEIN.calmSeconds - 0.1) * TICKS_PER_SECOND, 5);
    expect(state.falls).toHaveLength(0);
    expect(clodsOf(state)).toHaveLength(0);
    expect(showsCaveinHint(state)).toBe(true);
    expect(lessonHint(state)).toBe("cavein");
    expect(isCollapsing(state)).toBe(true);
  });

  test("then crumbs and big clods fall, more and more, and each one lands with an event", () => {
    const state = game();
    let clods = 0;
    const impacts: SimEvent[] = [];
    for (let tick = 0; tick < 25 * TICKS_PER_SECOND; tick++) {
      impacts.push(...step(state, NO_INPUT).filter((event) => event.type === "clod-impact"));
      clods = Math.max(clods, clodsOf(state).length);
    }
    expect(clods).toBeGreaterThan(0);
    expect(impacts.length).toBeGreaterThan(30);
    expect(showsCaveinHint(state)).toBe(false);
  });

  test("the crumbs and the big clods differ: each has its own size and falls at its own speed", () => {
    const state = game();
    const crumbs = new Set<Fall>();
    const clods = new Set<Clod>();
    for (let tick = 0; tick < 30 * TICKS_PER_SECOND; tick++) {
      step(state, NO_INPUT);
      // The crumbs, without the giant clod of a pattern.
      for (const fall of state.falls) {
        if (fall.ticks === 1 && fall.radius < CAVEIN.patterns.giant.radius) crumbs.add(fall);
      }
      for (const clod of clodsOf(state)) clods.add(clod);
    }
    const spread = (values: number[]) => Math.max(...values) - Math.min(...values);
    const second = TICKS_PER_SECOND;
    const crumbList = [...crumbs];
    expect(spread(crumbList.map((fall) => fall.radius))).toBeGreaterThan(25);
    expect(spread(crumbList.map((fall) => fall.fallTicks))).toBeGreaterThan(0.4 * second);
    for (const fall of crumbList) {
      expect(fall.radius).toBeGreaterThanOrEqual(CAVEIN.crumb.radius.min);
      expect(fall.radius).toBeLessThanOrEqual(CAVEIN.crumb.radius.max);
    }
    const clodList = [...clods];
    expect(clodList.length).toBeGreaterThan(3);
    expect(spread(clodList.map((clod) => clod.size))).toBeGreaterThan(0.25);
    expect(spread(clodList.map((clod) => clod.fallTicks))).toBeGreaterThan(0.4 * second);
    // A bigger clod is a bigger target, needs more stones, and hurts in a wider circle.
    const [small, big] = [...clodList]
      .sort((one, two) => one.size - two.size)
      .filter((_, index, all) => index === 0 || index === all.length - 1);
    expect(clodRadius(big!)).toBeGreaterThan(clodRadius(small!));
    expect(simOf("clod").targetRadius?.(big!)).toBe(clodRadius(big!));
    expect(clodImpactRadius(big!)).toBeGreaterThan(clodImpactRadius(small!));
  });

  test("patterns come between the random falls: a star, a ring, a checkerboard; while one comes, nothing else falls", () => {
    const state = game();
    // The star: its middle lands first, then the landings run out along six rays.
    const star = nextPattern(state);
    const late = state.tick - state.round.startTick - CAVEIN.patterns.first * TICKS_PER_SECOND;
    expect(Math.abs(late)).toBeLessThanOrEqual(1);
    expect(lessonHint(state)).toBe("star");
    expect(star.length).toBeGreaterThan(20);
    const [middle, ...rays] = star;
    expect(middle!.ticks).toBe(0);
    const away = (fall: Fall) => Math.hypot(fall.x - middle!.x, fall.y - middle!.y);
    const angleOf = (fall: Fall) => Math.atan2(fall.y - middle!.y, fall.x - middle!.x);
    const firstRay = angleOf(rays[0]!);
    for (const fall of rays) {
      // Each crumb lies on one of the six rays, and a crumb farther out lands later.
      expect(Math.abs(Math.sin((angleOf(fall) - firstRay) * 3))).toBeLessThan(0.01);
      const steps = Math.round(away(fall) / CAVEIN.patterns.crack.spacing);
      const wait = Math.round(steps * CAVEIN.patterns.star.stepSeconds * TICKS_PER_SECOND);
      expect(-fall.ticks).toBe(wait);
    }
    // While it comes, no other crumb comes, and only one big clod: a rich one, the reward, toward its end.
    const clodsBefore = new Set(clodsOf(state));
    const quiet = (CAVEIN.patterns.quietSeconds - 0.1) * TICKS_PER_SECOND;
    for (let tick = 0; tick < quiet; tick++) {
      const before = new Set(state.falls);
      step(state, NO_INPUT);
      // The rubble of a big clod that fell before can come.
      const fresh = state.falls.filter((fall) => !before.has(fall) && fall.ticks < fall.fallTicks);
      expect(fresh).toEqual([]);
    }
    const newClods = clodsOf(state).filter((clod) => !clodsBefore.has(clod));
    expect(newClods).toHaveLength(1);
    expect(newClods[0]!.rich).toBe(true);

    // The ring: all at once, around Seven, and he is safe in its middle.
    const ring = nextPattern(state);
    expect(lessonHint(state)).toBe("ring");
    expect(ring.every((fall) => fall.ticks === 0 && fall.fallTicks === ring[0]!.fallTicks)).toBe(
      true,
    );
    const middleX = ring.reduce((sum, fall) => sum + fall.x, 0) / ring.length;
    const middleY = ring.reduce((sum, fall) => sum + fall.y, 0) / ring.length;
    for (const fall of ring) {
      expect(Math.hypot(fall.x - middleX, fall.y - middleY)).toBeCloseTo(
        CAVEIN.patterns.ring.reach,
        0,
      );
      expect(inShadow(fall, state.player.x, state.player.y, PLAYER_HIT_RADIUS)).toBe(false);
    }

    // The checkerboard: first one half, then the other; the field of Seven falls second.
    const checker = nextPattern(state);
    expect(lessonHint(state)).toBe("checker");
    const { columns, rows, fallSeconds } = CAVEIN.patterns.checker;
    expect(checker).toHaveLength(columns * rows);
    const first = checker.filter((fall) => fall.ticks === 0);
    const later = checker.filter((fall) => fall.ticks < 0);
    expect(first).toHaveLength(Math.ceil((columns * rows) / 2));
    expect(later.every((fall) => fall.ticks === -fallSeconds * TICKS_PER_SECOND)).toBe(true);
    const nearest = [...checker].sort(
      (one, two) =>
        Math.hypot(one.x - state.player.x, one.y - state.player.y) -
        Math.hypot(two.x - state.player.x, two.y - state.player.y),
    )[0]!;
    expect(later).toContain(nearest);
    // The hint shows only the first time; a crack has none.
    runUntil(state, () => patternHint(state) === null, CAVEIN.patterns.hintSeconds + 0.1);
    for (let pattern = 0; pattern < 3; pattern++) nextPattern(state);
    expect(patternHint(state)).toBeNull();
  });

  test("a corridor runs past Seven on both sides, and a cross is two cracks at a right angle", () => {
    const state = createState(1, { cavein: { kind: "hazard", seconds: 90 } });
    state.player.immortal = true;
    for (let pattern = 0; pattern < 3; pattern++) nextPattern(state);
    const corridor = nextPattern(state);
    expect(lessonHint(state)).toBe("corridor");
    const { x, y } = state.player;
    expect(corridor.some((fall) => inShadow(fall, x, y, PLAYER_HIT_RADIUS))).toBe(false);
    // Two lines: the crumbs lie at the same distance from Seven's line, on both sides.
    const [one, two] = corridor;
    const angle = Math.atan2(two!.y - one!.y, two!.x - one!.x);
    const sides = corridor.map(
      (fall) => -Math.sin(angle) * (fall.x - x) + Math.cos(angle) * (fall.y - y),
    );
    for (const side of sides) {
      expect(Math.abs(side)).toBeCloseTo(CAVEIN.patterns.corridor.gap, 0);
    }
    expect(sides.some((side) => side > 0)).toBe(true);
    expect(sides.some((side) => side < 0)).toBe(true);

    nextPattern(state);
    nextPattern(state);
    const cross = nextPattern(state);
    expect(patternHint(state)).toBeNull();
    // The first crumbs of the two cracks wait no time; their lines are at a right angle.
    const second = cross.findIndex((fall, index) => index > 0 && fall.ticks === 0);
    expect(second).toBeGreaterThan(1);
    const angleOf = (line: Fall[]) =>
      Math.atan2(line.at(-1)!.y - line[0]!.y, line.at(-1)!.x - line[0]!.x);
    const turn = angleOf(cross.slice(0, second)) - angleOf(cross.slice(second));
    expect(Math.abs(Math.cos(turn))).toBeLessThan(0.01);
  });

  test("a giant clod covers almost the whole height of the field, over Seven, and lands with a boom", () => {
    const state = game();
    for (let pattern = 0; pattern < 4; pattern++) nextPattern(state);
    const [giant, ...others] = nextPattern(state);
    expect(others).toEqual([]);
    expect(lessonHint(state)).toBe("giant");
    expect(giant!.radius * 2).toBeGreaterThan(FIELD.height * 0.75);
    expect(inShadow(giant!, state.player.x, state.player.y, 0)).toBe(true);
    const events = runUntil(state, () => giant!.ticks > giant!.fallTicks, 3);
    expect(events).toContainEqual({ type: "clod-impact", x: giant!.x, y: giant!.y, size: 3 });
  });

  test("the whole field falls but one gap, far from Seven: the bot flies there", () => {
    const state = createState(1, { cavein: { kind: "hazard", seconds: 90 } });
    state.player.immortal = true;
    let field = nextPattern(state);
    while (state.fallGap === null) field = nextPattern(state);
    expect(lessonHint(state)).toBe("gap");
    const gap = state.fallGap;
    const { gapRadius, gapFrom, radius } = CAVEIN.patterns.gap;
    expect(field.length).toBeGreaterThan(80);
    expect(Math.hypot(gap.x - state.player.x, gap.y - state.player.y)).toBeGreaterThanOrEqual(
      gapFrom - 1,
    );
    // Only the gap is free: a point of the field is in a shadow, the middle of the gap is not.
    expect(field.some((fall) => inShadow(fall, gap.x, gap.y, PLAYER_HIT_RADIUS))).toBe(false);
    for (const [x, y] of [
      [0, 0],
      [-500, 200],
      [600, -300],
    ] as const) {
      if (Math.hypot(x - gap.x, y - gap.y) < gapRadius + radius) continue;
      expect(field.some((fall) => inShadow(fall, x, y, 0))).toBe(true);
    }
    // Many crumbs land at once: only some make a sound, and one big landing.
    runUntil(state, () => field[0]!.ticks === field[0]!.fallTicks - 1, 3);
    const events = step(state, NO_INPUT);
    const landings = events.filter(
      (event): event is Extract<SimEvent, { type: "clod-impact" }> => event.type === "clod-impact",
    );
    expect(landings.length).toBeLessThanOrEqual(10);
    expect(landings.some((event) => event.size === 3)).toBe(true);
    // The gap is over with its pattern.
    runUntil(state, () => state.fallGap === null, CAVEIN.patterns.quietSeconds);
  });

  test("a crumb hurts Seven in its circle when it lands, and not before", () => {
    expect(inShadow(landing(), 30, 0, 15)).toBe(true);
    expect(inShadow(landing(), 70, 0, 15)).toBe(false);
    const state = game();
    state.player.x = 0;
    state.player.y = 0;
    state.falls = [landing()];
    expect(fallHurts(state)).toBe(true);
    state.falls = [{ ...landing(), ticks: 5 }];
    expect(fallHurts(state)).toBe(false);
  });

  test("a big clod falls; its body does not hurt in its fall; when it lands, its shadow hurts, and it is gone", () => {
    const state = game();
    runUntil(state, () => clodsOf(state).length > 0, 20);
    const clod = clodsOf(state)[0]!;
    // A clod without veins of pollen, even a big one: it does not lie on the floor.
    clod.size = CLOD.size.max;
    clod.rich = false;
    expect(simOf("clod").harmless?.(clod)).toBe(true);
    expect(simOf("clod").moreBodies?.(clod)).toEqual([]);
    runUntil(state, () => clod.state === "landed", CLOD.fallSeconds.max + 0.1);
    expect(simOf("clod").harmless?.(clod)).toBe(false);
    expect(simOf("clod").moreBodies?.(clod)).toEqual([
      { x: clod.x, y: clod.y, radius: CLOD.impactRadius * clod.size },
    ]);
    step(state, NO_INPUT);
    expect(state.enemies.includes(clod)).toBe(false);
    // A landed clod drops no pollen.
    expect(state.loot.filter((loot) => loot.kind === "pollen")).toHaveLength(0);
  });

  test("only a rich clod, with veins of pollen, lies on the floor as a boulder: its body hurts, and a shot drops much pollen", () => {
    const state = game();
    runUntil(state, () => clodsOf(state).length > 0, 20);
    const clod = clodsOf(state)[0]!;
    clod.size = CLOD.size.min;
    clod.rich = true;
    runUntil(state, () => clod.state === "lying", CLOD.fallSeconds.max + 0.2);
    expect(clod.lieTicks).toBe(CLOD.lieSeconds * TICKS_PER_SECOND);
    expect(simOf("clod").harmless?.(clod)).toBe(false);
    expect(simOf("clod").moreBodies?.(clod)).toEqual([
      { x: clod.x, y: clod.y, radius: clodRadius(clod) },
    ]);
    expect(simOf("clod").botKeep?.(clod)).toBe(clodRadius(clod) + 30);
    expect(hurt(state, clod, 1000, [])).toBe(true);
    const grains = state.loot.reduce(
      (sum, loot) => sum + (loot.kind === "pollen" ? loot.grains : 0),
      0,
    );
    expect(grains).toBe(CLOD.richPollen);
  });

  test("a boulder crumbles after its time, without pollen, and at the collapse at the latest", () => {
    const state = game();
    runUntil(state, () => clodsOf(state).length > 0, 20);
    const clod = clodsOf(state)[0]!;
    clod.rich = true;
    runUntil(state, () => clod.state === "lying", CLOD.fallSeconds.max + 0.2);
    runUntil(state, () => !state.enemies.includes(clod), CLOD.lieSeconds + 0.2);
    expect(state.loot.filter((loot) => loot.kind === "pollen")).toHaveLength(0);
    // A clod that lands near the collapse lies only until the collapse starts.
    const late = game();
    const collapse = (SECONDS - CAVEIN.collapse.seconds) * TICKS_PER_SECOND;
    runUntil(late, () => late.tick - late.round.startTick >= collapse - TICKS_PER_SECOND, SECONDS);
    const lateClod: Clod = {
      ...clod,
      id: 999,
      state: "falling",
      stateTicks: 100,
      fallTicks: 100,
      lieTicks: 0,
    };
    late.enemies.push(lateClod);
    runUntil(late, () => lateClod.state !== "falling", 1);
    expect(lateClod.lieTicks).toBeGreaterThan(0);
    expect(lateClod.lieTicks).toBeLessThan(CLOD.lieSeconds * TICKS_PER_SECOND);
    expect(late.tick + lateClod.lieTicks).toBeLessThanOrEqual(late.round.startTick + collapse + 1);
  });

  test("a landed fall lies as rubble for a time; it does not hurt, and then it is gone", () => {
    const state = game();
    state.player.x = 0;
    state.player.y = 0;
    state.falls = [{ ...landing(), ticks: 9 }];
    step(state, NO_INPUT);
    expect(state.falls).toHaveLength(1);
    step(state, NO_INPUT);
    expect(state.falls).toHaveLength(1);
    expect(fallHurts(state)).toBe(false);
    runUntil(
      state,
      () => state.falls.every((fall) => fall.radius !== 40),
      CAVEIN.rubbleSeconds + 0.1,
    );
  });

  test("the roof cracks over each new big clod, and a landed clod leaves its rubble", () => {
    const state = game();
    const events: SimEvent[] = [];
    while (clodsOf(state).length === 0) events.push(...step(state, NO_INPUT));
    const clod = clodsOf(state)[0]!;
    expect(events).toContainEqual({ type: "roof-crack", x: clod.x, y: clod.y });
    runUntil(state, () => clod.state === "landed", CLOD.fallSeconds.max + 0.1);
    expect(
      state.falls.some(
        (fall) => fall.x === clod.x && fall.y === clod.y && fall.ticks > fall.fallTicks,
      ),
    ).toBe(true);
  });

  test("a big clod that Seven shoots in its fall drops its pollen", () => {
    const state = game();
    runUntil(state, () => clodsOf(state).length > 0, 20);
    const clod = clodsOf(state)[0]!;
    clod.rich = false;
    expect(hurt(state, clod, 100, [])).toBe(true);
    const grains = state.loot.reduce(
      (sum, loot) => sum + (loot.kind === "pollen" ? loot.grains : 0),
      0,
    );
    expect(grains).toBe(CLOD.pollen);
  });

  test("at the end, the tunnel collapses: rows of crumbs come down from the top edge", () => {
    const state = game();
    const start = (SECONDS - CAVEIN.collapse.seconds) * TICKS_PER_SECOND;
    runUntil(state, () => state.tick >= start + 1, SECONDS);
    const row = state.falls.filter((fall) => fall.radius === CAVEIN.collapse.radius);
    expect(row.length).toBeGreaterThan(8);
    expect(Math.min(...row.map((fall) => fall.y))).toBeGreaterThan(CAVEIN.collapse.from - 30);
  });

  test("the roller has a gap in each row, nothing else falls while it comes, a hint says to fly down, and the bottom stays free", () => {
    const state = game();
    const start = (SECONDS - CAVEIN.collapse.seconds) * TICKS_PER_SECOND;
    runUntil(state, () => state.tick >= start + 1, SECONDS);
    expect(lessonHint(state)).toBe("collapse");
    const rows: { xs: number[]; y: number }[] = [];
    while (isCollapsing(state)) {
      step(state, NO_INPUT);
      // The crumbs that started to fall in this tick: one row.
      const fresh = state.falls.filter((fall) => fall.ticks === 1);
      if (fresh.length === 0) continue;
      // Only the crumbs of the rows fall now.
      expect(fresh.every((fall) => fall.radius === CAVEIN.collapse.radius)).toBe(true);
      rows.push({ xs: fresh.map((fall) => fall.x), y: Math.min(...fresh.map((fall) => fall.y)) });
    }
    expect(lessonHint(state)).toBeNull();
    expect(rows.length).toBeGreaterThan(10);
    for (const { xs } of rows) {
      // A gap: two places next to each other are free, wider than a crumb.
      const sorted = [...xs].sort((one, two) => one - two);
      const widest = Math.max(...sorted.slice(1).map((x, index) => x - (sorted[index] ?? x)));
      expect(widest).toBeGreaterThan(CAVEIN.collapse.spacing * 2);
    }
    const lowest = Math.min(...rows.map((row) => row.y));
    expect(lowest).toBeGreaterThan(CAVEIN.collapse.to - 60);
  });

  test("it rumbles more and more, the way to the goal counts its time, and it is won when the dust has settled", () => {
    const state = game();
    const early = rumbleOf(state);
    runUntil(state, () => state.tick >= 20 * TICKS_PER_SECOND, 21);
    expect(rumbleOf(state)).toBeGreaterThan(early);
    expect(caveinPart(state)).toBeCloseTo(20 / (SECONDS + CAVEIN.settleSeconds), 2);
    expect(roundProgress(state)).toBeCloseTo(caveinPart(state), 5);
    runUntil(state, () => !isCollapsing(state), SECONDS);
    expect(isCaveinRunning(state)).toBe(true);
    expect(state.over).toBeNull();
    runUntil(state, () => state.over !== null, CAVEIN.settleSeconds + 1);
    expect(state.over).toBe("won");
    expect(rumbleOf(state)).toBe(0);
  });

  test("without a cave-in, nothing of it happens", () => {
    const state = createState(1, {});
    expect(isCollapsing(state)).toBe(false);
    expect(isCaveinRunning(state)).toBe(false);
    expect(caveinPart(state)).toBe(0);
    expect(rumbleOf(state)).toBe(0);
    expect(showsCaveinHint(state)).toBe(false);
  });
});

describe("the crumbling roof", () => {
  /** A wave of ants under a crumbling roof. Nothing can hurt Seven. */
  function roofGame(): GameState {
    const state = createState(1, { ants: FIRST_ANTS, cavein: ROOF.waves });
    state.player.immortal = true;
    return state;
  }

  test("while the ants fight, big clods and crumbs fall after a calm start, but no pattern, no collapse and no hint", () => {
    const state = roofGame();
    runUntil(state, () => state.tick >= (ROOF.calmSeconds - 0.1) * TICKS_PER_SECOND, 5);
    expect(state.falls).toHaveLength(0);
    expect(clodsOf(state)).toHaveLength(0);
    let clods = 0;
    let crumbs = 0;
    for (let tick = 0; tick < 30 * TICKS_PER_SECOND; tick++) {
      const before = state.falls.length;
      const events = step(state, NO_INPUT);
      clods += events.filter((event) => event.type === "roof-crack").length;
      // One crumb at a time: no pattern brings many at once.
      expect(state.falls.length - before).toBeLessThanOrEqual(2);
      crumbs += Math.max(state.falls.length - before, 0);
      expect(patternHint(state)).toBeNull();
    }
    // About one big clod each `clodEvery` and one crumb each `crumbEvery`.
    expect(clods).toBeGreaterThan(30 / ROOF.waves.clodEvery / 2);
    expect(clods).toBeLessThan((30 / ROOF.waves.clodEvery) * 2);
    expect(crumbs).toBeGreaterThan(30 / ROOF.waves.crumbEvery / 2);
    expect(caveinHazard(state.wave)).toBeNull();
    expect(isCollapsing(state)).toBe(false);
    expect(isCaveinRunning(state)).toBe(false);
    expect(caveinPart(state)).toBe(0);
    expect(showsCaveinHint(state)).toBe(false);
    expect(rumbleOf(state)).toBe(ROOF.rumble);
  });

  test("when the last ant is dead, nothing more falls, a boulder crumbles without pollen, and the wave is won", () => {
    const state = roofGame();
    runUntil(state, () => clodsOf(state).length > 0, 20);
    const clod = clodsOf(state)[0]!;
    clod.rich = true;
    runUntil(state, () => clod.state === "lying", CLOD.fallSeconds.max + 0.2);
    expect(clod.lieTicks).toBe(CLOD.lieSeconds * TICKS_PER_SECOND);
    state.enemies = state.enemies.filter((enemy) => enemy.kind === "clod");
    const pollen = state.loot.length;
    step(state, NO_INPUT);
    step(state, NO_INPUT);
    expect(state.enemies).not.toContain(clod);
    expect(state.loot).toHaveLength(pollen);
    expect(rumbleOf(state)).toBe(0);
    runUntil(state, () => state.over !== null, CLOD.fallSeconds.max + 1);
    expect(state.over).toBe("won");
    expect(state.enemies).toHaveLength(0);
  });

  test("a big clod does not move the way to the goal back: only the ants count", () => {
    const state = roofGame();
    runUntil(state, () => clodsOf(state).length > 0, 20);
    const ants = state.enemies.filter((enemy) => enemy.kind === "ant");
    state.enemies = [...ants.slice(10), ...clodsOf(state)];
    const progress = roundProgress(state);
    expect(progress).toBeCloseTo(10 / 40, 5);
    state.enemies.push({ ...clodsOf(state)[0]!, id: 999 });
    expect(roundProgress(state)).toBe(progress);
  });

  test("in a boss fight, it crumbles only in the last phase of the boss", () => {
    const state = createState(1, { ...BOSS_WAVES.antqueen, cavein: ROOF.boss });
    state.player.immortal = true;
    const queen = state.enemies.find((enemy): enemy is AntQueen => enemy.kind === "antqueen")!;
    runUntil(state, () => state.tick >= 20 * TICKS_PER_SECOND, 21);
    expect(clodsOf(state)).toHaveLength(0);
    expect(state.falls).toHaveLength(0);
    expect(rumbleOf(state)).toBe(0);
    queen.phase = 3;
    runUntil(state, () => clodsOf(state).length > 0, 30);
    expect(rumbleOf(state)).toBe(ROOF.rumble);
  });
});
