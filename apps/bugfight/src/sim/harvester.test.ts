import { describe, expect, it, vi } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { HARVESTER, HARVESTER_POLLEN } from "../content/harvester.ts";
import type { SimEvent } from "./events.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import { harvesterTargets, shotsOnHarvester } from "./harvester-hits.ts";
import { isInPart } from "./harvester-parts.ts";
import {
  hasteNow,
  headLift,
  pipeMouth,
  placeOnMachine,
  stationNow,
  wiperLine,
} from "./harvester-places.ts";
import {
  harvesterGoal,
  harvesterGroundOf,
  harvesterHint,
  harvesterHurts,
  harvesterPart,
  isFleeingReel,
  isHarvesterOn,
} from "./harvester.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import type { Harvester } from "./state-harvester.ts";
import { step } from "./step.ts";

// Some tests play a minute of game time.
vi.setConfig({ testTimeout: 30_000 });

/** A game in the level. Seven waits at the top left, out of the way, and nothing hurts him. */
function start(seed = 1): { state: GameState; machine: Harvester; events: SimEvent[] } {
  const state = createState(seed, waveOfHazard("harvester"), { budget: HARVESTER_POLLEN });
  Object.assign(state.player, { x: -760, y: 400 });
  return { state, machine: state.attacks.harvester, events: [] };
}
type Game = ReturnType<typeof start>;

/** Runs the game for this many ticks, or until the condition is true. */
function run(game: Game, ticks: number, until: () => boolean = () => false): SimEvent[] {
  const from = game.events.length;
  for (let tick = 0; tick < ticks && !until(); tick++) {
    game.state.player.safeTicks = 100;
    game.events.push(...step(game.state, NO_INPUT));
  }
  return game.events.slice(from);
}
const typesOf = (events: SimEvent[]) => new Set(events.map(({ type }) => type));

/** Shoots each thing of the machine that fits. */
function shoot(game: Game, damage: number, near: (at: { x: number; y: number }) => boolean) {
  for (const target of harvesterTargets(game.state, game.machine, game.events))
    if (near(target)) target.hit(damage);
}
/** Jams all three gears: a clod comes, it breaks, its stone rolls into the reel. */
function breakReel(game: Game) {
  run(game, 60 * 120, () => {
    if (game.machine.act === "holding") return true;
    shoot(game, 1e4, ({ y }) => y < 300);
    return false;
  });
}
const holdAt = (game: Game, station: number) => {
  breakReel(game);
  run(game, 60 * 120, () => {
    if (game.machine.act !== "holding") return false;
    if (game.machine.station === station) return true;
    shoot(game, 1e5, () => true);
    return false;
  });
};

