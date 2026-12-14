import { Group } from "three";
import { DEATHWATCH as BOSS } from "../content/deathwatch.ts";
import { deathwatchOf } from "../sim/deathwatch.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import type { Deathwatch, GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { showBarrel } from "./deathwatch-barrel-view.ts";
import { showClock, showFace, showRings } from "./deathwatch-clock-view.ts";
import { createDeathwatchEnd } from "./deathwatch-end-view.ts";
import { FILLS, frameOf } from "./deathwatch-painter.ts";
import { showCork, showPendulum } from "./deathwatch-pendulum-view.ts";
import { CLOCK_REACH } from "./deathwatch-wood.ts";
import { createDeathwatchSheets, type DeathwatchSheets } from "./deathwatch-sheets.ts";

/**
 * All that the Deathwatch (`sim/deathwatch.ts`) has besides its body: its barrel, its clock, its pendulum, the rings of shock,
 * the hearts and the stars over its head, and the cuckoo at its end. All are painted pictures in a few draw calls.
 */
export type DeathwatchView = {
  /** What lies on the floor, under the dark of the cellar. */
  floor: Group;
  object: Group;
  update: (
    state: GameState,
    moment: { alpha: number; seconds: number; events: readonly SimEvent[] },
  ) => void;
  reset: () => void;
  dispose: () => void;
};

/** The hearts that rise from its head while it is in love. */
function showHearts(sheets: DeathwatchSheets, boss: Deathwatch, at: Point, time: number): void {
  for (let index = 0; index < 4; index++) {
    const part = (time * 0.62 + index / 4) % 1;
    const size = (9 + 13 * Math.sin(Math.PI * Math.min(part * 1.3, 1))) / FILLS;
    sheets.top.add({
      x: at.x + boss.aimX * 30 + Math.sin(part * 7 + index * 2) * 26 + (index - 1.5) * 18,
      y: at.y + boss.aimY * 20 + 26 + 92 * part,
      wide: size,
      high: size,
      turn: Math.sin(time * 4 + index) * 0.25,
      frame: frameOf("heart"),
      alpha: Math.min((1 - part) * 3, 1),
    });
  }
}

/** The stars around its head while it is dizzy or stuck. */
function showStars(sheets: DeathwatchSheets, boss: Deathwatch, at: Point, time: number): void {
  for (let index = 0; index < 4; index++) {
    const angle = time * 4.4 + (index * Math.PI) / 2;
    const deep = Math.sin(angle);
    const size = (12 - 3.5 * deep) / FILLS;
    sheets.top.add({
      x: at.x + boss.aimX * 48 + Math.cos(angle) * 58,
      y: at.y + boss.aimY * 48 + 12 + deep * 17,
      wide: size,
      high: size,
      turn: time * 3 + index,
      frame: frameOf("star"),
      alpha: 0.95,
    });
  }
}

export function createDeathwatchView(): DeathwatchView {
  const floor = new Group();
  floor.name = "deathwatch-floor";
  const object = new Group();
  object.name = "deathwatch";
  let made: ReturnType<typeof createDeathwatchSheets> | null = null;
  const end = createDeathwatchEnd();
  /** The places at which its head broke out of the barrel. */
  const broken = new Set<number>();
  let disc: Point | null = null;

  const showBoss = (
    sheets: DeathwatchSheets,
    state: GameState,
    boss: Deathwatch,
    alpha: number,
    time: number,
  ) => {
    const at = between(boss, alpha);
    showFace(sheets, boss);
    showClock(sheets, state, boss, time);
    showRings(sheets, boss.rings, alpha, time);
    if (boss.out > 0.5) broken.add(boss.place);
    disc = null;
    for (const part of state.enemies) {
      if (part.kind !== "deathwatchpart") continue;
      const place = between(part, alpha);
      if (part.role === "barrel") showBarrel(sheets, state, boss, place, broken, time);
      if (part.role === "cork") showCork(sheets, part, place);
      if (part.role !== "disc") continue;
      showPendulum(sheets, boss, part, place);
      disc = { x: place.x, y: place.y };
    }
    if (boss.state === "lovesick") showHearts(sheets, boss, at, time);
    if (boss.state === "dizzy" || boss.state === "stuck") showStars(sheets, boss, at, time);
  };

  const reset = () => {
    broken.clear();
    disc = null;
    end.reset();
  };

  return {
    floor,
    object,
    update(state, { alpha, seconds, events }) {
      const boss = deathwatchOf(state);
      if (boss === undefined && made === null) return;
      made ??= createDeathwatchSheets(floor, object);
      const { sheets } = made;
      for (const event of events) {
        if (event.type === "deathwatch-burst") end.burst(event);
        if (event.type === "enemy-died" && event.kind === "deathwatch") end.die(event, disc);
      }
      const all = Object.values(sheets);
      for (const batch of all) batch.begin();
      const time = state.tick * TICK_SECONDS;
      if (boss === undefined) {
        const { x, y } = BOSS.clock;
        if (disc !== null)
          sheets.floor.add({ x, y, wide: CLOCK_REACH, high: CLOCK_REACH, dark: 0.45 });
      } else if (boss.state === "waiting") reset();
      else showBoss(sheets, state, boss, alpha, time);
      end.show(sheets, seconds, time);
      for (const batch of all) batch.end();
    },
    reset,
    dispose() {
      made?.dispose();
      made = null;
    },
  };
}
