import { fightCurtain } from "./bot-curtain.ts";
import { fightEchoLake } from "./bot-echo.ts";
import { fightOrgan } from "./bot-organ.ts";
import type { Point } from "./enemy-helpers.ts";
import type { GameState } from "./state.ts";

// What the bot does in the three hazard levels of the cave (chapter 8).

/** Where the bot wants to be, and if it fires. Undefined in all other levels. */
export function fightCave(
  state: GameState,
  want: Point,
  speed: number,
): (Point & { fire?: boolean }) | undefined {
  return (
    fightOrgan(state, want) ?? fightCurtain(state, want, speed) ?? fightEchoLake(state, want, speed)
  );
}
