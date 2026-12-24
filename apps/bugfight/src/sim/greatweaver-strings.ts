import { GREAT_WEAVER as BOSS } from "../content/greatweaver.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import {
  greatWeaverOf,
  knotOf,
  nearestSpoke,
  offThread,
  onWeb,
  panelAt,
  reachOf,
  spokeAngle,
  spokeOf,
  webPlace,
} from "./greatweaver-web.ts";
import {
  PLAYER_HIT_RADIUS,
  type Drop,
  type GameState,
  type GreatWeaver,
  type WeaverRing,
  type WeaverString,
} from "./state.ts";

// The harp of the Great Weaver (`greatweaver.ts`): the threads that strike, the pulses that run around a ring, the knots that
// answer her landing, and the pearls of glue that they throw. A cut thread is silent behind its hole, a pulse ends at a hole, and
// a panel with a hole does not answer.

const { harp: HARP, ring: RING, answer: ANSWER } = BOSS;

/** A pearl of glue flies from a place. */
function throwPearl(state: GameState, at: Point, angle: number, speed: number): void {
  const pearl: Drop = {
    ...{ x: at.x, y: at.y, prevX: at.x, prevY: at.y },
    ...{ speedX: Math.cos(angle) * speed, speedY: Math.sin(angle) * speed },
    radius: BOSS.pearlRadius,
    look: "weaverpearl",
  };
  state.drops.push(pearl);
}

const isInField = ({ x, y }: Point) =>
  Math.abs(x) < FIELD.width / 2 && Math.abs(y) < FIELD.height / 2;

// The threads.

/** She plucks the threads of a stroke: the first one is the thread that is nearest to Seven. */
export function pluckStrings(
  state: GameState,
  boss: GreatWeaver,
  stroke: readonly number[],
  events: SimEvent[],
): void {
  const { waveSeconds, spray } = BOSS.phases[boss.phase];
  const first = nearestSpoke(boss, state.player);
  for (const off of stroke) {
    const spoke = spokeOf(first + off);
    if (boss.strings.some((string) => string.spoke === spoke && string.ticks < string.waveTicks))
      continue;
    boss.strings.push({ spoke, ticks: 0, waveTicks: ticksOf(waveSeconds), spray });
  }
  events.push({ type: "greatweaver-pluck", x: boss.x, y: boss.y });
}

/** The seconds until a thread strikes. 0 or less: it strikes now. */
export function strikesIn({ ticks, waveTicks }: WeaverString): number {
  return (waveTicks - ticks) * TICK_SECONDS;
}

/** A thread strikes: it throws off its pearls to both sides, on the way of the wave. */
function strike(state: GameState, boss: GreatWeaver, string: WeaverString): void {
  const angle = spokeAngle(string.spoke);
  const reach = Math.min(reachOf(boss, string.spoke), 0.92);
  const from = webPlace(boss.hub, angle, 0);
  const to = webPlace(boss.hub, angle, 1);
  const way = Math.atan2(to.y - from.y, to.x - from.x);
  for (let pearl = 0; pearl < string.spray; pearl++) {
    const at = webPlace(boss.hub, angle, reach * (0.36 + (0.64 * (pearl + 0.5)) / string.spray));
    if (!isInField(at)) continue;
    for (const side of [-1, 1]) throwPearl(state, at, way + side * 1.35, HARP.spraySpeed);
  }
}

/** The threads for one tick. */
function moveStrings(state: GameState, boss: GreatWeaver, events: SimEvent[]): void {
  let struck: WeaverString | null = null;
  for (const string of boss.strings) {
    string.ticks += 1;
    if (string.ticks !== string.waveTicks) continue;
    strike(state, boss, string);
    struck = string;
  }
  // Threads that strike at the same time make one sound.
  if (struck !== null) {
    const { x, y } = webPlace(boss.hub, spokeAngle(struck.spoke), 0.6);
    events.push({ type: "greatweaver-string", x, y });
  }
  boss.strings = boss.strings.filter((string) => strikesIn(string) > -HARP.strikeSeconds);
}

// The rings.

/** The ring of the web that is nearest to a part of the way to the edge: the pulses run on a thread. */
function nearestRing(part: number): number {
  return BOSS.web.rings.reduce((best, ring) =>
    Math.abs(ring - part) < Math.abs(best - part) ? ring : best,
  );
}

/** She plucks the ring at the place of Seven. */
export function pluckRing(state: GameState, boss: GreatWeaver, events: SimEvent[]): void {
  const { angle, part } = onWeb(boss.hub, state.player);
  boss.rings.push({
    part: nearestRing(clamp(part, RING.least, RING.most)),
    angle,
    ticks: 0,
    star: BOSS.phases[boss.phase].star,
  });
  events.push({ type: "greatweaver-ring", x: boss.x, y: boss.y });
}

/** The seconds until the two pulses of a ring meet. */
export function meetsIn({ ticks }: WeaverRing): number {
  return RING.seconds - ticks * TICK_SECONDS;
}

