import { MOUSETRAPS } from "../content/mousetraps.ts";
import type { Paw } from "./cellar-hazards-state.ts";
import { knockCrickets } from "./crickets.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { distanceOf } from "./geometry.ts";
import { PLAYER_HIT_RADIUS, type GameState } from "./state.ts";
import { snap } from "./traps.ts";
import { isOpen, wayFrom } from "./trap-ways.ts";

// The paw of the mouse: its shadow follows Seven or goes to the cheese, stops, and then the paw slams down. It hurts Seven,
// and all traps around it fly up. In the finale, the giant trap catches it.

/** The direction from the paw to its arm. */
export function armWay(turn: number): Point {
  return { x: Math.sin(turn), y: -Math.cos(turn) };
}

/** A new stroke: its shadow comes in from the side of its arm. */
export function addPaw(
  state: GameState,
  { aim, turn, follow, lock }: Pick<Paw, "aim" | "turn" | "follow" | "lock">,
): void {
  const way = armWay(turn);
  const goal = aim === "seven" ? state.player : aim;
  const x = goal.x + way.x * MOUSETRAPS.paw.fromOut;
  const y = goal.y + way.y * MOUSETRAPS.paw.fromOut;
  state.attacks.cricket.paws.push({
    ...{ id: state.nextId, x, y, prevX: x, prevY: y },
    ...{ aim, turn, follow, lock, phase: "follow", ticks: 0 },
  });
  state.nextId += 1;
}

/** The shadow goes to its aim: fast from far away, softer near to it. */
function chase(paw: Paw, aim: Point): void {
  const { chase: pace, most } = MOUSETRAPS.paw;
  const { rate, speed, there } = pace;
  const dx = clamp(aim.x, -most.x, most.x) - paw.x;
  const dy = clamp(aim.y, -most.y, most.y) - paw.y;
  const far = Math.hypot(dx, dy);
  if (far < 0.01) return;
  // From out of the field, it is there in time.
  const left = Math.max(ticksOf(paw.follow - there) - paw.ticks, 1) * TICK_SECONDS;
  const wanted = Math.max(Math.min(far * rate, speed), (far - 110) / left);
  const part = Math.min((wanted * TICK_SECONDS) / far, 1);
  paw.x += dx * part;
  paw.y += dy * part;
}

function setPhase(paw: Paw, phase: Paw["phase"]): void {
  paw.phase = phase;
  paw.ticks = 0;
}

/** Moves the paw for one tick. Returns false when it is gone. */
export function movePaw(state: GameState, paw: Paw, events: SimEvent[]): boolean {
  const { lieSeconds, liftSeconds } = MOUSETRAPS.paw;
  const { shakeSeconds, pullSpeed } = MOUSETRAPS.giant;
  paw.prevX = paw.x;
  paw.prevY = paw.y;
  paw.ticks += 1;
  switch (paw.phase) {
    case "follow":
      chase(paw, paw.aim === "seven" ? state.player : paw.aim);
      if (paw.ticks < ticksOf(paw.follow)) return true;
      setPhase(paw, "lock");
      events.push({ type: "paw-mark", x: paw.x, y: paw.y });
      return true;
    case "lock":
      if (paw.ticks >= ticksOf(paw.lock)) slam(state, paw, events);
      return true;
    case "down":
      if (paw.ticks >= ticksOf(lieSeconds)) setPhase(paw, "lift");
      return true;
    case "lift":
      return paw.ticks < ticksOf(liftSeconds);
    case "caught": {
      // It squeaks three times while it shakes.
      if (paw.ticks % ticksOf(shakeSeconds / 3) === 12)
        events.push({ type: "mouse-squeaks", x: paw.x, y: paw.y });
      const seconds = paw.ticks * TICK_SECONDS - shakeSeconds;
      if (seconds <= 0) return true;
      const way = armWay(paw.turn);
      const speed = Math.min(seconds * 2.6, 1) * pullSpeed * TICK_SECONDS;
      paw.x += way.x * speed;
      paw.y += way.y * speed;
      return seconds < 1.6;
    }
  }
}

/** The paw hits the floor: the giant trap catches it, or all traps around it fly up. */
function slam(state: GameState, paw: Paw, events: SimEvent[]): void {
  const { paw: body, push, giant: big } = MOUSETRAPS;
  const { traps } = state.attacks.cricket;
  const { x, y } = paw;
  const giant = traps.find(({ kind, phase }) => kind === "giant" && phase === "lying");
  knockCrickets(state, { x, y, radius: body.radius }, true, events);
  if (giant !== undefined && distanceOf(giant, paw) < big.reach) {
    setPhase(paw, "caught");
    Object.assign(paw, { x: giant.x, y: giant.y });
    events.push({ type: "paw-caught", x: giant.x, y: giant.y, lured: paw.aim === "seven" });
    return;
  }
  setPhase(paw, "down");
  events.push({ type: "paw-slam", x, y });
  for (const trap of traps) {
    const far = distanceOf(trap, paw);
    if (trap.kind === "giant" || !isOpen(trap) || far > body.shock) continue;
    const speed = push.paw * (1 - (0.5 * far) / body.shock);
    snap(state, trap, { way: wayFrom(paw, trap), speed, starts: true }, events);
  }
}

/** True if the paw hits Seven now. */
export function pawHurts(state: GameState): boolean {
  const { radius, hurtSeconds } = MOUSETRAPS.paw;
  return state.attacks.cricket.paws.some(
    (paw) =>
      paw.phase === "down" &&
      paw.ticks <= ticksOf(hurtSeconds) &&
      distanceOf(paw, state.player) < radius + PLAYER_HIT_RADIUS * 0.6,
  );
}
