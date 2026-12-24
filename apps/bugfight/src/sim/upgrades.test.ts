import { describe, expect, it } from "vitest";
import { magazineOf, NO_UPGRADES } from "../content/upgrades.ts";
import { MAX_LEVEL } from "../content/tuning.ts";
import { DANDELION, SEED_SHOOTER, SPECIAL } from "../content/weapons.ts";
import { NEW_PROGRESS } from "../content/campaign.ts";
import type { Gear } from "../content/gear.ts";
import { TALISMAN, type Talisman } from "../content/talismans.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { shoot } from "./seeds.ts";
import { createState } from "./state.ts";
import { step } from "./step.ts";
import { needsCharge } from "./drops.ts";
import { equip, magazineOfPlayer } from "./upgrades.ts";

/** The gear of a new game with these parts. */
const gearWith = (part: Partial<Gear>): Gear => ({ ...NEW_PROGRESS, ...part });

describe("the gear in a game", () => {
  it("gives Seven the steps of the ways that he uses", () => {
    const state = createState();
    equip(
      state,
      gearWith({
        ways: { pierce: 3, split: 2, long: 1, finale: 3 },
        forks: {
          core: "split",
          coat: "none",
          barrel: "long",
          drum: "finale",
          top: "none",
          trigger: "plain",
        },
      }),
    );
    expect(state.player).toMatchObject({ coreStep: 2, barrelStep: 1, drumStep: 3 });
  });

  it("gives him the step of the stones and the step of their coating", () => {
    const ways = { pierce: 3, chili: 1, resin: 2, double: 2 };
    for (const [coat, coatStep] of [
      ["none", 1],
      ["chili", 1],
      ["resin", 2],
    ] as const) {
      const state = createState();
      equip(
        state,
        gearWith({
          ways,
          forks: {
            core: "pierce",
            coat,
            barrel: "double",
            drum: "plain",
            top: "none",
            trigger: "plain",
          },
        }),
      );
      expect(state.player).toMatchObject({ coreStep: 3, coatStep, barrelStep: 2, drumStep: 1 });
    }
  });

  it("gives him his special weapons, with one supply of charges for all of them", () => {
    const state = createState();
    equip(
      state,
      gearWith({
        upgrades: { ...NO_UPGRADES, charges: 1 },
        specials: { owned: ["rocket", "silk"], worn: ["silk", "rocket"], places: 2 },
      }),
    );
    const charges = SPECIAL.charges + 1;
    expect(state.player).toMatchObject({
      special: "silk",
      charges,
      spareSpecials: ["rocket"],
      onlyPrimary: false,
    });
  });

  it("gives him no special weapon if the player took all of them off", () => {
    const state = createState();
    equip(state, gearWith({ specials: { owned: ["rocket", "silk"], worn: [], places: 2 } }));
    expect(state.player.onlyPrimary).toBe(true);
    // A press fires nothing, and no charge falls.
    expect(step(state, { ...NO_INPUT, special: true })).not.toContainEqual(
      expect.objectContaining({ type: "special-empty" }),
    );
    expect(state.specials).toEqual([]);
    state.player.charges = 0;
    expect(needsCharge(state.player)).toBe(false);
  });

  it("lets the companion fly with him that he chose", () => {
    const state = createState();
    equip(state, gearWith({ gifts: ["firefly"] }));
    expect(state.player.companion?.kind).toBe("firefly");
    equip(state, gearWith({ gifts: ["butterfly", "holster"] }));
    expect(state.player.companion?.kind).toBe("butterfly");
    equip(state, gearWith({ gifts: [] }));
    expect(state.player.companion).toBeNull();
  });

  it("gives him his talismans: the acorn is whole, and the wing fills the drum faster", () => {
    const state = createState();
    const wear = (talisman: Talisman) => {
      equip(state, gearWith({ talismans: { owned: [talisman], worn: [talisman], places: 1 } }));
    };
    wear("acorn");
    expect(state.player.acorn).toBe(true);
    const plain = magazineOfPlayer("seeds", state.player);
    wear("wing");
    expect(state.player.acorn).toBe(false);
    const fast = magazineOfPlayer("seeds", state.player);
    expect(fast.rounds).toBe(plain.rounds);
    expect(fast.refillSeconds).toBeCloseTo(plain.refillSeconds * TALISMAN.wing.refill);
    expect(fast.refillDelaySeconds).toBeCloseTo(plain.refillDelaySeconds * TALISMAN.wing.refill);
  });
});