/** The places of the pulses of a ring that still run, `later` seconds from now. A hole in the web stops a pulse. */
export function pulsesOf(boss: GreatWeaver, ring: WeaverRing, later = 0): Point[] {
  const left = clamp(1 - (ring.ticks * TICK_SECONDS + later) / RING.seconds, 0, 1);
  return [-1, 1].flatMap((side) => {
    const off = side * Math.PI * left;
    return isRingWhole(boss, ring, side, left)
      ? [webPlace(boss.hub, ring.angle + off, ring.part)]
      : [];
  });
}

/** True if a pulse came to this place of its way over no hole. */
function isRingWhole(boss: GreatWeaver, ring: WeaverRing, side: number, left: number): boolean {
  const steps = 24;
  for (let step = 0; step <= steps; step++) {
    const now = 1 - step / steps;
    if (now < left - 0.001) return true;
    const panel = panelAt(
      boss.hub,
      webPlace(boss.hub, ring.angle + side * Math.PI * now, ring.part),
    );
    const found = boss.panels[panel];
    if (found !== undefined && found.state !== "whole") return false;
  }
  return true;
}

/** The rings for one tick. Where the pulses meet, a star of pearls bursts. */
function moveRings(state: GameState, boss: GreatWeaver, events: SimEvent[]): void {
  for (const ring of boss.rings) {
    ring.ticks += 1;
    if (ring.ticks !== ticksOf(RING.seconds)) continue;
    if (pulsesOf(boss, ring).length === 0) continue;
    const at = webPlace(boss.hub, ring.angle, ring.part);
    for (let pearl = 0; pearl < ring.star; pearl++)
      throwPearl(state, at, ((pearl + 0.5) / ring.star) * 2 * Math.PI, RING.starSpeed);
    events.push({ type: "greatweaver-star", x: at.x, y: at.y });
  }
  boss.rings = boss.rings.filter(({ ticks }) => ticks < ticksOf(RING.seconds));
}

// The answer of the web.

/** She landed: a wave runs out from her, and each whole panel answers it. */
export function answerLanding(boss: GreatWeaver): void {
  const here = panelAt(boss.hub, boss);
  boss.answers = boss.panels.flatMap(({ state }, panel) => {
    if (state !== "whole" || panel === here) return [];
    const knot = knotOf(boss.hub, panel);
    if (!isInField(knot)) return [];
    return [
      {
        panel,
        ticks: -ticksOf(distanceOf(knot, boss) / ANSWER.waveSpeed),
        angle: Math.atan2(knot.y - boss.y, knot.x - boss.x),
      },
    ];
  });
}

/** The knots that answer, for one tick. */
function moveAnswers(state: GameState, boss: GreatWeaver, events: SimEvent[]): void {
  const throwing = ticksOf(ANSWER.warnSeconds);
  let loud = false;
  for (const answer of boss.answers) {
    answer.ticks += 1;
    if (answer.ticks !== throwing || boss.panels[answer.panel]?.state !== "whole") continue;
    const knot = knotOf(boss.hub, answer.panel);
    for (let pearl = 0; pearl < ANSWER.pearls; pearl++)
      throwPearl(
        state,
        knot,
        answer.angle + (pearl - (ANSWER.pearls - 1) / 2) * ANSWER.spread,
        ANSWER.speed,
      );
    if (!loud) events.push({ type: "greatweaver-answer", x: knot.x, y: knot.y });
    loud = true;
  }
  boss.answers = boss.answers.filter(({ ticks }) => ticks < throwing);
}

/** All that runs over her web, for one tick. It goes on while she does another thing. */
export function moveHarp(state: GameState, boss: GreatWeaver, events: SimEvent[]): void {
  moveStrings(state, boss, events);
  moveRings(state, boss, events);
  moveAnswers(state, boss, events);
}

/** Her web gets still: a new phase starts. */
export function hushHarp(boss: GreatWeaver): void {
  boss.strings = [];
  boss.rings = [];
  boss.answers = [];
}

/** True if a thread strikes Seven now, or a pulse of a ring touches him. */
export function greatWeaverStrikes(state: GameState): boolean {
  const boss = greatWeaverOf(state);
  if (boss === undefined) return false;
  const { player } = state;
  return (
    boss.strings.some(
      (string) =>
        strikesIn(string) <= 0 &&
        offThread(boss, string.spoke, player) < HARP.half + PLAYER_HIT_RADIUS,
    ) ||
    boss.rings.some((ring) =>
      pulsesOf(boss, ring).some(
        (pulse) => distanceOf(pulse, player) < RING.radius + PLAYER_HIT_RADIUS,
      ),
    )
  );
}

/** How far the wave of a string came, from 0 (the hub) to 1 (the edge). */
export function waveOf({ ticks, waveTicks }: WeaverString): number {
  return clamp(ticks / waveTicks, 0, 1);
}
