import { PLAYER } from "../content/tuning.ts";
import { describe, expect, test } from "vitest";
import {
  CAMPAIGN_LEVELS,
  TRICK_SECONDS,
  TRICKS,
  type Stunt,
  wavesOfLevel,
  type LessonStep,
} from "../content/campaign.ts";
import { createBot } from "./bot.ts";
import { WAVES } from "../content/waves.ts";
import { SPECIAL } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { hurt } from "./hits.ts";
import { NO_INPUT } from "./input.ts";
import {
  departed,
  isLessonOver,
  leaveShop,
  lessonHint,
  lessonPart,
  sceneInput,
  secondsSinceLeft,
  FLIGHTS,
  SPOTS,
  spotOf,
  startLesson,
  trickStart,
  VISIT,
} from "./lesson.ts";
import { roundProgress } from "./round.ts";
import { createState, type GameState, type Pollen } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const STEPS: LessonStep[] = [
  {
    kind: "fly",
    flowers: [
      { x: -300, y: 0 },
      { x: 300, y: 0 },
    ],
  },
  { kind: "shoot", wave: { aphids: { count: 3, top: 200 } } },
  { kind: "collect" },
  { kind: "empty" },
];

/** A game of a lesson: an empty field first, then one wave of ants. Nothing hurts Seven. */
function lessonGame(): GameState {
  const state = createState(1, {}, { next: [WAVES.ants] });
  state.player.immortal = true;
  startLesson(state, STEPS);
  return state;
}

/** Puts Seven on a point and makes one tick. */
function flyTo(state: GameState, x: number, y: number) {
  state.player.x = x;
  state.player.y = y;
  return step(state, NO_INPUT);
}

