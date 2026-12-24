import { THORN_KING as BOSS } from "../content/thornking.ts";
import { clamp } from "./curves.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { random } from "./random.ts";
import type { Drop, DropLook, GameState, ThornKing } from "./state.ts";
import {
  huskPlace,
  isHuskDown,
  nextCrestAfter,
  thornAxis,
  thornNose,
  thornPhaseOf,
  CREST_TURN,
} from "./thornking-body.ts";

// The shots of the Thorn King: the leaves of his sneeze, of his paws, of his furrow and of the storm, the spines of a wave,
// his chestnut husks, the fruit that flies off his ball, and the rake. See `THORN_KING` in `content/thornking.ts`.

const { shots: SHOTS } = BOSS;

/** A shot starts this far out of the field, at most: farther out, the sim takes it away. */
const OUTSIDE = 34;

function thornShot(at: Point, angle: number, speed: number, radius: number, look: DropLook): Drop {
  return {
    ...{ x: at.x, y: at.y, prevX: at.x, prevY: at.y },
    ...{ speedX: Math.cos(angle) * speed, speedY: Math.sin(angle) * speed },
    radius,
    look,
  };
}

const isNearField = ({ x, y }: Point) =>
  Math.abs(x) < FIELD.width / 2 + OUTSIDE && Math.abs(y) < FIELD.height / 2 + OUTSIDE;

const angleTo = (from: Point, to: Point) => Math.atan2(to.y - from.y, to.x - from.x);

/** One fan of his sneeze: wet leaves in a wide cone. The next fan flies through the gaps of the last one. */
export function sneezeFan(state: GameState, boss: ThornKing, number: number): void {
  const { sneezeLeaves } = thornPhaseOf(boss);
  const { wide, speed } = BOSS.sniff;
  const nose = thornNose(boss);
  const middle = angleTo(nose, state.player);
  const count = sneezeLeaves + (number % 2);
  for (let index = 0; index < count; index++) {
    const off = ((index + 0.5) / count - 0.5) * wide;
    state.drops.push(thornShot(nose, middle + off, speed, SHOTS.leaf, "thornleaf"));
  }
}

/** The spines of the crests in this tick: a pair at the two ends of each crest, straight away from his middle. */
export function shootCrests(state: GameState, boss: ThornKing): boolean {
  const { crests, crestSeconds } = thornPhaseOf(boss);
  const every = ticksOf(BOSS.ripple.stepSeconds);
  const next = ticksOf(nextCrestAfter(boss));
  const steps = Math.floor(ticksOf(crestSeconds) / every);
  let shot = false;
  crests.forEach((crest, index) => {
    const ticks = boss.stateTicks - index * next;
    if (ticks <= 0 || ticks % every !== 0 || ticks / every > steps) return;
    // From one end of his body to the other: the two spines go around him like a pair of scissors.
    const part = (ticks / every - 0.5) / steps;
    const open = Math.acos(clamp(2 * part - 1, -1, 1));
    const way = thornAxis(boss) + CREST_TURN[crest];
    // Each second wave is a little off: its spines fly between those of the last one.
    const shift = (index % 2) * 0.07;
    for (const side of [-1, 1]) {
      const angle = way + side * open + shift;
      const at = { x: boss.x + Math.cos(angle) * 118, y: boss.y + Math.sin(angle) * 118 };
      if (!isNearField(at)) continue;
      state.drops.push(thornShot(at, angle, BOSS.ripple.speed, SHOTS.spine, "thornspine"));
      shot = true;
    }
  });
  return shot;
}

/** He throws a husk up. The first one goes to Seven, the others fall around him, not too near to each other. */
export function throwHusk(state: GameState, boss: ThornKing): void {
  const { heave: HEAVE } = BOSS;
  const { player } = state;
  const edgeX = FIELD.width / 2 - 70;
  const place = (): Point =>
    boss.husks.length === 0
      ? { x: player.x, y: player.y }
      : {
          x: clamp(player.x + (random(state) - 0.5) * 1150, -edgeX, edgeX),
          y: -400 + random(state) * 400,
        };
  let goal = place();
  const isFree = () =>
    boss.husks.every(({ toX, toY }) => Math.hypot(toX - goal.x, toY - goal.y) > HEAVE.apart);
  for (let tries = 0; tries < 8 && !isFree(); tries++) goal = place();
  const seconds = HEAVE.flySeconds * (1 + (random(state) - 0.5) * HEAVE.spread);
  boss.husks.push({
    ...{ fromX: boss.x, fromY: boss.y, toX: goal.x, toY: goal.y },
    ...{ ticks: 0, all: ticksOf(seconds) },
  });
}

/** The husks for one tick: on its mark, a husk bursts into a ring of spines. Two ticks later it is gone. */
export function moveHusks(state: GameState, boss: ThornKing, events: SimEvent[]): void {
  const { huskSpines } = thornPhaseOf(boss);
  for (const husk of boss.husks) {
    husk.ticks += 1;
    if (husk.ticks !== husk.all) continue;
    const at = { x: husk.toX, y: husk.toY };
    events.push({ type: "thornking-husk", ...at });
    // Seven is in the middle between two spines.
    const first = angleTo(at, state.player);
    for (let index = 0; index < huskSpines; index++)
      state.drops.push(
        thornShot(
          at,
          first + ((index + 0.5) / huskSpines) * 2 * Math.PI,
          BOSS.heave.speed,
          SHOTS.spine,
          "thornspine",
        ),
      );
  }
  boss.husks = boss.husks.filter((husk) => husk.ticks < husk.all + 2);
}

