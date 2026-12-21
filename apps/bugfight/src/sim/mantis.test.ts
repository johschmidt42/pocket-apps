import { describe, expect, it } from "vitest";
import { MANTIS as BOSS } from "../content/mantis.ts";
import { cryLengthOf } from "./boss-bar.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { hurt } from "./hits.ts";
import {
  isMantisHarmless,
  isMantisUntouchable,
  mantisCry,
  mantisDamage,
  mantisFactor,
  mantisSparks,
} from "./mantis.ts";
import { oothecasOf } from "./mantis-brood.ts";
import { headOf } from "./mantis-lanes.ts";
import { hurtMantisTo, mantisAttack, mantisFight, mantisPhase } from "./mantis-testing.ts";
import type { MantisNymph } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

const countOf = (events: readonly SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

describe("the entrance of the praying mantis", () => {
  it("comes as a stem with the ground, sees Seven, unfolds and cries out, and nothing hurts her until then", () => {
    const { state, boss } = mantisFight();
    runUntil(state, () => boss.state === "entering");
    expect(isMantisUntouchable(boss)).toBe(true);
    expect(mantisFactor(boss)).toBe(0);
    expect(isMantisHarmless(boss)).toBe(true);
    const seen = runUntil(state, () => boss.state === "rising");
    expect(countOf(seen, "mantis-notice")).toBe(1);
    expect(countOf(seen, "mantis-unfold")).toBe(1);
    expect(boss.x).toBe(BOSS.perches[BOSS.firstPerch]!.x);
    expect(mantisDamage(boss, 100)).toBe(0);
    runUntil(state, () => boss.state === "roaring");
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    expect(mantisCry(boss)).toBe(BOSS.roarSeconds);
    runUntil(state, () => boss.state === "lurking");
    expect(mantisCry(boss)).toBeNull();
    expect(isMantisUntouchable(boss)).toBe(false);
  });

  it("is short in a new try", () => {
    const { state, boss } = mantisFight();
    state.round.again = true;
    const events = runUntil(state, () => boss.state === "lurking", 12);
    expect(countOf(events, "boss-roar")).toBe(1);
  });
});

describe("her wait on a stem", () => {
  it("her folded arms cover her: the stones make sparks, and her head follows Seven", () => {
    const { state, boss } = mantisPhase(1);
    expect(mantisFactor(boss)).toBe(BOSS.damage.praying);
    expect(mantisSparks(boss)).toBe(true);
    state.player.x = 600;
    runFor(state, 0.5);
    expect(boss.state).toBe("lurking");
    // She faces down the screen: Seven at the right is to her left side.
    expect(boss.head).toBeGreaterThan(0.4);
    state.player.x = -600;
    runFor(state, 0.6);
    expect(boss.head).toBeLessThan(-0.4);
  });
});

describe("her strike", () => {
  it("opens her arms and shows the lane, which follows Seven until her aim is fixed", () => {
    const { state, boss } = mantisAttack(1, "strike");
    expect(boss.state).toBe("cocking");
    expect(mantisFactor(boss)).toBe(BOSS.damage.open);
    const first = { ...boss.lane! };
    state.player.x += 200;
    runFor(state, 0.2);
    expect(boss.lane!.aimX).toBeGreaterThan(first.aimX + 0.1);
    const events = runUntil(state, () => boss.state === "striking");
    expect(countOf(events, "mantis-lock")).toBe(1);
    expect(countOf(events, "mantis-strike")).toBe(1);
  });

  it("does not follow him after her aim is fixed, lunges along the lane, and then her arms stay out: her weak moment", () => {
    const { state, boss } = mantisAttack(1, "strike");
    runUntil(state, () => boss.stateTicks * TICK_SECONDS > BOSS.phases[1].cockSeconds - 0.1);
    const fixed = { ...boss.lane! };
    state.player.x += 300;
    runUntil(state, () => boss.state === "striking");
    expect(boss.lane!.aimX).toBeCloseTo(fixed.aimX);
    const from = { x: boss.x, y: boss.y };
    const events = runUntil(state, () => boss.state === "recovering");
    expect(countOf(events, "mantis-miss")).toBe(1);
    expect(boss.reach).toBeGreaterThan(0.9);
    expect(boss.y).toBeLessThan(from.y - 200);
    expect(boss.y).toBeGreaterThanOrEqual(BOSS.strike.lowest - 1);
    expect(mantisFactor(boss)).toBe(BOSS.damage.weak);
    const before = boss.perch;
    runUntil(state, () => boss.state === "walking");
    expect(boss.perch).not.toBe(before);
    runUntil(state, () => boss.state === "lurking");
    const perch = BOSS.perches[boss.perch]!;
    expect([boss.x, boss.y]).toEqual([perch.x, perch.y]);
    expect(boss.aimX).toBeCloseTo(perch.aimX);
  });

  it("costs Seven a spot when he stays in the lane", () => {
    const { state, boss } = mantisAttack(1, "strike");
    state.player.immortal = false;
    const spots = state.player.spots;
    runUntil(state, () => boss.state === "recovering");
    expect(state.player.spots).toBe(spots - 1);
  });

  it("misses Seven when he leaves the lane at the warning", () => {
    const { state, boss } = mantisAttack(1, "strike");
    state.player.immortal = false;
    const spots = state.player.spots;
    runUntil(state, () => boss.stateTicks * TICK_SECONDS > BOSS.phases[1].cockSeconds - 0.1);
    state.player.x += 160;
    runUntil(state, () => boss.state === "recovering");
    expect(state.player.spots).toBe(spots);
  });

  it("a double strike: she leaps to a large leaf at the side, and strikes across the field from there", () => {
    const { state, boss } = mantisAttack(3, "double");
    state.player.x = 300;
    runUntil(state, () => boss.state === "leaping");
    expect(Math.abs(boss.toX)).toBe(BOSS.ledges.x);
    expect(boss.toX).toBeLessThan(0);
    runUntil(state, () => boss.air > 0.5);
    expect(isMantisHarmless(boss)).toBe(true);
    expect(mantisFactor(boss)).toBe(BOSS.damage.air);
    const events = runUntil(state, () => boss.state === "cocking");
    expect(countOf(events, "mantis-land")).toBe(1);
    runUntil(state, () => boss.state === "walking" || boss.state === "leaping");
    expect(boss.state).toBe("walking");
  });

  it("her frenzy: strike after strike, each time after a leap to a new place around Seven", () => {
    const { state, boss } = mantisAttack(5, "frenzy");
    expect(boss.state).toBe("leaping");
    const events = runUntil(state, () => boss.state === "aligning");
    expect(countOf(events, "mantis-strike")).toBe(BOSS.phases[5].frenzy);
    // The leaps between her strikes, and her leap to a stem at the end.
    expect(countOf(events, "mantis-leap")).toBe(BOSS.phases[5].frenzy);
  });
});

describe("her display", () => {
  it("rears up, and her eye spots shoot fans: Seven is in the middle between two shots", () => {
    const { state, boss } = mantisAttack(2, "display");
    expect(boss.state).toBe("rearing");
    expect(mantisFactor(boss)).toBe(BOSS.damage.display);
    state.player.immortal = false;
    const spots = state.player.spots;
    const events = runUntil(state, () => boss.state === "closing");
    const { volleys, fanShots } = BOSS.phases[2];
    expect(countOf(events, "mantis-rattle")).toBe(volleys);
    expect(state.drops.length).toBe(volleys * fanShots * 2);
    // She waits: only her shots fly.
    runUntil(state, () => boss.state === "lurking");
    boss.stateTicks = -100_000;
    runUntil(state, () => state.drops.length === 0);
    expect(state.player.spots).toBe(spots);
  });

  it("in her madness each fan is a ring with a gap at Seven", () => {
    const { state, boss } = mantisAttack(5, "display");
    state.player.immortal = false;
    const spots = state.player.spots;
    runUntil(state, () => boss.state === "closing");
    expect(state.drops.length).toBeGreaterThan(BOSS.display.ringShots);
    runUntil(state, () => boss.state === "lurking");
    boss.stateTicks = -100_000;
    runUntil(state, () => state.drops.length === 0);
    expect(state.player.spots).toBe(spots);
  });
});

describe("her eggs", () => {
  it("she lays an egg case behind her on her stem, and it hatches nymphs that hop at Seven", () => {
    const { state, boss } = mantisAttack(3, "eggs");
    expect(boss.state).toBe("laying");
    const [egg] = oothecasOf(state);
    expect(Math.hypot(egg!.x - boss.x, egg!.y - boss.y)).toBeCloseTo(BOSS.eggs.behind);
    boss.stateTicks = -100_000;
    const events = runUntil(state, () => oothecasOf(state).length === 0, 10);
    expect(countOf(events, "mantis-hatch")).toBe(1);
    const nymphs = state.enemies.filter(
      (enemy): enemy is MantisNymph => enemy.kind === "mantisnymph",
    );
    expect(nymphs).toHaveLength(BOSS.phases[3].nymphs);
    const far = Math.hypot(nymphs[0]!.x - state.player.x, nymphs[0]!.y - state.player.y);
    runFor(state, 0.6);
    expect(Math.hypot(nymphs[0]!.x - state.player.x, nymphs[0]!.y - state.player.y)).toBeLessThan(
      far,
    );
  });

  it("she lays no more than two at a time: then she does her next attack", () => {
    const { state, boss } = mantisAttack(3, "eggs");
    boss.state = "lurking";
    boss.stateTicks = 100_000;
    boss.attacks = 0;
    runUntil(state, () => boss.state !== "lurking", 1);
    expect(oothecasOf(state)).toHaveLength(2);
    boss.state = "lurking";
    boss.stateTicks = 100_000;
    boss.attacks = 0;
    runUntil(state, () => boss.state !== "lurking", 1);
    expect(oothecasOf(state)).toHaveLength(2);
    expect(boss.next).toBe("strike");
  });
});

describe("her groom", () => {
  it("cleans her arms: a weak moment, then she waits again", () => {
    const { state, boss } = mantisAttack(1, "groom");
    expect(boss.state).toBe("grooming");
    expect(mantisFactor(boss)).toBe(BOSS.damage.groom);
    expect(mantisSparks(boss)).toBe(false);
    runUntil(state, () => boss.state === "lurking", BOSS.phases[1].groomSeconds + 0.1);
  });
});

describe("her phases and her death", () => {
  it("a new phase stops her strike with a cry of rage. Then she goes to a stem. In phase 3 a drop falls", () => {
    const fight = mantisAttack(2, "strike");
    const { state, boss } = fight;
    const events = hurtMantisTo(fight, BOSS.phases[3].from - 0.001);
    expect(countOf(events, "boss-rage")).toBe(1);
    expect(boss.state).toBe("raging");
    expect(boss.lane).toBeNull();
    expect(mantisCry(boss)).toBe(BOSS.rageSeconds);
    expect(state.loot.some((loot) => loot.kind === "drop")).toBe(true);
    runUntil(state, () => boss.state !== "raging");
    expect(boss.state).toBe("walking");
  });

  it("in her last phase she leaps from stem to stem", () => {
    const { state, boss } = mantisAttack(5, "groom");
    runUntil(state, () => boss.state === "lurking");
    boss.state = "recovering";
    boss.stateTicks = 100_000;
    boss.strikesLeft = 0;
    runFor(state, TICK_SECONDS * 2);
    expect(boss.state).toBe("leaping");
  });

  it("dies in a shower of pollen", () => {
    const { state, boss } = mantisPhase(5);
    const events: SimEvent[] = [];
    expect(hurt(state, boss, boss.hitPoints + 1, events)).toBe(true);
    expect(countOf(events, "enemy-died")).toBe(1);
    expect(state.showers).toEqual([expect.objectContaining({ clumps: BOSS.lootClumps })]);
  });

  it("the front of her head is ahead of her middle", () => {
    const { boss } = mantisPhase(1);
    const head = headOf(boss);
    expect(head.y).toBeLessThan(boss.y);
  });
});
