import { COUNT_BAT as BAT, COUNT_MOTH as MOTH, THE_COUNT as BOSS } from "../content/count.ts";
import { countOf } from "./count-body.ts";
import { countMothsOf } from "./count-sound.ts";
import { joinFight, OUT_OF_FIELD, setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { BatLane, Count, CountBat, CountMoth, GameState } from "./state.ts";

/**
 * The guests of the fight with the Count (`count.ts`): the herald moths that flutter across the field, and the small bats of
 * his family that stream through a lane.
 */

/** None comes at the start: the cries wake the moths, and the Count calls the bats. */
export function addNoCountGuests(): void {
  // They come in the fight.
}

/** The next herald moth comes when it is time. */
export function bringCountMoths(state: GameState, boss: Count): void {
  boss.mothTicks -= 1;
  if (boss.mothTicks > 0) return;
  boss.mothTicks = ticksOf(MOTH.everySeconds);
  if (countMothsOf(state).length >= MOTH.most) return;
  // It comes from the side where Seven is not: the player sees it come.
  const side = state.player.x >= 0 ? 1 : -1;
  const x = -side * (FIELD.width / 2 + OUT_OF_FIELD * 0.7);
  const line = MOTH.lowest + (MOTH.highest - MOTH.lowest) * random(state);
  joinFight(state, [
    {
      kind: "countmoth",
      id: 0,
      ...{ x, y: line, prevX: x, prevY: line },
      hitPoints: MOTH.hitPoints,
      ...{ state: "fluttering", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
      ...{ side, line, own: random(state), eaten: false },
    },
  ]);
}

/** Moves a herald moth for one tick: it flutters across the field, up and down. */
export function moveCountMoth(moth: CountMoth): void {
  if (moth.state === "waiting") setState(moth, "fluttering");
  const time = moth.stateTicks * TICK_SECONDS + moth.own * 10;
  const wave = (2 * Math.PI) / MOTH.swaySeconds;
  // It does not fly straight: it hesitates, and goes on.
  moth.x += moth.side * MOTH.speed * (1 + 0.6 * Math.sin(time * wave * 0.7)) * TICK_SECONDS;
  moth.y = moth.line + MOTH.sway * (Math.sin(time * wave) + 0.35 * Math.sin(time * wave * 2.7));
}

/** The direction of the picture of a moth: the head of the figure is on the other side. It leans into its way. */
export function countCarried(moth: CountMoth): { aimX: number; aimY: number } {
  const angle = Math.PI / 2 - moth.side * 0.9;
  return { aimX: -Math.cos(angle), aimY: -Math.sin(angle) };
}

/** The moths that he ate, or that left the field, are gone. */
export function countMothsLeave(state: GameState): void {
  const most = FIELD.width / 2 + OUT_OF_FIELD;
  const isGone = (moth: CountMoth) => moth.eaten || moth.side * moth.x > most;
  if (!countMothsOf(state).some(isGone)) return;
  state.enemies = state.enemies.filter((enemy) => enemy.kind !== "countmoth" || !isGone(enemy));
}

/** A dead moth leaves its dust in the air. */
export function countMothDied(state: GameState, moth: CountMoth): void {
  countOf(state)?.dust.push({ x: moth.x, y: moth.y, ticks: ticksOf(BOSS.dust.dustSeconds) });
}

/** He flies through a moth: he eats it. Its dust is lost for the player. */
export function countSnacks(state: GameState, boss: Count, reach: number, events: SimEvent[]) {
  for (const moth of countMothsOf(state)) {
    if (moth.eaten || Math.hypot(moth.x - boss.x, moth.y - boss.y) > reach) continue;
    moth.eaten = true;
    events.push({ type: "count-snack", x: moth.x, y: moth.y });
  }
}

/** The small bats in the field. */
export function countBatsOf(state: GameState): CountBat[] {
  return state.enemies.filter((enemy): enemy is CountBat => enemy.kind === "countbat");
}

/** The place and the direction of a small bat on its way. */
function placeBat(bat: CountBat): void {
  const half = (bat.axis === "across" ? FIELD.width : FIELD.height) / 2;
  const wave = (2 * Math.PI) / BAT.waveLength;
  const aside = bat.lane + bat.aside + BAT.wave * Math.sin(bat.along * wave);
  const slope = BAT.wave * wave * Math.cos(bat.along * wave);
  const long = Math.hypot(1, slope);
  if (bat.axis === "across") {
    bat.x = bat.side * (half - bat.along);
    bat.y = aside;
    bat.aimX = -bat.side / long;
    bat.aimY = slope / long;
  } else {
    bat.x = aside;
    bat.y = half - bat.along;
    bat.aimX = slope / long;
    bat.aimY = -1 / long;
  }
}

/** The bats of a lane: they start out of the field, in rows behind each other. */
function sendBats(state: GameState, lane: BatLane): void {
  const bats = Array.from({ length: BAT.count }, (_, index): CountBat => {
    const row = index % BAT.rows;
    const bat: CountBat = {
      kind: "countbat",
      id: 0,
      ...{ x: 0, y: 0, prevX: 0, prevY: 0 },
      hitPoints: BAT.hitPoints,
      ...{ state: "streaming", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
      ...{ axis: lane.axis, lane: lane.at, side: lane.side },
      aside: ((row - (BAT.rows - 1) / 2) * BOSS.colony.half * 1.15) / BAT.rows,
      // The middle row flies a little ahead.
      along: -40 - Math.floor(index / BAT.rows) * BAT.apart - (row === 1 ? 0 : BAT.apart / 2),
      ...{ aimX: 0, aimY: -1 },
    };
    placeBat(bat);
    bat.prevX = bat.x;
    bat.prevY = bat.y;
    return bat;
  });
  joinFight(state, bats);
}

/** The lanes of the colony: first the mark, then the bats. */
export function moveCountLanes(state: GameState, boss: Count, events: SimEvent[]): void {
  const { warnSeconds, nextSeconds } = BOSS.colony;
  for (const lane of boss.lanes) {
    lane.ticks += 1;
    if (lane.sent || lane.ticks < ticksOf(warnSeconds)) continue;
    lane.sent = true;
    sendBats(state, lane);
    events.push({ type: "count-colony", x: lane.axis === "down" ? lane.at : 0, y: boss.y });
  }
  boss.lanes = boss.lanes.filter((lane) => lane.ticks < ticksOf(warnSeconds + nextSeconds));
}

/** Moves a small bat for one tick. */
export function moveCountBat(bat: CountBat): void {
  if (bat.state === "waiting") setState(bat, "streaming");
  bat.along += BAT.speed * TICK_SECONDS;
  placeBat(bat);
}

/** The bats that flew through the whole field are gone. */
export function countBatsLeave(state: GameState): void {
  const isOut = (bat: CountBat) =>
    bat.along > (bat.axis === "across" ? FIELD.width : FIELD.height) + OUT_OF_FIELD;
  if (!countBatsOf(state).some(isOut)) return;
  state.enemies = state.enemies.filter((enemy) => enemy.kind !== "countbat" || !isOut(enemy));
}
