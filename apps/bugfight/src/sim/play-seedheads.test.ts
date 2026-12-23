import { expect, test, vi } from "vitest";
import type { EnemyKindName } from "../content/enemies.ts";
import { SUNFLOWER_SEEDHEADS } from "../content/seedheads.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { createState } from "./state.ts";
import { step } from "./step.ts";

// Each test plays whole waves.
vi.setConfig({ testTimeout: 60_000 });

const GEAR = {
  ...{ weapon: "seeds", primary: "seeds", hasGas: false, level: 7 },
  ...{ barrel: "double", barrelStep: 3, core: "pierce", coreStep: 3, coat: "chili", coatStep: 3 },
  ...{ drum: "refill", drumStep: 3, top: "fan", topStep: 3 },
  upgrades: { strength: 6, magazine: 4, charges: 0 },
} as const;
const TOUGHER: Partial<Record<EnemyKindName, number>> = {
  ...{ ant: 6.4, fireant: 6.4, hoverfly: 3.6, carpenter: 6 },
};

const block = { ...FIRST_ANTS, columns: 12, rows: 4, spacingX: 112 };
const WAVES_OF_TEST = [
  { ants: block },
  { hoverflies: { ...block, rows: 3 } },
  { fireants: block },
  { carpenters: { ...block, columns: 9, rows: 3 } },
];

function run(wave: object, seed: number, heads: boolean) {
  const state = createState(seed, heads ? { ...wave, seedheads: SUNFLOWER_SEEDHEADS.edge } : wave, {
    tougher: TOUGHER,
  });
  Object.assign(state.player, GEAR);
  const bot = createBot();
  const count = { hits: 0, throws: 0, seedHits: 0 };
  while (state.over === null && state.tick < 90 * TICKS_PER_SECOND) {
    for (const { type } of step(state, bot(state))) {
      if (type === "player-hit") count.hits += 1;
      if (type === "seedhead-throw") count.throws += 1;
      if (type === "seedhead-hit") count.seedHits += 1;
    }
  }
  return { over: state.over, seconds: state.tick / TICKS_PER_SECOND, ...count };
}

// The bot needs 5 to 14 seconds for a wave without the heads. With them, it throws 1 to 3 fans in a wave and kills the hover
// flies and the carpenter ants about 1.5 to 2.5 times as fast; against the small ants, they change little (2026-12-22).
test("the ripe heads are a real help, but they do not play the game alone", () => {
  let without = 0;
  let withHeads = 0;
  for (const wave of WAVES_OF_TEST) {
    const plain = run(wave, 1, false);
    const helped = run(wave, 1, true);
    expect(plain.over).toBe("won");
    expect(helped.over).toBe("won");
    expect(helped.throws).toBeGreaterThanOrEqual(1);
    expect(helped.seedHits).toBeGreaterThanOrEqual(3);
    without += plain.seconds;
    withHeads += helped.seconds;
  }
  expect(withHeads).toBeLessThan(without);
  expect(withHeads).toBeGreaterThan(without * 0.4);
});
