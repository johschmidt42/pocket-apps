import { DEATHWATCH as BOSS } from "../content/deathwatch.ts";
import { halfGapHours, hourVector, toGap } from "../sim/deathwatch-clock.ts";
import { smooth } from "../sim/curves.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import type { Deathwatch, DeathwatchClock, GameState, StrikeRing } from "../sim/state.ts";
import { FILLS, frameOf } from "./deathwatch-painter.ts";
import { clockTremble } from "./deathwatch-pose.ts";
import { darkAt, HAND_WIDE, HANDS, type DeathwatchSheets } from "./deathwatch-sheets.ts";
import { CLOCK_REACH, HAND_HIGH } from "./deathwatch-wood.ts";

/**
 * The clock of the Deathwatch in the picture: its face on the floor, the twelve nails, the two hands, and the rings of shock
 * of its strikes. The marks are the things of the clock: the nail to which the long hand jumps next hops and glows. Before a
 * strike, all nails glow, except the ones at the gaps.
 */

const CLOCK = BOSS.clock;
/** The times of the fall of the hands, as in the sim. */
const HANDS_FALL = { long: 0.95, short: 1.3 };
const NAILS_FROM = 1.45;
const FALL_SECONDS = 0.3;

/** The angle in the field of an hour. */
const angleOf = (hour: number): number => Math.PI / 2 - (hour * Math.PI) / 6;

/** A thing falls from the vault on the floor: 1 is high up, 0 is on the floor. */
const heightAt = (t: number, lands: number): number => {
  const part = Math.min(Math.max((lands - t) / FALL_SECONDS, 0), 1);
  return part * part;
};

/** Shows the face of the clock on the floor. In the last phase it stays there, without its hands. */
export function showFace(sheets: DeathwatchSheets, boss: Deathwatch): void {
  if (boss.barrel !== null) return;
  const t = boss.stateTicks * TICK_SECONDS;
  const falls = boss.state === "bursting" ? heightAt(t, 0.5) : 0;
  const lands = boss.state === "bursting" ? Math.exp(-Math.max(t - 0.5, 0) * 12) * 0.03 : 0;
  const size = CLOCK_REACH * (1 + 0.9 * falls - lands);
  sheets.floor.add({
    x: CLOCK.x,
    y: CLOCK.y,
    wide: size,
    high: size,
    turn: falls * 0.7,
    alpha: 1 - falls,
    dark: boss.clock === null ? 0.45 : 0,
  });
}

/** How hot each nail is (0 to 1): the hands go there next, or the next ring has no gap there. */
export function hotNails(boss: Deathwatch, clock: DeathwatchClock): number[] {
  const hot = Array.from({ length: 12 }, () => 0);
  const near = clockTremble(boss);
  if (boss.state === "ticking") {
    const heat = (hour: number) => {
      const index = ((Math.round(hour) % 12) + 12) % 12;
      hot[index] = Math.max(hot[index] ?? 0, 0.35 + 0.65 * near);
    };
    heat(clock.longFrom + clock.move.long);
    // Both hands run to the hour that it will strike.
    if (clock.next.length === 0) heat(clock.shortFrom + clock.move.short);
  }
  if (boss.state === "striking" && clock.strikes > 0) {
    const beat = ticksOf(CLOCK.strikeSeconds);
    const part = ((boss.stateTicks + beat / 2) % beat) / beat;
    return hot.map((_, hour) =>
      Math.abs(toGap(clock.gap, hour)) < 0.5 ? 0 : 0.3 + 0.7 * smooth(part),
    );
  }
  return hot;
}

