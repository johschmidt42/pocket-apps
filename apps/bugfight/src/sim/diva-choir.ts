import { DIVA_CHOIR as CHOIR, type DivaChoirGroup } from "../content/diva.ts";
import { smooth } from "./curves.ts";
import { joinFight, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { PLAYER_HIT_RADIUS, type DivaChoir, type Enemy, type GameState } from "./state.ts";

/**
 * The chorus of the Diva (`diva.ts`): old shells of nymphs on their stalks at the sides of the field. They sing along: a
 * small ring at each second beat. When she dies, they burst with her (`burstWithBoss()`).
 */

/** They come in from this far out of the field. */
const FROM_OUT = 170;

/** The place of a shell on its stalk, `part` of its way in (0 to 1). */
function placeOf(place: number, part: number): Point {
  const at = CHOIR.places[place] ?? { x: 0, y: 0 };
  const side = Math.sign(at.x);
  const out = side * (FIELD.width / 2 + FROM_OUT);
  return { x: out + (at.x - out) * smooth(part), y: at.y };
}

function newShell(id: number, place: number): DivaChoir {
  const at = placeOf(place, 0);
  return {
    kind: "divachoir",
    id,
    ...{ x: at.x, y: at.y, prevX: at.x, prevY: at.y },
    hitPoints: CHOIR.hitPoints,
    ...{ state: "waiting", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
    ...{ place, ring: 0 },
  };
}

/** The shells at the start of a fight: none in the fight of the campaign. They come when the Diva calls them. */
export function addDivaChoir(group: DivaChoirGroup, enemies: Enemy[]): void {
  for (let place = 0; place < Math.min(group.count, CHOIR.places.length); place++)
    enemies.push(newShell(enemies.length + 1, place));
}

/** The shells in the field. */
export function choirOf(state: GameState): DivaChoir[] {
  return state.enemies.filter((enemy): enemy is DivaChoir => enemy.kind === "divachoir");
}

/** The Diva calls the chorus: a shell comes to each free place. */
export function callChoir(state: GameState): void {
  const taken = new Set(choirOf(state).map((shell) => shell.place));
  const shells: DivaChoir[] = [];
  CHOIR.places.forEach((_at, place) => {
    if (taken.has(place)) return;
    // It gets its id when it joins the fight.
    shells.push(newShell(0, place));
  });
  joinFight(state, shells);
}

/** The shells sing along with this beat of the Diva. */
export function choirSings(state: GameState, beat: number, events: SimEvent[]): void {
  if (beat % CHOIR.eachBeat !== 0) return;
  for (const shell of choirOf(state)) {
    if (shell.state !== "sitting") continue;
    shell.ring = CHOIR.radius * 0.8;
    events.push({ type: "diva-choir", x: shell.x, y: shell.y });
  }
}

/** Moves a shell for one tick. */
export function moveDivaChoir(shell: DivaChoir): void {
  switch (shell.state) {
    case "waiting":
      setState(shell, "swaying");
      return;
    case "swaying": {
      const part = Math.min(shell.stateTicks / ticksOf(CHOIR.swaySeconds), 1);
      Object.assign(shell, placeOf(shell.place, part));
      if (part >= 1) setState(shell, "sitting");
      return;
    }
    case "sitting":
      if (shell.ring === 0) return;
      shell.ring += CHOIR.speed * TICK_SECONDS;
      if (shell.ring > CHOIR.reach) shell.ring = 0;
  }
}

/** How clear the ring of a shell is, from 0 to 1: it fades at its end. Then it does not hurt. */
export function choirRingPart(shell: DivaChoir): number {
  if (shell.ring === 0) return 0;
  return 1 - smooth((shell.ring / CHOIR.reach - 0.7) / 0.3);
}

/** True if the ring of a shell with this radius hits this place. `more`: a wider line, for the bot. */
export function choirRingTouches(
  shell: DivaChoir,
  at: Point,
  radius = shell.ring,
  more = 0,
): boolean {
  if (radius <= 0 || radius > CHOIR.reach * 0.92) return false;
  const far = Math.hypot(at.x - shell.x, at.y - shell.y);
  return Math.abs(far - radius) < CHOIR.half + PLAYER_HIT_RADIUS + more;
}

/** True if a ring of the chorus hits Seven. */
export function divaChoirStrikes(state: GameState): boolean {
  return choirOf(state).some((shell) => choirRingTouches(shell, state.player));
}
