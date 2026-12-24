import { describe, expect, test } from "vitest";
import {
  DRILL_GRUB as GRUB,
  DRILL_LOG as LOG,
  DRILLMASTER as BOSS,
  type DrillAttack,
} from "../content/drillmaster.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { cryLengthOf } from "./boss-bar.ts";
import {
  canJam,
  drillCircles,
  drillDamage,
  drillHeight,
  drillmasterCry,
  drillOpacity,
  drillReach,
  drillSpin,
  isDrillHarmless,
  isDrillHidden,
  isDrillUntouchable,
  openHoles,
} from "./drillmaster-body.ts";
import {
  drillLogsOf,
  grubsOf,
  logCircles,
  logLife,
  logRadius,
  rollTrunks,
  trunkX,
  wakeGrubs,
} from "./drillmaster-things.ts";
import { catchInDrillHole, freePlace, newSeam, openHole } from "./drillmaster-wood.ts";
import { botIgnoresDrillmaster, drillmasterKeep, hurtDrillmaster, lidCut } from "./drillmaster.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { hurt } from "./hits.ts";
import { createState, type Drillmaster, type GameState } from "./state.ts";
import { NO_INPUT } from "./input.ts";
import { step } from "./step.ts";
import { runFor, runUntil } from "./testing.ts";

type Phase = Drillmaster["phase"];

/** The boss fight. Nothing can hurt Seven. `again`: a new try, with the short entrance. */
function fight(again = false): { state: GameState; boss: Drillmaster } {
  const state = createState(1, BOSS_WAVES.drillmaster, { again });
  state.player.immortal = true;
  const boss = state.enemies.find((enemy): enemy is Drillmaster => enemy.kind === "drillmaster")!;
  return { state, boss };
}

/** The fight in a phase: he hangs in the air and waits for his next attack. */
function inPhase(phase: Phase): { state: GameState; boss: Drillmaster } {
  const { state, boss } = fight(true);
  runFor(state, 1 / 120);
  Object.assign(boss, {
    ...{ state: "hovering", stateTicks: 0, x: 0, y: 215, attackTicks: 1, phase },
    hitPoints: BOSS.hitPoints * (BOSS.phases[phase].from - 0.01),
  });
  return { state, boss };
}

/** Starts this attack now, and runs to the state after his flight. Returns the events. */
function startAttack(state: GameState, boss: Drillmaster, attack: DrillAttack): SimEvent[] {
  boss.attacks = (BOSS.phases[boss.phase].attacks as readonly DrillAttack[]).indexOf(attack);
  boss.attackTicks = 1;
  return runUntil(state, () => boss.state !== "hovering" && boss.state !== "flying", 3);
}

