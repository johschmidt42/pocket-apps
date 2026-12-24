import { COUNT_MOTH, THE_COUNT as BOSS, type CountGroup } from "../content/count.ts";
import { flinch, followHit, newBossParts, nextPhase, roar } from "./boss.ts";
import {
  countAttackTick,
  startCountCape,
  startCountColony,
  startCountEcho,
  startCountHunt,
  startCountRoof,
  startCountSwoop,
} from "./count-attacks.ts";
import {
  countAfter,
  countNose,
  countPart,
  countPhase,
  countTurn,
  countWay,
  isCountAway,
  isCountFast,
  isCountUntouchable,
  isCountWeak,
} from "./count-body.ts";
import { bringCountMoths, moveCountLanes } from "./count-guests.ts";
import { moveCountSound } from "./count-sound.ts";
import { clamp, smooth } from "./curves.ts";
import { pushFan } from "./dragonfly-body.ts";
import { setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { floorEntrance, moveOnWay } from "./floor-entrance.ts";
import { dropHelp, dropShower } from "./loot.ts";
import type { Count, Enemy, GameState } from "./state.ts";

/**
 * The Count, the second mini boss of chapter 8: his entrance under the bridge of stone, his flight on his line, his three
 * phases, the dust that leads him into a pillar, and his death. See `THE_COUNT` in `content/count.ts`. His attacks are in
 * `count-attacks.ts`, his sound in `count-sound.ts`, the moths and the small bats in `count-guests.ts`, his body in
 * `count-body.ts`.
 */

/** Adds the Count of a boss fight to the list. He waits under the bridge of stone, out of the field. */
export function addCount(_group: CountGroup, enemies: Enemy[]): void {
  const y = BOSS.entrance.floorY + FIELD.height;
  enemies.push({
    kind: "count",
    id: enemies.length + 1,
    ...{ x: 0, y, prevX: 0, prevY: y },
    hitPoints: BOSS.hitPoints,
    ...{ state: "waiting", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ aimX: 0, aimY: -1, attackTicks: 0, attacks: 0, fired: 0 },
    ...{ side: 1, markX: 0, markY: 0, fooled: false, wingHit: false },
    ...{ rings: [], dust: [], lanes: [] },
    ...{ pillars: BOSS.pillars.map(() => 0), pillar: 0 },
    mothTicks: ticksOf(COUNT_MOTH.firstSeconds),
    ...{ fromX: 0, fromY: 0, toX: 0, toY: 0, up: 0 },
    ...newBossParts(BOSS.hitPoints),
  });
}

/** His entrance in one tick: he hangs under the bridge, comes with the ground, wakes up and opens his cape. Then he cries. */
function enterCave(state: GameState, boss: Count, group: CountGroup, events: SimEvent[]): void {
  if (boss.state === "waiting") setState(boss, "entering");
  const step = boss.state === "noticing" || boss.state === "rising" ? boss.state : "entering";
  const next = floorEntrance(state, boss, step, BOSS.entrance, BOSS.entrySeconds, group.top);
  if (next === step) return;
  if (next === "roar") {
    roar(boss, events);
    return;
  }
  setState(boss, next);
  const type = next === "noticing" ? "count-wake" : "count-unfurl";
  events.push({ type, x: boss.x, y: boss.y });
}

/** He waits for his next attack on his line. */
function rest(boss: Count): void {
  setState(boss, "hovering");
  boss.up = 1;
  boss.attackTicks = ticksOf(countPhase(boss).pauseSeconds);
}

/** His next attack: the next one in the list of his phase. Thus no attack comes two times in a row. */
function attack(state: GameState, boss: Count, events: SimEvent[]): void {
  const { attacks } = countPhase(boss);
  const next = attacks[boss.attacks % attacks.length];
  boss.attacks += 1;
  boss.fired = 0;
  switch (next) {
    case "echo":
      startCountEcho(boss);
      return;
    case "cape":
      startCountCape(state, boss, events);
      return;
    case "swoop":
      startCountSwoop(state, boss, events);
      return;
    case "hunt":
      startCountHunt(state, boss, events);
      return;
    case "colony":
      startCountColony(boss, events);
      return;
    case "roof":
      startCountRoof(boss, events);
      return;
    case undefined:
  }
}

/** His flight on his line: he follows Seven in soft curves. */
function hover(state: GameState, boss: Count, group: CountGroup): void {
  const { speed, follow, side, bob, beatsPerSecond } = BOSS.hover;
  const time = state.tick * TICK_SECONDS;
  const goal = clamp(state.player.x * follow + 70 * Math.sin(time * 1.1), -side, side);
  const step = speed * TICK_SECONDS;
  boss.x += clamp((goal - boss.x) * 0.06, -step, step);
  const line = group.top + bob * Math.sin(time * beatsPerSecond * 2 * Math.PI);
  boss.y += clamp(line - boss.y, -step, step);
  countTurn(boss, (goal - boss.x) * 0.003, -1, 2);
}

/** At the half of his pause, he throws a fan of drops at Seven. */
function spit(state: GameState, boss: Count, events: SimEvent[]): void {
  const { fan, pauseSeconds } = countPhase(boss);
  if (boss.stateTicks !== ticksOf(pauseSeconds / 2)) return;
  const { apart, speed, radius } = BOSS.spit;
  const from = countNose(boss);
  const angle = Math.atan2(state.player.y - from.y, state.player.x - from.x);
  pushFan(state, from, angle, fan, apart, speed, radius);
  events.push({ type: "count-spit", ...from });
}

/** He flies back to his line. */
function startReturn(boss: Count, group: CountGroup): void {
  setState(boss, "returning");
  countWay(boss, clamp(boss.x, -BOSS.hover.side, BOSS.hover.side), group.top);
}

/** The pillar that is nearest to him. */
function nearestPillar(boss: Count): number {
  const farTo = (number: number) => {
    const { x, y } = BOSS.pillars[number] ?? { x: 0, y: 0 };
    return Math.hypot(x - boss.x, y - boss.y);
  };
  return BOSS.pillars.reduce((best, _, number) => (farTo(number) < farTo(best) ? number : best), 0);
}

/**
 * He flew into the dust of a moth: he gets it into his nose, and reels to the nearest pillar. That dust is gone. Returns
 * true if he did.
 */
function sneeze(boss: Count, events: SimEvent[]): boolean {
  if (!isCountFast(boss)) return false;
  const reach = BOSS.dust.dustRadius + BOSS.radius;
  const dust = boss.dust.find(({ x, y }) => Math.hypot(x - boss.x, y - boss.y) < reach);
  if (dust === undefined) return false;
  boss.dust = boss.dust.filter((each) => each !== dust);
  boss.pillar = nearestPillar(boss);
  const at = BOSS.pillars[boss.pillar] ?? { x: 0, y: 0 };
  // He stops before the pillar, on the side of the middle of the field.
  const away = Math.hypot(at.x, at.y - 40);
  setState(boss, "reeling");
  countWay(boss, at.x - (at.x / away) * BOSS.crashFar, at.y - ((at.y - 40) / away) * BOSS.crashFar);
  events.push({ type: "count-sneeze", x: boss.x, y: boss.y });
  return true;
}

/** He reels to the pillar, turning around himself, and crashes into it. */
function reel(boss: Count, events: SimEvent[]): void {
  const { reelSeconds } = BOSS.dust;
  boss.up = 1 + (boss.up - 1) * (1 - countPart(boss, reelSeconds));
  const part = moveOnWay(boss, reelSeconds);
  countTurn(boss, -boss.aimY, boss.aimX, 11 * (1 - 0.5 * part));
  if (part < 1) return;
  const at = BOSS.pillars[boss.pillar] ?? boss;
  boss.pillars[boss.pillar] = (boss.pillars[boss.pillar] ?? 0) + 1;
  setState(boss, "stunned");
  events.push({ type: "count-crash", x: (at.x + boss.x) / 2, y: (at.y + boss.y) / 2 });
}

/** The attacks at whose end he is far from his line: he flies back. */
const ENDS_FAR: ReadonlySet<Count["state"]> = new Set([
  "landing",
  "puzzled",
  "bared",
  "swooping",
  "panting",
  "hanging",
  "kneeling",
]);

/** Moves the Count for one tick. */
export function moveCount(
  state: GameState,
  boss: Count,
  group: CountGroup,
  events: SimEvent[],
): void {
  followHit(boss);
  moveCountSound(state, boss, events);
  moveCountLanes(state, boss, events);
  if (sneeze(boss, events)) return;
  switch (boss.state) {
    case "waiting":
    case "entering":
    case "noticing":
    case "rising":
      enterCave(state, boss, group, events);
      return;
    case "roaring":
      if (countAfter(boss, BOSS.roarSeconds)) rest(boss);
      return;
    case "raging":
      moveOnWay(boss, BOSS.rageSeconds * 0.6);
      boss.up = 1 + (boss.up - 1) * (1 - smooth(countPart(boss, 0.5)));
      countTurn(boss, 0, -1, 5);
      if (countAfter(boss, BOSS.rageSeconds)) rest(boss);
      return;
    case "reeling":
      reel(boss, events);
      return;
    case "stunned":
      countTurn(boss, 0, -1, 1.2);
      if (countAfter(boss, BOSS.dust.stunnedSeconds)) startReturn(boss, group);
      return;
    case "returning": {
      const { returnSeconds } = BOSS.strike;
      boss.up = 1 + (boss.up - 1) * (1 - countPart(boss, returnSeconds));
      moveOnWay(boss, returnSeconds);
      countTurn(boss, 0, -1, 6);
      bringCountMoths(state, boss);
      if (countAfter(boss, returnSeconds)) rest(boss);
      return;
    }
    case "hovering":
      hover(state, boss, group);
      spit(state, boss, events);
      bringCountMoths(state, boss);
      boss.attackTicks -= 1;
      if (boss.attackTicks <= 0) attack(state, boss, events);
      return;
    case "inhaling":
    case "crying":
    case "pointing":
    case "striking":
    case "landing":
    case "puzzled":
    case "wrapping":
    case "closed":
    case "sweeping":
    case "bared":
    case "leaving":
    case "shadowing":
    case "swooping":
    case "tracking":
    case "lunging":
    case "panting":
    case "calling":
    case "climbing":
    case "hanging":
    case "loosening":
    case "falling":
    case "kneeling": {
      bringCountMoths(state, boss);
      const far = ENDS_FAR.has(boss.state);
      if (!countAttackTick(state, boss, boss.state, events)) return;
      if (far) startReturn(boss, group);
      else rest(boss);
    }
  }
}

/**
 * After a hit: he flinches, more in a weak moment. A new phase starts with a cry of rage: he flies back to his line. At the
 * start of the last phase, a drop falls for Seven.
 */
export function hurtCount(state: GameState, boss: Count, before: number, events: SimEvent[]): void {
  flinch(boss, before, isCountWeak(boss));
  if (!nextPhase(boss, events)) return;
  boss.attacks = 0;
  boss.fired = 0;
  boss.lanes = [];
  boss.rings = [];
  countWay(boss, clamp(boss.x, -BOSS.hover.side, BOSS.hover.side), state.wave.theCount?.top ?? 190);
  if (boss.phase === 3) dropHelp(state, boss.x, boss.y);
}

/** His death: a shower of pollen. */
export function countDied(state: GameState, boss: Count): void {
  dropShower(state, boss.x, boss.y, BOSS.lootClumps);
}

/** True while the bot does not take him as its target. */
export function botIgnoresCount(boss: Count): boolean {
  return isCountUntouchable(boss) || isCountAway(boss) || isCountFast(boss);
}

/** The distance that the bot keeps from his middle. In his attacks, `bot-count.ts` knows better. */
export function countKeep(boss: Count): number | null {
  if (isCountUntouchable(boss) || isCountAway(boss) || isCountFast(boss)) return null;
  return BOSS.hover.keep;
}
