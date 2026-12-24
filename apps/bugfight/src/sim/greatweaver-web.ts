import { GREAT_WEAVER as BOSS } from "../content/greatweaver.ts";
import { shortestTurn } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { distanceOf, distanceToLine } from "./geometry.ts";
import type { GameState, GreatWeaver, WeaverPanel } from "./state.ts";
import { onThing } from "./thing-damage.ts";

// The web of the Great Weaver (`greatweaver.ts`): its shape, its panels, and the stones that cut it. The sim, the bot and the
// view (`render/greatweaver-web-view.ts`) use the same shape. A place on the web has an angle around the hub (0 is right, a
// quarter turn is up) and a part of the way to the edge (0 is the hub, 1 the edge). The spokes with an even number are strong:
// they lie between the panels, and nothing cuts them. A thin spoke runs through the middle of each panel.

const { web: WEB, panels: PANELS } = BOSS;

/** The angle between two spokes. */
const APART = (2 * Math.PI) / WEB.spokes;
/** Nearer to a strong thread than this, she stands on it: one hole beside it does not catch her. */
const ON_THREAD = 26;

/** The number of a spoke, also for a number below 0 or over the last one. */
export function spokeOf(number: number): number {
  return ((number % WEB.spokes) + WEB.spokes) % WEB.spokes;
}

/** The angle of a spoke. A thin spoke is a little off its place: a real web is not exact. */
export function spokeAngle(spoke: number): number {
  const number = spokeOf(spoke);
  return APART * (number + (number % 2 === 0 ? 0 : 0.13 * Math.sin(number * 5.1)));
}

/** A place on the web. */
export function webPlace(hub: number, angle: number, part: number): Point {
  return {
    x: Math.cos(angle) * WEB.halfWidth * part,
    y: hub + Math.sin(angle) * WEB.halfHeight * part,
  };
}

/** The angle and the part of a place in the field. */
export function onWeb(hub: number, { x, y }: Point): { angle: number; part: number } {
  const across = x / WEB.halfWidth;
  const up = (y - hub) / WEB.halfHeight;
  return { angle: Math.atan2(up, across), part: Math.hypot(across, up) };
}

/** All panels at the start: whole. */
export function newPanels(): WeaverPanel[] {
  return Array.from({ length: PANELS.sectors * PANELS.knots.length }, () => ({
    strength: PANELS.strength,
    state: "whole",
    ticks: ticksOf(10),
    shakeTicks: 0,
  }));
}

/** The panel at an angle and a part, or -1 at the hub. */
function panelOf(angle: number, part: number): number {
  if (part < WEB.free) return -1;
  const turns = angle / (2 * Math.PI);
  const sector = Math.floor((turns - Math.floor(turns)) * PANELS.sectors) % PANELS.sectors;
  return sector + (part < PANELS.middle ? 0 : PANELS.sectors);
}

/** The number of the panel at a place, or -1 at the hub. */
export function panelAt(hub: number, at: Point): number {
  const { angle, part } = onWeb(hub, at);
  return panelOf(angle, part);
}

/** The place of the knot of a panel. */
export function knotOf(hub: number, panel: number): Point {
  const sector = panel % PANELS.sectors;
  const band = Math.floor(panel / PANELS.sectors);
  return webPlace(hub, spokeAngle(sector * 2 + 1), PANELS.knots[band] ?? 0);
}

/** True if no thread is there: the panel is a hole now, or it is gone. */
const isOpen = (boss: GreatWeaver, panel: number) => {
  const found = boss.panels[panel];
  return found !== undefined && found.state !== "whole";
};

/** The strong spoke that is nearest to a place, and the place on it. */
export function nearestStrong(hub: number, at: Point): { spoke: number; place: Point } {
  const { angle, part } = onWeb(hub, at);
  const spoke = spokeOf(Math.round(angle / (2 * APART)) * 2);
  return { spoke, place: webPlace(hub, spokeAngle(spoke), Math.min(part, 0.95)) };
}

/** The panel that catches her at this place, or -1: a hole that is not on a strong thread with a whole panel beside it. */
export function holeAt(boss: GreatWeaver, at: Point): number {
  const { angle, part } = onWeb(boss.hub, at);
  const panel = panelOf(angle, part);
  if (boss.panels[panel]?.state !== "open") return -1;
  const { spoke, place } = nearestStrong(boss.hub, at);
  if (distanceOf(place, at) > ON_THREAD) return panel;
  const left = panelOf(spokeAngle(spoke) + 0.05, part);
  const right = panelOf(spokeAngle(spoke) - 0.05, part);
  return isOpen(boss, left) && isOpen(boss, right) ? panel : -1;
}

/** True if a straight way over the web goes over no hole. */
export function isWayWhole(boss: GreatWeaver, from: Point, to: Point): boolean {
  const steps = Math.ceil(distanceOf(from, to) / 24);
  for (let step = 0; step <= steps; step++) {
    const part = steps === 0 ? 1 : step / steps;
    const at = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
    if (isOpen(boss, panelAt(boss.hub, at))) return false;
  }
  return true;
}

