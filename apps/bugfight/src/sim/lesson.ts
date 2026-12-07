import { showsRainHint } from "./rain.ts";
import type { LessonStep } from "../content/campaign.ts";
import { SPECIAL } from "../content/weapons.ts";
import type { Wave } from "../content/waves.ts";
import { refillCharges } from "./specials.ts";
import { createEnemies } from "./enemies.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { firstAttacks } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { PLAYER_HIT_RADIUS, type GameState, type LessonState } from "./state.ts";

// A lesson of the tutorial (see "The lesson" in CAMPAIGN.md): steps one after the other. Each step shows a hint and
// waits until Seven does what it asks. After the last step, the waves of the level come, as in a level with waves.

/** A flower is this big: Seven reaches it when his hit area touches it. */
export const FLOWER_RADIUS = 34;

/**
 * The scene of the step "visit" (the user's ideas, 2026-12-04; the player controls nothing). Seen from above, we fly
 * to a tall tree (`approach`: the ground still goes `distance` field units, in `seconds`; the view moves all layers
 * with it). Seven hovers in the middle. At `surpriseSeconds` he sees the mechanic at the entrance of her shop at the
 * foot of the tree, and is surprised. From `turn.from` he turns to her in `turn.seconds`. At `flight.from` he flies
 * to her in `flight.seconds`: straight to his place in front of the entrance (`spot`, from the entrance), on a light
 * S line (`flight.swing` field units to each side), always with his head in the direction of his flight. There he
 * lands and sits.
 */
export const VISIT = {
  approach: { distance: 420, seconds: 4.5 },
  surpriseSeconds: 2.4,
  turn: { from: 3.1, seconds: 0.6 },
  flight: { from: 3.8, seconds: 1.8, swing: 60 },
  spot: { x: -122, y: -82 },
};

/** The place of Seven at the start of the scene: the start of each game. */
const SCENE_START = { x: 0, y: -FIELD.height / 2 + 150 };

/** After he landed, Seven turns to the mechanic: in this time, about two thirds of the way. */
const FACE_SECONDS = 0.18;

/** Seven is at his place in front of the entrance when he is this near to it. */
const AT_SPOT = 3;

/** After the last step, the first wave comes after this time. */
const LESSON_BREAK_SECONDS = 1.5;

/** A step lasts at least this time: the player sees its hint, also when Seven did its task before it began. */
const SHORTEST_STEP_SECONDS = 1.2;

/**
 * The hint that the player sees now: the kind of the step, "refill" while the empty magazine fills again, "gas" while
 * Seven does not carry the gas in the step "spray", and "shoot" for the rest of the group after a special shot. The
 * step "visit" has no hint: the player does nothing in it.
 */
export type LessonHint = Exclude<LessonStep["kind"], "visit"> | "refill" | "gas" | "rain";

/** Starts a lesson with its first step. The game calls it for a new game of a lesson. */
export function startLesson(state: GameState, steps: LessonStep[]): void {
  state.lesson = { steps, step: 0, stepTicks: 0, flowers: [], drum: "full", shop: null };
  startStep(state, state.lesson);
}

/** True while a lesson runs: its steps are not done yet. */
export function isLessonRunning(state: GameState): boolean {
  return state.lesson !== null && !isLessonOver(state.lesson);
}

/** True after the last step of the lesson: then its waves come. */
export function isLessonOver(lesson: LessonState): boolean {
  return lesson.step >= lesson.steps.length;
}

/**
 * The hint of the step now, or null without a lesson or after its last step. A shower of rain shows its hint in its
 * first seconds.
 */
export function lessonHint(state: GameState): LessonHint | null {
  const { lesson } = state;
  if (showsRainHint(state)) return "rain";
  if (lesson === null) return null;
  const step = lesson.steps[lesson.step];
  if (step === undefined) return null;
  switch (step.kind) {
    case "empty":
      return lesson.drum === "emptied" ? "refill" : "empty";
    case "spray":
      return state.player.weapon === "spray" ? "spray" : "gas";
    case "rocket":
      return firedSpecial(state) ? "shoot" : "rocket";
    case "visit":
      return null;
    case "fly":
    case "shoot":
    case "collect":
      return step.kind;
  }
}