const countOf = (events: readonly SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

/** Stones fly into this hole until the drill jams. */
function jam(state: GameState, boss: Drillmaster): SimEvent[] {
  const events: SimEvent[] = [];
  const hole = openHoles(boss)[0]!;
  while (canJam(boss)) expect(catchInDrillHole(state, { ...hole, damage: 60 }, events)).toBe(true);
  return events;
}

describe("the entrance of the Drillmaster", () => {
  test("he comes with the ground, cuts a lid, climbs out, and cries", () => {
    const { state, boss } = fight();
    expect(lidCut(state, boss)).toBe(0);
    const events = runUntil(state, () => boss.state === "noticing", 8);
    expect(countOf(events, "drillmaster-lid")).toBe(1);
    expect(countOf(events, "drillmaster-climb")).toBe(1);
    expect(openHoles(boss)).toHaveLength(1);
    expect(lidCut(state, boss)).toBe(1);
    expect(isDrillUntouchable(boss)).toBe(true);
    expect(drillDamage(boss, 100)).toBe(0);
    expect(isDrillHarmless(boss)).toBe(true);
    runUntil(state, () => boss.state === "roaring", 4);
    expect(drillmasterCry(boss)).toBe(BOSS.roarSeconds);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    runUntil(state, () => boss.state === "hovering", 4);
    expect(drillmasterCry(boss)).toBeNull();
    expect(boss.y).toBe(BOSS.entrance.y);
  });

  test("in a new try it is short", () => {
    const { state, boss } = fight(true);
    runUntil(state, () => boss.state === "roaring", 4);
    expect(state.tick).toBeLessThan(ticksOf(2));
  });
});

describe("the Drillmaster in the wood", () => {
  test("he drills himself in, his tip hunts Seven, and he bursts out of another place", () => {
    const { state, boss } = inPhase(1);
    const from = startAttack(state, boss, "bore");
    expect(countOf(from, "drillmaster-drill")).toBe(1);
    expect(drillSpin(boss)).toBe(1);
    expect(drillCircles(boss)).toHaveLength(1);
    const start = { x: boss.x, y: boss.y };
    runUntil(state, () => boss.state === "tunneling", 2);
    expect(drillOpacity(boss)).toBe(0);
    expect(isDrillHidden(boss)).toBe(true);
    expect(isDrillHarmless(boss)).toBe(false);
    expect(drillReach(boss)).toBe(BOSS.bore.tipRadius);
    expect(drillCircles(boss)).toHaveLength(0);
    expect(botIgnoresDrillmaster(boss)).toBe(true);
    expect(drillmasterKeep(boss)).toBeNull();
    // It comes near Seven.
    runFor(state, 2);
    const { player } = state;
    expect(Math.hypot(boss.x - player.x, boss.y - player.y)).toBeLessThan(260);
    const events = runUntil(state, () => boss.state === "bursting", 6);
    expect(countOf(events, "drillmaster-bulge")).toBe(1);
    expect(countOf(events, "drillmaster-burst")).toBe(1);
    expect(Math.hypot(boss.x - start.x, boss.y - start.y)).toBeGreaterThan(200);
    expect(openHoles(boss)).toHaveLength(2);
    expect(state.drops.length).toBeGreaterThan(10);
    runUntil(state, () => boss.state === "hovering", 3);
    expect(botIgnoresDrillmaster(boss)).toBe(false);
    expect(drillmasterKeep(boss)).toBe(BOSS.keep);
  });

  test("an old hole squirts resin while he hunts", () => {
    const { state, boss } = inPhase(1);
    openHole(boss, BOSS.holes.places[3]!);
    startAttack(state, boss, "bore");
    const events = runUntil(state, () => boss.state === "bulging", 9);
    expect(countOf(events, "drillmaster-sap")).toBeGreaterThan(1);
  });

  test("stones in an open hole jam his drill: he sticks there, and each hit counts more", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "bore");
    const hole = { x: boss.x, y: boss.y };
    expect(catchInDrillHole(state, { ...hole, damage: 50 }, [])).toBe(false);
    runUntil(state, () => boss.state === "tunneling", 2);
    expect(catchInDrillHole(state, { x: hole.x + 90, y: hole.y, damage: 50 }, [])).toBe(false);
    const events = jam(state, boss);
    expect(countOf(events, "drillmaster-clonk")).toBeGreaterThan(5);
    expect(countOf(events, "drillmaster-jam")).toBe(1);
    expect(isDrillHarmless(boss)).toBe(true);
    runUntil(state, () => boss.state === "stuck", 1);
    expect(boss).toMatchObject(hole);
    expect(drillSpin(boss)).toBe(0);
    expect(drillOpacity(boss)).toBe(1);
    expect(drillDamage(boss, 100)).toBeGreaterThan(100);
    runUntil(state, () => boss.state === "hovering", 5);
    expect(drillDamage(boss, 100)).toBeLessThan(100);
  });

  test("the stones of the weapon fly into the hole by themselves", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "bore");
    runUntil(state, () => boss.state === "tunneling", 2);
    const hole = openHoles(boss)[0]!;
    Object.assign(state.player, { x: hole.x, y: hole.y - 150 });
    const events: SimEvent[] = [];
    for (let tick = 0; tick < 120; tick++)
      events.push(...step(state, { ...NO_INPUT, fire: true, moveX: 0, moveY: 0 }));
    expect(countOf(events, "drillmaster-clonk")).toBeGreaterThan(0);
    expect(boss.jam).toBeGreaterThan(0);
  });

  test("no other fight has holes", () => {
    const state = createState(1, BOSS_WAVES.diva);
    expect(catchInDrillHole(state, { x: 0, y: 0, damage: 1 }, [])).toBe(false);
  });

  test("resin closes the oldest hole, and a new drill opens it again", () => {
    const { state, boss } = inPhase(1);
    const most = BOSS.phases[1].holes;
    BOSS.holes.places.slice(0, most + 1).forEach((place, number) => {
      openHole(boss, place);
      boss.holes[number]!.ticks = 100 - number;
    });
    boss.holes[most]!.ticks = 0;
    expect(openHoles(boss)).toHaveLength(most);
    expect(boss.holes[0]!.closing).toBeGreaterThan(0);
    runFor(state, BOSS.holes.closeSeconds + 0.1);
    expect(boss.holes).toHaveLength(most);
    openHole(boss, boss.holes[0]!);
    expect(boss.holes).toHaveLength(most);
    // All places are open: he takes one of them.
    boss.holes = BOSS.holes.places.map(({ x, y }) => ({ x, y, ticks: 0, closing: 0 }));
    expect(BOSS.holes.places).toContainEqual(freePlace(state, boss, { x: 0, y: 0 }));
    boss.attack = null;
    startAttack(state, boss, "bore");
    expect(BOSS.holes.places).toContainEqual({ x: boss.x, y: boss.y });
  });
});

