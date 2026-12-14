import { PUPA } from "../content/flylord.ts";
import { clamp, smooth } from "./curves.ts";
import { hatchFlies } from "./courtiers.ts";
import { joinFight, OUT_OF_FIELD, setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { GameState, Pupa } from "./state.ts";

// The pupae of the Lord of the Flies (`flylord.ts`). A maggot turns into a fly in its own old skin: a hard, brown barrel.
// The pupae roll out of the cake and down over the field. Some stones break them. Else they hatch, and two courtiers fly
// out of each one. See `PUPA`.

/** A wave of the Lord of the Flies has no pupae at its start: they come when he knocks on the cake. */
export function addPupae(): void {
  // Nothing to add.
}

/** `count` pupae roll out of the cake, side by side, around the column of Seven. */
export function rollPupae(state: GameState, count: number): void {
  const { apart, outOfCake, startY, hitPoints } = PUPA;
  const half = ((count - 1) / 2) * apart;
  const most = Math.max(FIELD.width / 2 - 130 - half, 0);
  const middle = clamp(state.player.x, -most, most);
  const members = Array.from({ length: count }, (_, number): Pupa => {
    const x = (number - (count - 1) / 2) * outOfCake;
    return {
      kind: "pupa",
      id: 0,
      x,
      y: startY,
      prevX: x,
      prevY: startY,
      hitPoints,
      state: "rolling",
      stateTicks: 0,
      delayTicks: 0,
      gasTicks: 0,
      fromX: x,
      homeX: middle - half + number * apart,
      side: number % 2 === 0 ? 1 : -1,
      age: 0,
      spin: 0,
    };
  });
  joinFight(state, members);
}

/** Moves a pupa for one tick: it rolls down and swings to the sides. At the end, it trembles. */
export function movePupa(pupa: Pupa): void {
  const { speed, swing, swingsPerSecond, hatchSeconds, warnSeconds, radius, spreadSeconds } = PUPA;
  pupa.age += 1;
  const seconds = pupa.age * TICK_SECONDS;
  // It slows down while it trembles.
  const slow = pupa.state === "trembling" ? 0.35 : 1;
  pupa.y -= speed * slow * TICK_SECONDS;
  const column = pupa.fromX + (pupa.homeX - pupa.fromX) * smooth(seconds / spreadSeconds);
  pupa.x = column + pupa.side * swing * Math.sin(seconds * swingsPerSecond * 2 * Math.PI);
  pupa.spin += ((speed * slow) / radius) * TICK_SECONDS;
  if (pupa.state === "rolling" && pupa.age >= ticksOf(hatchSeconds - warnSeconds))
    setState(pupa, "trembling");
}

/** The pupae for one tick (`startAttacks` of their kind): one that is ripe hatches. One out of the field is gone. */
export function pupaeHatch(state: GameState, pupae: readonly Pupa[], events: SimEvent[]): void {
  const ripe = pupae.filter((pupa) => pupa.age >= ticksOf(PUPA.hatchSeconds));
  const out = pupae.filter((pupa) => pupa.y < -FIELD.height / 2 - OUT_OF_FIELD);
  const gone = new Set([...ripe, ...out].map(({ id }) => id));
  if (gone.size === 0) return;
  state.enemies = state.enemies.filter((enemy) => !gone.has(enemy.id));
  for (const pupa of ripe) {
    hatchFlies(state, pupa);
    events.push({ type: "flylord-hatch", x: pupa.x, y: pupa.y });
  }
}
