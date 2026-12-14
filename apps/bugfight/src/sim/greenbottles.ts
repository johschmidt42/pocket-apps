import { EGG_CLUSTER, GREENBOTTLE, type GreenbottleGroup } from "../content/flies.ts";
import { clamp } from "./curves.ts";
import { ABOVE_FIELD, joinFight, setState, ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Eggcluster, Enemy, GameState, Greenbottle, Side } from "./state.ts";

// The greenbottle ("Schmeißfliege"): a bomber. The flies come in from the top in a V, turn to one side and leave the field.
// Then they cross it in a line, high over Seven, from one side to the other and back. Their egg clusters fall in a carpet
// of columns: the lanes between the columns are free. One column is over the place that Seven had at the start of the run:
// he must move. The eggs are in `egg-clusters.ts`. See `GREENBOTTLE` in `content/flies.ts`.

/** A run is never higher than this: the fly stays in the picture. */
const HIGHEST = FIELD.height / 2 - 55;
/** Over the side edge of the field, where a run starts and ends. */
const EDGE = FIELD.width / 2 + GREENBOTTLE.turnX;
/** They dive in at this height before they turn to the side. */
const DIVE_TO = 60;
/** It sways up and down on its run by this much. */
const SWAY = 9;
/** The first run starts this long after the start of the wave. */
const FIRST_RUN_SECONDS = 4.1;

/** The height of a run of the fly at this place of the line. */
function heightOf(group: GreenbottleGroup, slot: number, run: number): number {
  const { heights } = GREENBOTTLE;
  return Math.min(group.top + (heights[(slot + run) % heights.length] ?? 0), HIGHEST);
}

/** Adds the greenbottles of a wave to the list. They wait over the top edge, in a V. */
export function addGreenbottles(group: GreenbottleGroup, enemies: Enemy[]): void {
  const middle = (group.count - 1) / 2;
  for (let slot = 0; slot < group.count; slot++) {
    // The first one flies at the tip of the V, the others by turns at its left and its right.
    const x = (slot - middle) * 120 - 220;
    enemies.push({
      kind: "greenbottle",
      id: enemies.length + 1,
      x,
      y: ABOVE_FIELD,
      prevX: x,
      prevY: ABOVE_FIELD,
      hitPoints: GREENBOTTLE.hitPoints,
      state: "waiting",
      stateTicks: 0,
      delayTicks: ticksOf(0.3 + Math.abs(slot - middle) * GREENBOTTLE.entryGapSeconds),
      gasTicks: 0,
      slot,
      side: 1,
      run: 0,
      height: heightOf(group, slot, 0),
      lineTicks: 0,
      targets: [],
      aimX: 0,
      aimY: -1,
    });
  }
}

/** Turns the direction of the fly to a point, at most `entryTurn`, and flies it on for one tick. */
function steer(fly: Greenbottle, x: number, y: number): void {
  const heading = Math.atan2(fly.aimY, fly.aimX);
  const wanted = Math.atan2(y - fly.y, x - fly.x);
  const turn = Math.atan2(Math.sin(wanted - heading), Math.cos(wanted - heading));
  const most = GREENBOTTLE.entryTurn * TICK_SECONDS;
  const next = heading + clamp(turn, -most, most);
  fly.aimX = Math.cos(next);
  fly.aimY = Math.sin(next);
  fly.x += fly.aimX * GREENBOTTLE.entrySpeed * TICK_SECONDS;
  fly.y += fly.aimY * GREENBOTTLE.entrySpeed * TICK_SECONDS;
}

/**
 * The places of the clusters of one fly in its run. The columns of the carpet are `columnGap` apart, and one is over
 * `anchorX`. The `count` flies of the line share them by turns: the fly `place` takes each `count`th column.
 */
export function columnsOf(anchorX: number, place: number, count: number, side: Side): number[] {
  const { columnGap, edgeKeep } = GREENBOTTLE;
  const most = FIELD.width / 2 - edgeKeep;
  const first = Math.ceil((-most - anchorX) / columnGap);
  const last = Math.floor((most - anchorX) / columnGap);
  const columns: number[] = [];
  for (let column = first; column <= last; column++) {
    if ((((column - place) % count) + count) % count === 0)
      columns.push(anchorX + column * columnGap);
  }
  return side === 1 ? columns : columns.reverse();
}

