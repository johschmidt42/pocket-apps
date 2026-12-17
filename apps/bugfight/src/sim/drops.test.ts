import { describe, expect, test } from "vitest";
import { DROPS } from "../content/drops.ts";
import { TALISMAN } from "../content/talismans.ts";
import { PLAYER } from "../content/tuning.ts";
import { LEAST_SPOTS } from "../content/upgrades.ts";
import { SEED_SHOOTER, SPECIAL } from "../content/weapons.ts";
import {
  catchDrop,
  dropWeights,
  isRushing,
  isShielded,
  moveBoosts,
  pickDrop,
  pickHelp,
  roundsUsed,
  rushed,
} from "./drops.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { createState, type GameState } from "./state.ts";

describe("the drops", () => {
  test("come only when Seven needs them: no spot with all spots, no charge with all charges", () => {
    const { player } = createState();
    expect(dropWeights(player)).toEqual({ spot: 0, charge: 0, shield: 1, rush: 1.2 });
    player.spots = PLAYER.spots - 2;
    player.charges = SPECIAL.charges - 1;
    // A spot is more likely with each lost spot.
    expect(dropWeights(player)).toMatchObject({ spot: 1.2, charge: 1 });
    // No charge in a game with only the primary weapon.
    player.onlyPrimary = true;
    expect(dropWeights(player).charge).toBe(0);
  });

  test("in the campaign, a spot is very rare until Seven has 3 spots or fewer, then it is more likely than in the free play", () => {
    const { player } = createState();
    const { spot } = DROPS.weights;
    player.spots = LEAST_SPOTS + 1;
    const lost = PLAYER.spots - player.spots;
    expect(dropWeights(player, true).spot).toBeCloseTo(spot * lost * DROPS.rareSpot);
    expect(dropWeights(player).spot).toBeCloseTo(spot * lost);
    player.spots = LEAST_SPOTS;
    expect(dropWeights(player, true).spot).toBeCloseTo(spot * (lost + 1) * DROPS.fewSpots.weight);
    expect(dropWeights(player).spot).toBeCloseTo(spot * (lost + 1));
  });

  test("are picked by their weights", () => {
    const { player } = createState();
    // Shield 1 and rush 1.2 of 2.2: the first part is the shield, the rest the rush.
    expect(pickDrop(player, 0)).toBe("shield");
    expect(pickDrop(player, 0.44)).toBe("shield");
    expect(pickDrop(player, 0.47)).toBe("rush");
    expect(pickDrop(player, 0.999)).toBe("rush");
    player.spots = 1;
    expect(pickDrop(player, 0)).toBe("spot");
  });

  test("are never a charge by chance, but a sure drop of help can be one", () => {
    const { player } = createState();
    player.charges = 0;
    for (const pick of [0, 0.2, 0.5, 0.99]) expect(pickDrop(player, pick)).not.toBe("charge");
    expect(pickHelp(player, 0, true)).toBe("charge");
  });

  /** The mean of what 600 spots and 600 charges from bubbles gave. */
  const meanGained = (state: GameState): number => {
    const { player } = state;
    let gained = 0;
    const times = 600;
    for (let time = 0; time < times; time++) {
      player.spots = 1;
      player.charges = 0;
      catchDrop(state, "spot", 0, 0, []);
      catchDrop(state, "charge", 0, 0, []);
      gained += player.spots - 1 + player.charges;
    }
    return gained / (2 * times);
  };

  test("last longer with royal jelly, but a charge and a spot count only once", () => {
    const state = createState();
    const { player } = state;
    player.talismans = ["jelly"];
    catchDrop(state, "shield", 0, 0, []);
    catchDrop(state, "rush", 0, 0, []);
    const { extra } = TALISMAN.jelly;
    expect(player.shieldTicks).toBe(
      Math.round(DROPS.shieldSeconds * (1 + extra) * TICKS_PER_SECOND),
    );
    expect(player.rushTicks).toBe(Math.round(DROPS.rushSeconds * (1 + extra) * TICKS_PER_SECOND));
    expect(meanGained(state)).toBe(1);
  });

  test("count twice with the twin cherries, by chance: a charge and a spot, not the boosts", () => {
    const state = createState();
    const { player } = state;
    player.talismans = ["cherries"];
    catchDrop(state, "shield", 0, 0, []);
    expect(player.shieldTicks).toBe(Math.round(DROPS.shieldSeconds * TICKS_PER_SECOND));
    expect(meanGained(state)).toBeCloseTo(1 + TALISMAN.cherries.chance, 1);
    // The heart of a mini boss is always one spot.
    player.spots = 1;
    catchDrop(state, "little-heart", 0, 0, []);
    expect(player.spots).toBe(2);
  });

  test("say when the twin cherries or the royal jelly worked: the cockpit lights their signs", () => {
    const state = createState();
    const { player } = state;
    player.talismans = ["cherries", "jelly"];
    const events: SimEvent[] = [];
    let extra = 0;
    for (let time = 0; time < 40; time++) {
      player.spots = 1;
      catchDrop(state, "spot", 3, 4, events);
      extra += player.spots - 2;
    }
    const worked = (talisman: string) =>
      events.filter((event) => event.type === "talisman-worked" && event.talisman === talisman);
    expect(extra).toBeGreaterThan(0);
    expect(worked("cherries")).toHaveLength(extra);
    expect(worked("cherries")[0]).toMatchObject({ x: 3, y: 4 });
    expect(worked("jelly")).toHaveLength(0);
    catchDrop(state, "shield", 0, 0, events);
    catchDrop(state, "rush", 0, 0, events);
    expect(worked("jelly")).toHaveLength(2);
  });

  test("fill the special weapon of Seven first, then the other one that he carries", () => {
    const state = createState();
    const { player } = state;
    player.spareSpecials = [{ kind: "silk", charges: SPECIAL.charges - 1 }];
    player.charges = SPECIAL.charges - 1;
    catchDrop(state, "charge", 0, 0, []);
    expect(player.charges).toBe(SPECIAL.charges);
    expect(dropWeights(player).charge).toBeGreaterThan(0);
    catchDrop(state, "charge", 0, 0, []);
    expect(player.spareSpecials[0]?.charges).toBe(SPECIAL.charges);
    expect(dropWeights(player).charge).toBe(0);
    // All full: a charge more does nothing.
    catchDrop(state, "charge", 0, 0, []);
    expect(player.spareSpecials[0]?.charges).toBe(SPECIAL.charges);
  });

  test("give a spot and a charge, at most up to the full number", () => {
    const state = createState();
    const events: SimEvent[] = [];
    state.player.spots = PLAYER.spots - 1;
    state.player.charges = SPECIAL.charges - 1;
    catchDrop(state, "spot", 1, 2, events);
    catchDrop(state, "spot", 1, 2, events);
    catchDrop(state, "charge", 1, 2, events);
    catchDrop(state, "charge", 1, 2, events);
    expect(state.player.spots).toBe(PLAYER.spots);
    expect(state.player.charges).toBe(SPECIAL.charges);
    expect(events).toHaveLength(4);
  });

  test("give a shield and a rush for some seconds, and say when they end", () => {
    const state = createState();
    const events: SimEvent[] = [];
    catchDrop(state, "shield", 0, 0, events);
    catchDrop(state, "rush", 0, 0, events);
    expect(isShielded(state.player)).toBe(true);
    expect(isRushing(state.player)).toBe(true);
    for (let tick = 0; tick < DROPS.shieldSeconds * TICKS_PER_SECOND; tick++) {
      moveBoosts(state.player, events);
    }
    expect(isShielded(state.player)).toBe(false);
    expect(isRushing(state.player)).toBe(true);
    expect(events).toContainEqual({ type: "boost-ended", kind: "shield" });
    for (let tick = 0; tick < TICKS_PER_SECOND; tick++) moveBoosts(state.player, events);
    expect(isRushing(state.player)).toBe(false);
    expect(events).toContainEqual({ type: "boost-ended", kind: "rush" });
  });

  test("the rush starts with a ready primary weapon in Seven's hands: a full drum, or a cool glass", () => {
    const state = createState();
    // He carries the gas: the rush gives him his primary weapon.
    state.player.weapon = "spray";
    state.player.primary = "seeds";
    state.player.gauges.seeds.rounds = 0;
    state.player.gauges.seeds.locked = true;
    catchDrop(state, "rush", 0, 0, []);
    expect(state.player.weapon).toBe("seeds");
    expect(state.player.gauges.seeds).toMatchObject({
      rounds: SEED_SHOOTER.magazine.rounds,
      locked: false,
    });
    state.player.primary = "lens";
    state.player.gauges.lens.heat = 1;
    state.player.gauges.lens.locked = true;
    catchDrop(state, "rush", 0, 0, []);
    expect(state.player.gauges.lens).toMatchObject({ heat: 0, locked: false });
    expect(roundsUsed(state.player, 3)).toBe(0);
    state.player.rushTicks = 0;
    expect(roundsUsed(state.player, 3)).toBe(3);
  });

  test("the rush makes a magazine fire faster", () => {
    const { player } = createState();
    expect(rushed(SEED_SHOOTER.magazine, player)).toBe(SEED_SHOOTER.magazine);
    player.rushTicks = 10;
    expect(rushed(SEED_SHOOTER.magazine, player).usesPerSecond).toBe(
      SEED_SHOOTER.magazine.usesPerSecond * DROPS.rushFactor,
    );
  });
});