describe("the attacks of the Drillmaster", () => {
  test("he saws with his tail in front: a curtain of splinters with gaps falls", () => {
    const { state, boss } = inPhase(2);
    startAttack(state, boss, "saw");
    expect(boss.aimY).toBe(1);
    state.drops = [];
    const gaps = [...boss.gaps];
    runFor(state, BOSS.saw.seconds * 0.95);
    expect(state.drops.length).toBeGreaterThan(8);
    for (const drop of state.drops)
      for (const gap of gaps) expect(Math.abs(drop.x - gap)).toBeGreaterThan(BOSS.saw.gap / 2 - 3);
    const events = runUntil(state, () => boss.state !== "sawing", 6);
    expect(countOf(events, "drillmaster-saw")).toBe(1);
    expect(boss.aimY).toBe(-1);
  });

  test("he throws cores out of the wood. They roll at Seven and break after some stones", () => {
    const { state, boss } = inPhase(2);
    startAttack(state, boss, "cores");
    runUntil(state, () => drillLogsOf(state).length > 0, 3);
    const core = drillLogsOf(state)[0]!;
    expect(core).toMatchObject({ piece: "core", state: "rocking" });
    expect(core.aimY).toBeLessThan(0);
    expect(logRadius(core)).toBe(LOG.radius);
    expect(logCircles(core)).toHaveLength(2);
    runUntil(state, () => core.state === "rolling", 2);
    const before = core.y;
    runFor(state, 0.5);
    expect(core.y).toBeLessThan(before - 100);
    expect(hurt(state, core, logLife(core) - 1, [])).toBe(false);
    expect(hurt(state, core, 2, [])).toBe(true);
    state.enemies = state.enemies.filter((enemy) => enemy !== core);
    const events = runUntil(state, () => boss.state === "hovering", 6);
    expect(countOf(events, "drillmaster-core")).toBe(BOSS.phases[2].cores - 2);
    runFor(state, 4);
    expect(drillLogsOf(state).filter((log) => log.piece === "core" && log.y < -500)).toEqual([]);
  });

  test("a core that starts under Seven rolls straight down", () => {
    const { state, boss } = inPhase(2);
    state.player.y = 420;
    startAttack(state, boss, "cores");
    runUntil(state, () => drillLogsOf(state).length > 0, 3);
    expect(drillLogsOf(state)[0]).toMatchObject({ aimY: -1 });
  });

  test("he cuts a seam: splinters fly to both sides, but not at the burls", () => {
    const { state, boss } = inPhase(2);
    startAttack(state, boss, "seam");
    runUntil(state, () => boss.state === "seaming", 2);
    const seam = boss.seams[0]!;
    const burls = seam.knots.filter((knot) => knot.burl);
    expect(burls.length).toBeGreaterThan(3);
    runFor(state, BOSS.seam.warnSeconds * 0.9);
    expect(seam.cut).toBe(0);
    state.drops = [];
    const events = runUntil(state, () => boss.state !== "seaming", 4);
    expect(countOf(events, "drillmaster-cut")).toBe(1);
    expect(state.drops.length).toBeGreaterThan(10);
    runUntil(state, () => seam.knots.every((knot) => knot.ticks === 0), 3);
    runUntil(state, () => boss.state === "hovering", 6);
    runFor(state, 0.1);
    expect(boss.seams).toEqual([]);
  });

  test("a seam goes through the height of Seven, from both sides", () => {
    const { state } = inPhase(2);
    for (const side of [1, -1] as const) {
      const seam = newSeam(state, side);
      expect(Math.sign(seam.fromX)).toBe(side);
      expect((seam.fromY + seam.toY) / 2).toBeCloseTo(
        Math.min(Math.max(state.player.y, BOSS.seam.lowest), BOSS.seam.highest),
      );
    }
  });

  test("he wakes grubs in his holes: they spit, and they hide after a time", () => {
    const { state, boss } = inPhase(2);
    for (const place of BOSS.holes.places.slice(0, 3)) openHole(boss, place);
    const knocks = startAttack(state, boss, "wake");
    knocks.push(...runUntil(state, () => grubsOf(state).length > 0, 2));
    expect(countOf(knocks, "drillmaster-knock")).toBe(3);
    expect(grubsOf(state)).toHaveLength(3);
    // A hole with a grub gets no second one.
    wakeGrubs(state, openHoles(boss), 4, []);
    expect(grubsOf(state)).toHaveLength(3);
    Object.assign(boss, { state: "hovering", attackTicks: 100_000, attack: null });
    const events = runFor(state, 3);
    expect(countOf(events, "drillmaster-spit")).toBeGreaterThan(2);
    runFor(state, GRUB.staySeconds);
    expect(grubsOf(state)).toHaveLength(0);
  });

  test("a grub goes back when resin closes its hole", () => {
    const { state, boss } = inPhase(2);
    openHole(boss, BOSS.holes.places[0]!);
    wakeGrubs(state, openHoles(boss), 1, []);
    boss.holes[0]!.closing = 1;
    boss.attackTicks = 10_000;
    runFor(state, GRUB.hideSeconds + 0.1);
    expect(grubsOf(state)).toEqual([]);
  });

  test("he drills from hole to hole without a pause, then his drill is hot", () => {
    const { state, boss } = inPhase(3);
    startAttack(state, boss, "hops");
    const events = runUntil(state, () => boss.state === "stuck", 20);
    expect(countOf(events, "drillmaster-burst")).toBe(BOSS.hops.count);
    expect(boss.stuckSeconds).toBe(BOSS.hops.rest);
    runUntil(state, () => boss.state === "hovering", 5);
  });

  test("he breaks the pile: rows of trunks roll, each with one gap and one hollow piece", () => {
    const { state, boss } = inPhase(3);
    startAttack(state, boss, "trunks");
    runUntil(state, () => boss.broken, 3);
    const row = drillLogsOf(state);
    expect(row).toHaveLength(LOG.trunk.pieces - 1);
    expect(row.filter((log) => log.piece === "hollow")).toHaveLength(1);
    expect(row.every((log) => Math.abs(log.x - trunkX(boss.gaps[0]!)) > LOG.trunk.half)).toBe(true);
    expect(logRadius(row[0]!)).toBe(LOG.trunk.radius);
    const events = runUntil(state, () => boss.state === "hovering", 12);
    expect(countOf(events, "drillmaster-trunks")).toBe(BOSS.trunks.rows - 1);
    boss.attackTicks = 100_000;
    runFor(state, 4);
    expect(drillLogsOf(state)).toEqual([]);
  });

  test("the gap of the next row is near the last one, but at another place", () => {
    const { state } = inPhase(3);
    let gap = rollTrunks(state, null, []);
    for (let row = 0; row < 40; row++) {
      const next = rollTrunks(state, gap, []);
      expect(Math.abs(next - gap)).toBeGreaterThanOrEqual(1);
      expect(Math.abs(next - gap)).toBeLessThanOrEqual(3);
      gap = next;
    }
  });

  test("he dives at Seven three times. The mark is fixed before he falls", () => {
    const { state, boss } = inPhase(3);
    startAttack(state, boss, "dive");
    runUntil(state, () => boss.state === "aiming", 2);
    expect(drillOpacity(boss)).toBe(0);
    expect(isDrillHidden(boss)).toBe(true);
    state.player.x = 300;
    runFor(state, BOSS.dive.aimSeconds - BOSS.dive.lockSeconds + 0.05);
    const mark = boss.markX;
    state.player.x = -300;
    const events = runUntil(state, () => boss.state === "stuck", 2);
    expect(boss.x).toBe(mark);
    expect(countOf(events, "drillmaster-slam")).toBe(1);
    expect(drillReach(boss)).toBe(BOSS.dive.reach);
    runFor(state, 0.1);
    expect(drillReach(boss)).toBe(BOSS.radius);
    events.push(...runUntil(state, () => boss.fired === BOSS.dive.count, 8));
    expect(boss.stuckSeconds).toBe(BOSS.dive.stuckSeconds);
    runUntil(state, () => boss.state === "hovering", 6);
  });

  test("on an open hole he falls in up to his chest: a long weak moment", () => {
    const { state, boss } = inPhase(3);
    const hole = BOSS.holes.places[5]!;
    openHole(boss, hole);
    Object.assign(state.player, { x: hole.x + 20, y: hole.y });
    startAttack(state, boss, "dive");
    runUntil(state, () => boss.state === "stuck", 4);
    expect(boss).toMatchObject({ ...hole, deep: true, stuckSeconds: BOSS.dive.deepSeconds });
  });

  test("in the pause he drifts over Seven and flicks chips", () => {
    const { state, boss } = inPhase(1);
    boss.attackTicks = 400;
    state.player.x = 250;
    runFor(state, 1.2);
    expect(boss.x).toBeGreaterThan(100);
    expect(state.drops.length).toBeGreaterThan(0);
  });
});

