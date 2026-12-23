import { HARVESTER } from "../content/harvester.ts";
import { clamp, smooth, shortestTurn } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { TICK_SECONDS } from "./field.ts";
import { distanceToLine } from "./geometry.ts";
import {
  exhaustPattern,
  hasteNow,
  pipeMouth,
  placeOnMachine,
  stationNow,
  wiperLine,
} from "./harvester-places.ts";
import { random } from "./random.ts";
import { PLAYER_HIT_RADIUS, type DropLook, type GameState } from "./state.ts";
import type { Harvester } from "./state-harvester.ts";

// The parts of the harvester that fight while Seven is over them: the wiper of the cab, the pipe of the grain tank, the
// row of exhaust pipes and the two straw spreaders. See `HARVESTER` in `content/harvester.ts`.

/** A part goes on in its rhythm: it rests, it warns, it works. True in the tick in which a new phase starts. */
function beat(
  machine: Harvester,
  { rest, warn, work }: { rest: number; warn: number; work: number },
): boolean {
  const now = machine.beat;
  now.ticks += 1;
  const seconds =
    now.phase === "rest" ? rest * hasteNow(machine) : now.phase === "warn" ? warn : work;
  if (now.ticks < ticksOf(seconds)) return false;
  now.ticks = 0;
  if (now.phase === "work") now.count += 1;
  now.phase = now.phase === "rest" ? "warn" : now.phase === "warn" ? "work" : "rest";
  return true;
}

/** A small thing flies out of a part at Seven: `state.drops` moves it, and it hurts as a shot does. */
function throwDrop(
  state: GameState,
  at: Point,
  angle: number,
  look: { speed: number; radius: number; look: DropLook },
): void {
  state.drops.push({
    ...{ x: at.x, y: at.y, prevX: at.x, prevY: at.y, radius: look.radius, look: look.look },
    ...{ speedX: Math.cos(angle) * look.speed, speedY: Math.sin(angle) * look.speed },
  });
}

/** The part under Seven for one tick. */
export function workParts(state: GameState, machine: Harvester, events: SimEvent[]): void {
  if (machine.act !== "holding") return;
  switch (stationNow(machine).part) {
    case "wiper":
      wipe(state, machine, events);
      return;
    case "pipe":
      pour(state, machine, events);
      return;
    case "exhaust":
      blow(machine, events);
      return;
    case "spreaders":
      spread(state, machine, events);
      return;
  }
}

/** The wiper goes from one side to the other. While it rests, the jets of the washer spray. */
function wipe(state: GameState, machine: Harvester, events: SimEvent[]): void {
  const { side, rest, warn, sweep, jets } = HARVESTER.wiper;
  const fresh = beat(machine, { rest, warn, work: sweep });
  const { phase, ticks } = machine.beat;
  const { from: hub } = wiperLine(machine, 0);
  if (fresh && phase === "warn") events.push({ type: "harvester-wiper-warns", ...hub });
  if (fresh && phase === "work") events.push({ type: "harvester-wipes", ...hub });
  if (fresh && phase === "rest") machine.side = machine.side === 1 ? -1 : 1;
  const part = phase === "work" ? smooth((ticks * TICK_SECONDS) / sweep) : 0;
  machine.angle = side * machine.side * (1 - 2 * part);
  machine.dropTicks -= 1;
  if (machine.dropTicks > 0 || phase === "work") return;
  machine.dropTicks = ticksOf(jets.each * hasteNow(machine));
  // By turns out of the left and the right jet.
  const x = machine.beat.count % 2 === (phase === "rest" ? 0 : 1) ? -jets.x : jets.x;
  const at = { x, y: hub.y };
  for (const angle of jets.angles)
    throwDrop(state, at, angle - Math.PI / 2 - Math.sign(x) * 0.12, { ...jets, look: "jet" });
  events.push({ type: "harvester-squirts", ...at });
}

