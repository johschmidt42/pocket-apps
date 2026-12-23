import { describe, expect, it, vi } from "vitest";
import {
  BLOCK_ENTRIES,
  BLOCK_FORMATIONS,
  BLOCK_MOTIONS,
  bodyOf,
  roomOf,
  type AntGroup,
  type BlockKind,
} from "../content/enemies.ts";
import { BOSS_WAVES, FIRST_ANTS, GROUP_OF, WAVES, type Wave } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { fieldOf, fromScreen, SIDE_FIELD, TICKS_PER_SECOND, toScreen } from "./field.ts";
import { blockStarts, entryOf, placeOf } from "./formations.ts";
import { NO_INPUT, turnedInput, type Input } from "./input.ts";
import { isCrossing } from "./motions.ts";
import { showsSideSign } from "./side-entry.ts";
import { canPlaySide, SIDE_KINDS, sideEntryOf, sideWave, type SideKind } from "./side-view.ts";
import { createState } from "./state.ts";
import { step } from "./step.ts";

// Some tests play whole waves.
vi.setConfig({ testTimeout: 60_000 });

const BLOCKS = ["ant", "carpenter", "woodant", "kamikaze", "hoverfly"] as const;

/** The gear at the end of chapter 6 (see `play-chapter6.test.ts`). */
const GEAR = {
  ...{ weapon: "seeds", primary: "seeds", special: "rocket", hasGas: false, level: 7, spots: 7 },
  ...{ barrel: "double", barrelStep: 3, core: "pierce", coreStep: 3, coat: "chili", coatStep: 3 },
  ...{ drum: "refill", drumStep: 3, top: "fan", topStep: 3 },
  upgrades: { strength: 6, magazine: 3, charges: 0 },
} as const;
const TOUGHER = {
  ...{ ant: 7, fireant: 7, carpenter: 6.5, woodant: 5, kamikaze: 5, hoverfly: 4, mosquito: 6 },
  ...{ anopheles: 5, housefly: 4, damselfly: 1.5, hornet: 2, wasp: 4, nest: 1.5 },
};

/** The wave that brings each kind of the list. */
const WAVE_OF: Record<SideKind, Wave> = {
  ant: WAVES.ants,
  fireant: WAVES.fireants,
  carpenter: WAVES.carpenters,
  woodant: WAVES.woodants,
  kamikaze: WAVES.kamikazes,
  hoverfly: WAVES.hoverflies,
  mosquito: WAVES.mosquitoes,
  anopheles: WAVES.anopheles,
  housefly: WAVES.houseflies,
  damselfly: WAVES.damselflies,
  nest: WAVES.wasps,
  wasp: WAVES.wasps,
  hornet: WAVES.hornets,
  locust: WAVES.locusts,
};

/** The block of a kind in a level from the side. */
function blockIn(kind: BlockKind, block: Partial<AntGroup>): AntGroup {
  return sideWave({ [GROUP_OF[kind]]: { ...FIRST_ANTS, ...block } })[GROUP_OF[kind]]!;
}

/** The least distance between two of these points. */
function leastGap(points: { x: number; y: number }[]): number {
  let least = Infinity;
  points.forEach((one, index) => {
    for (const other of points.slice(index + 1))
      least = Math.min(least, Math.hypot(one.x - other.x, one.y - other.y));
  });
  return least;
}

describe("the turned field", () => {
  it("has right on the screen as up in the field, and the other way round", () => {
    const field = fieldOf("side");
    // Seven at the bottom of the field is at the left of the screen.
    expect(toScreen(field, { x: 0, y: SIDE_FIELD.bottom })).toMatchObject({ x: -800 });
    // The right edge of the field is the lower edge of the screen.
    expect(toScreen(field, { x: SIDE_FIELD.right, y: -350 })).toEqual({ x: 0, y: -450 });
    for (const view of ["front", "side"] as const) {
      const point = { x: 120, y: -300 };
      expect(fromScreen(fieldOf(view), toScreen(fieldOf(view), point))).toEqual(point);
    }
  });

  it("turns what the player steers on the screen", () => {
    const right: Input = { ...NO_INPUT, moveX: 5, fire: true };
    expect(turnedInput(fieldOf("side"), right)).toMatchObject({ moveY: 5, fire: true });
    expect(turnedInput(fieldOf("side"), { ...NO_INPUT, moveY: 5 })).toMatchObject({ moveX: -5 });
    expect(turnedInput(fieldOf("front"), right)).toBe(right);
  });

  it("brings Seven in from the left, softly, while the player can steer, and shows the sign for a moment", () => {
    const state = createState(1, WAVES.ants, { view: "side" });
    expect(state.player.y).toBeLessThan(SIDE_FIELD.bottom);
    expect(showsSideSign(state)).toBe(true);
    let last = state.player.y;
    for (let tick = 0; tick < 1.4 * TICKS_PER_SECOND; tick++) {
      step(state, { ...NO_INPUT, moveX: 1 });
      expect(state.player.y - last).toBeLessThan(6);
      last = state.player.y;
    }
    expect(state.player.y).toBeGreaterThan(SIDE_FIELD.bottom + 100);
    expect(state.player.x).toBeGreaterThan(100);
    state.tick = 4 * TICKS_PER_SECOND;
    expect(showsSideSign(state)).toBe(false);
    expect(showsSideSign(createState(1, WAVES.ants))).toBe(false);
  });
});