describe("the flight from the harvester", () => {
  it("rumbles, then the reel comes up, and the guests flee out of it", () => {
    const game = start();
    expect(harvesterHint(game.state)).toBe("harvester");
    const first = run(game, ticksOf(2.2));
    expect(typesOf(first)).toContain("harvester-rumbles");
    const [ant] = game.state.enemies;
    expect(ant && isFleeingReel(game.state, ant)).toBe(true);
    const comes = run(game, ticksOf(4));
    expect(typesOf(comes)).toContain("harvester-comes");
    expect(game.machine.front).toBeGreaterThan(HARVESTER.start.near);
    run(game, ticksOf(12));
    expect(ant && isFleeingReel(game.state, ant)).toBe(false);
    expect(harvesterPart(game.state)).toBe(0);
  });

  it("hurts Seven when he waits for the reel", () => {
    const { state } = start();
    Object.assign(state.player, { x: 0, y: -400 });
    const spots = state.player.spots;
    for (let tick = 0; tick < ticksOf(6); tick++) step(state, NO_INPUT);
    expect(state.player.spots).toBeLessThan(spots);
  });

  it("jams a gear with a stone: the machine stands back and comes again", () => {
    const game = start();
    run(game, 1200, () => game.machine.clods.some(({ y }) => y < 380));
    shoot(game, 10, () => true);
    expect(game.events.at(-1)?.type).toBe("harvester-clod-hit");
    shoot(game, 1e4, () => true);
    expect(game.events.at(-1)?.type).toBe("harvester-clod-breaks");
    const before = game.machine.front;
    const jam = run(game, 1200, () => game.machine.act === "jammed");
    expect(typesOf(jam)).toContain("harvester-jams");
    expect(harvesterGoal(game.machine)).toEqual({ gears: 1, fuses: 0 });
    expect(harvesterHint(game.state)).toBeNull();
    run(game, ticksOf(1.5));
    expect(game.machine.front).toBeLessThan(before + 200);
    expect(game.machine.spin).toBeLessThan(0.2);
    run(game, ticksOf(2));
    expect(game.machine.act).toBe("chasing");
  });

  it("lets a stone clink on a gear that is jammed already, and drives over a whole clod", () => {
    const game = start();
    run(game, 1200, () => game.machine.clods.length > 0);
    game.machine.jammed.push(1);
    const [clod] = game.machine.clods;
    Object.assign(clod ?? {}, { rolling: true, x: 0, y: game.machine.front + 60 });
    expect(typesOf(run(game, 40))).toContain("harvester-clinks");
    expect(game.machine.jammed).toEqual([1]);
    run(game, 1200, () => game.machine.clods.length > 0);
    Object.assign(game.machine.clods[0] ?? {}, { y: game.machine.front + 40 });
    const count = game.machine.clods.length;
    run(game, 3);
    expect(game.machine.clods.length).toBeLessThan(count);
    expect(game.machine.act).toBe("chasing");
  });

  it("runs over the insects in the way of a stone", () => {
    const game = start();
    run(game, 1200, () => game.machine.act === "chasing" && game.machine.clods.length > 0);
    const enemy = game.state.enemies.find((one) => Math.abs(one.y) < 400);
    if (enemy === undefined) throw new Error("no insect in the field");
    const [clod] = game.machine.clods;
    Object.assign(clod ?? {}, { rolling: true, x: enemy.x, y: enemy.y + 10 });
    enemy.hitPoints = 1;
    const events = run(game, 4);
    expect(events.some((event) => event.type === "enemy-died")).toBe(true);
    expect(game.state.enemies).not.toContain(enemy);
  });

  it("throws heads after a warning. They fall back and take the insects near them into the reel", () => {
    const game = start();
    run(game, 1200, () => game.machine.act === "chasing" && game.machine.front > -400);
    game.machine.jammed.push(0);
    game.machine.headTicks = 1;
    expect(typesOf(run(game, 2))).toContain("harvester-head-warns");
    const [head] = game.machine.heads;
    if (head === undefined) throw new Error("no head");
    expect(headLift(head)).toBe(0);
    expect(typesOf(run(game, ticksOf(HARVESTER.head.warn)))).toContain("harvester-tosses");
    run(game, ticksOf(1.2));
    const rider = game.state.enemies.find(
      (one) => isReachable(one) && !isFleeingReel(game.state, one),
    );
    if (rider === undefined) throw new Error("no insect");
    // Its place in the formation is in the way of the head.
    Object.assign(head, { x: rider.x });
    run(game, 2);
    expect(head.riders).toContain(rider.id);
    expect(isFleeingReel(game.state, rider)).toBe(true);
    const back = run(game, ticksOf(2.2));
    expect(typesOf(back)).toContain("harvester-takes");
    expect(game.machine.taken).toBeGreaterThan(0);
    expect(game.state.enemies).not.toContain(rider);
  });

  it("bursts a head: it hurts the insects near it and gives a grain", () => {
    const game = start();
    run(game, 1200, () => game.machine.act === "chasing" && game.machine.front > -400);
    game.machine.jammed.push(0);
    game.machine.headTicks = 1;
    run(game, 2 + ticksOf(HARVESTER.head.warn + 1));
    const [head] = game.machine.heads;
    const [enemy] = game.state.enemies;
    if (head === undefined || enemy === undefined) throw new Error("nothing to shoot");
    Object.assign(enemy, { x: head.x + 20, y: head.y, hitPoints: 1 });
    const at = { x: head.x, y: head.y };
    shoot(game, 1, ({ x, y }) => x === at.x && y === at.y);
    expect(game.machine.heads).toContain(head);
    shoot(game, 1e4, ({ x, y }) => x === at.x && y === at.y);
    expect(game.machine.heads).not.toContain(head);
    expect(game.machine.headsPaid).toBe(1);
    expect(game.state.enemies).not.toContain(enemy);
    expect(typesOf(game.events)).toContain("harvester-head-bursts");
  });

  it("hurts Seven with a thrown head", () => {
    const game = start();
    run(game, 1200, () => game.machine.act === "chasing" && game.machine.front > -400);
    game.machine.jammed.push(0);
    game.machine.headTicks = 1;
    run(game, 2 + ticksOf(HARVESTER.head.warn + 0.8));
    const [head] = game.machine.heads;
    Object.assign(game.state.player, { x: head?.x, y: head?.y });
    run(game, 1);
    expect(harvesterHurts(game.state)).toBe(true);
  });

  it("drops a head that it did not throw when the machine stops", () => {
    const game = start();
    run(game, 1200, () => game.machine.act === "chasing" && game.machine.front > -400);
    game.machine.jammed.push(0, 2);
    game.machine.headTicks = 1;
    run(game, 3);
    expect(game.machine.heads).toHaveLength(2);
    game.machine.act = "jammed";
    run(game, 1);
    expect(game.machine.heads).toHaveLength(0);
  });
});

