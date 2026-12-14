import { IRON_WOODLOUSE as BOSS } from "../content/ironwoodlouse.ts";
import { breakPlate, plateCircles } from "./iron-armor.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import type { GameState, IronPart, IronWoodlouse } from "./state.ts";

// The plates of the Iron Woodlouse that fly as discs, and its old shells (`ironwoodlouse.ts`). Both are enemies, so that the
// stones of Seven hit them. A disc flies in a loop to the place of Seven and back. An old shell lies on the floor: it stops
// the stones, and the needles of rust too. See `discs` and `shell` in `IRON_WOODLOUSE`.

/** A wave of the Iron Woodlouse has no flying plates and no shells at its start: they come in the fight. */
export function addIronParts(): void {
  // Nothing to add.
}

/** The Iron Woodlouse in the field. */
export function ironBossOf(state: GameState): IronWoodlouse | undefined {
  return state.enemies.find((enemy): enemy is IronWoodlouse => enemy.kind === "ironwoodlouse");
}

/** The middle of its plate with this number now. */
export function plateAt(boss: IronWoodlouse, plate: number): Point {
  return plateCircles(boss)[plate] ?? boss;
}

/** It throws one of its plates at Seven. */
export function throwPlate(state: GameState, boss: IronWoodlouse, number: number): Point | null {
  const plate = boss.plates[number];
  if (plate === undefined) return null;
  plate.away = true;
  const from = plateAt(boss, number);
  const { player } = state;
  state.enemies.push({
    kind: "ironpart",
    id: state.nextId,
    ...{ x: from.x, y: from.y, prevX: from.x, prevY: from.y },
    hitPoints: Math.max(BOSS.plates.hitPoints - plate.wear, 1),
    state: "flying",
    ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    plate: number,
    ...{ fromX: from.x, fromY: from.y, toX: player.x, toY: player.y - BOSS.discs.over },
    side: from.x >= player.x ? 1 : -1,
    spin: 0,
  });
  state.nextId += 1;
  return from;
}

/** One half of its old shell slips off and lies in the arena. With too many, the oldest one is gone. */
export function dropShell(state: GameState, at: Point, half: number): void {
  const old = state.enemies.filter((enemy) => enemy.kind === "ironpart" && enemy.state === "lying");
  const over = old.length >= BOSS.shell.most ? old[0]?.id : undefined;
  state.enemies = state.enemies.filter(({ id }) => id !== over);
  state.enemies.push({
    kind: "ironpart",
    id: state.nextId,
    ...{ x: at.x, y: at.y, prevX: at.x, prevY: at.y },
    hitPoints: BOSS.shell.hitPoints,
    state: "lying",
    ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    plate: half,
    ...{ fromX: at.x, fromY: at.y, toX: at.x, toY: at.y },
    side: 1,
    spin: 0,
  });
  state.nextId += 1;
}

/** The place of a disc in its loop, at the part `part` (0 to 1): out on the one side, back to its plate on the other. */
export function discPlace(disc: IronPart, home: Point, part: number): Point {
  const t = Math.min(part, 1);
  const way = { x: disc.toX - disc.fromX, y: disc.toY - disc.fromY };
  const far = Math.max(Math.hypot(way.x, way.y), 1);
  const out = Math.sin(Math.PI * t);
  const wide = Math.sin(2 * Math.PI * t) * BOSS.discs.wide * disc.side;
  // It comes back to the place of its plate now: the boss can walk in the meantime.
  return {
    x: disc.fromX + (home.x - disc.fromX) * t + way.x * out - (way.y / far) * wide,
    y: disc.fromY + (home.y - disc.fromY) * t + way.y * out + (way.x / far) * wide,
  };
}

/** Moves a disc or a shell for one tick. */
export function moveIronPart(state: GameState, part: IronPart): void {
  if (part.state === "lying") {
    catchNeedles(state, part);
    return;
  }
  const boss = ironBossOf(state);
  const home = boss === undefined ? { x: part.fromX, y: part.fromY } : plateAt(boss, part.plate);
  const place = discPlace(part, home, part.stateTicks / ticksOf(BOSS.discs.flySeconds));
  part.x = place.x;
  part.y = place.y;
  part.spin += 2 * Math.PI * BOSS.discs.spin * TICK_SECONDS * part.side;
}

/** An old shell is a cover for Seven: the needles of rust stick in it. Not after it burst in this tick. */
function catchNeedles(state: GameState, shell: IronPart): void {
  if (!state.enemies.includes(shell)) return;
  state.drops = state.drops.filter(
    (drop) =>
      drop.look !== "rust" || Math.hypot(drop.x - shell.x, drop.y - shell.y) > BOSS.shell.radius,
  );
}

/** The discs that are back: their plates are in their places again, with the wear of the hits in the air. */
export function partsLeave(state: GameState, events: SimEvent[]): void {
  const boss = ironBossOf(state);
  const back = (enemy: GameState["enemies"][number]): enemy is IronPart =>
    enemy.kind === "ironpart" &&
    enemy.state === "flying" &&
    (boss === undefined || enemy.stateTicks >= ticksOf(BOSS.discs.flySeconds));
  for (const disc of state.enemies.filter(back)) {
    if (boss !== undefined) takeBack(boss, disc);
    events.push({ type: "iron-catch", x: disc.x, y: disc.y });
  }
  state.enemies = state.enemies.filter((enemy) => !back(enemy));
}

function takeBack(boss: IronWoodlouse, disc: IronPart): void {
  const plate = boss.plates[disc.plate];
  if (plate === undefined) return;
  plate.away = false;
  plate.wear = Math.min(BOSS.plates.hitPoints - disc.hitPoints, BOSS.plates.hitPoints - 1);
}

/** All discs jump back to their places, for its cry of rage. `partsLeave()` takes them out of the field in the next tick. */
export function callDiscsBack(state: GameState, boss: IronWoodlouse): void {
  const discs = state.enemies.filter(
    (enemy): enemy is IronPart => enemy.kind === "ironpart" && enemy.state === "flying",
  );
  for (const disc of discs) {
    takeBack(boss, disc);
    // A blast can be the reason: it goes through the enemies now, thus nothing leaves their list here.
    disc.stateTicks = ticksOf(BOSS.discs.flySeconds);
  }
  for (const plate of boss.plates) plate.away = false;
}

/** Seven shot a disc: its plate is lost. An old shell bursts. */
export function ironPartDied(state: GameState, part: IronPart): void {
  if (part.state === "lying") return;
  const boss = ironBossOf(state);
  const plate = boss?.plates[part.plate];
  if (boss === undefined || plate === undefined) return;
  // Enough plates are gone: it takes this one up from the floor again.
  if (!breakPlate(boss, plate, part, [])) takeBack(boss, { ...part, hitPoints: 1 });
}

/** The radius of a part for the stones: an old shell is larger than a disc. */
export function ironPartRadius(part: IronPart): number {
  return part.state === "lying" ? BOSS.shell.radius : BOSS.discs.radius;
}