/** True after Seven fired a special shot in the step: the step filled his charges at its start. */
function firedSpecial(state: GameState): boolean {
  return state.player.charges < SPECIAL.charges;
}

/** The part of the steps that are done, from 0 to 1. */
export function lessonPart(lesson: LessonState): number {
  return Math.min(lesson.step / lesson.steps.length, 1);
}

/** The enemies of a step come. */
function bringWave(state: GameState, wave: Wave): void {
  state.wave = wave;
  state.enemies = createEnemies(wave, state.nextId);
  state.nextId += state.enemies.length;
  state.attacks = firstAttacks();
}

/** A step starts: its flowers grow, its enemies come. */
function startStep(state: GameState, lesson: LessonState): void {
  const step = lesson.steps[lesson.step];
  lesson.stepTicks = 0;
  lesson.flowers = [];
  lesson.drum = state.player.gauges[state.player.primary].locked ? "filling" : "full";
  if (step === undefined) return;
  switch (step.kind) {
    case "fly":
      lesson.flowers = step.flowers.map((flower, index) => ({ id: index + 1, ...flower }));
      return;
    case "visit":
      lesson.shop = { x: step.x, y: step.y };
      return;
    case "shoot":
    case "spray":
      bringWave(state, step.wave);
      return;
    case "rocket":
      refillCharges(state);
      bringWave(state, step.wave);
      return;
    case "collect":
    case "empty":
      return;
  }
}

/** The next step. After the last one, the pause before the first wave of the level starts. */
function nextStep(state: GameState, lesson: LessonState, events: SimEvent[]): void {
  lesson.step += 1;
  events.push({ type: "lesson-step" });
  if (isLessonOver(lesson)) {
    lesson.flowers = [];
    // At the shop of a workshop, the workshop opens soon: no pause for waves.
    if (lesson.shop === null) state.round.breakTicks = ticksOf(LESSON_BREAK_SECONDS);
    return;
  }
  startStep(state, lesson);
}

/** The place of Seven on the limb next to the knothole of the mechanic. */
export function spotOf(shop: { x: number; y: number }): { x: number; y: number } {
  return { x: shop.x + VISIT.spot.x, y: shop.y + VISIT.spot.y };
}