describe("over the harvester", () => {
  it("breaks its reel with the third stone, and goes on under Seven to its cab", () => {
    const game = start();
    breakReel(game);
    expect(typesOf(game.events)).toContain("harvester-breaks");
    expect(typesOf(game.events)).toContain("harvester-hoots");
    expect(stationNow(game.machine).part).toBe("wiper");
    expect(harvesterHint(game.state)).toBe("harvesterFuses");
    expect(harvesterPart(game.state)).toBe(3 / 8);
  });

  it("wipes over its glass after a warning, and hurts only at the wiper", () => {
    const game = start();
    holdAt(game, 0);
    const { machine } = game;
    expect(isInPart(machine, wiperLine(machine, machine.angle).to)).toBe(false);
    expect(typesOf(run(game, 1200, () => machine.beat.phase === "warn"))).toContain(
      "harvester-squirts",
    );
    run(game, 600, () => machine.beat.phase === "work");
    run(game, 10);
    expect(isInPart(machine, wiperLine(machine, machine.angle).to)).toBe(true);
    expect(isInPart(machine, { x: 700, y: -400 })).toBe(false);
    const { side } = machine;
    run(game, 600, () => machine.beat.phase === "rest");
    expect(machine.side).toBe(-side);
    expect(typesOf(game.events)).toContain("harvester-wipes");
  });

  it("pours seeds at Seven out of the pipe of its tank, and they fall to dust when the fuse blows", () => {
    const game = start();
    holdAt(game, 1);
    const { machine, state } = game;
    Object.assign(state.player, { x: 200, y: -300 });
    run(game, 1800, () => machine.beat.phase === "work");
    run(game, ticksOf(0.8));
    expect(state.drops.some(({ look }) => look === "grain")).toBe(true);
    expect(isInPart(machine, pipeMouth(machine, machine.angle))).toBe(false);
    shoot(game, 1e5, () => true);
    expect(typesOf(run(game, 1))).toContain("harvester-dust");
    expect(state.drops.some(({ look }) => look === "grain")).toBe(false);
    expect(machine.act).toBe("passing");
    expect(harvesterHint(state)).toBeNull();
  });

  it("blows hot smoke down some of its lanes, never down all of them", () => {
    const game = start();
    holdAt(game, 2);
    const { machine } = game;
    const { pipes, patterns } = HARVESTER.exhaust;
    for (const pattern of patterns) expect(pattern.length).toBeLessThan(pipes.length);
    run(game, 1800, () => machine.beat.phase === "work");
    const hot = pipes.filter((x) => isInPart(machine, { x, y: -300 }));
    expect(hot.length).toBeGreaterThan(0);
    expect(hot.length).toBeLessThan(pipes.length);
    expect([...typesOf(game.events)]).toEqual(
      expect.arrayContaining(["harvester-pipe-coughs", "harvester-blows"]),
    );
  });

  it("throws straw in arms, and rests shorter when Seven needs long", () => {
    const game = start();
    holdAt(game, 3);
    const { machine, state } = game;
    expect(hasteNow(machine)).toBe(1);
    run(game, 1800, () => state.drops.some(({ look }) => look === "splinter"));
    expect(state.drops.length).toBeGreaterThan(0);
    expect(isInPart(machine, { x: 0, y: 0 })).toBe(false);
    machine.actTicks = ticksOf(60);
    expect(hasteNow(machine)).toBeLessThan(1);
  });

  it("gives a grain for a bolt that pops", () => {
    const game = start();
    holdAt(game, 0);
    game.machine.fuses.fill(1e6);
    shoot(game, 10, () => true);
    shoot(game, 1e4, () => true);
    expect(game.machine.bolts.every((bolt) => bolt === 0)).toBe(true);
    expect(typesOf(game.events)).toContain("harvester-bolt-pops");
    expect(typesOf(game.events)).toContain("harvester-fuse-hit");
  });

  it("takes the hits of stones, fluff, bursts and the beam", () => {
    const game = start();
    holdAt(game, 0);
    const { machine, state } = game;
    const fuse = HARVESTER.fuses.find(({ station }) => station === 0);
    const at = { x: fuse?.x ?? 0, y: machine.front - (fuse?.back ?? 0) };
    const lifeAfter = (change: object) => {
      const before = machine.fuses[0] ?? 0;
      Object.assign(state, { seeds: [], fluffs: [], specialBursts: [], beam: null }, change);
      shotsOnHarvester(state, machine, []);
      return before - (machine.fuses[0] ?? 0);
    };
    expect(lifeAfter({ seeds: [{ ...at, radius: 5, damage: 40 }] })).toBe(40);
    expect(state.seeds).toHaveLength(0);
    expect(lifeAfter({ seeds: [{ x: 700, y: -400, radius: 5, damage: 40 }] })).toBe(0);
    expect(state.seeds).toHaveLength(1);
    expect(lifeAfter({ fluffs: [{ ...at, damage: 50 }] })).toBe(50);
    expect(lifeAfter({ specialBursts: [{ ...at, kind: "rocket", size: 1, power: 1 }] })).toBe(400);
    const beam = { x: at.x, fromY: at.y - 100, toY: at.y + 100 };
    expect(lifeAfter({ beam })).toBeGreaterThan(0);
    expect(lifeAfter({ beam: { ...beam, x: 790 } })).toBe(0);
  });
});

