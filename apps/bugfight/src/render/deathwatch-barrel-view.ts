import { DEATHWATCH as BOSS } from "../content/deathwatch.ts";
import {
  BUNG,
  middleOfPiece,
  outOf,
  PLACES,
  radiusAt,
  TAP,
  toField,
  type OnBarrel,
} from "../sim/deathwatch-barrel.ts";
import { ticksOf, type Point } from "../sim/enemy-helpers.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import type { Deathwatch, DeathwatchBarrel, GameState } from "../sim/state.ts";
import { bigFrameOf, FILLS, frameOf } from "./deathwatch-painter.ts";
import { darkAt, type DeathwatchSheets } from "./deathwatch-sheets.ts";
import { BARREL_HIGH, BARREL_WIDE } from "./deathwatch-wood.ts";

/**
 * The barrel of the Deathwatch in the picture: the holes that Seven shot into it, the cracks at the place of its knocks, the
 * broken boards around its head, its eyes in the hole of a knot, its feelers at the bung, the cork and the wine.
 */

/** In these states, it sits in the middle of the barrel: its eyes look out of the hole of the knot. */
const LOOKS_OUT: ReadonlySet<Deathwatch["state"]> = new Set([
  "noticing",
  "inside",
  "listening",
  "corking",
  "spouting",
  "raging",
]);

/** The seconds of its state so far. */
const secondsOf = (boss: Deathwatch): number => boss.stateTicks * TICK_SECONDS;

/** The number of knocks so far, and how long ago the last one was (in seconds). */
export function knocksNow(boss: Deathwatch): { count: number; since: number } {
  const { beats, beatSeconds, answerSeconds } = BOSS.knock;
  const t = secondsOf(boss);
  const beat = boss.called ? answerSeconds : beatSeconds;
  const count = Math.min(Math.floor(t / beat + 0.001), beats);
  return { count, since: t - count * beat };
}

/** How far an eye is open, from 0 to 1: it blinks from time to time. */
const blinkAt = (time: number): number =>
  time % 3.1 < 0.13 || (time + 0.3) % 5.3 < 0.1 ? 0.08 : 1;

/** Shows the barrel at this place. `broken`: the places at which its head broke out before. */
export function showBarrel(
  sheets: DeathwatchSheets,
  state: GameState,
  boss: Deathwatch,
  { x, y }: Point,
  broken: ReadonlySet<number>,
  time: number,
): void {
  const { barrel } = boss;
  if (barrel === null) return;
  const { jolt, turn } = barrel;
  const hit = boss.hitTicks > 0 ? 1 : 0;
  const shown: DeathwatchBarrel = {
    ...barrel,
    x: x + Math.sin(time * 83) * (5 * jolt + 1.4 * hit),
    y: y + Math.sin(time * 67) * 4 * jolt,
  };
  const dark = darkAt(state, x, y);
  const grow = 1 + 0.025 * jolt;
  const at = (place: OnBarrel) => toField(shown, place);
  sheets.low.add({
    x: shown.x + 14,
    y: shown.y - 24,
    wide: BARREL_WIDE * 0.58,
    high: BARREL_HIGH * 0.62,
    turn,
    frame: frameOf("shadow"),
    alpha: 0.75,
  });
  sheets.barrel.add({
    x: shown.x,
    y: shown.y,
    wide: (BARREL_WIDE / 2) * grow,
    high: (BARREL_HIGH / 2) * grow,
    turn,
    dark,
  });
  showHoles(sheets, shown, dark, at);
  for (const index of broken) {
    const place = PLACES[index];
    if (place === undefined || (index === boss.place && boss.out > 0.2)) continue;
    const away = outOf(shown, place);
    const middle = at(place);
    sheets.holes.add({
      x: middle.x - away.x * 25,
      y: middle.y - away.y * 25,
      wide: 46,
      high: 30,
      turn: Math.atan2(away.y, away.x) + Math.PI / 2,
      frame: bigFrameOf("hole"),
      dark,
    });
  }
  showKnocks(sheets, boss, shown, time, state.round.again);
  showEyes(sheets, state, boss, shown, time);
  showBung(sheets, boss, shown, dark, time);
  if (boss.out > 0.1) showBreach(sheets, boss, shown, dark);
}