describe("a wave from the side", () => {
  it("has only the kinds of the list", () => {
    expect(canPlaySide(WAVES.ants)).toBe(true);
    expect(canPlaySide(WAVES.fireflies)).toBe(false);
    for (const wave of Object.values(BOSS_WAVES)) expect(canPlaySide(wave)).toBe(false);
  });

  it("stays as it is when it is fitted already, and two blocks do not cover each other", () => {
    const wave = sideWave({
      ants: { ...FIRST_ANTS, columns: 6, rows: 2, top: 200 },
      hoverflies: { ...FIRST_ANTS, columns: 6, rows: 2, top: 300 },
    });
    expect(sideWave(wave)).toBe(wave);
    const lowest = Math.min(
      ...blockStarts(wave.hoverflies!, "hoverfly").map(
        (start) => placeOf(wave.hoverflies!, { ...start, kind: "hoverfly", stateTicks: 0 }, 0).y,
      ),
    );
    expect(wave.ants!.top).toBeLessThan(lowest);
  });

  it.each(BLOCKS)("each formation and motion of a block of %s fits in the narrow field", (kind) => {
    const wrong = new Set<string>();
    const { radius } = bodyOf(kind);
    for (const [columns, rows] of [
      [10, 4],
      [6, 2],
    ] as const)
      for (const formation of BLOCK_FORMATIONS)
        for (const motion of BLOCK_MOTIONS) {
          const block = blockIn(kind, { columns, rows, formation, motion });
          const name = `${formation} (${block.formation}) ${motion} ${String(columns * rows)}`;
          const starts = blockStarts(block, kind);
          for (let tick = 0; tick < 20 * TICKS_PER_SECOND; tick += 60) {
            const points = starts.map((start) =>
              placeOf(block, { ...start, kind, stateTicks: 0 }, tick),
            );
            if (!isCrossing(motion, tick) && leastGap(points) < roomOf(kind) - 1)
              wrong.add(`${name}: room`);
            const leaves = motion === "flyby" || motion === "lanes";
            for (const { x, y } of points) {
              if (!leaves && Math.abs(x) + radius > SIDE_FIELD.right + 0.01)
                wrong.add(`${name}: side`);
              if (y + radius > SIDE_FIELD.top + 0.01) wrong.add(`${name}: top`);
              if (y - radius < SIDE_FIELD.bottom + 400) wrong.add(`${name}: low`);
            }
          }
        }
    expect([...wrong]).toEqual([]);
  });

  it("comes in from out of the field on each way, and each member ends at its place", () => {
    const wrong = new Set<string>();
    for (const entry of BLOCK_ENTRIES) {
      const block = blockIn("ant", { entry, motion: "sway" });
      expect(block.entry).toBe(sideEntryOf(entry));
      for (const start of blockStarts(block, "ant")) {
        const wayAt = (ticks: number) => {
          const member = { ...start, kind: "ant" as const, stateTicks: ticks };
          return entryOf(block, member, placeOf(block, member, ticks + start.delayTicks));
        };
        const { x, y } = wayAt(0).point;
        const out =
          Math.abs(x) >= SIDE_FIELD.right || y >= SIDE_FIELD.top || y <= SIDE_FIELD.bottom;
        if (!out) wrong.add(`${entry}: start`);
        if (!wayAt(12 * TICKS_PER_SECOND).arrived) wrong.add(`${entry}: end`);
      }
    }
    expect([...wrong]).toEqual([]);
  });

  // Each kind of the list must pass this test: it comes, it stays in the turned field, and the bot wins.
  it.each(SIDE_KINDS)("the bot wins against the kind %s", (kind) => {
    const state = createState(1, WAVE_OF[kind], { view: "side", tougher: TOUGHER, drops: 0 });
    expect(state.enemies.some((enemy) => enemy.kind === kind)).toBe(true);
    Object.assign(state.player, GEAR);
    const bot = createBot();
    let hits = 0;
    let seen = false;
    while (state.over === null && state.tick < 60 * TICKS_PER_SECOND) {
      hits += step(state, bot(state)).filter(({ type }) => type === "player-hit").length;
      seen ||= state.enemies.some(
        (enemy) =>
          enemy.kind === kind && Math.abs(enemy.x) < SIDE_FIELD.right && enemy.y < SIDE_FIELD.top,
      );
      expect(Math.abs(state.player.x)).toBeLessThanOrEqual(SIDE_FIELD.right);
    }
    expect(state.over).toBe("won");
    expect(seen).toBe(true);
    expect(hits).toBeLessThanOrEqual(3);
  });
});
