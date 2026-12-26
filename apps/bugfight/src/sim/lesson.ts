import { hazardOf } from "./hazards.ts";
import { showsRoofHint } from "./cavein.ts";
import { TRICK_SECONDS, type LessonStep, type ShopStand, type Trick } from "../content/campaign.ts";
import type { ChanceDrop } from "../content/drops.ts";
import type { Wave } from "../content/waves.ts";
import { isWrapped } from "./cocoons.ts";
import { refillCharges, takeSpecial } from "./specials.ts";
import { heartWaits, pushDrop } from "./drops.ts";
import { createEnemies } from "./enemies.ts";
import { smoother } from "./curves.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { firstAttacks } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { RAIN } from "../content/enemies.ts";
import { ARRIVAL, PLAYER } from "../content/tuning.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { PLAYER_HIT_RADIUS, type GameState, type LessonState } from "./state.ts";

// A lesson of the tutorial (see "The lesson" in CAMPAIGN.md): steps one after the other. Each step shows a hint and
// waits until Seven does what it asks. After the last step, the waves of the level come, as in a level with waves.

/**
 * The bubble of the step "catch" starts here, over the top edge of the field, left of the middle: the hint at the top
 * of the field must not hide it.
 */
const CATCH_START = { x: -480, y: FIELD.height / 2 + 30 };

/**
 * The raindrop of the step "catch" with a spot: it falls on Seven while he has all spots, and takes one (the user,
 * 2026-12-21: else the spot of the bubble gives nothing). It falls slowly, with a whistle, and he cannot move until it
 * hits him (the user's wish). It flies at him at this speed.
 */
const SPLASH = { speed: 300, radius: RAIN.smallRadius };

/** The hint of the step "catch" before Seven caught its bubble: each drop has its own words. */
const CATCH_HINTS = {
  charge: "catchCharge",
  shield: "catchShield",
  spot: "catchSpot",
  rush: "catchRush",
} as const satisfies Record<ChanceDrop, LessonHint>;

/** A flower is this big: Seven reaches it when his hit area touches it. */
export const FLOWER_RADIUS = 34;

/**
 * The scene of the step "visit" (the user's ideas, 2026-12-04; the player controls nothing). Seen from above, we fly
 * to a tall tree (`approach`: the ground still goes `distance` field units, in `seconds`; the view moves all layers
 * with it). At the start, the tree with its roots is out of the field: it comes with the ground and never pops up
 * (in the journey, the level starts in the middle of a flight). Seven hovers in the middle. At `surpriseSeconds`,
 * when her deck is in the field, he sees the mechanic at the entrance of her shop and is surprised. From `turn.from`
 * he turns to her in `turn.seconds`. At `flight.from` he flies to her in `flight.seconds`: straight to his place on
 * her deck (`spot`, from her), on a light S line (`flight.swing` field units to each side), always with his head in
 * the direction of his flight. There he lands and sits. At a workshop with only a mark (`stand` "mark"), no mechanic
 * shows: he does not see her and is not surprised, and he lands on the mark. A workshop can give him a trick: he flies
 * it just before he lands. It ends at the part `trick.endsAt` of the time of his flight: then he is nearly at his
 * place, and his landing does not cut it off. (He lands when he is near his place, before the end of the flight: on
 * a long flight earlier, because he slows down more at its end.)
 */
