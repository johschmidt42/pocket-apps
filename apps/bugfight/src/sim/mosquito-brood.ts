import { EGG_RAFT, HATCHLING, MOSQUITO_DOUBLE, WRIGGLER } from "../content/giantmosquito.ts";
import { clamp, smooth } from "./curves.ts";
import { aimAt, joinFight, OUT_OF_FIELD, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { dancerAt, slotX } from "./mosquito-mirror.ts";
import { random } from "./random.ts";
import type {
  EggRaft,
  GameState,
  GiantMosquito,
  Hatchling,
  MirrorPlace,
  MosquitoDouble,
  Wriggler,
} from "./state.ts";
import { aimPointOf } from "./target.ts";

/**
 * The children and the doubles of the giant mosquito (`giantmosquito.ts`): her rafts of eggs, the larvae that jerk out of
 * them, the young mosquitoes that climb out of the larvae, and her doubles in the mist. See `EGG_RAFT`, `WRIGGLER`,
 * `HATCHLING` and `MOSQUITO_DOUBLE` in `content/giantmosquito.ts`.
 */

/** None of them is there at the start of the fight. */
export function addNoBrood(): void {
  // Nothing to add.
}

/** The fields that each new member has. `joinFight()` gives it its id. */
const newMember = ({ x, y }: Point, hitPoints: number) => ({
  id: 0,
  x,
  y,
  prevX: x,
  prevY: y,
  hitPoints,
  stateTicks: 0,
  delayTicks: 0,
  gasTicks: 0,
});

/** The sound and the rings of something that falls into the water or climbs out of it. */
function ring(events: SimEvent[], { x, y }: Point, size: number): void {
  events.push({ type: "water-ring", x, y, size });
}

/** Takes these members out of the fight, without a death. */
function remove(state: GameState, gone: readonly { id: number }[]): void {
  if (gone.length === 0) return;
  const ids = new Set(gone.map(({ id }) => id));
  state.enemies = state.enemies.filter((enemy) => !ids.has(enemy.id));
}

/** A raft drops out of her onto the water. */
export function layRaft(state: GameState, at: Point, events: SimEvent[]): void {
  const raft: EggRaft = {
    kind: "eggraft",
    ...newMember(at, EGG_RAFT.hitPoints),
    state: "falling",
    speedX: (at.x > 0 ? -1 : 1) * EGG_RAFT.drift,
    turn: random(state) * 2 * Math.PI,
  };
  joinFight(state, [raft]);
  events.push({ type: "giant-mosquito-raft", x: at.x, y: at.y });
}

/** The seconds in which a raft falls out of her. */
export const FALL_SECONDS = 0.35;

/** A raft for one tick: it falls on the water, drifts and turns slowly. */
export function moveEggRaft(raft: EggRaft, events: SimEvent[]): void {
  if (raft.state === "falling" && raft.stateTicks >= ticksOf(FALL_SECONDS)) {
    setState(raft, "swimming");
    ring(events, raft, 1.1);
  }
  raft.x += raft.speedX * TICK_SECONDS;
  raft.turn += 0.25 * TICK_SECONDS;
}

/** How near a raft is to its hatching, from 0 to 1. It trembles more and more. */
export function ripeness(raft: EggRaft): number {
  return raft.state === "swimming"
    ? Math.min((raft.stateTicks * TICK_SECONDS) / EGG_RAFT.hatchSeconds, 1)
    : 0;
}

/** The larvae and the young mosquitoes that live now. */
const broodSize = (state: GameState) =>
  state.enemies.filter(({ kind }) => kind === "wriggler" || kind === "hatchling").length;

/** The rafts for one tick (`startAttacks` of their kind): the larvae jerk out of a ripe one. */
export function raftsHatch(state: GameState, rafts: readonly EggRaft[], events: SimEvent[]): void {
  const ripe = rafts.filter((raft) => ripeness(raft) >= 1);
  remove(state, ripe);
  for (const raft of ripe) {
    const count = Math.min(EGG_RAFT.larvae, Math.max(WRIGGLER.most - broodSize(state), 0));
    const members = Array.from({ length: count }, (_, number) => newWriggler(state, raft, number));
    joinFight(state, members);
    events.push({ type: "giant-mosquito-hatch", x: raft.x, y: raft.y });
    ring(events, raft, 1.4);
  }
}

/** A larva dives out of its raft. The larvae spread to all sides, more to the sides than down. */
function newWriggler(state: GameState, raft: Point, number: number): Wriggler {
  const turn = ((number + 0.3 + random(state) * 0.4) / EGG_RAFT.larvae) * 2 * Math.PI;
  const toX = raft.x + Math.cos(turn) * WRIGGLER.reach;
  const toY = raft.y + Math.sin(turn) * WRIGGLER.reach * 0.5;
  const wide = FIELD.width / 2 - 90;
  const way = { x: clamp(toX, -wide, wide), y: clamp(toY, -120, 250) };
  const length = Math.max(Math.hypot(way.x - raft.x, way.y - raft.y), 1);
  return {
    kind: "wriggler",
    ...newMember(raft, WRIGGLER.hitPoints),
    state: "swimming",
    fromX: raft.x,
    fromY: raft.y,
    toX: way.x,
    toY: way.y,
    aimX: (way.x - raft.x) / length,
    aimY: (way.y - raft.y) / length,
  };
}

/** The last part of its way in which a larva comes up from the deep. */
const UP_PART = 0.75;

/** How deep a larva is under the water: deep while it swims, at the surface while it hangs. */
export function wrigglerUnder(larva: Wriggler): number {
  if (larva.state !== "swimming") return 0;
  const part = (larva.stateTicks * TICK_SECONDS) / WRIGGLER.swimSeconds;
  return 1 - smooth((part - UP_PART) / (1 - UP_PART));
}

/** A larva for one tick: it jerks through the water, then it hangs under the surface. */
export function moveWriggler(larva: Wriggler, events: SimEvent[]): void {
  if (larva.state !== "swimming") return;
  const { swimSeconds, jerks } = WRIGGLER;
  const part = Math.min((larva.stateTicks * TICK_SECONDS) / swimSeconds, 1);
  // Each jerk is fast at its start: then it glides.
  const jerk = part * jerks;
  const way = (Math.floor(jerk) + 1 - (1 - (jerk % 1)) ** 3) / jerks;
  larva.x = larva.fromX + (larva.toX - larva.fromX) * Math.min(way, 1);
  larva.y = larva.fromY + (larva.toY - larva.fromY) * Math.min(way, 1);
  if (part < 1) return;
  setState(larva, "hanging");
  ring(events, larva, 0.6);
}

/** The larvae for one tick: a young mosquito climbs out of one that hung long enough. */
export function wrigglersHatch(
  state: GameState,
  larvae: readonly Wriggler[],
  events: SimEvent[],
): void {
  const ripe = larvae.filter(
    (larva) => larva.state === "hanging" && larva.stateTicks >= ticksOf(WRIGGLER.hangSeconds),
  );
  remove(state, ripe);
  for (const larva of ripe) {
    const young: Hatchling = {
      kind: "hatchling",
      ...newMember(larva, HATCHLING.hitPoints),
      state: "drying",
      fromY: larva.y,
      aimX: 0,
      aimY: -1,
    };
    joinFight(state, [young]);
    events.push({ type: "giant-mosquito-fly", x: larva.x, y: larva.y });
    ring(events, larva, 0.6);
  }
}

/** A young mosquito for one tick: it dries its wings, flies up, turns to Seven, blinks and stings. */
export function moveHatchling(state: GameState, young: Hatchling, events: SimEvent[]): void {
  const { drySeconds, riseSeconds, rise, aimSeconds, warnSeconds, speed } = HATCHLING;
  switch (young.state) {
    case "waiting":
      return;
    case "drying":
      if (young.stateTicks >= ticksOf(drySeconds)) setState(young, "rising");
      return;
    case "rising": {
      const part = Math.min((young.stateTicks * TICK_SECONDS) / riseSeconds, 1);
      young.y = young.fromY + (Math.min(young.fromY + rise, 330) - young.fromY) * smooth(part);
      aimAt(young, aimPointOf(state, young));
      if (part >= 1) setState(young, "aiming");
      return;
    }
    case "aiming":
      aimAt(young, aimPointOf(state, young));
      if (young.stateTicks >= ticksOf(aimSeconds)) setState(young, "warning");
      return;
    case "warning":
      if (young.stateTicks < ticksOf(warnSeconds)) return;
      setState(young, "stinging");
      events.push({ type: "giant-mosquito-dart", x: young.x, y: young.y });
      return;
    case "stinging":
      young.x += young.aimX * speed * TICK_SECONDS;
      young.y += young.aimY * speed * TICK_SECONDS;
      return;
  }
}

/** The young mosquitoes for one tick: one that flew out of the field is gone. */
export function hatchlingsLeave(state: GameState, young: readonly Hatchling[]): void {
  remove(
    state,
    young.filter(
      ({ x, y }) =>
        Math.abs(x) > FIELD.width / 2 + OUT_OF_FIELD ||
        Math.abs(y) > FIELD.height / 2 + OUT_OF_FIELD,
    ),
  );
}

/** Her doubles come out of the mist, at these places. */
export function raiseDoubles(
  state: GameState,
  boss: GiantMosquito,
  places: readonly MirrorPlace[],
): void {
  const members = places.map((place): MosquitoDouble => ({
    kind: "mosquitodouble",
    ...newMember({ x: slotX(place.slot), y: boss.homeY }, MOSQUITO_DOUBLE.hitPoints),
    state: "dancing",
    place,
    aimX: 0,
    aimY: -1,
  }));
  joinFight(state, members);
}

/** The doubles that are not on their way out. */
export function livingDoubles(state: GameState): MosquitoDouble[] {
  return state.enemies.filter(
    (enemy): enemy is MosquitoDouble => enemy.kind === "mosquitodouble" && enemy.state !== "fading",
  );
}

/** The mist takes all doubles away. */
export function fadeDoubles(state: GameState): void {
  for (const double of livingDoubles(state)) setState(double, "fading");
}

/** A double for one tick: it does the same as the real one. She moved before it: it comes later in the list. */
export function moveDouble(state: GameState, double: MosquitoDouble): void {
  if (double.state === "fading") return;
  const boss = state.enemies.find(
    (enemy): enemy is GiantMosquito => enemy.kind === "giantmosquito",
  );
  if (
    boss === undefined ||
    (boss.state !== "dancing" && boss.state !== "posing" && boss.state !== "thrusting")
  )
    return;
  if (double.state !== boss.state) setState(double, boss.state);
  dancerAt(boss, double);
}

/** The seconds in which the mist takes a double away. */
export const DOUBLE_FADE_SECONDS = 0.5;

/** The doubles for one tick: one that faded out is gone. */
export function doublesLeave(state: GameState, doubles: readonly MosquitoDouble[]): void {
  remove(
    state,
    doubles.filter(
      (double) => double.state === "fading" && double.stateTicks >= ticksOf(DOUBLE_FADE_SECONDS),
    ),
  );
}

/** A double bursts: a ring of midges flies apart, and its mark goes out. */
export function doubleDied(state: GameState, double: MosquitoDouble): void {
  const { x, y, place } = double;
  for (const enemy of state.enemies)
    if (enemy.kind === "giantmosquito")
      enemy.marks = enemy.marks.filter(({ slot, ticks, at }) => slot !== place.slot || ticks >= at);
  const { midges, speed, midgeRadius } = MOSQUITO_DOUBLE;
  const first = random(state) * 2 * Math.PI;
  for (let index = 0; index < midges; index++) {
    const turn = first + (index / midges) * 2 * Math.PI;
    state.drops.push({
      x,
      y,
      prevX: x,
      prevY: y,
      speedX: Math.cos(turn) * speed,
      speedY: Math.sin(turn) * speed,
      radius: midgeRadius,
      look: "midge",
    });
  }
}