/** The pipe swings to and fro. It pours a stream of seeds that follows Seven slowly. */
function pour(state: GameState, machine: Harvester, events: SimEvent[]): void {
  const pipe = HARVESTER.pipe;
  const fresh = beat(machine, { rest: pipe.rest, warn: pipe.warn, work: pipe.pour });
  const { phase } = machine.beat;
  const swing =
    0.5 - 0.5 * Math.cos((machine.actTicks * TICK_SECONDS * Math.PI * 2) / pipe.swing.seconds);
  const goal = pipe.swing.from + (pipe.swing.to - pipe.swing.from) * swing;
  // It swings out of its rest softly.
  machine.angle += (goal - machine.angle) * Math.min(TICK_SECONDS * 3, 1);
  const mouth = pipeMouth(machine, machine.angle);
  const wanted = Math.atan2(state.player.y - mouth.y, state.player.x - mouth.x);
  const off = shortestTurn(machine.aim, wanted);
  // In the warning, it takes aim at once: the player sees where the stream starts.
  const most = pipe.turn * (phase === "work" ? 1 : 6) * TICK_SECONDS;
  machine.aim += clamp(off, -most, most);
  if (fresh && phase === "warn") events.push({ type: "harvester-pipe-rattles", ...mouth });
  if (fresh && phase === "work") events.push({ type: "harvester-pours", ...mouth });
  if (phase !== "work") return;
  machine.dropTicks -= 1;
  if (machine.dropTicks > 0) return;
  machine.dropTicks = ticksOf(pipe.each);
  const angle = machine.aim + (random(state) - 0.5) * 2 * pipe.spread;
  throwDrop(state, mouth, angle, { speed: pipe.speed, radius: pipe.radius, look: "grain" });
}

/** The exhaust pipes blow in their patterns. */
function blow(machine: Harvester, events: SimEvent[]): void {
  const { rest, warn, blow: work, back, pipes } = HARVESTER.exhaust;
  if (!beat(machine, { rest, warn, work })) return;
  const { phase } = machine.beat;
  if (phase === "rest") return;
  for (const index of exhaustPattern(machine)) {
    const at = placeOnMachine(machine, pipes[index] ?? 0, back);
    events.push({ type: phase === "warn" ? "harvester-pipe-coughs" : "harvester-blows", ...at });
  }
}

/** The two discs turn against each other and throw straw in arms. */
function spread(state: GameState, machine: Harvester, events: SimEvent[]): void {
  const { rest, warn, spin, back, x: places, arms, turn, wide } = HARVESTER.spreaders;
  const { each, speed, radius } = HARVESTER.spreaders;
  const fresh = beat(machine, { rest, warn, work: spin });
  const { phase } = machine.beat;
  if (fresh && phase !== "rest")
    for (const x of places) {
      const at = placeOnMachine(machine, x, back);
      events.push({ type: phase === "warn" ? "harvester-disc-warns" : "harvester-spreads", ...at });
    }
  machine.angle += turn * TICK_SECONDS * (phase === "rest" ? 0.3 : 1);
  if (phase !== "work") return;
  machine.dropTicks -= 1;
  if (machine.dropTicks > 0) return;
  machine.dropTicks = ticksOf(each * hasteNow(machine));
  places.forEach((x, index) => {
    const at = placeOnMachine(machine, x, back);
    for (let arm = 0; arm < arms; arm++) {
      const angle = (index === 0 ? 1 : -1) * machine.angle + (arm / arms) * 2 * Math.PI;
      const down = shortestTurn(-Math.PI / 2, angle);
      if (Math.abs(down) > wide) continue;
      throwDrop(state, at, angle, { speed, radius, look: "splinter" });
    }
  });
}

/** True if the wiper or the hot smoke touches a place, now. The drops of the parts hurt as shots. */
export function isInPart(machine: Harvester, place: Point, more = 0): boolean {
  if (machine.act !== "holding" || machine.beat.phase !== "work") return false;
  switch (stationNow(machine).part) {
    case "wiper":
      return distanceToLine(wiperLine(machine, machine.angle), place) < HARVESTER.wiper.half + more;
    case "exhaust": {
      const { pipes, half, back } = HARVESTER.exhaust;
      return exhaustPattern(machine).some((index) => {
        const pipe = placeOnMachine(machine, pipes[index] ?? 0, back);
        return Math.abs(place.x - pipe.x) < half + more && place.y < pipe.y;
      });
    }
    case "pipe":
    case "spreaders":
      return false;
  }
}

export function partHurts(state: GameState, machine: Harvester): boolean {
  return isInPart(machine, state.player, PLAYER_HIT_RADIUS);
}