/** The holes where a piece of a stave is gone, and the cracks in a piece that is nearly gone. */
function showHoles(
  sheets: DeathwatchSheets,
  barrel: DeathwatchBarrel,
  dark: number,
  at: (place: OnBarrel) => Point,
): void {
  const { half, rows, columns, stave } = BOSS.barrel;
  // First the broken wood around all holes, then the dark in them: holes side by side become one.
  for (const { frame, grow } of [
    { frame: "rim", grow: 1.3 },
    { frame: "hole", grow: 1.42 },
  ] as const)
    for (const [index, life] of barrel.staves.entries()) {
      if (life > 0) continue;
      const place = middleOfPiece(index);
      sheets.holes.add({
        ...at(place),
        wide: (half / columns) * 0.95,
        high: (radiusAt(place.u) / rows) * grow,
        // Each second hole is turned round: they look a little different.
        turn: barrel.turn + (index % 2) * Math.PI,
        frame: bigFrameOf(frame),
        dark,
      });
    }
  // No wood is left between a hole and the next one.
  for (const [index, life] of barrel.staves.entries()) {
    if (life > 0 || (barrel.staves[index + columns] ?? 1) > 0) continue;
    const { u, v } = middleOfPiece(index);
    sheets.holes.add({
      ...at({ u, v: v + radiusAt(u) / rows }),
      wide: (half / columns) * 0.86,
      high: (radiusAt(u) / rows) * 0.8,
      turn: barrel.turn,
      frame: bigFrameOf("hole"),
      dark,
    });
  }
  for (const [index, life] of barrel.staves.entries()) {
    if (life === 0 || life > stave * 0.5) continue;
    const middle = at(middleOfPiece(index));
    sheets.top.add({ ...middle, wide: 21, high: 17, turn: index, frame: frameOf("crack"), dark });
  }
}

/** The wood cracks at the place of its knocks: more at each knock, and pink, because it comes out there. */
function showKnocks(
  sheets: DeathwatchSheets,
  boss: Deathwatch,
  barrel: DeathwatchBarrel,
  time: number,
  again: boolean,
): void {
  const enters = boss.state === "noticing";
  if (boss.state !== "knocking" && !enters) return;
  const { entrance, knock } = BOSS;
  const beat = (again ? entrance.again : entrance).knockSeconds / (knock.beats + 1);
  const { count, since } = enters
    ? {
        count: Math.floor(secondsOf(boss) / beat),
        since: secondsOf(boss) % beat,
      }
    : knocksNow(boss);
  const place = PLACES[boss.place];
  if (count === 0 || place === undefined) return;
  const pop = 1 + 0.5 * Math.exp(-since * 11);
  const size = (20 + 17 * count) * pop;
  const away = outOf(barrel, place);
  const middle = toField(barrel, place);
  const warns = enters || boss.called ? 0 : count / 3;
  sheets.top.add({
    x: middle.x - away.x * 13 + Math.sin(time * 90) * count,
    y: middle.y - away.y * 13,
    wide: size,
    high: size,
    turn: boss.place * 1.3,
    frame: frameOf("crack"),
    danger: 0.6 * warns,
  });
  if (warns > 0)
    sheets.low.add({
      x: middle.x + away.x * 12,
      y: middle.y + away.y * 12,
      wide: size * 1.7,
      high: size * 1.7,
      frame: frameOf("dust"),
      alpha: 0.5 * warns,
      glow: warns,
    });
}