export const VISIT = {
  approach: ARRIVAL,
  /**
   * In the journey (the setting "One flight"), Seven comes from where the level before ended: first he glides to his start
   * (`speed` field units per second at most), his head in his direction. Then he turns up again (`turnSeconds`: in
   * this time about two thirds of a turn). He is at his start when he is `near` to it.
   */
  glide: { speed: 700, turnSeconds: 0.12, near: 6 },
  /**
   * In the journey, Seven leaves the shop after the workshop (`leaveShop()`): he takes off, turns up, and the flight
   * goes on. The ground gets faster in `ramp` seconds, up to `speed` field units per second: the tree goes down out of
   * the field. After `seconds`, the next level starts.
   */
  depart: { ramp: 1, speed: 320, seconds: 4.5 },
  // He sees her when her deck is in the field.
  surpriseSeconds: 3,
  turn: { from: 3.6, seconds: 0.6 },
  flight: { from: 4.3, seconds: 1.8, swing: 60 },
  trick: { endsAt: 0.85 },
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
 * Seven does not carry the gas in the step "spray", "shoot" for the rest of the group after a rocket, and "unwrap" for the
 * group in the silk. The step "catch" has a hint for each drop ("catchCharge" and so on). The step "visit" has no hint:
 * the player does nothing in it.
 */
export type LessonHint =
  | Exclude<LessonStep["kind"], "visit" | "catch">
  | "catchCharge"
  | "catchShield"
  | "catchSpot"
  | "catchRush"
  | "refill"
  | "unwrap"
  | "gas"
  | "rain"
  | "nuptial"
  | "perfect"
  | "roof"
  | "honey"
  | "flood"
  | "puffballs"
  | "eggs"
  | "rollers"
  | "strike"
  | "bottles"
  | "swatter"
  | "popcorn"
  | "frog"
  | "storm"
  | "mousetraps"
  | "greatchain"
  | "paw"
  | "gianttrap"
  | "candles"
  | "draft"
  | "relight"
  | "blaze"
  | "chain"
  | "pearl"
  | "nudge"
  | "snails"
  | "lily"
  | "coal"
  | "fossil"
  | "cleanFloor"
  | "feeding"
  | "hungry"
  | "fed"
  | "poison"
  | "plague"
  | "greatPlague"
  | "pestsGone"
  | "heat"
  | "noon"
  | "sunCovered"
  | "pinwheel"
  | "pinwheelStorm"
  | "pinwheelGoal"
  | "pinwheelLifts"
  | "harvester"
  | "harvesterOver"
  | "harvesterFuses"
  | "harvesterStands"
  | "bales"
  | "baleStrike"
  | "baleRiders"
  | "balesCalm"
  | "organ"
  | "organChord"
  | "organFull"
  | "organEnds"
  | "curtain"
  | "curtainPrey"
  | "curtainMother"
  | "curtainGoal"
  | "curtainEnds"
  | "echoLake"
  | "echoCrystals"
  | "echoOlm"
  | "echoGoal"
  | "echoEnds"
  | "chestnuts"
  | "chestnutGoal"
  | "chestnutGiant"
  | "chestnutsOver"
  | "kite"
  | "kiteMoths"
  | "kiteFlies"
  | "frost"
  | "frostWarm"
  | "frostSun"
  | "heart";

/** Starts a lesson with its first step. The game calls it for a new game of a lesson. */
export function startLesson(
  state: GameState,
  steps: LessonStep[],
  bubbles: ChanceDrop[] = [],
): void {
  state.lesson = {
    steps,
    bubbles,
    bubblesCaught: 0,
    bubbleWave: -1,
    step: 0,
    stepTicks: 0,
    flowers: [],
    drum: "full",
    shop: null,
    leftAt: null,
    caught: false,
    caughtBefore: 0,
    rocketKillsBefore: 0,
    wrapped: false,
  };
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
 * The hint of the step now, or null without a lesson or after its last step. A hazard level shows its
 * hint in its first seconds, a crumbling roof when its first things fall, and the heart of an
 * end boss while it waits.
 */
export function lessonHint(state: GameState): LessonHint | null {
  const { lesson } = state;
  if (heartWaits(state)) return "heart";
  if (showsRoofHint(state)) return "roof";
  const hazard = hazardOf(state)?.hint(state) ?? null;
  if (hazard !== null) return hazard;
  if (lesson === null) return null;
  const step = lesson.steps[lesson.step];
  if (step === undefined) return bubbleHint(state, lesson);
  switch (step.kind) {
    case "empty":
      return lesson.drum === "emptied" ? "refill" : "empty";
    case "spray":
      return state.player.weapon === "spray" ? "spray" : "gas";
    case "rocket":
      return rocketHit(state, lesson) ? "shoot" : "rocket";
    case "silk":
      if (lesson.wrapped) return "unwrap";
      return step.chargeBubble === true && state.player.charges === 0 ? CATCH_HINTS.charge : "silk";
    case "catch":
      // After the catch: shoot the aphids of the step. A step without enemies has no hint until the next step.
      if (lesson.caught) return step.wave === undefined ? null : "shoot";
      // While the raindrop falls on Seven, no hint: it surprises him.
      return splashes(state, step) ? null : CATCH_HINTS[step.drop];
    case "visit":
      return null;
    case "fly":
    case "shoot":
    case "collect":
      return step.kind;
  }
}

/** True when a chestnut rocket killed an enemy in the step "rocket". */
function rocketHit(state: GameState, lesson: LessonState): boolean {
  return state.rocketKills > lesson.rocketKillsBefore;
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
      lesson.shop = {
        x: step.x,
        y: step.y,
        stand: step.stand ?? "tree",
        trick: step.trick ?? null,
        mentor: step.mentor === true,
      };
      return;
    case "shoot":
    case "spray":
      bringWave(state, step.wave);
      return;
    case "rocket":
      takeSpecial(state, "rocket");
      lesson.rocketKillsBefore = state.rocketKills;
      bringWave(state, step.wave);
      return;
    case "silk":
      takeSpecial(state, "silk");
      lesson.wrapped = false;
      // The charge comes in a bubble.
      if (step.chargeBubble === true) {
        state.player.charges = 0;
        pushDrop(state, "charge", CATCH_START.x, CATCH_START.y);
      }
      bringWave(state, step.wave);
      return;
    case "catch":
      lesson.caught = false;
      lesson.caughtBefore = state.caughtDrops;
      // The raindrop starts in the first tick of the step, with the event of its whistle.
      if (!splashes(state, step)) offerDrop(state, lesson, step, []);
      if (step.wave !== undefined) bringWave(state, step.wave);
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

/** The time in the scene (seconds from its start) when Seven starts his trick: it ends just before he lands. */
export function trickStart(trick: Trick, stand: ShopStand): number {
  return VISIT.flight.from + FLIGHTS[stand].seconds * VISIT.trick.endsAt - TRICK_SECONDS[trick];
}

/**
 * The place where Seven lands, from the place of the mechanic: on the deck next to her (the tree), on the bottle cap
 * on the top of the mound in front of her sister (the mound of the ant nest), or on the mark of a workshop without a
 * shop.
 */
export const SPOTS: Record<ShopStand, { x: number; y: number }> = {
  tree: VISIT.spot,
  mound: { x: -100, y: -52 },
  brood: { x: -100, y: -52 },
  stump: { x: -100, y: -52 },
  basket: { x: -100, y: -52 },
  raft: { x: -100, y: -52 },
  barrel: { x: -100, y: -52 },
  pot: { x: -100, y: -52 },
  flower: { x: -100, y: -52 },
  geode: { x: -100, y: -52 },
  pumpkin: { x: -100, y: -52 },
  mark: { x: 0, y: 0 },
};

/** The place where Seven lands at a shop (`SPOTS`). */
export function spotOf(shop: { x: number; y: number; stand?: ShopStand }): {
  x: number;
  y: number;
} {
  const spot = SPOTS[shop.stand ?? "tree"];
  return { x: shop.x + spot.x, y: shop.y + spot.y };
}

/** The heading of a direction: 0 is up, more is to the left (radians). */
function headingOf(x: number, y: number): number {
  return Math.atan2(y, x) - Math.PI / 2;
}

/**
 * The flight of Seven to each kind of shop: its length in seconds, and how far its S bows to the sides (field units).
 * To the tree of the tutorial it is short. To the workshops of the ant nest it is longer (the user's wish, 2026-12-09:
 * the flight was short).
 */
export const FLIGHTS: Record<ShopStand, { seconds: number; swing: number }> = {
  tree: { seconds: VISIT.flight.seconds, swing: VISIT.flight.swing },
  mark: { seconds: VISIT.flight.seconds, swing: VISIT.flight.swing },
  mound: { seconds: 4, swing: 110 },
  brood: { seconds: 4, swing: 110 },
  stump: { seconds: 4, swing: 110 },
  basket: { seconds: 4, swing: 110 },
  raft: { seconds: 4, swing: 110 },
  barrel: { seconds: 4, swing: 110 },
  pot: { seconds: 4, swing: 110 },
  flower: { seconds: 4, swing: 110 },
  geode: { seconds: 4, swing: 110 },
  pumpkin: { seconds: 4, swing: 110 },
};

/**
 * The loops of the stunt "loops": from and to which part of the way, their radius (field units), and how many. Seven
 * flies them as a stunt pilot, in the place of a trick before he lands.
 */
export const LOOPS = { from: 0.15, to: 0.6, radius: 60, count: 2 };

/**
 * The place on the flight of Seven to the mechanic at a part `u` (0 to 1) of the way: straight from his start to his
 * place, with a light S to the sides that starts and ends in her direction, and with `loops` the loops (`LOOPS`). A
 * loop is a circle that starts and ends softly on the way.
 */
function flightPlace(
  spot: { x: number; y: number },
  stand: ShopStand,
  loops: boolean,
  u: number,
): { x: number; y: number } {
  const flight = FLIGHTS[stand];
  const dx = spot.x - SCENE_START.x;
  const dy = spot.y - SCENE_START.y;
  const length = Math.hypot(dx, dy);
  const along = { x: dx / length, y: dy / length };
  const side = { x: -along.y, y: along.x };
  // The S: one bow to each side.
  const swing = flight.swing * Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u);
  let x = SCENE_START.x + dx * u + side.x * swing;
  let y = SCENE_START.y + dy * u + side.y * swing;
  if (loops && u > LOOPS.from && u < LOOPS.to) {
    const part = (u - LOOPS.from) / (LOOPS.to - LOOPS.from);
    const soft = part * part * (3 - 2 * part);
    const angle = 2 * Math.PI * LOOPS.count * soft;
    x += LOOPS.radius * (along.x * Math.sin(angle) + side.x * (1 - Math.cos(angle)));
    y += LOOPS.radius * (along.y * Math.sin(angle) + side.y * (1 - Math.cos(angle)));
  }
  return { x, y };
}

/**
 * The flight of Seven to the mechanic at a part `u` (0 to 1) of the way (`flightPlace`): the place and the direction
 * of the way there. He always has his head in this direction.
 */
function flightPath(
  spot: { x: number; y: number },
  stand: ShopStand,
  loops: boolean,
  u: number,
): { x: number; y: number; heading: number } {
  const place = flightPlace(spot, stand, loops, u);
  const step = 0.001;
  const before = flightPlace(spot, stand, loops, Math.max(u - step, 0));
  const after = flightPlace(spot, stand, loops, Math.min(u + step, 1));
  return { ...place, heading: headingOf(after.x - before.x, after.y - before.y) };
}

/** Turns `heading` toward `target` on the shorter way: `part` of the way (0 to 1). */
function turnToward(heading: number, target: number, part: number): number {
  const to = target - heading;
  return heading + Math.atan2(Math.sin(to), Math.cos(to)) * Math.min(part, 1);
}

/**
 * Seven glides to the start of the scene (the journey): he turns his head to his way first, then he flies, faster the
 * more he faces it. Returns null when he is there.
 */
function glideToStart(state: GameState): Input | null {
  const { player } = state;
  const dx = SCENE_START.x - player.x;
  const dy = SCENE_START.y - player.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= VISIT.glide.near) return null;
  const way = headingOf(dx, dy);
  player.heading = turnToward(player.heading, way, TICK_SECONDS / VISIT.glide.turnSeconds);
  const facing = Math.max(Math.cos(way - player.heading), 0);
  const move = Math.min(distance, VISIT.glide.speed * TICK_SECONDS * facing);
  return { ...NO_INPUT, moveX: (dx / distance) * move, moveY: (dy / distance) * move };
}

/**
 * Seven leaves the shop in the journey: he takes off, and the flight goes on (`VISIT.depart`). The game calls it when
 * the player leaves the workshop.
 */
export function leaveShop(state: GameState): void {
  const { lesson } = state;
  if (lesson?.shop === undefined || lesson.shop === null) return;
  lesson.leftAt = state.tick;
  state.player.perched = false;
}

/** The seconds since Seven left the shop, or null before. */
export function secondsSinceLeft(state: GameState): number | null {
  const leftAt = state.lesson?.leftAt ?? null;
  return leftAt === null ? null : (state.tick - leftAt) * TICK_SECONDS;
}

/** True when Seven left the shop and the tree is out of the field: the next level of the journey can start. */
export function departed(state: GameState): boolean {
  return (secondsSinceLeft(state) ?? 0) >= VISIT.depart.seconds;
}

/**
 * The input of the scene of a workshop, or null in all other levels: the scene moves Seven, not the player. He hovers,
 * turns to the mechanic, flies to her on a light S line and stays at his place. He does not fire. The scene also turns
 * him (`heading` of the player). In the journey, he glides to his start first, and he leaves the shop at the end.
 */
export function sceneInput(state: GameState): Input | null {
  const { lesson, player } = state;
  // The raindrop of the lesson falls on him: he holds still.
  if (splashFalls(state)) return NO_INPUT;
  // The whole level of a workshop is a scene: after the visit, Seven waits at the entrance, turned to her.
  if (lesson?.shop === undefined || lesson.shop === null) return null;
  // He left the shop: he looks up, in the direction of the flight.
  if (lesson.leftAt !== null) {
    player.heading = turnToward(player.heading, 0, TICK_SECONDS / FACE_SECONDS);
    return NO_INPUT;
  }
  const step = lesson.steps[lesson.step];
  if (step?.kind !== "visit") {
    // He turns to the mechanic. On a mark, nobody is there: he looks up, in the direction of the flight.
    const { shop } = lesson;
    const facing = shop.stand === "mark" ? 0 : headingOf(shop.x - player.x, shop.y - player.y);
    player.heading = turnToward(player.heading, facing, TICK_SECONDS / FACE_SECONDS);
    return NO_INPUT;
  }
  const seconds = lesson.stepTicks * TICK_SECONDS;
  const spot = spotOf(step);
  const stand = step.stand ?? "tree";
  const flight = FLIGHTS[stand];
  const loops = step.trick === "loops";
  const first = flightPath(spot, stand, loops, 0).heading;
  if (seconds < VISIT.turn.from) {
    // In the journey he comes from elsewhere: he glides to his start, then he looks up again.
    const glide = glideToStart(state);
    if (glide !== null) return glide;
    player.heading = turnToward(player.heading, 0, TICK_SECONDS / VISIT.glide.turnSeconds);
    return NO_INPUT;
  }
  if (seconds < VISIT.flight.from) {
    // He turns to her before he flies.
    player.heading = first * smoother((seconds - VISIT.turn.from) / VISIT.turn.seconds);
    return NO_INPUT;
  }
  const path = flightPath(
    spot,
    stand,
    loops,
    smoother((seconds - VISIT.flight.from) / flight.seconds),
  );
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
      return state.enemies.length === 0 && rocketHit(state, lesson);
    case "silk":
      return state.enemies.length === 0 && lesson.wrapped;
    case "collect":
      return !state.loot.some((piece) => piece.kind === "pollen");
    case "catch":
      return lesson.caught && state.enemies.length === 0;
    case "empty": {
      // The magazine of the primary weapon: full first (Seven may have emptied it before), then empty, then full again.
      const { locked } = state.player.gauges[state.player.primary];
      if (lesson.drum === "filling" && !locked) lesson.drum = "full";
      else if (lesson.drum === "full" && locked) lesson.drum = "emptied";
      return lesson.drum === "emptied" && !locked;
    }
  }
}

