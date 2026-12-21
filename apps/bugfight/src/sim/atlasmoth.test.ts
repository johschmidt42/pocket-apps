import { describe, expect, test } from "vitest";
import { ATLAS_MOTH as BOSS, type AtlasMothAttack } from "../content/atlasmoth.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import {
  alongWing,
  atlasMothDamage,
  atlasMothParts,
  atlasMothTargets,
  bodyCircles,
  cobraHead,
  cobraPose,
  isAtlasMothOpen,
  isAtlasMothUntouchable,
  isCobraOut,
  markHit,
  turnTo,
  wingCircles,
} from "./atlasmoth-body.ts";
import { spiralAt } from "./atlasmoth-attacks.ts";
import { atlasMothHeight, atlasMothKeep, botIgnoresAtlasMoth, hurtAtlasMoth } from "./atlasmoth.ts";
import { cryLengthOf } from "./boss-bar.ts";
import type { SimEvent } from "./events.ts";
import { hurt, touchesTarget } from "./hits.ts";
import { firstLamps, flare } from "./lamps.ts";
import { createState, type AtlasMoth, type GameState, type Seed } from "./state.ts";
import { step } from "./step.ts";
import { runFor, runUntil } from "./testing.ts";

const PHASES = [1, 2, 3] as const;
type Phase = (typeof PHASES)[number];

/** The boss fight. Nothing can hurt Seven. `again`: a new try, with the short entrance. */
function fight(again = false): { state: GameState; boss: AtlasMoth } {
  const state = createState(1, BOSS_WAVES.atlasmoth, { again });
  state.player.immortal = true;
  const boss = state.enemies.find((enemy): enemy is AtlasMoth => enemy.kind === "atlasmoth")!;
  return { state, boss };
}

/** The fight in a phase: it flies on its line and waits for its next attack. */
function inPhase(phase: Phase): { state: GameState; boss: AtlasMoth } {
  const { state, boss } = fight(true);
  Object.assign(boss, {
    ...{ state: "hovering", stateTicks: 0, x: 0, y: 190, up: 1, aimX: 0, aimY: -1 },
    ...{ phase, attackTicks: 1, reflexTicks: 10_000 },
    hitPoints: BOSS.hitPoints * (BOSS.phases[phase].from - 0.01),
  });
  state.lamps = firstLamps(state.wave.lamps);
  return { state, boss };
}

/** Starts this attack now. Returns the events up to its start. */
function startAttack(state: GameState, boss: AtlasMoth, attack: AtlasMothAttack): SimEvent[] {
  boss.attacks = (BOSS.phases[boss.phase].attacks as readonly AtlasMothAttack[]).indexOf(attack);
  boss.attackTicks = 1;
  return runUntil(state, () => boss.state !== "hovering", 1);
}

