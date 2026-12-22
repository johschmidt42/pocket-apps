import { MANTIS, MANTIS_NYMPH as NYMPH, OOTHECA } from "../content/mantis.ts";
import { clamp } from "./curves.ts";
import { joinFight, OUT_OF_FIELD, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { GameState, Mantis, MantisNymph, Ootheca } from "./state.ts";
import { aimPointOf } from "./target.ts";

/**
 * The brood of the praying mantis (`mantis.ts`): her egg cases and the nymphs that hatch out of them. See `OOTHECA` and
 * `MANTIS_NYMPH` in `content/mantis.ts`. A real egg case of a mantis is a ball of foam that gets hard on a stem, and
 * hundreds of tiny nymphs come out of it at once.
 */

/** None of them is there at the start of the fight. */
export function addNoMantisBrood(): void {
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

/** The egg cases in the fight. */
export function oothecasOf(state: GameState): Ootheca[] {
  return state.enemies.filter((enemy): enemy is Ootheca => enemy.kind === "ootheca");
}

/** She lays an egg case on her stem, behind her: it grows while she lays it. */
export function layOotheca(
  state: GameState,
  boss: Mantis,
  nymphs: number,
  events: SimEvent[],
): void {
  const { behind } = MANTIS.eggs;
  const at = { x: boss.x - boss.aimX * behind, y: boss.y - boss.aimY * behind };
  const ootheca: Ootheca = {
    kind: "ootheca",
    ...newMember(at, OOTHECA.hitPoints),
    state: "growing",
    aimX: boss.aimX,
    aimY: boss.aimY,
    nymphs,
  };
  joinFight(state, [ootheca]);
  events.push({ type: "mantis-lay", x: at.x, y: at.y });
}

/** How ripe an egg case is, from 0 (fresh) to 1 (it hatches now). */
export function ripeOf(ootheca: Ootheca): number {
  if (ootheca.state !== "ripening") return 0;
  return clamp(ootheca.stateTicks / ticksOf(OOTHECA.hatchSeconds), 0, 1);
}

/** True while an egg case trembles: its nymphs come soon. */
export function isTrembling(ootheca: Ootheca): boolean {
  return ripeOf(ootheca) > 1 - OOTHECA.trembleSeconds / OOTHECA.hatchSeconds;
}

/** An egg case for one tick: it gets hard, then it ripens, then the nymphs come out. */
export function moveOotheca(state: GameState, ootheca: Ootheca, events: SimEvent[]): void {
  if (ootheca.state === "growing") {
    if (ootheca.stateTicks >= ticksOf(MANTIS.eggs.laySeconds)) setState(ootheca, "ripening");
    return;
  }
  if (ootheca.state !== "ripening" || ripeOf(ootheca) < 1) return;
  hatch(state, ootheca, events);
}

/** The nymphs come out of the egg case in a fan to Seven. The egg case is gone: only its foam stays on the stem. */
function hatch(state: GameState, ootheca: Ootheca, events: SimEvent[]): void {
  const atSeven = Math.atan2(state.player.y - ootheca.y, state.player.x - ootheca.x);
  const nymphs = Array.from({ length: ootheca.nymphs }, (_, number): MantisNymph => {
    const part = ootheca.nymphs > 1 ? number / (ootheca.nymphs - 1) - 0.5 : 0;
    const angle = atSeven + part * OOTHECA.fan + (random(state) - 0.5) * 0.15;
    const out = 10 + 14 * random(state);
    return {
      kind: "mantisnymph",
      ...newMember(
        { x: ootheca.x + Math.cos(angle) * out, y: ootheca.y + Math.sin(angle) * out },
        NYMPH.hitPoints,
      ),
      state: "hunting",
      // They come out one after the other.
      delayTicks: Math.round(number * ticksOf(0.06)),
      aimX: Math.cos(angle),
      aimY: Math.sin(angle),
    };
  });
  state.enemies = state.enemies.filter((enemy) => enemy !== ootheca);
  joinFight(state, nymphs);
  events.push({ type: "mantis-hatch", x: ootheca.x, y: ootheca.y });
}

/** The speed of a nymph now: it hops, fast at the start of each hop. */
export function hopSpeed(nymph: MantisNymph): number {
  const hop = ticksOf(NYMPH.hopSeconds);
  const part = (nymph.stateTicks % hop) / hop;
  return NYMPH.speed * 1.7 * (1 - part) ** 1.5;
}

/** A nymph for one tick: it hops to Seven and turns to him. After a time it runs straight on. */
export function moveNymph(state: GameState, nymph: MantisNymph): void {
  if (nymph.delayTicks > 0) {
    nymph.delayTicks -= 1;
    nymph.stateTicks = 0;
    return;
  }
  if (nymph.state === "hunting") {
    const now = Math.atan2(nymph.aimY, nymph.aimX);
    const aim = aimPointOf(state, nymph);
    const wanted = Math.atan2(aim.y - nymph.y, aim.x - nymph.x);
    const gap = Math.atan2(Math.sin(wanted - now), Math.cos(wanted - now));
    const step = NYMPH.turn * TICK_SECONDS;
    const next = now + clamp(gap, -step, step);
    nymph.aimX = Math.cos(next);
    nymph.aimY = Math.sin(next);
    if (nymph.stateTicks >= ticksOf(NYMPH.huntSeconds)) setState(nymph, "running");
  }
  const speed = hopSpeed(nymph) * TICK_SECONDS;
  nymph.x += nymph.aimX * speed;
  nymph.y += nymph.aimY * speed;
}

/** A nymph that touched Seven is gone, and the ones out of the field too. */
export function nymphsLeave(state: GameState, nymphs: readonly MantisNymph[]): void {
  const { player } = state;
  const gone = new Set(
    nymphs
      .filter(
        ({ x, y }) =>
          Math.abs(x) > FIELD.width / 2 + OUT_OF_FIELD ||
          Math.abs(y) > FIELD.height / 2 + OUT_OF_FIELD ||
          (player.safeTicks > 0 && Math.hypot(x - player.x, y - player.y) < NYMPH.radius + 20),
      )
      .map(({ id }) => id),
  );
  if (gone.size === 0) return;
  state.enemies = state.enemies.filter((enemy) => !gone.has(enemy.id));
}