type CatchStep = Extract<LessonStep, { kind: "catch" }>;

/**
 * True while the raindrop of a step with a spot must fall on Seven: he has all spots, and the bubble is not caught. Not
 * while nothing hurts him (`immortal`, for tests): the drop could not take a spot.
 */
function splashes({ player, lesson }: GameState, step: CatchStep): boolean {
  return (
    step.drop === "spot" &&
    player.spots >= PLAYER.spots &&
    !player.immortal &&
    lesson?.caught !== true
  );
}

/**
 * The drop of a step "catch" while Seven did not catch it: its bubble from the top, again when he missed it. In a step
 * with a spot, first the raindrop: it flies at him until it hits him.
 */
function offerDrop(
  state: GameState,
  lesson: LessonState,
  step: CatchStep,
  events: SimEvent[],
): void {
  if (lesson.caught) return;
  if (splashes(state, step)) {
    const { player } = state;
    let splash = state.drops.find(({ look }) => look === "water");
    if (splash === undefined) {
      const y = FIELD.height / 2 + SPLASH.radius;
      splash = {
        x: player.x,
        y,
        prevX: player.x,
        prevY: y,
        speedX: 0,
        speedY: 0,
        radius: SPLASH.radius,
      };
      splash.look = "water";
      state.drops.push(splash);
      events.push({ type: "drop-falling" });
    }
    const way = Math.hypot(player.x - splash.x, player.y - splash.y);
    if (way > 0) {
      splash.speedX = ((player.x - splash.x) / way) * SPLASH.speed;
      splash.speedY = ((player.y - splash.y) / way) * SPLASH.speed;
    }
    return;
  }
  if (!state.loot.some((piece) => piece.kind === "drop")) {
    pushDrop(state, step.drop, CATCH_START.x, CATCH_START.y);
  }
}