/** The husk in the air that a hit at this place finds, if there is one. */
export function huskAt(boss: ThornKing, from: Point) {
  return boss.husks.find((husk) => {
    if (isHuskDown(husk)) return false;
    const { x, y } = huskPlace(husk);
    return Math.hypot(from.x - x, from.y - y) < BOSS.heave.radius + 16;
  });
}

/** At an edge, apples and leaves fly off his ball, into the field. The way to Seven stays free. */
export function shakeOffFruit(state: GameState, boss: ThornKing): void {
  const { fruit, fruitSpeed } = BOSS.ball;
  const inside = angleTo(boss, { x: 0, y: 0 });
  for (let index = 0; index < fruit; index++) {
    const angle = inside + ((index + 0.5) / fruit - 0.5) * 2.7;
    const apple = index % 3 === 1;
    state.drops.push(
      thornShot(
        boss,
        angle,
        fruitSpeed * (apple ? 0.72 : 1),
        apple ? SHOTS.apple : SHOTS.leaf,
        apple ? "thornapple" : "thornleaf",
      ),
    );
  }
}

/** In his hunt, a pair of leaves flies out of his furrow, to its two sides. */
export function throwWake(state: GameState, boss: ThornKing): void {
  for (const side of [-1, 1])
    state.drops.push(
      thornShot(boss, thornAxis(boss) + side * 1.75, BOSS.hunt.wakeSpeed, SHOTS.leaf, "thornleaf"),
    );
}

/** He breaks out of the heap: a ring of leaves with gaps. Seven is near one of them. */
export function breachRing(state: GameState, boss: ThornKing): void {
  const { ring, gaps, gap, ringSpeed } = BOSS.hunt;
  const apart = (2 * Math.PI) / gaps;
  const first = angleTo(boss, state.player) + (random(state) < 0.5 ? -0.42 : 0.42);
  for (let index = 0; index < ring; index++) {
    const angle = first + ((index + 0.5) / ring) * 2 * Math.PI;
    const turns = (angle - first) / apart;
    if (Math.abs(turns - Math.round(turns)) * apart < gap / 2) continue;
    const at = { x: boss.x + Math.cos(angle) * 90, y: boss.y + Math.sin(angle) * 90 };
    if (isNearField(at)) state.drops.push(thornShot(at, angle, ringSpeed, SHOTS.leaf, "thornleaf"));
  }
}

/** A bow of leaves of one paw: beside Seven, on the side of this paw. The middle of the bow is fast. */
export function flingBow(state: GameState, boss: ThornKing): void {
  const { leaves, wide, off, speed } = BOSS.fling;
  const from = {
    x: boss.x + boss.aimX * 90 - boss.aimY * boss.side * 95,
    y: boss.y + boss.aimY * 90 + boss.aimX * boss.side * 95,
  };
  const middle = angleTo(from, state.player) + boss.side * (off - 0.2);
  for (let index = 0; index < leaves; index++) {
    const part = (index + 0.5) / leaves - 0.5;
    const fast = speed * (1.12 - 0.9 * part * part);
    state.drops.push(thornShot(from, middle + part * wide, fast, SHOTS.leaf, "thornleaf"));
  }
}

/** The storm of his last phase, for one tick: leaves come down from the side of the wind. */
export function blowStorm(state: GameState, boss: ThornKing, events: SimEvent[]): void {
  const { stormEvery } = thornPhaseOf(boss);
  if (stormEvery === null) return;
  const { speed, spread, turnSeconds } = BOSS.storm;
  boss.windTicks -= 1;
  if (boss.windTicks <= 0) {
    boss.windTicks = ticksOf(turnSeconds);
    boss.windSide = boss.windSide === 1 ? -1 : 1;
    events.push({ type: "thornking-gust", x: boss.windSide * -500, y: 200 });
  }
  boss.stormTicks -= 1;
  if (boss.stormTicks > 0) return;
  boss.stormTicks = ticksOf(stormEvery);
  // Along the top edge and the upper part of the side from which the wind comes.
  const along = random(state) * 1.35;
  const from = {
    x: -boss.windSide * (FIELD.width / 2 + 30) + boss.windSide * Math.min(along, 1) * 1500,
    y: along > 1 ? 440 - ((along - 1) / 0.35) * 520 : FIELD.height / 2 + 30,
  };
  if (along > 1) from.x = -boss.windSide * (FIELD.width / 2 + 30);
  const angle = -Math.PI / 2 + boss.windSide * (0.62 + 0.16 * random(state));
  const fast = speed + (random(state) - 0.5) * spread;
  state.drops.push(thornShot(from, angle, fast, SHOTS.leaf, "thornleaf"));
}

/** The rake for one tick: after its handle hit him, it flies to the other side and lies down there. */
export function moveRake(boss: ThornKing): void {
  const { rake } = boss;
  if (rake.state === "lying") return;
  rake.ticks += 1;
  const { swingSeconds, flySeconds, x } = BOSS.rake;
  if (rake.state === "swinging") {
    if (rake.ticks < ticksOf(swingSeconds * 5)) return;
    rake.state = "flying";
    rake.ticks = 0;
    rake.side = rake.side === 1 ? -1 : 1;
    return;
  }
  // The other side: it flies in a high bow.
  const part = Math.min((rake.ticks * TICK_SECONDS) / flySeconds, 1);
  rake.x = rake.side * x * (2 * part - 1);
  if (part >= 1) rake.state = "lying";
}