describe("the upgrades in a game", () => {
  it("start the fire power higher and fill larger magazines", () => {
    const state = createState();
    const upgrades = { ...NO_UPGRADES, strength: 1, magazine: 1 };
    equip(state, gearWith({ upgrades }));
    expect(state.player.level).toBe(2);
    expect(state.player.gauges.seeds.rounds).toBe(
      magazineOf(SEED_SHOOTER.magazine, upgrades).rounds,
    );
    expect(state.player.gauges.dandelion.rounds).toBe(
      magazineOf(DANDELION.magazine, upgrades).rounds,
    );
    const top = createState();
    top.player.level = MAX_LEVEL;
    equip(top, gearWith({ upgrades }));
    expect(top.player.level).toBe(MAX_LEVEL);
  });

  it("let the drum shoot all its stones before it locks, and fill it again to its new size", () => {
    const state = createState();
    const upgrades = { ...NO_UPGRADES, magazine: 1 };
    equip(state, gearWith({ upgrades }));
    const full = state.player.gauges.seeds.rounds;
    let shots = 0;
    for (let tick = 0; tick < 20 * TICKS_PER_SECOND && !state.player.gauges.seeds.locked; tick++) {
      const events = [] as Parameters<typeof shoot>[2];
      shoot(state, true, events);
      shots += events.filter((event) => event.type === "seed-shot").length;
    }
    expect(shots).toBe(full);
    for (let tick = 0; tick < 5 * TICKS_PER_SECOND; tick++) step(state, NO_INPUT);
    expect(state.player.gauges.seeds).toMatchObject({ rounds: full, locked: false });
  });
});

describe("the drums of the Kernspucker (a prototype of the upgrades)", () => {
  /** The stones that Seven shoots until the drum locks, and the seconds until it is full again. */
  function emptyAndFill(drum: "plain" | "big" | "fast") {
    const state = createState();
    state.player.drum = drum;
    equip(state, NEW_PROGRESS);
    const full = state.player.gauges.seeds.rounds;
    let shots = 0;
    for (let tick = 0; tick < 20 * TICKS_PER_SECOND && !state.player.gauges.seeds.locked; tick++) {
      const events = [] as Parameters<typeof shoot>[2];
      shoot(state, true, events);
      shots += events.filter((event) => event.type === "seed-shot").length;
    }
    let ticks = 0;
    while (state.player.gauges.seeds.locked && ticks < 20 * TICKS_PER_SECOND) {
      shoot(state, false, []);
      ticks += 1;
    }
    return { full, shots, seconds: ticks / TICKS_PER_SECOND };
  }

  it("a big drum holds more stones; a fast drum fills again in half the time", () => {
    const plain = emptyAndFill("plain");
    const big = emptyAndFill("big");
    const fast = emptyAndFill("fast");
    expect(plain.shots).toBe(SEED_SHOOTER.magazine.rounds);
    expect(big.shots).toBe(
      Math.round(SEED_SHOOTER.magazine.rounds * SEED_SHOOTER.drums.big.rounds),
    );
    expect(fast.shots).toBe(plain.shots);
    expect(fast.seconds).toBeCloseTo(plain.seconds * SEED_SHOOTER.drums.fast.refill, 1);
  });

  it("change only the magazine of the Kernspucker, also with the upgrades of the workshop", () => {
    const upgrades = { ...NO_UPGRADES, magazine: 2 };
    expect(magazineOfPlayer("dandelion", { upgrades, drum: "big", talismans: [] })).toEqual(
      magazineOf(DANDELION.magazine, upgrades),
    );
    expect(magazineOfPlayer("seeds", { upgrades, drum: "big", talismans: [] }).rounds).toBe(
      Math.round(
        magazineOf(SEED_SHOOTER.magazine, upgrades).rounds * SEED_SHOOTER.drums.big.rounds,
      ),
    );
    expect(magazineOfPlayer("seeds", { upgrades, drum: "plain", talismans: [] })).toEqual(
      magazineOf(SEED_SHOOTER.magazine, upgrades),
    );
  });
});