/** The wave after the lesson whose bubble may come now (0 for the first), and its drop. Null if none. */
function bubbleNow(
  { round }: GameState,
  lesson: LessonState,
): { wave: number; drop: ChanceDrop } | null {
  // The lesson is the first wave of its level.
  const wave = round.number - 2;
  const drop = lesson.bubbles[wave];
  return drop === undefined || lesson.bubblesCaught > wave ? null : { wave, drop };
}

/**
 * The bubble of a wave after the lesson: it comes with the enemies of the wave, and again when Seven missed it, until
 * he caught it.
 */
function moveBubble(state: GameState, lesson: LessonState): void {
  const now = bubbleNow(state, lesson);
  if (now === null || state.enemies.length === 0) return;
  if (lesson.bubbleWave === now.wave && state.caughtDrops > lesson.caughtBefore) {
    lesson.bubblesCaught = now.wave + 1;
    return;
  }
  if (state.loot.some((piece) => piece.kind === "drop")) return;
  if (lesson.bubbleWave !== now.wave) {
    lesson.bubbleWave = now.wave;
    lesson.caughtBefore = state.caughtDrops;
  }
  pushDrop(state, now.drop, CATCH_START.x, CATCH_START.y);
}

/** The hint of the bubble of a wave after the lesson, while it floats in the field. Else null. */
function bubbleHint(state: GameState, lesson: LessonState): LessonHint | null {
  const now = bubbleNow(state, lesson);
  if (now === null) return null;
  if (lesson.bubbleWave !== now.wave) return null;
  return state.loot.some((piece) => piece.kind === "drop") ? CATCH_HINTS[now.drop] : null;
}

