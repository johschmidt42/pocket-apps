import { DEATHWATCH as BOSS } from "../content/deathwatch.ts";
import { discAt, lengthAfter } from "../sim/deathwatch-flight.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import { FIELD } from "../sim/field.ts";
import type { Deathwatch, DeathwatchPart } from "../sim/state.ts";
import { bigFrameOf, FILLS, frameOf } from "./deathwatch-painter.ts";
import type { DeathwatchSheets } from "./deathwatch-sheets.ts";

/**
 * The pendulum of the Deathwatch in the picture: a heavy disc on a chain. It cuts a groove into the floor along its arc: so the
 * player sees the whole way of a swing before the disc comes.
 */

const SWING = BOSS.pendulum;
/** The links of the chain and the cuts of the groove are so far apart. */
const LINK = 35;
const CUT = 52;

/** Shows the groove of an arc of this length of the chain. */
function showGroove(sheets: DeathwatchSheets, length: number, part: number): void {
  const step = CUT / length;
  const count = Math.floor(SWING.widest / step);
  for (let index = -count; index <= count; index++) {
    // It gets longer from its start, as a cut.
    if (Math.abs(index) > count * part * 1.4) continue;
    const angle = index * step;
    const { x, y } = discAt(angle, length);
    if (y < -FIELD.height / 2 - 30 || Math.abs(x) > FIELD.width / 2 + 30) continue;
    sheets.cuts.add({
      x,
      y,
      wide: CUT * 0.66,
      high: 20 + 5 * Math.sin(index * 2.1),
      turn: angle + Math.sin(index * 3.7) * 0.05,
      frame: frameOf("scratch"),
      alpha: 0.95 * Math.min(part * 3, 1),
    });
  }
}

/** Shows the pendulum. `at` is the place of its disc. While the beetle rides on it, it is under the beetle. */
export function showPendulum(
  sheets: DeathwatchSheets,
  boss: Deathwatch,
  disc: DeathwatchPart,
  at: Point,
): void {
  const quiet = disc.wide < 0.9;
  if (!quiet) showGroove(sheets, lengthAfter(disc.swings), Math.min(disc.stateTicks / 30, 1));
  const rides = boss.state === "riding" || boss.state === "boarding";
  const [small, big] = rides ? [sheets.low, sheets.lowBig] : [sheets.top, sheets.topBig];
  const far = Math.hypot(at.x - SWING.x, at.y - SWING.y);
  const along = { x: (SWING.x - at.x) / far, y: (SWING.y - at.y) / far };
  const turn = Math.atan2(along.y, along.x) - Math.PI / 2;
  sheets.low.add({
    x: at.x + 22,
    y: at.y - 44,
    wide: SWING.radius * 1.2,
    high: SWING.radius * 1.1,
    frame: frameOf("shadow"),
    alpha: 0.8,
  });
  for (let way = SWING.radius * 0.95; way < far; way += LINK)
    small.add({
      x: at.x + along.x * way,
      y: at.y + along.y * way,
      wide: 13 / FILLS,
      high: 18 / FILLS,
      turn,
      frame: frameOf("link"),
    });
  const size = SWING.radius / FILLS;
  big.add({ ...at, wide: size, high: size, turn, frame: bigFrameOf("disc"), glow: 1 });
}

/** Shows the cork that bounces through the field. */
export function showCork(sheets: DeathwatchSheets, cork: DeathwatchPart, at: Point): void {
  const size = (BOSS.cork.radius * 1.12) / FILLS;
  sheets.low.add({
    x: at.x + 12,
    y: at.y - 20,
    wide: size * 0.8,
    high: size * 0.7,
    frame: frameOf("shadow"),
    alpha: 0.6,
  });
  sheets.topBig.add({
    ...at,
    wide: size,
    high: size,
    turn: -cork.turn,
    frame: bigFrameOf("cork"),
    glow: 1,
    flash: cork.struck === null ? 0 : 0.08,
  });
}