describe("the hits on the Drillmaster", () => {
  test("he rages at each new phase, and nothing hurts him then. In phase 3 help drops", () => {
    const { state, boss } = inPhase(1);
    openHole(boss, BOSS.holes.places[0]!);
    for (const phase of [2, 3] as const) {
      const before = boss.hitPoints;
      boss.hitPoints = BOSS.hitPoints * BOSS.phases[phase].from - 1;
      const events: SimEvent[] = [];
      hurtDrillmaster(state, boss, before, events);
      expect(boss).toMatchObject({ phase, state: "raging", attacks: 0 });
      expect(drillmasterCry(boss)).toBe(BOSS.rageSeconds);
      expect(drillDamage(boss, 10)).toBe(0);
      boss.air = 0.4;
      runUntil(state, () => boss.state === "hovering", 4);
      expect(boss.air).toBe(0);
    }
  });

  test("a hit while he drills himself in counts more than a hit in flight", () => {
    const { boss } = inPhase(1);
    const flight = drillDamage(boss, 100);
    boss.state = "setting";
    expect(drillDamage(boss, 100)).toBeGreaterThan(flight);
    boss.stateTicks = ticksOf(BOSS.bore.setSeconds);
    expect(drillHeight(boss)).toBeLessThan(0.5);
    expect(drillOpacity(boss)).toBe(0);
    boss.attack = "hops";
    boss.stateTicks = 0;
    expect(drillHeight(boss)).toBe(1);
    expect(drillOpacity(boss)).toBe(1);
    Object.assign(boss, { state: "bursting", stateTicks: 0 });
    expect(drillHeight(boss)).toBe(0.5);
    Object.assign(boss, { state: "rising", air: 1 });
    expect(drillHeight(boss)).toBeGreaterThan(1.4);
    expect(drillOpacity(boss)).toBe(0);
  });

  test("his death ends the fight at once", () => {
    const { state, boss } = inPhase(3);
    boss.hitPoints = 1;
    const events: SimEvent[] = [];
    expect(hurt(state, boss, 100, events)).toBe(true);
    expect(countOf(events, "enemy-died")).toBe(1);
  });
});