/** True while the raindrop of the lesson falls on Seven: he cannot move. */
export function splashFalls(state: GameState): boolean {
  const step = state.lesson?.steps[state.lesson.step];
  return step?.kind === "catch" && splashes(state, step);
}

/** The lesson in one tick: Seven reaches the flowers, and a done step gives the next one. */
export function moveLesson(state: GameState, events: SimEvent[]): void {
  const { lesson, player } = state;
  if (lesson === null || state.over !== null) return;
  const step = lesson.steps[lesson.step];
  if (step === undefined) {
    moveBubble(state, lesson);
    return;
  }
  lesson.flowers = lesson.flowers.filter((flower) => {
    const reached =
      Math.hypot(flower.x - player.x, flower.y - player.y) < FLOWER_RADIUS + PLAYER_HIT_RADIUS;
    if (reached) events.push({ type: "flower-reached", x: flower.x, y: flower.y });
    return !reached;
  });
  lesson.stepTicks += 1;
  if (step.kind === "catch") {
    if (state.caughtDrops > lesson.caughtBefore) lesson.caught = true;
    offerDrop(state, lesson, step, events);
  }
  // The scene of the workshop: Seven sees the mechanic. Just before he lands, he flies his trick.
  if (step.kind === "visit") {
    if (step.stand !== "mark" && lesson.stepTicks === ticksOf(VISIT.surpriseSeconds)) {
      events.push({ type: "seven-surprised" });
    }
    if (
      step.trick !== undefined &&
      step.trick !== "loops" &&
      lesson.stepTicks === ticksOf(trickStart(step.trick, step.stand ?? "tree"))
    ) {
      events.push({ type: "seven-trick", trick: step.trick });
    }
  }
  // The steps "rocket" and "silk" teach the special weapons: they wait for a rocket that hits, or for a wrapped enemy. A group
  // that is dead without it comes again. When all shots missed, Seven gets new charges.
  if (state.enemies.some((enemy) => isWrapped(state, enemy))) lesson.wrapped = true;
  const waits =
    (step.kind === "rocket" && !rocketHit(state, lesson)) ||
    (step.kind === "silk" && !lesson.wrapped);
  if (waits) {
    // The wheel and E change the special weapon. Here, only the one of the step helps: it comes back into his hand.
    if (player.special !== step.kind) takeSpecial(state, step.kind);
    if (state.enemies.length === 0) bringWave(state, step.wave);
    if (state.player.charges === 0 && state.specials.length === 0) {
      // A miss: a new bubble with a charge, or new charges at once.
      const bubble = step.kind === "silk" && step.chargeBubble === true;
      if (!bubble) refillCharges(state);
      else if (!state.loot.some((piece) => piece.kind === "drop")) {
        pushDrop(state, "charge", CATCH_START.x, CATCH_START.y);
      }
    }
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