/** Starts the next run of a fly at the edge. The first fly of a run fixes the columns for the whole line. */
function startRun(state: GameState, fly: Greenbottle, group: GreenbottleGroup): void {
  const carpet = state.attacks.greenbottle;
  fly.run += 1;
  if (fly.run > carpet.run) {
    carpet.run = fly.run;
    carpet.anchorX = state.player.x;
  }
  const line = state.enemies.filter(
    (enemy): enemy is Greenbottle => enemy.kind === "greenbottle" && enemy.hitPoints > 0,
  );
  const place = Math.max(
    line.findIndex((other) => other.id === fly.id),
    0,
  );
  fly.height = heightOf(group, fly.slot, fly.run);
  fly.targets = columnsOf(carpet.anchorX, place, Math.max(line.length, 1), fly.side);
  fly.x = -fly.side * EDGE;
  fly.y = fly.height;
  fly.prevX = fly.x;
  fly.prevY = fly.y;
  fly.aimX = fly.side;
  fly.aimY = 0;
  setState(fly, "running");
}

/** An egg cluster falls out of the fly. */
function dropCluster(state: GameState, fly: Greenbottle, events: SimEvent[]): void {
  const cluster: Eggcluster = {
    kind: "eggcluster",
    id: 0,
    x: fly.x,
    y: fly.y - 12,
    prevX: fly.x,
    prevY: fly.y - 12,
    hitPoints: EGG_CLUSTER.hitPoints,
    state: "falling",
    stateTicks: 0,
    delayTicks: 0,
    gasTicks: 0,
    fallSpeed: EGG_CLUSTER.fallSpeed,
  };
  joinFight(state, [cluster]);
  events.push({ type: "egg-drop", x: fly.x, y: fly.y });
}

/** Moves one greenbottle for one tick. */
export function moveGreenbottle(
  state: GameState,
  fly: Greenbottle,
  group: GreenbottleGroup,
  events: SimEvent[],
): void {
  switch (fly.state) {
    case "waiting":
      if (fly.stateTicks >= fly.delayTicks) setState(fly, "entering");
      return;
    case "entering": {
      // It dives in, then it turns to the side and leaves the field.
      const dives = fly.y > DIVE_TO + 160 && fly.stateTicks < ticksOf(0.75);
      steer(fly, dives ? fly.x + 60 : EDGE + 200, dives ? DIVE_TO : fly.height);
      if (fly.x < EDGE) return;
      fly.side = -1;
      // They come out of the V at different times: the line starts at a fixed time.
      fly.lineTicks = Math.max(
        state.round.startTick +
          ticksOf(FIRST_RUN_SECONDS + (fly.slot * GREENBOTTLE.lineGap) / GREENBOTTLE.runSpeed) -
          ticksOf(GREENBOTTLE.turnSeconds) -
          state.tick,
        0,
      );
      setState(fly, "turning");
      return;
    }
    case "turning":
      if (fly.stateTicks < ticksOf(GREENBOTTLE.turnSeconds) + fly.lineTicks) return;
      fly.lineTicks = 0;
      startRun(state, fly, group);
      return;
    case "running":
    case "opening": {
      fly.x += fly.side * GREENBOTTLE.runSpeed * TICK_SECONDS;
      fly.y = fly.height + Math.sin((state.tick + fly.slot * 50) * TICK_SECONDS * 2.6) * SWAY;
      const [target] = fly.targets;
      if (target !== undefined) {
        const left = (target - fly.x) * fly.side;
        if (fly.state === "running" && left <= GREENBOTTLE.openSeconds * GREENBOTTLE.runSpeed)
          setState(fly, "opening");
        if (left <= 0) {
          fly.targets.shift();
          dropCluster(state, fly, events);
          setState(fly, "running");
        }
      }
      if (fly.x * fly.side < EDGE) return;
      fly.side = fly.side === 1 ? -1 : 1;
      setState(fly, "turning");
      return;
    }
  }
}

/** The bomb bay is open: a hit hurts the fly more. */
export function greenbottleDamage(fly: Greenbottle, damage: number): number {
  return fly.state === "opening" ? damage * GREENBOTTLE.openDamage : damage;
}

/** The carpet before the first run. */
export function firstCarpet(): { run: number; anchorX: number } {
  return { run: 0, anchorX: 0 };
}