describe("the end of the harvester", () => {
  it("coughs, stands in steam, and its seeds rain on Seven", () => {
    const game = start();
    holdAt(game, 3);
    const { machine, state } = game;
    shoot(game, 1e5, () => true);
    run(game, 2);
    expect(machine.act).toBe("coughing");
    expect(harvesterHint(state)).toBeNull();
    run(game, 1200, () => machine.act === "standing");
    expect(state.enemies).toHaveLength(0);
    expect(state.drops).toHaveLength(0);
    expect(harvesterHint(state)).toBe("harvesterStands");
    run(game, 2400, () => machine.act === "raining");
    expect(machine.speed).toBe(0);
    expect(isHarvesterOn(state)).toBe(true);
    run(game, 1200, () => state.over !== null);
    expect(state.over).toBe("won");
    expect(isHarvesterOn(state)).toBe(false);
    expect(harvesterPart(state)).toBe(1);
    expect(harvesterHint(state)).toBeNull();
    const rains = game.events.filter(({ type }) => type === "harvester-rains");
    expect(rains).toHaveLength(HARVESTER.end.showers);
  });

  it.each(["rocket", "cork"] as const)("a %s bursts at its first fuse and hurts it", (kind) => {
    const game = start();
    holdAt(game, 0);
    game.state.enemies = [];
    const [fuse] = HARVESTER.fuses;
    const { x, y } = placeOnMachine(game.machine, fuse.x, fuse.back);
    const before = game.machine.fuses[0]!;
    Object.assign(game.state.player, { x, y: y - 260, special: kind, charges: 1 });
    step(game.state, { ...NO_INPUT, special: true });
    run(game, 90, () => game.machine.fuses[0]! < before);
    expect(game.machine.fuses[0]).toBeLessThan(before);
  });

  it("chases the last insects away with its steam", () => {
    const game = start();
    run(game, ticksOf(3));
    expect(game.state.enemies.length).toBeGreaterThan(0);
    Object.assign(game.machine, { act: "coughing", actTicks: ticksOf(5) });
    run(game, 1);
    expect(game.state.enemies).toHaveLength(0);
  });
});

it("does nothing in other levels", () => {
  const state = createState(1);
  step(state, NO_INPUT);
  expect(harvesterPart(state)).toBe(0);
  expect(harvesterHint(state)).toBeNull();
  expect(isHarvesterOn(state)).toBe(false);
  expect(harvesterHurts(state)).toBe(false);
  expect(harvesterGroundOf(state)).toBeNull();
  expect(isFleeingReel(state, { id: 1 })).toBe(false);
});