describe("a lesson", () => {
  test("has no hint without a lesson", () => {
    expect(lessonHint(createState())).toBeNull();
  });

  test("first asks Seven to fly to its flowers: a reached flower is gone", () => {
    const state = lessonGame();
    expect(lessonHint(state)).toBe("fly");
    expect(state.lesson?.flowers.map((flower) => flower.id)).toEqual([1, 2]);
    const events = flyTo(state, -300, 0);
    expect(events).toContainEqual({ type: "flower-reached", x: -300, y: 0 });
    expect(state.lesson?.flowers.map((flower) => flower.id)).toEqual([2]);
    flyTo(state, 300, 0);
    // The step lasts a moment more: the player sees its hint.
    expect(lessonHint(state)).toBe("fly");
    const next = runUntil(state, () => lessonHint(state) === "shoot", 2);
    expect(next).toContainEqual({ type: "lesson-step" });
  });

  test("then its aphids come; when they are dead, Seven collects their pollen", () => {
    const state = lessonGame();
    flyTo(state, -300, 0);
    flyTo(state, 300, 0);
    runUntil(state, () => lessonHint(state) === "shoot", 2);
    expect(state.enemies.map((enemy) => enemy.kind)).toEqual(["aphid", "aphid", "aphid"]);
    // The game waits for the steps: an empty field does not win it.
    runUntil(state, () => state.enemies.every((enemy) => enemy.state === "floating"));
    for (const enemy of state.enemies) hurt(state, enemy, 100, []);
    state.enemies = [];
    runUntil(state, () => lessonHint(state) === "collect", 2);
    expect(state.over).toBeNull();
    // In a lesson, the pollen lies until Seven collects it: no grain goes away. (Seven can collect some in their flight.)
    runUntil(state, () => state.tick > 20 * 120, 21);
    const lying = state.loot.filter((piece): piece is Pollen => piece.kind === "pollen");
    expect(lying.length).toBeGreaterThan(0);
    const grains = lying.reduce((sum, piece) => sum + piece.grains, 0);
    expect(grains + state.score).toBe(state.dropped);
    expect(lessonHint(state)).toBe("collect");
    state.loot = [];
    runUntil(state, () => lessonHint(state) === "empty", 2);
  });

  test("waits for a full magazine first when it was empty at the start of the step", () => {
    const state = lessonGame();
    state.lesson!.step = 3;
    state.player.gauges.seeds.locked = true;
    state.player.gauges.seeds.rounds = 0;
    step(state, NO_INPUT);
    state.lesson!.drum = "filling";
    // Not "It refills by itself": Seven did not empty it in this step.
    expect(lessonHint(state)).toBe("empty");
    runUntil(state, () => !state.player.gauges.seeds.locked, 10);
    step(state, NO_INPUT);
    expect(state.lesson?.drum).toBe("full");
    expect(isLessonOver(state.lesson!)).toBe(false);
  });

  test("asks Seven to empty his magazine, waits until it is full again, and then its waves come", () => {
    const state = lessonGame();
    state.lesson!.step = 3;
    // The step "empty" starts with this tick: it has no flowers and no enemies.
    step(state, NO_INPUT);
    expect(lessonHint(state)).toBe("empty");
    // Seven fires until the drum is empty.
    for (let tick = 0; tick < 40 * TICKS_PER_SECOND && lessonHint(state) !== "refill"; tick++) {
      step(state, { ...NO_INPUT, fire: true });
    }
    expect(lessonHint(state)).toBe("refill");
    expect(state.player.gauges.seeds.locked).toBe(true);
    expect(roundProgress(state)).toBeCloseTo(lessonPart(state.lesson!) / state.round.count);
    runUntil(state, () => isLessonOver(state.lesson!), 10);
    expect(lessonHint(state)).toBeNull();
    expect(roundProgress(state)).toBe(1 / state.round.count);
    runUntil(state, () => state.enemies.length > 0, 3);
    expect(state.enemies.every((enemy) => enemy.kind === "ant")).toBe(true);
  });

  test("asks Seven to take the gas, then to spray the swarm", () => {
    const state = createState(1, {}, { next: [WAVES.ants] });
    state.player.immortal = true;
    startLesson(state, [{ kind: "spray", wave: { aphids: { count: 4, top: 100, width: 0.2 } } }]);
    expect(state.enemies).toHaveLength(4);
    expect(lessonHint(state)).toBe("gas");
    step(state, { ...NO_INPUT, weapon: "spray" });
    expect(lessonHint(state)).toBe("spray");
    for (const enemy of state.enemies) hurt(state, enemy, 100, []);
    state.enemies = [];
    runUntil(state, () => isLessonOver(state.lesson!), 3);
  });

  test("without the gas (the campaign), the bot keeps its primary weapon, also when a step asks for the gas", () => {
    const state = createState(1, {}, { next: [WAVES.ants] });
    state.player.hasGas = false;
    startLesson(state, [{ kind: "spray", wave: { aphids: { count: 4, top: 100, width: 0.2 } } }]);
    const bot = createBot();
    const input = bot(state);
    expect(input.weapon).toBeNull();
    step(state, input);
    expect(state.player.weapon).toBe(state.player.primary);
  });

  test("asks for a special shot that hits: it fills the charges, and a group that dies without one comes again", () => {
    const state = createState(1, {}, { next: [WAVES.ants] });
    state.player.immortal = true;
    state.player.charges = 0;
    const wave = { aphids: { count: 3, top: 200, width: 0.2 } };
    startLesson(state, [{ kind: "rocket", wave }]);
    expect(state.player.charges).toBe(SPECIAL.charges);
    expect(lessonHint(state)).toBe("rocket");
    // The group dies without a special shot: it comes again.
    state.enemies = [];
    step(state, NO_INPUT);
    expect(state.enemies).toHaveLength(3);
    expect(isLessonOver(state.lesson!)).toBe(false);
    // A rocket that hits nothing: the step still asks for a rocket. When all charges are gone, they fill again.
    step(state, { ...NO_INPUT, special: true });
    expect(state.player.charges).toBe(SPECIAL.charges - 1);
    expect(lessonHint(state)).toBe("rocket");
    state.player.charges = 0;
    state.specials = [];
    step(state, NO_INPUT);
    expect(state.player.charges).toBe(SPECIAL.charges);
    // A rocket that kills, then the rest of the group: the step is done.
    state.rocketKills += 1;
    expect(lessonHint(state)).toBe("shoot");
    state.enemies = [];
    runUntil(state, () => isLessonOver(state.lesson!), 3);
  });

  test("asks for a silk bomb that wraps an enemy, and then for shots at the group in the silk", () => {
    const state = createState(1, {}, { next: [WAVES.ants] });
    state.player.immortal = true;
    startLesson(state, [{ kind: "silk", wave: { aphids: { count: 4, top: 150, width: 0.1 } } }]);
    expect(state.player.special).toBe("silk");
    expect(lessonHint(state)).toBe("silk");
    // The player changes the weapon in this step: the silk bomb comes back, as the hint says.
    step(state, { ...NO_INPUT, weapon: "next" });
    expect(state.player.special).toBe("silk");
    // The group dies without a silk bomb: it comes again.
    state.enemies = [];
    step(state, NO_INPUT);
    expect(state.enemies).toHaveLength(4);
    expect(isLessonOver(state.lesson!)).toBe(false);
    const bot = createBot();
    for (let tick = 0; tick < 40 * TICKS_PER_SECOND && lessonHint(state) === "silk"; tick++) {
      step(state, bot(state));
    }
    expect(lessonHint(state)).toBe("unwrap");
    expect(state.cocoons.length).toBeGreaterThan(0);
    state.enemies = [];
    runUntil(state, () => isLessonOver(state.lesson!), 3);
  });

  test.each(["first-wings", "toolbox"])(
    "the bot wins the lesson %s, from its first step to its last wave",
    (id) => {
      const level = CAMPAIGN_LEVELS.find((entry) => entry.level.id === id)?.level;
      if (level?.kind !== "lesson") throw new Error(`No lesson ${id}.`);
      const state = createState(1, {}, { next: wavesOfLevel(level), drops: 0 });
      state.player.onlyPrimary = level.onlyPrimary;
      // The campaign has no gas.
      state.player.hasGas = false;
      startLesson(state, level.steps);
      const bot = createBot();
      for (let tick = 0; tick < 180 * TICKS_PER_SECOND && state.over === null; tick++) {
        step(state, bot(state));
      }
      expect(state.over).toBe("won");
    },
  );
});

