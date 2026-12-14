import { expect, it } from "vitest";
import { TALISMAN } from "../content/talismans.ts";
import { PLAYER } from "../content/tuning.ts";
import { seedsOf } from "../content/weapons.ts";
import { burstBell } from "./airbell.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";

const shotAt = (x: number, y: number): GameState["drops"][number] => ({
  ...{ x, y, prevX: x, prevY: y, speedX: 0, speedY: 0, radius: 8 },
});

/** Seven is hit. Returns the ticks until he can be hit again, and the events until then. */
function hitAndWait(state: GameState) {
  const { player } = state;
  state.enemies = state.enemies.slice(0, 1);
  state.drops = [shotAt(player.x, player.y)];
  const events = step(state, NO_INPUT);
  let ticks = 0;
  while (player.safeTicks > 0) {
    events.push(...step(state, NO_INPUT));
    ticks += 1;
  }
  // The bubble bursts in the next tick.
  events.push(...step(state, NO_INPUT));
  return { ticks, types: events.map(({ type }) => type) };
}

it("wraps Seven after a hit for a longer time, and its burst washes the shots near him away", () => {
  const plain = createState();
  const short = hitAndWait(plain);
  expect(plain.player.inAirbell).toBe(false);
  expect(short.types).toContain("player-hit");
  expect(short.types).not.toContain("airbell-burst");

  const state = createState();
  const { player } = state;
  player.talismans = ["airbell"];
  state.enemies = state.enemies.slice(0, 1);
  state.drops = [shotAt(player.x, player.y)];
  step(state, NO_INPUT);
  expect(player.inAirbell).toBe(true);
  // One shot is near him when the bubble bursts, one is far away.
  state.drops = [
    shotAt(player.x + TALISMAN.airbell.radius - 40, player.y),
    shotAt(player.x, player.y + TALISMAN.airbell.radius + 60),
  ];
  player.safeTicks = 0;
  expect(step(state, NO_INPUT).map(({ type }) => type)).toContain("airbell-burst");
  expect(player.inAirbell).toBe(false);
  expect(state.drops).toHaveLength(1);

  const again = createState();
  again.player.talismans = ["airbell"];
  const long = hitAndWait(again);
  expect(long.types).toContain("airbell-burst");
  const extra = PLAYER.safeSeconds * (TALISMAN.airbell.safe - 1) * TICKS_PER_SECOND;
  expect(Math.abs(long.ticks - short.ticks - extra)).toBeLessThanOrEqual(2);
});

it("hurts the enemies near Seven with the wave of its burst, and not the ones far away", () => {
  const { radius, damage } = TALISMAN.airbell;
  const state = createState();
  const { player } = state;
  const [near, far] = state.enemies.slice(0, 2);
  for (const [ant, away] of [
    [near!, radius - 40],
    [far!, radius + 160],
  ] as const) {
    Object.assign(ant, { state: "hovering", x: player.x + away, y: player.y, hitPoints: 1000 });
  }
  state.enemies = [near!, far!];
  player.inAirbell = true;
  const events: SimEvent[] = [];
  burstBell(state, events);
  // One bubble, one burst.
  burstBell(state, events);
  expect(events.filter(({ type }) => type === "airbell-burst")).toHaveLength(1);
  expect(near!.hitPoints).toBeCloseTo(1000 - seedsOf(player.level).damage * damage);
  expect(far!.hitPoints).toBe(1000);
});