/** Shows the nails and the hands. */
export function showClock(
  sheets: DeathwatchSheets,
  state: GameState,
  boss: Deathwatch,
  time: number,
): void {
  const { clock } = boss;
  if (clock === null) return;
  const t = boss.state === "bursting" ? boss.stateTicks * TICK_SECONDS : 99;
  const hot = hotNails(boss, clock);
  const every = (CLOCK.burstSeconds - 0.15 - NAILS_FROM) / 12;
  for (let hour = 1; hour <= 12; hour++) {
    const since = t - (NAILS_FROM + every * hour);
    if (since < 0) continue;
    const heat = hot[hour % 12] ?? 0;
    const at = hourVector(hour);
    const hop = heat > 0 ? Math.abs(Math.sin(time * 22 + hour)) * 5 * heat : 0;
    const size =
      ((hour % 3 === 0 ? 21 : 15.5) * (1 + 0.8 * Math.exp(-since * 14) + 0.3 * heat + hop * 0.02)) /
      FILLS;
    const x = CLOCK.x + at.x * CLOCK.nails;
    const y = CLOCK.y + at.y * CLOCK.nails;
    sheets.low.add({
      x,
      y: y + hop,
      wide: size,
      high: size,
      turn: hour * 0.4,
      frame: frameOf("nail"),
      glow: heat,
      danger: heat * 0.45,
      dark: darkAt(state, x, y) * (1 - heat),
    });
  }
  const near = boss.state === "ticking" ? clockTremble(boss) : 0;
  const fades = boss.state === "tearing" ? boss.stateTicks / ticksOf(BOSS.tear.pullSeconds) : 0;
  const calm = boss.state === "bursting" || boss.state === "raging" || boss.state === "tearing";
  for (const [frame, name] of HANDS.entries()) {
    const falls = t < 99 ? heightAt(t, HANDS_FALL[name]) : 0;
    if (falls >= 1) continue;
    const moves = clock.move[name] !== 0;
    const tremble = moves ? Math.sin(time * 100 + frame) * 0.016 * near * near : 0;
    const turn = angleOf(clock[name]) + tremble + falls * 2;
    const grow = 1 + falls * 0.9;
    const sprite = {
      x: CLOCK.x,
      y: CLOCK.y,
      wide: HAND_WIDE * grow * (1 - 0.25 * fades),
      high: (HAND_HIGH / 2) * grow,
      turn,
      frame,
    };
    if (!calm) sheets.hot.add({ ...sprite, alpha: moves ? 0.5 + 0.5 * near : 0.5 });
    sheets.hands.add({
      ...sprite,
      alpha: (1 - falls) * (1 - fades),
      flash: moves ? 0.05 * near * near : 0,
    });
  }
}

/** A piece of a ring is so wide, and so high. */
const CREST = { apart: 43, wide: 27, high: 33 };

/** Shows the rings of shock: a wave of dust and splinters with open gaps. */
export function showRings(
  sheets: DeathwatchSheets,
  rings: readonly StrikeRing[],
  alpha: number,
  time: number,
): void {
  for (const ring of rings) {
    const radius = ring.prevRadius + (ring.radius - ring.prevRadius) * alpha;
    const count = Math.max(Math.round((2 * Math.PI * radius) / CREST.apart), 8);
    const open = halfGapHours(radius);
    for (let index = 0; index < count; index++) {
      const hour = (index / count) * 12 + (ring.gap % 4);
      const free = Math.abs(toGap(ring.gap, hour)) - open;
      if (free < 0) continue;
      // The wave gets flat at its two ends, so that a gap looks open.
      const end = Math.min((free * Math.PI * radius) / 6 / 34 + 0.35, 1);
      const wobble = Math.sin(index * 2.4 + time * 9) * 4 + Math.sin(index * 0.9) * 3;
      const at = hourVector(hour);
      const far = radius + wobble;
      const x = CLOCK.x + at.x * far;
      const y = CLOCK.y + at.y * far;
      if (Math.abs(x) > 840 || Math.abs(y) > 490) continue;
      sheets.low.add({
        x,
        y,
        wide: (index % 2 === 0 ? 1 : -1) * (CREST.wide / FILLS),
        high: ((CREST.high + 5 * Math.sin(index * 1.7)) * end) / FILLS,
        turn: angleOf(hour) - Math.PI / 2,
        frame: frameOf("crest"),
        glow: 0.5,
      });
    }
  }
}