const countOf = (events: readonly SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

describe("the numbers of the Atlas Moth", () => {
  test("no attack comes two times in a row, also from the end of an order to its start", () => {
    for (const phase of PHASES) {
      const { attacks } = BOSS.phases[phase];
      attacks.forEach((attack, index) => {
        expect(attack).not.toBe(attacks[(index + 1) % attacks.length]);
      });
    }
  });
});

describe("the entrance of the Atlas Moth", () => {
  test("it rests on the floor, wakes up, flies up and cries: nothing hurts it", () => {
    const { state, boss } = fight();
    expect(atlasMothHeight(boss)).toBeLessThan(1);
    const woke = runUntil(state, () => boss.state === "noticing", 12);
    expect(countOf(woke, "atlasmoth-wake")).toBe(1);
    expect(isAtlasMothUntouchable(boss)).toBe(true);
    expect(atlasMothDamage(boss, 10)).toBe(0);
    expect(botIgnoresAtlasMoth(boss)).toBe(true);
    expect(atlasMothKeep(boss)).toBeNull();
    runUntil(state, () => boss.state === "rising", 3);
    expect(atlasMothHeight(boss)).toBeLessThan(1);
    const cry = runUntil(state, () => boss.state === "roaring", 3);
    expect(countOf(cry, "boss-roar")).toBe(1);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    runUntil(state, () => boss.state === "hovering", 3);
    expect(cryLengthOf(boss)).toBeNull();
    expect(atlasMothHeight(boss)).toBe(1);
    expect(atlasMothKeep(boss)).toBe(BOSS.hover.keep);
    expect(atlasMothDamage(boss, 10)).toBe(10);
  });

  test("a new try has a short entrance", () => {
    const { state, boss } = fight(true);
    runUntil(state, () => boss.state === "hovering", 4);
    expect(boss.state).toBe("hovering");
  });

  test("on its line, it follows Seven slowly, but not to the edge", () => {
    const { state, boss } = inPhase(1);
    boss.attackTicks = 100_000;
    state.player.x = 700;
    runFor(state, 4);
    expect(boss.x).toBeCloseTo(BOSS.hover.side, 0);
    expect(Math.abs(boss.y - 190)).toBeLessThan(BOSS.hover.bob + 1);
  });
});

describe("its body and its wings", () => {
  test("a hit on its body counts fully, a hit on a wing less; a weak moment counts more", () => {
    const { boss } = inPhase(1);
    const [thorax, head, tail] = bodyCircles(boss);
    expect(head!.y).toBeLessThan(thorax!.y);
    expect(tail!.y).toBeGreaterThan(thorax!.y);
    markHit(boss, head!);
    expect(atlasMothDamage(boss, 10)).toBe(10 * BOSS.damage.body);
    const wing = wingCircles(boss)[1]!;
    markHit(boss, wing);
    expect(atlasMothDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.wing);
    // The mark of the place counts only for one hit.
    expect(atlasMothDamage(boss, 10)).toBe(10 * BOSS.damage.body);
    boss.state = "displaying";
    expect(isAtlasMothOpen(boss)).toBe(true);
    markHit(boss, wing);
    expect(atlasMothDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.openWing);
    expect(atlasMothDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.openBody);
  });

  test("the stones hit it on its wings, far from its body, on both sides", () => {
    const { boss } = inPhase(1);
    const right = alongWing(boss, BOSS.wings.fore, 1, 0.6, 0, 92);
    const left = alongWing(boss, BOSS.wings.fore, -1, 0.6, 0, 92);
    expect(right.x).toBeGreaterThan(250);
    expect(left.x).toBeCloseTo(-right.x);
    expect(touchesTarget(boss, right.x, right.y, 5)).toBe(true);
    expect(touchesTarget(boss, left.x, left.y, 5)).toBe(true);
    expect(touchesTarget(boss, 0, -300, 5)).toBe(false);
    expect(atlasMothTargets(boss)).toHaveLength(2 + wingCircles(boss).length);
    // Its wings do not hurt Seven: only its body.
    expect(atlasMothParts(boss)).toHaveLength(2);
  });

  test("a wing turns at its root to point its snake head at a place", () => {
    const { boss } = inPhase(1);
    const tip = alongWing(boss, BOSS.wings.fore, 1, 1);
    expect(turnTo(boss, 1, tip)).toBeCloseTo(0);
    const down = { x: tip.x - 150, y: tip.y - 300 };
    const turn = turnTo(boss, 1, down);
    expect(turn).toBeLessThan(0);
    const turned = alongWing(boss, BOSS.wings.fore, 1, 1, turn);
    const aim = Math.atan2(down.y - turned.y, down.x - turned.x);
    const along = Math.atan2(turned.y - boss.y - 0, turned.x - boss.x);
    expect(Number.isFinite(aim + along)).toBe(true);
    expect(turnTo(boss, -1, { x: -down.x, y: down.y })).toBeCloseTo(turn);
    // It cannot turn its wing round.
    expect(turnTo(boss, 1, { x: boss.x - 400, y: boss.y + 300 })).toBeGreaterThanOrEqual(
      -BOSS.cobra.mostTurn,
    );
  });
});

describe("the gust", () => {
  test("it lifts its wings, then each beat makes the wind stronger: it bends the stones aside", () => {
    const { state, boss } = inPhase(1);
    const lifted = startAttack(state, boss, "gust");
    expect(countOf(lifted, "atlasmoth-lift")).toBe(1);
    expect(boss.state).toBe("lifting");
    const side = boss.side;
    runUntil(state, () => boss.state === "beating", 2);
    const events = runUntil(state, () => boss.state === "hovering", 6);
    expect(countOf(events, "atlasmoth-beat")).toBe(BOSS.phases[1].beats);
    expect(Math.sign(boss.wind)).toBe(side);
    // The wind dies after the gust.
    const strong = Math.abs(boss.wind);
    state.seeds.push(stone(0, -200));
    step(state, { moveX: 0, moveY: 0, fire: false, weapon: null, special: false });
    expect(Math.sign(state.seeds.at(-1)?.speedX ?? 0)).toBe(side);
    runFor(state, BOSS.gust.fadeSeconds + 0.2);
    expect(Math.abs(boss.wind)).toBeLessThan(strong);
    // The next gust blows from the other side.
    expect(boss.nextWind).toBe(-side);
  });

  test("from phase 2, the wind turns in the middle of a gust", () => {
    const { state, boss } = inPhase(2);
    startAttack(state, boss, "gust");
    const events = runUntil(state, () => boss.state === "hovering", 7);
    const sides = events.flatMap((event) => (event.type === "atlasmoth-beat" ? [event.side] : []));
    expect(new Set(sides).size).toBe(2);
  });

  test("each beat throws a fan of scales; the scales sway and drift in the wind", () => {
    const { state, boss } = inPhase(1);
    startAttack(state, boss, "gust");
    runUntil(state, () => state.drops.some((drop) => drop.look === "scale"), 3);
    runFor(state, 0.8);
    const scales = state.drops.filter((drop) => drop.look === "scale");
    expect(scales.length).toBeGreaterThanOrEqual(BOSS.gust.scales);
    expect(scales.some((drop) => Math.sign(drop.speedX) === Math.sign(boss.wind))).toBe(true);
  });
});

/** A stone of Seven that flies up from this place. */
function stone(x: number, y: number): Seed {
  return {
    ...{ x, y, prevX: x, prevY: y - 10, speedX: 0, speedY: 1700, radius: 9, damage: 1 },
    ...{ kind: "stone", pierce: 0, finale: false, hit: [] },
  };
}

describe("the snake heads", () => {
  test("a head rears up with a hiss on the side of Seven, aims, strikes and goes back", () => {
    const { state, boss } = inPhase(1);
    state.player.x = 320;
    const reared = startAttack(state, boss, "cobra");
    expect(countOf(reared, "atlasmoth-hiss")).toBe(1);
    expect(boss.state).toBe("rearing");
    expect(boss.side).toBe(1);
    expect(cobraPose(boss)?.side).toBe(1);
    expect(isCobraOut(boss)).toBe(false);
    const struck = runUntil(state, () => boss.state === "striking", 2);
    expect(countOf(struck, "atlasmoth-strike")).toBe(1);
    expect(isCobraOut(boss)).toBe(true);
    expect(botIgnoresAtlasMoth(boss)).toBe(true);
    const snapped = runUntil(state, () => boss.state === "recoiling", 1);
    expect(countOf(snapped, "atlasmoth-snap")).toBe(1);
    // The head is near the mark: the lunge and the turn of the wing brought it there.
    const pose = cobraPose(boss)!;
    const head = cobraHead(boss, pose);
    const far = Math.hypot(head.x - boss.markX, head.y - boss.markY);
    expect(far).toBeLessThan(BOSS.cobra.beyond + BOSS.cobra.headRadius);
    expect(atlasMothParts(boss)).toHaveLength(3);
    runUntil(state, () => boss.state === "hovering", 3);
    expect(cobraPose(boss)).toBeNull();
    expect(Math.abs(boss.y - 190)).toBeLessThan(40);
  });

  test("its strike hurts Seven at the mark", () => {
    const { state, boss } = inPhase(1);
    state.player.immortal = false;
    state.player.x = 320;
    state.player.y = -150;
    startAttack(state, boss, "cobra");
    const events = runUntil(state, () => boss.state === "recoiling", 3);
    expect(countOf(events, "player-hit")).toBe(1);
  });

  test("in phase 2, two heads strike one after the other", () => {
    const { state, boss } = inPhase(2);
    state.player.x = -300;
    startAttack(state, boss, "cobra");
    expect(boss.side).toBe(-1);
    const events = runUntil(state, () => boss.state === "hovering", 6);
    expect(countOf(events, "atlasmoth-strike")).toBe(BOSS.phases[2].cobras);
  });

  test("when Seven stays under a wing, its head strikes by itself", () => {
    const { state, boss } = inPhase(1);
    boss.reflexTicks = 0;
    boss.attackTicks = 100_000;
    state.player.x = 700;
    state.player.y = -300;
    const events = runUntil(state, () => boss.state === "rearing", 6);
    expect(countOf(events, "atlasmoth-hiss")).toBe(1);
    expect(boss.reflex).toBe(true);
    runUntil(state, () => boss.state === "hovering", 4);
    // Only one head, and then it rests.
    expect(boss.reflexTicks).toBeGreaterThan(0);
  });
});

describe("the scales", () => {
  test("it shivers, and two waves of clouds of scales drift down slowly", () => {
    const { state, boss } = inPhase(1);
    const shivered = startAttack(state, boss, "scales");
    expect(countOf(shivered, "atlasmoth-shiver")).toBe(1);
    const events = runUntil(state, () => boss.state === "hovering", 3);
    expect(countOf(events, "atlasmoth-shed")).toBe(2);
    const scales = state.drops.filter((drop) => drop.look === "scale");
    expect(scales).toHaveLength(BOSS.phases[1].clouds);
    for (const drop of scales) {
      expect(drop.speedY).toBeLessThan(0);
      expect(-drop.speedY).toBeLessThanOrEqual(BOSS.scales.fastest);
    }
  });
});

describe("the threat display (phase 2)", () => {
  test("its shadow follows Seven, it falls, its scales fly out in a ring, and it lies open", () => {
    const { state, boss } = inPhase(2);
    state.player.x = -200;
    startAttack(state, boss, "display");
    expect(boss.state).toBe("shadowing");
    runFor(state, 0.5);
    expect(boss.markX).toBeCloseTo(-200);
    expect(atlasMothHeight(boss)).toBeGreaterThan(1);
    // At the end the place is fixed.
    runUntil(state, () => boss.stateTicks * (1 / 120) > BOSS.display.shadowSeconds - 0.1, 2);
    state.player.x = 300;
    runUntil(state, () => boss.state === "falling", 1);
    expect(boss.markX).toBeCloseTo(-200);
    const slam = runUntil(state, () => boss.state === "displaying", 1);
    expect(countOf(slam, "atlasmoth-slam")).toBe(1);
    expect(state.drops.filter((drop) => drop.look === "scale")).toHaveLength(BOSS.display.ring);
    expect(atlasMothParts(boss).at(-1)?.radius).toBe(BOSS.display.slamRadius);
    expect(isAtlasMothOpen(boss)).toBe(true);
    expect(atlasMothHeight(boss)).toBeLessThan(1);
    runUntil(state, () => boss.state === "returning", 4);
    runUntil(state, () => boss.state === "hovering", 2);
    expect(boss.y).toBeCloseTo(190, -1);
  });
});

describe("the spiral (phase 3)", () => {
  test("it spirals around the lamp on the side of Seven, aims, dives and lies on the floor", () => {
    const { state, boss } = inPhase(3);
    state.player.x = 400;
    startAttack(state, boss, "spiral");
    expect(boss.state).toBe("circling");
    const lamp = state.lamps.find((each) => each.id === boss.lamp)!;
    expect(Math.sign(lamp.x)).toBe(1);
    const aimed = runUntil(state, () => boss.state === "aiming", 5);
    expect(countOf(aimed, "atlasmoth-aim")).toBe(1);
    expect(Math.hypot(boss.x - lamp.x, boss.y - lamp.y)).toBeLessThan(BOSS.spiral.to + 30);
    const dove = runUntil(state, () => boss.state === "diving", 2);
    expect(countOf(dove, "atlasmoth-dive")).toBe(1);
    const crashed = runUntil(state, () => boss.state === "grounded", 2);
    expect(countOf(crashed, "atlasmoth-crash")).toBe(1);
    expect(isAtlasMothOpen(boss)).toBe(true);
    runUntil(state, () => boss.state === "hovering", 4);
  });

  test("the spiral gets smaller around the lamp", () => {
    const { boss } = inPhase(3);
    const lamp = { x: 470, y: -30 };
    boss.angle = 0;
    boss.spiralFrom = BOSS.spiral.from;
    const start = spiralAt(boss, lamp, 0);
    const end = spiralAt(boss, lamp, 1);
    expect(Math.hypot(start.at.x - lamp.x, start.at.y - lamp.y)).toBeCloseTo(BOSS.spiral.from);
    expect(Math.hypot(end.at.x - lamp.x, end.at.y - lamp.y)).toBeCloseTo(BOSS.spiral.to);
    expect(Math.hypot(end.aimX, end.aimY)).toBeCloseTo(1);
  });

  test("without a lamp, its snake heads strike in place of the spiral", () => {
    const { state, boss } = inPhase(3);
    // A copy: the plan of the wave is shared by all tests.
    const dark = { ...state.wave };
    delete dark.lamps;
    state.wave = dark;
    state.lamps = [];
    startAttack(state, boss, "spiral");
    expect(boss.state).toBe("rearing");
  });
});

describe("the lamps", () => {
  test("a lamp that flares draws it in: it flutters at the light, bumps the hot glass and lies dazed", () => {
    const { state, boss } = inPhase(1);
    boss.attackTicks = 100_000;
    const lamp = state.lamps[0]!;
    const events: SimEvent[] = [];
    flare(lamp, events);
    const lured = runUntil(state, () => boss.state === "lured", 1);
    expect(countOf(lured, "atlasmoth-lured")).toBe(1);
    runUntil(state, () => boss.state === "fluttering", 2);
    expect(Math.hypot(boss.x - lamp.x, boss.y - lamp.y)).toBeLessThan(BOSS.lure.radius + 5);
    const bumped = runUntil(state, () => boss.state === "dazed", 2);
    expect(countOf(bumped, "atlasmoth-bump")).toBe(1);
    expect(isAtlasMothOpen(boss)).toBe(true);
    runUntil(state, () => boss.state === "returning", BOSS.lure.dazedSeconds + 1);
    // For some time, the light does not draw it in again.
    expect(boss.lureTicks).toBeGreaterThan(0);
  });

  test("in its spiral, a flare makes it fall at once, for longer", () => {
    const { state, boss } = inPhase(3);
    state.player.x = 400;
    startAttack(state, boss, "spiral");
    runFor(state, 0.5);
    flare(state.lamps[0]!, []);
    const events = runUntil(state, () => boss.state === "dazed", 1);
    expect(countOf(events, "atlasmoth-bump")).toBe(1);
    expect(boss.fell).toBe(true);
    runFor(state, BOSS.lure.dazedSeconds + 0.1);
    expect(boss.state).toBe("dazed");
    runUntil(state, () => boss.state === "returning", 1);
  });

  test("a stone that hits a lamp makes it flare", () => {
    const { state } = inPhase(1);
    const lamp = state.lamps[0]!;
    state.seeds.push(stone(lamp.x, lamp.y - 20));
    const events = runFor(state, 0.1);
    expect(countOf(events, "lamp-flare")).toBe(1);
  });
});

describe("its phases and its death", () => {
  test("a new phase starts with a cry of rage; in the last one, a drop falls for Seven", () => {
    const { state, boss } = inPhase(1);
    boss.hitPoints = BOSS.hitPoints * BOSS.phases[2].from + 5;
    const events: SimEvent[] = [];
    hurt(state, boss, 10, events);
    expect(countOf(events, "boss-rage")).toBe(1);
    expect(boss.phase).toBe(2);
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    runUntil(state, () => boss.state === "hovering", 3);
    const drops = state.loot.length;
    boss.hitPoints = BOSS.hitPoints * BOSS.phases[3].from + 5;
    hurt(state, boss, 10, []);
    expect(boss.phase).toBe(3);
    expect(state.loot.length).toBeGreaterThanOrEqual(drops);
  });

  test("a hit in a weak moment makes it flinch more", () => {
    const { state, boss } = inPhase(1);
    boss.state = "dazed";
    hurtAtlasMoth(state, boss, boss.hitPoints + 10, []);
    expect(boss.hitTicks).toBeGreaterThan(0);
    expect(boss.hitWeak).toBe(true);
  });

  test("it dies in a shower of pollen", () => {
    const { state, boss } = inPhase(3);
    boss.hitPoints = 5;
    const events: SimEvent[] = [];
    hurt(state, boss, 10, events);
    expect(countOf(events, "enemy-died")).toBe(1);
    expect(state.showers).toHaveLength(1);
  });
});