describe("the scene of the visit of the workshop", () => {
  test("Seven hovers, sees the mechanic, turns to her, flies to her on a light S line, lands and faces her", () => {
    const state = createState(1, {});
    startLesson(state, [{ kind: "visit", x: 410, y: 120 }]);
    expect(state.lesson?.shop).toEqual({
      x: 410,
      y: 120,
      stand: "tree",
      trick: null,
      mentor: false,
    });
    // The player does nothing in the scene: no hint, and his input does not count.
    expect(lessonHint(state)).toBeNull();
    const start = { x: state.player.x, y: state.player.y };
    const pull = { ...NO_INPUT, moveX: -5, fire: true };
    const run = (seconds: number) => {
      const events: SimEvent[] = [];
      while (state.lesson!.stepTicks < seconds * TICKS_PER_SECOND && state.over === null) {
        events.push(...step(state, pull));
      }
      return events;
    };
    // He hovers in the middle and sees her.
    const waiting = run(VISIT.turn.from);
    expect(state.player).toMatchObject(start);
    expect(state.player.heading).toBeCloseTo(0);
    expect(state.seeds).toHaveLength(0);
    expect(waiting.filter((event) => event.type === "seven-surprised")).toHaveLength(1);
    // The first workshop has no trick.
    expect(waiting.some((event) => event.type === "seven-trick")).toBe(false);
    // He turns to her: to the right, where she is.
    run(VISIT.flight.from - 0.01);
    expect(state.player).toMatchObject(start);
    expect(state.player.heading).toBeLessThan(-0.5);
    // He flies to her on a light S line: off the straight line on the way, with his head in his direction.
    const spot = spotOf(state.lesson!.shop!);
    let farthest = 0;
    const flight: SimEvent[] = [];
    runUntil(state, () => {
      flight.push(...step(state, pull));
      const along = {
        x: (spot.x - start.x) / Math.hypot(spot.x - start.x, spot.y - start.y),
        y: (spot.y - start.y) / Math.hypot(spot.x - start.x, spot.y - start.y),
      };
      const off = Math.abs(
        (state.player.x - start.x) * along.y - (state.player.y - start.y) * along.x,
      );
      farthest = Math.max(farthest, off);
      return state.over === "won";
    });
    expect(farthest).toBeGreaterThan(VISIT.flight.swing * 0.4);
    expect(Math.hypot(state.player.x - spot.x, state.player.y - spot.y)).toBeLessThan(3);
    // He lands and sits there. The input of the player still does not count.
    expect(flight.filter((event) => event.type === "seven-landed")).toHaveLength(1);
    expect(state.player.perched).toBe(true);
    expect(sceneInput(state)).toEqual(NO_INPUT);
    // He turns to her.
    for (let tick = 0; tick < TICKS_PER_SECOND; tick++) sceneInput(state);
    const shop = state.lesson!.shop!;
    const toHer = Math.atan2(shop.y - state.player.y, shop.x - state.player.x) - Math.PI / 2;
    expect(Math.cos(state.player.heading - toHer)).toBeCloseTo(1, 4);
  });

  test("at a workshop with only a mark, Seven is not surprised, flies his trick just before he lands on the mark, and looks up", () => {
    const state = createState(1, {});
    startLesson(state, [{ kind: "visit", x: 170, y: 110, stand: "mark", trick: "flip" }]);
    expect(state.lesson?.shop).toEqual({
      x: 170,
      y: 110,
      stand: "mark",
      trick: "flip",
      mentor: false,
    });
    // He lands on the mark itself, not next to a mechanic.
    expect(spotOf(state.lesson!.shop!)).toEqual({ x: 170, y: 110 });
    const events: SimEvent[] = [];
    const tricks: number[] = [];
    let landed = 0;
    while (state.over === null && state.tick < 20 * TICKS_PER_SECOND) {
      for (const event of step(state, NO_INPUT)) {
        events.push(event);
        if (event.type === "seven-trick") tricks.push(state.lesson!.stepTicks);
        if (event.type === "seven-landed") landed = state.lesson!.stepTicks;
      }
    }
    expect(state.over).toBe("won");
    expect(events.some((event) => event.type === "seven-surprised")).toBe(false);
    expect(events.filter((event) => event.type === "seven-trick")).toEqual([
      { type: "seven-trick", trick: "flip" },
    ]);
    // The trick starts in his flight, and it ends just before he lands: his landing does not cut it off.
    const trickAt = tricks[0]! / TICKS_PER_SECOND;
    expect(trickAt).toBeCloseTo(trickStart("flip", "tree"), 1);
    expect(trickAt).toBeGreaterThan(VISIT.flight.from);
    const ends = trickAt + TRICK_SECONDS.flip;
    expect(ends).toBeLessThan(landed / TICKS_PER_SECOND);
    expect(ends).toBeGreaterThan(landed / TICKS_PER_SECOND - 0.3);
    expect(Math.hypot(state.player.x - 170, state.player.y - 110)).toBeLessThan(3);
    // Nobody is there: he looks up.
    for (let tick = 0; tick < TICKS_PER_SECOND; tick++) sceneInput(state);
    expect(Math.cos(state.player.heading)).toBeCloseTo(1, 4);
  });

  test("at the mound of the ant nest, Seven sees the sister and lands in front of her, as at the first workshop", () => {
    const state = createState(1, {});
    startLesson(state, [{ kind: "visit", x: 480, y: 110, stand: "mound", trick: "flip" }]);
    expect(spotOf(state.lesson!.shop!)).toEqual({ x: 480 + SPOTS.mound.x, y: 110 + SPOTS.mound.y });
    const events = runUntil(state, () => state.over === "won", 20);
    expect(events.some((event) => event.type === "seven-surprised")).toBe(true);
    // He turns to her.
    for (let tick = 0; tick < TICKS_PER_SECOND; tick++) sceneInput(state);
    const toHer = Math.atan2(110 - state.player.y, 480 - state.player.x) - Math.PI / 2;
    expect(Math.cos(state.player.heading - toHer)).toBeCloseTo(1, 4);
  });

  test("to a workshop of the ant nest, Seven flies longer; the stunt loops are two loops in place of a trick", () => {
    const fly = (stand: "tree" | "mound", trick: Stunt | null) => {
      const state = createState(1, {});
      startLesson(state, [
        { kind: "visit", x: 480, y: 110, stand, ...(trick === null ? {} : { trick }) },
      ]);
      let turned = 0;
      let last = state.player.heading;
      let seconds = 0;
      let tricks = 0;
      while (state.over === null && state.tick < 20 * TICKS_PER_SECOND) {
        tricks += step(state, NO_INPUT).filter((event) => event.type === "seven-trick").length;
        const change = state.player.heading - last;
        turned += Math.atan2(Math.sin(change), Math.cos(change));
        last = state.player.heading;
        seconds = state.tick / TICKS_PER_SECOND;
      }
      return { turned: Math.abs(turned), seconds, tricks, won: state.over === "won" };
    };
    const tree = fly("tree", null);
    const long = fly("mound", null);
    const loops = fly("mound", "loops");
    expect(loops.won).toBe(true);
    expect(long.seconds - tree.seconds).toBeGreaterThan(
      FLIGHTS.mound.seconds - FLIGHTS.tree.seconds - 0.5,
    );
    // Two loops: he turns about two whole turns more than on the same flight without them.
    expect(loops.turned - long.turned).toBeGreaterThan(3 * Math.PI);
    expect(Math.abs(long.turned - tree.turned)).toBeLessThan(Math.PI);
    // The loops are his stunt: no trick before he lands.
    expect(loops.tricks).toBe(0);
  });

  test.each(
    TRICKS.flatMap((trick) =>
      (["mark", "mound", "brood"] as const).map((stand) => [trick, stand] as const),
    ),
  )(
    "the trick %s ends just before Seven reaches his place (%s), also after a long flight",
    (trick, stand) => {
      const state = createState(1, {});
      startLesson(state, [{ kind: "visit", x: 250, y: 20, stand, trick }]);
      let landed = 0;
      while (state.over === null && state.tick < 20 * TICKS_PER_SECOND) {
        for (const event of step(state, NO_INPUT)) {
          if (event.type === "seven-landed") landed = state.lesson!.stepTicks / TICKS_PER_SECOND;
        }
      }
      const ends = trickStart(trick, stand) + TRICK_SECONDS[trick];
      expect(ends).toBeLessThan(landed);
      expect(landed - ends).toBeLessThan(0.3);
    },
  );

  test("the step catch brings a bubble and aphids: after the catch, Seven shoots them with the rush", () => {
    const state = createState(1, {});
    startLesson(state, [
      { kind: "catch", drop: "rush", wave: { aphids: { count: 4, top: 150, width: 0.2 } } },
    ]);
    expect(state.loot.filter((piece) => piece.kind === "drop")).toHaveLength(1);
    expect(state.enemies.length).toBeGreaterThan(0);
    expect(lessonHint(state)).toBe("catchRush");
    // A bubble that Seven misses comes again.
    state.loot = [];
    step(state, NO_INPUT);
    expect(state.loot.some((piece) => piece.kind === "drop")).toBe(true);
    // He catches it: the hint asks him to shoot, and the step waits for the aphids.
    state.caughtDrops += 1;
    step(state, NO_INPUT);
    expect(state.lesson!.caught).toBe(true);
    expect(lessonHint(state)).toBe("shoot");
    expect(isLessonOver(state.lesson!)).toBe(false);
    for (const enemy of state.enemies) hurt(state, enemy, 1000, []);
    state.enemies = [];
    runUntil(state, () => isLessonOver(state.lesson!), 3);
    expect(isLessonOver(state.lesson!)).toBe(true);
  });

  test("the step catch without enemies: each drop has its own hint, and the catch ends the step", () => {
    const state = createState(1, {});
    startLesson(state, [
      { kind: "catch", drop: "charge" },
      { kind: "catch", drop: "spot" },
      { kind: "catch", drop: "shield" },
    ]);
    expect(state.enemies).toEqual([]);
    /** Seven flies into the bubble of the step: no enemies, thus no hint to shoot after the catch. */
    const catchBubble = (hint: string) => {
      expect(lessonHint(state)).toBe(hint);
      const bubble = state.loot.find((piece) => piece.kind === "drop")!;
      state.player.x = bubble.x;
      state.player.y = bubble.y;
      const before = state.lesson!.step;
      runUntil(state, () => state.lesson!.caught, 3);
      expect(lessonHint(state)).toBeNull();
      runUntil(state, () => state.lesson!.step > before, 3);
    };
    catchBubble("catchCharge");
    // Seven has all spots: first a raindrop falls on him, with no hint. It follows him when he flies away.
    expect(lessonHint(state)).toBeNull();
    expect(state.loot.some((piece) => piece.kind === "drop")).toBe(false);
    step(state, NO_INPUT);
    const splash = state.drops.find(({ look }) => look === "water")!;
    state.player.x += 300;
    step(state, NO_INPUT);
    expect(splash.speedX).toBeGreaterThan(0);
    runUntil(state, () => state.player.spots < PLAYER.spots, 3);
    step(state, NO_INPUT);
    catchBubble("catchSpot");
    catchBubble("catchShield");
    expect(isLessonOver(state.lesson!)).toBe(true);
  });

  test("the raindrop falls on Seven with a whistle: he cannot move until it hits him, then the bubble comes", () => {
    const state = createState(1, {});
    startLesson(state, [{ kind: "catch", drop: "spot" }]);
    const events: SimEvent[] = [];
    events.push(...step(state, NO_INPUT));
    expect(events).toContainEqual({ type: "drop-falling" });
    // He holds still: the scene takes his input.
    expect(sceneInput(state)).toEqual(NO_INPUT);
    expect(lessonHint(state)).toBeNull();
    const { x } = state.player;
    step(state, { ...NO_INPUT, moveX: 1 });
    expect(state.player.x).toBe(x);
    const hits: SimEvent[] = [];
    for (let tick = 0; tick < 4 * 120 && state.player.spots === PLAYER.spots; tick++)
      hits.push(...step(state, NO_INPUT).filter(({ type }) => type === "player-hit"));
    // The hit belongs to the lesson: it does not count for the bonus.
    expect(hits).toEqual([{ type: "player-hit", taught: true }]);
    step(state, NO_INPUT);
    // After the hit, he can move, and the bubble with the spot comes.
    expect(sceneInput(state)).toBeNull();
    expect(lessonHint(state)).toBe("catchSpot");
    expect(state.loot.some((piece) => piece.kind === "drop")).toBe(true);
  });

  test("the silk bomb gets its charge from a bubble, and a new bubble after a miss", () => {
    const state = createState(1, {});
    startLesson(state, [
      { kind: "silk", wave: { aphids: { count: 4, top: 150, width: 0.2 } }, chargeBubble: true },
    ]);
    expect(state.player.charges).toBe(0);
    expect(lessonHint(state)).toBe("catchCharge");
    expect(state.loot.filter((piece) => piece.kind === "drop")).toHaveLength(1);
    // He caught it: now the silk bomb.
    state.loot = [];
    state.player.charges = 1;
    expect(lessonHint(state)).toBe("silk");
    // He threw it and missed: no charge, no bomb, and a new bubble comes.
    state.player.charges = 0;
    step(state, NO_INPUT);
    expect(state.loot.filter((piece) => piece.kind === "drop")).toHaveLength(1);
    expect(lessonHint(state)).toBe("catchCharge");
  });

  test("brings the bubble of each wave after the lesson with its enemies, again after a miss, until Seven caught it", () => {
    const state = createState(1, WAVES.ants);
    startLesson(state, [], ["rush", "shield"]);
    const drops = () => state.loot.filter((piece) => piece.kind === "drop");
    // The lesson is the first wave: no bubble yet.
    step(state, NO_INPUT);
    expect(drops()).toHaveLength(0);
    expect(lessonHint(state)).toBeNull();
    state.round.number = 2;
    step(state, NO_INPUT);
    expect(drops()).toHaveLength(1);
    expect(lessonHint(state)).toBe("catchRush");
    // Missed: it comes again.
    state.loot = [];
    step(state, NO_INPUT);
    expect(drops()).toHaveLength(1);
    // Caught: no more bubbles in this wave.
    state.loot = [];
    state.caughtDrops += 1;
    step(state, NO_INPUT);
    step(state, NO_INPUT);
    expect(drops()).toHaveLength(0);
    expect(lessonHint(state)).toBeNull();
    // The next wave brings the shield. After the last bubble, none.
    state.round.number = 3;
    step(state, NO_INPUT);
    expect(lessonHint(state)).toBe("catchShield");
    state.round.number = 4;
    state.loot = [];
    step(state, NO_INPUT);
    expect(drops()).toHaveLength(0);
  });

  test("has no scene input outside of the visit", () => {
    expect(sceneInput(createState())).toBeNull();
    // Without a shop, there is nothing to leave.
    const state = createState();
    leaveShop(state);
    expect(secondsSinceLeft(state)).toBeNull();
    expect(departed(state)).toBe(false);
  });

  test("in the journey, Seven glides to his start first, his head in his way, then he looks up", () => {
    const state = createState(1, {});
    startLesson(state, [{ kind: "visit", x: 410, y: 120 }]);
    const start = { x: state.player.x, y: state.player.y };
    // The level before ended at the left.
    state.player.x = -500;
    state.player.y = 150;
    const way = Math.atan2(start.y - 150, start.x + 500) - Math.PI / 2;
    for (let tick = 0; tick < TICKS_PER_SECOND / 2; tick++) step(state, NO_INPUT);
    expect(Math.cos(state.player.heading - way)).toBeGreaterThan(0.99);
    runUntil(state, () => state.lesson!.stepTicks >= VISIT.turn.from * TICKS_PER_SECOND - 1);
    expect(Math.hypot(state.player.x - start.x, state.player.y - start.y)).toBeLessThan(
      VISIT.glide.near + 1,
    );
    expect(Math.cos(state.player.heading)).toBeGreaterThan(0.99);
  });

  test("in the journey, Seven leaves the shop: he takes off, looks up, and the flight goes on", () => {
    const state = createState(1, {});
    startLesson(state, [{ kind: "visit", x: 410, y: 120 }]);
    runUntil(state, () => state.player.perched);
    expect(secondsSinceLeft(state)).toBeNull();
    leaveShop(state);
    expect(state.player.perched).toBe(false);
    expect(secondsSinceLeft(state)).toBe(0);
    const place = { x: state.player.x, y: state.player.y };
    runUntil(state, () => departed(state));
    // He stays where he is, and looks up, in the direction of the flight.
    expect(state.player).toMatchObject(place);
    expect(Math.cos(state.player.heading)).toBeGreaterThan(0.99);
  });
});