/** How far a thread goes on without a cut, as a part of the way to the edge: a cut thread does not play behind its hole. */
export function reachOf(boss: GreatWeaver, spoke: number): number {
  const number = spokeOf(spoke);
  if (number % 2 === 0) return 1;
  const sector = (number - 1) / 2;
  if (isOpen(boss, sector)) return WEB.free;
  return isOpen(boss, sector + PANELS.sectors) ? PANELS.middle : 1;
}

/** The spoke that is nearest to a place, of those that still reach it. */
export function nearestSpoke(boss: GreatWeaver, at: Point): number {
  const { angle, part } = onWeb(boss.hub, at);
  let best = 0;
  let least = Infinity;
  for (let spoke = 0; spoke < WEB.spokes; spoke++) {
    const off =
      Math.abs(shortestTurn(angle, spokeAngle(spoke))) +
      (reachOf(boss, spoke) < Math.min(part, 0.95) ? 3 : 0);
    if (off >= least) continue;
    least = off;
    best = spoke;
  }
  return best;
}

/** The place on a thread that is nearest to a place: for her feet. Over a hole she takes the strong thread. */
export function nearestThread(boss: GreatWeaver, at: Point): Point {
  const { hub } = boss;
  const { angle, part } = onWeb(hub, at);
  if (isOpen(boss, panelOf(angle, part))) return nearestStrong(hub, at).place;
  let ring: number = WEB.free * 0.6;
  for (const each of WEB.rings) if (Math.abs(each - part) < Math.abs(ring - part)) ring = each;
  const onRing = webPlace(hub, angle, ring);
  const onSpoke = webPlace(hub, spokeAngle(Math.round(angle / APART)), part);
  return distanceOf(onRing, at) < distanceOf(onSpoke, at) ? onRing : onSpoke;
}

/** The distance of a place from a thread, as far as the thread plays. */
export function offThread(boss: GreatWeaver, spoke: number, at: Point): number {
  return distanceToLine(
    {
      from: webPlace(boss.hub, spokeAngle(spoke), 0.05),
      to: webPlace(boss.hub, spokeAngle(spoke), reachOf(boss, spoke)),
    },
    at,
  );
}

// The cuts.

/** A panel tears. `forGood`: she cannot mend it. */
export function tearPanel(
  boss: GreatWeaver,
  panel: number,
  events: SimEvent[],
  forGood = false,
): void {
  const found = boss.panels[panel];
  if (found === undefined || (found.state !== "whole" && !forGood) || found.state === "gone")
    return;
  if (found.state === "whole") found.ticks = 0;
  found.state = forGood ? "gone" : "open";
  found.strength = 0;
  const { x, y } = knotOf(boss.hub, panel);
  events.push({ type: "greatweaver-tear", x, y, panel });
}

/** A hole gets its threads back. */
export function mendPanel(boss: GreatWeaver, panel: number): void {
  const found = boss.panels[panel];
  if (found?.state !== "open") return;
  found.state = "whole";
  found.strength = PANELS.strength;
  found.ticks = 0;
}

/** The panels for one tick. */
export function movePanels(boss: GreatWeaver): void {
  for (const panel of boss.panels) {
    panel.ticks += 1;
    panel.shakeTicks = Math.max(panel.shakeTicks - 1, 0);
  }
}

/** The oldest hole that she can mend now, or -1. */
export function holeToMend(boss: GreatWeaver): number {
  let best = -1;
  let oldest = ticksOf(PANELS.openSeconds);
  boss.panels.forEach(({ state, ticks }, panel) => {
    if (state !== "open" || ticks < oldest) return;
    oldest = ticks;
    best = panel;
  });
  return best;
}

/** The Great Weaver of the fight, if there is one. */
export function greatWeaverOf(state: GameState): GreatWeaver | undefined {
  return state.enemies.find((enemy): enemy is GreatWeaver => enemy.kind === "greatweaver");
}

/** True in her entrance and her cries: nothing touches her or her web. */
function isWebSafe(boss: GreatWeaver): boolean {
  return (
    boss.state === "waiting" ||
    boss.state === "entering" ||
    boss.state === "noticing" ||
    boss.state === "roaring" ||
    boss.state === "raging"
  );
}

/**
 * A shot that touches the knot of a whole panel: the knot takes it, and the panel gets weaker. The last hit tears the panel.
 * Returns true if the shot is gone.
 */
export function cutWeaverWeb(
  state: GameState,
  shot: Point & { radius: number; damage: number },
  events: SimEvent[],
): boolean {
  const boss = greatWeaverOf(state);
  if (boss === undefined || isWebSafe(boss)) return false;
  const number = panelAt(boss.hub, shot);
  const panel = boss.panels[number];
  if (panel?.state !== "whole") return false;
  const knot = knotOf(boss.hub, number);
  if (distanceOf(knot, shot) > PANELS.knotRadius + shot.radius) return false;
  panel.strength -= onThing(state, shot.damage);
  panel.shakeTicks = ticksOf(PANELS.shakeSeconds);
  if (panel.strength <= 0) tearPanel(boss, number, events);
  else events.push({ type: "greatweaver-knot", x: knot.x, y: knot.y });
  return true;
}