/** Its two eyes in the hole of the knot. They follow Seven. */
function showEyes(
  sheets: DeathwatchSheets,
  state: GameState,
  boss: Deathwatch,
  barrel: DeathwatchBarrel,
  time: number,
): void {
  if (!LOOKS_OUT.has(boss.state) || (boss.state === "raging" && boss.out > 0.3)) return;
  const { player } = state;
  const far = Math.max(Math.hypot(player.x - barrel.x, player.y - barrel.y), 1);
  const appears = boss.state === "noticing" ? Math.min(secondsOf(boss) / 0.25, 1) : 1;
  const open = blinkAt(time) * appears;
  const turns = boss.state === "spouting" ? time * 9 : 0;
  for (const side of [-1, 1]) {
    const middle = toField(barrel, { u: side * 12.5, v: 0 });
    sheets.top.add({
      x: middle.x + ((player.x - barrel.x) / far) * 3 + Math.cos(turns) * (turns === 0 ? 0 : 3),
      y: middle.y + ((player.y - barrel.y) / far) * 3,
      wide: (side * 8.6) / FILLS,
      high: (9.6 * open) / FILLS,
      turn: barrel.turn,
      frame: frameOf("eye"),
    });
  }
}

/** The bung with its cork, its feelers that listen there, and the wine that spouts out of both holes. */
function showBung(
  sheets: DeathwatchSheets,
  boss: Deathwatch,
  barrel: DeathwatchBarrel,
  dark: number,
  time: number,
): void {
  const away = outOf(barrel, BUNG);
  const angle = Math.atan2(away.y, away.x);
  const hole = toField(barrel, BUNG);
  const t = secondsOf(boss);
  if (boss.state === "listening") {
    const out = Math.min(t / 0.25, 1);
    // Each knock of Seven makes them jump.
    const knocks = Math.max(...boss.knocks, 0);
    for (const side of [-1, 1]) {
      const wave = Math.sin(time * (5 + knocks * 5) + side) * 0.2;
      sheets.low.add({
        x: hole.x + away.x * (34 * out - 14) - away.y * side * 13,
        y: hole.y + away.y * (34 * out - 14) + away.x * side * 13,
        wide: (side * 34) / FILLS,
        high: 40 / FILLS,
        turn: angle - Math.PI / 2 - side * 0.32 + wave,
        frame: frameOf("feeler"),
        dark: dark * 0.5,
      });
    }
  } else if (barrel.bung) {
    const pushes = boss.state === "corking" ? Math.min(t / BOSS.cork.turnSeconds, 1) : 0;
    const shake = Math.sin(time * 70) * 3 * pushes;
    const size = (23 * (1 + 0.45 * pushes * pushes)) / FILLS;
    sheets.holes.add({
      x: hole.x + away.x * (3 + 12 * pushes) - away.y * shake,
      y: hole.y + away.y * (3 + 12 * pushes) + away.x * shake,
      wide: size,
      high: size,
      turn: angle - Math.PI / 2,
      frame: bigFrameOf("cork"),
      glow: pushes,
      dark: dark * (1 - pushes),
    });
  }
  if (boss.state !== "spouting") return;
  const left = BOSS.cork.spoutSeconds - t;
  const strong = Math.min(t / 0.15, Math.max(left / 0.4, 0), 1);
  for (const place of [BUNG, TAP]) {
    const out = outOf(barrel, place);
    const at = toField(barrel, place);
    const long = (58 + 7 * Math.sin(time * 37 + place.v)) * strong;
    sheets.low.add({
      x: at.x + out.x * long * 0.86,
      y: at.y + out.y * long * 0.86,
      wide: long,
      high: 36 * strong,
      turn: Math.atan2(out.y, out.x),
      frame: frameOf("spout"),
      glow: 0.5,
    });
  }
}

/** The boards that stand out around its neck while its head is out. */
function showBreach(
  sheets: DeathwatchSheets,
  boss: Deathwatch,
  barrel: DeathwatchBarrel,
  dark: number,
): void {
  const place = PLACES[boss.place];
  if (place === undefined) return;
  const away = outOf(barrel, place);
  const at = toField(barrel, place);
  const t = boss.stateTicks / ticksOf(BOSS.knock.outSeconds);
  const size = 84 * (1 + 0.35 * Math.exp(-t * 1.4)) * Math.min(boss.out * 2, 1);
  sheets.holes.add({
    x: at.x - away.x * 16,
    y: at.y - away.y * 16,
    wide: size,
    high: size * 0.86,
    turn: Math.atan2(away.y, away.x) + Math.PI / 2,
    frame: bigFrameOf("breach"),
    dark,
  });
}