/** A part from 0 to 1 that starts and ends softly. */
function smoother(part: number): number {
  const t = Math.min(Math.max(part, 0), 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** The heading of a direction: 0 is up, more is to the left (radians). */
function headingOf(x: number, y: number): number {
  return Math.atan2(y, x) - Math.PI / 2;
}

/**
 * The path of the flight of Seven to the mechanic at a part `u` (0 to 1) of the way: straight from his start to his
 * place, with a light S to the sides that starts and ends in her direction. Returns the place and the direction of
 * the path there.
 */
function flightPath(
  spot: { x: number; y: number },
  u: number,
): { x: number; y: number; heading: number } {
  const dx = spot.x - SCENE_START.x;
  const dy = spot.y - SCENE_START.y;
  const length = Math.hypot(dx, dy);
  const side = { x: -dy / length, y: dx / length };
  // The S: one bow to each side. It starts and ends in the direction of the mechanic: he looks at her.
  const amount = VISIT.flight.swing;
  const swing = amount * Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u);
  const turn =
    amount *
    (2 * Math.PI * Math.cos(2 * Math.PI * u) * Math.sin(Math.PI * u) +
      Math.PI * Math.sin(2 * Math.PI * u) * Math.cos(Math.PI * u));
  return {
    x: SCENE_START.x + dx * u + side.x * swing,
    y: SCENE_START.y + dy * u + side.y * swing,
    heading: headingOf(dx + side.x * turn, dy + side.y * turn),
  };
}

/**
 * The input of the scene of a workshop, or null in all other levels: the scene moves Seven, not the player. He hovers,
 * turns to the mechanic, flies to her on a light S line and stays at his place. He does not fire. The scene also turns
 * him (`heading` of the player).
 */
export function sceneInput(state: GameState): Input | null {
  const { lesson, player } = state;
  // The whole level of a workshop is a scene: after the visit, Seven waits at the entrance, turned to her.
  if (lesson?.shop === undefined || lesson.shop === null) return null;
  const step = lesson.steps[lesson.step];
  if (step?.kind !== "visit") {
    const { shop } = lesson;
    const to = headingOf(shop.x - player.x, shop.y - player.y) - player.heading;
    player.heading +=
      Math.atan2(Math.sin(to), Math.cos(to)) * Math.min(TICK_SECONDS / FACE_SECONDS, 1);
    return NO_INPUT;
  }
  const seconds = lesson.stepTicks * TICK_SECONDS;
  const spot = spotOf(step);
  const first = flightPath(spot, 0).heading;
  if (seconds < VISIT.flight.from) {
    // He turns to her before he flies.
    player.heading = first * smoother((seconds - VISIT.turn.from) / VISIT.turn.seconds);
    return NO_INPUT;
  }
  const path = flightPath(spot, smoother((seconds - VISIT.flight.from) / VISIT.flight.seconds));
  player.heading = path.heading;
  return { ...NO_INPUT, moveX: path.x - player.x, moveY: path.y - player.y };
}

/** True if the step is done now. */
function isStepDone(state: GameState, lesson: LessonState, step: LessonStep): boolean {
  switch (step.kind) {
    case "fly":
      return lesson.flowers.length === 0;
    case "visit": {
      const spot = spotOf(step);
      return Math.hypot(spot.x - state.player.x, spot.y - state.player.y) < AT_SPOT;
    }
    case "shoot":
    case "spray":
      return state.enemies.length === 0;
    case "rocket":
      return state.enemies.length === 0 && firedSpecial(state);
    case "collect":
      return !state.loot.some((piece) => piece.kind === "pollen");
    case "empty": {
      // The magazine of the primary weapon: full first (Seven may have emptied it before), then empty, then full again.
      const { locked } = state.player.gauges[state.player.primary];
      if (lesson.drum === "filling" && !locked) lesson.drum = "full";
      else if (lesson.drum === "full" && locked) lesson.drum = "emptied";
      return lesson.drum === "emptied" && !locked;
    }
  }
}

/** The lesson in one tick: Seven reaches the flowers, and a done step gives the next one. */
export function moveLesson(state: GameState, events: SimEvent[]): void {
  const { lesson, player } = state;
  if (lesson === null || state.over !== null) return;
  const step = lesson.steps[lesson.step];
  if (step === undefined) return;
  lesson.flowers = lesson.flowers.filter((flower) => {
    const reached =
      Math.hypot(flower.x - player.x, flower.y - player.y) < FLOWER_RADIUS + PLAYER_HIT_RADIUS;
    if (reached) events.push({ type: "flower-reached", x: flower.x, y: flower.y });
    return !reached;
  });
  lesson.stepTicks += 1;
  // The scene of the workshop: Seven sees the mechanic.
  if (step.kind === "visit" && lesson.stepTicks === ticksOf(VISIT.surpriseSeconds)) {
    events.push({ type: "seven-surprised" });
  }
  // A group that is dead without a special shot comes again: the step "rocket" teaches the special weapon.
  if (step.kind === "rocket" && state.enemies.length === 0 && !firedSpecial(state)) {
    bringWave(state, step.wave);
  }
  if (isStepDone(state, lesson, step) && lesson.stepTicks >= ticksOf(SHORTEST_STEP_SECONDS)) {
    // Seven lands on the platform of the mechanic and sits there.
    if (step.kind === "visit") {
      player.perched = true;
      events.push({ type: "seven-landed" });
    }
    nextStep(state, lesson, events);
  }
}
