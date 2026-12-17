import { COURTIER, PUPA } from "../content/flylord.ts";
import { smooth } from "./curves.ts";
import {
  aimAt,
  joinFight,
  OUT_OF_FIELD,
  setState,
  ticksOf,
  type Heading,
  type Point,
} from "./enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Courtier, GameState } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The courtiers of the Lord of the Flies (`flylord.ts`): small flies in a collar of cake paper. They fly around him while
// he eats, and catch shots. Then one after the other blinks and darts at Seven. Two of them also come out of each of his
// pupae that nobody breaks. See `COURTIER`.

/** A wave of the Lord of the Flies has no courtiers at its start: they come when he claps his wings. */
export function addCourtiers(): void {
  // Nothing to add.
}

/** A new courtier at a place. It gets its id when it joins the fight. */
function newCourtier(at: Point, state: Courtier["state"], angle: number): Courtier {
  return {
    kind: "courtier",
    id: 0,
    x: at.x,
    y: at.y,
    prevX: at.x,
    prevY: at.y,
    hitPoints: COURTIER.hitPoints,
    state,
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    aimX: Math.cos(angle),
    aimY: Math.sin(angle),
    homeX: at.x,
    homeY: at.y,
    angle,
    dartTicks: 0,
  };
}

/** The court comes out of the cake: `count` courtiers around their king at `at`. */
export function callCourtiers(state: GameState, at: Point, count: number): void {
  const { firstSeconds, everySeconds } = COURTIER;
  const members = Array.from({ length: count }, (_, number) => {
    const courtier = newCourtier(at, "circling", Math.PI / 2 + (number / count) * 2 * Math.PI);
    courtier.dartTicks = ticksOf(firstSeconds + everySeconds * number);
    return courtier;
  });
  joinFight(state, members);
}

/** The flies of a pupa that hatched at `at`: they fly off to its sides. */
export function hatchFlies(state: GameState, at: Point): void {
  const members = Array.from({ length: PUPA.flies }, (_, number) =>
    newCourtier(at, "hatching", number % 2 === 0 ? 0 : Math.PI),
  );
  joinFight(state, members);
}

/** It blinks for a moment, its head to Seven: then it darts. */
function startBlink(state: GameState, courtier: Courtier): void {
  aimAt(courtier, aimPointOf(state, courtier));
  setState(courtier, "blinking");
}

/** Moves a courtier for one tick. */
export function moveCourtier(state: GameState, courtier: Courtier): void {
  const { outSeconds, ring, turnsPerSecond, hatchSeconds, blinkSeconds, speed } = COURTIER;
  switch (courtier.state) {
    case "circling": {
      const seconds = courtier.stateTicks * TICK_SECONDS;
      const angle = courtier.angle - seconds * turnsPerSecond * 2 * Math.PI;
      const radius = ring * smooth(seconds / outSeconds);
      courtier.x = courtier.homeX + Math.cos(angle) * radius;
      courtier.y = courtier.homeY + Math.sin(angle) * radius;
      // Its head goes first around the circle.
      courtier.aimX = Math.sin(angle);
      courtier.aimY = -Math.cos(angle);
      if (courtier.stateTicks >= courtier.dartTicks) startBlink(state, courtier);
      return;
    }
    case "hatching": {
      const way = smooth(courtier.stateTicks / ticksOf(hatchSeconds));
      courtier.x = courtier.homeX + Math.cos(courtier.angle) * way * 70;
      courtier.y = courtier.homeY + way * 25;
      if (courtier.stateTicks >= ticksOf(hatchSeconds)) startBlink(state, courtier);
      return;
    }
    case "blinking":
      if (courtier.stateTicks >= ticksOf(blinkSeconds)) setState(courtier, "darting");
      return;
    case "darting":
      courtier.x += courtier.aimX * speed * TICK_SECONDS;
      courtier.y += courtier.aimY * speed * TICK_SECONDS;
      return;
  }
}

/** The line of its dart while it blinks and darts: the bot gets out of it. Null at other times. */
export function courtierLine(courtier: Courtier): Heading | null {
  return courtier.state === "blinking" || courtier.state === "darting" ? courtier : null;
}

/** True for a courtier out of the field. */
function isOut({ x, y }: Courtier): boolean {
  return (
    Math.abs(x) > FIELD.width / 2 + OUT_OF_FIELD || Math.abs(y) > FIELD.height / 2 + OUT_OF_FIELD
  );
}

/** The courtiers for one tick (`startAttacks` of their kind): one that darted out of the field is gone. */
export function courtiersLeave(state: GameState): void {
  state.enemies = state.enemies.filter((enemy) => enemy.kind !== "courtier" || !isOut(enemy));
}
