import {
  GREAT_WEAVER as BOSS,
  WEAVER_COCOON as COCOON,
  WEAVER_NET as NET,
  WEAVERLING as YOUNG,
} from "../content/greatweaver.ts";
import { clamp, shortestTurn } from "./curves.ts";
import { joinFight, setState, ticksOf, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { spokeAngle, webPlace } from "./greatweaver-web.ts";
import { random } from "./random.ts";
import type { GameState, GreatWeaver, WeaverCocoon, Weaverling, WeaverNet } from "./state.ts";
import { aimPointOf } from "./target.ts";

// What the Great Weaver (`greatweaver.ts`) throws, and her young: the nets that stay on the web, the cocoons with young in them,
// and the patterns in which her young pour over the web.

/** The groups of the wave have none of them at the start: they come in the fight. */
export function addNoWeaverPrey(): void {
  // Nothing to add.
}

const newMember = ({ x, y }: Point, hitPoints: number) => ({
  id: 0,
  ...{ x, y, prevX: x, prevY: y, hitPoints },
  ...{ stateTicks: 0, delayTicks: 0, gasTicks: 0 },
});

const inField = ({ x, y }: Point, inside: number): Point => ({
  x: clamp(x, inside - FIELD.width / 2, FIELD.width / 2 - inside),
  y: clamp(y, inside - FIELD.height / 2, FIELD.height / 2 - inside),
});

// The nets and the cocoons.

/** The place of a net: the first one at Seven, the next ones beside and above him. */
function netPlace(state: GameState, number: number): Point {
  const { player } = state;
  const places = [
    { x: 0, y: 0 },
    { x: -NET.apart, y: 60 },
    { x: NET.apart, y: 60 },
  ];
  const off = places[number % places.length] ?? { x: 0, y: 0 };
  return inField({ x: player.x + off.x, y: player.y + off.y }, 60);
}

/** She throws one net. */
export function throwNet(
  state: GameState,
  boss: GreatWeaver,
  number: number,
  events: SimEvent[],
): void {
  const to = netPlace(state, number);
  const net: WeaverNet = {
    kind: "weavernet",
    ...newMember(boss, NET.hitPoints),
    state: "flying",
    ...{ fromX: boss.x, fromY: boss.y, toX: to.x, toY: to.y },
  };
  joinFight(state, [net]);
  events.push({ type: "greatweaver-throw", x: boss.x, y: boss.y });
}

/** She hangs up one cocoon: high on the web, on the two sides in turn. */
export function throwCocoon(
  state: GameState,
  boss: GreatWeaver,
  number: number,
  events: SimEvent[],
): void {
  const side = number % 2 === 0 ? 1 : -1;
  const to = inField(
    {
      x: side * (230 + 330 * random(state)) * (number === 2 ? 0.3 : 1),
      y: boss.hub + 60 + 150 * random(state),
    },
    90,
  );
  const cocoon: WeaverCocoon = {
    kind: "weavercocoon",
    ...newMember(boss, COCOON.hitPoints),
    state: "flying",
    ...{ fromX: boss.x, fromY: boss.y, toX: to.x, toY: to.y },
  };
  joinFight(state, [cocoon]);
  events.push({ type: "greatweaver-throw", x: boss.x, y: boss.y });
}

/** The part of the flight of a net or a cocoon that is over, from 0 to 1. */
export function thrownPart({ stateTicks }: { stateTicks: number }): number {
  return clamp(stateTicks / ticksOf(BOSS.throwing.flySeconds), 0, 1);
}

/** One tick of a flight. Returns true at its end. */
function fly(thing: WeaverNet | WeaverCocoon): boolean {
  const part = thrownPart(thing);
  thing.x = thing.fromX + (thing.toX - thing.fromX) * part;
  thing.y = thing.fromY + (thing.toY - thing.fromY) * part;
  return part >= 1;
}

/** A net for one tick. */
export function moveNet(net: WeaverNet, events: SimEvent[]): void {
  switch (net.state) {
    case "waiting":
      return;
    case "flying":
      if (!fly(net)) return;
      setState(net, "lying");
      events.push({ type: "greatweaver-net", x: net.x, y: net.y });
      return;
    case "lying":
      if (net.stateTicks >= ticksOf(NET.seconds)) setState(net, "fading");
      return;
    case "fading":
      return;
  }
}

/** In the air and while it goes, a net does not hurt. */
export function isNetHarmless(net: WeaverNet): boolean {
  return net.state !== "lying";
}

/** The nets that faded are gone. `startAttacks` of their kind calls it: outside of the loop over the enemies. */
export function netsGo(state: GameState): void {
  const isGone = (enemy: GameState["enemies"][number]) =>
    enemy.kind === "weavernet" &&
    enemy.state === "fading" &&
    enemy.stateTicks >= ticksOf(NET.fadeSeconds);
  if (state.enemies.some(isGone)) state.enemies = state.enemies.filter((enemy) => !isGone(enemy));
}

/** How ripe a cocoon is, from 0 to 1. */
export function cocoonRipe(cocoon: WeaverCocoon): number {
  return cocoon.state === "ripening"
    ? clamp(cocoon.stateTicks / ticksOf(COCOON.ripeSeconds), 0, 1)
    : 0;
}

/** A cocoon for one tick. */
export function moveCocoon(cocoon: WeaverCocoon): void {
  if (cocoon.state === "flying" && fly(cocoon)) setState(cocoon, "ripening");
}

/** The ripe cocoons burst, and the young come out. `startAttacks` of their kind calls it. */
export function cocoonsBurst(state: GameState, events: SimEvent[]): void {
  const ripe = state.enemies.filter(
    (enemy): enemy is WeaverCocoon => enemy.kind === "weavercocoon" && cocoonRipe(enemy) >= 1,
  );
  if (ripe.length === 0) return;
  state.enemies = state.enemies.filter((enemy) => !ripe.some((each) => each === enemy));
  for (const cocoon of ripe) {
    const first = random(state) * 2 * Math.PI;
    joinYoung(
      state,
      Array.from({ length: COCOON.young }, (_, number) => {
        const angle = first + (number / COCOON.young) * 2 * Math.PI;
        return {
          ...newYoung(cocoon),
          state: "scattering",
          aimX: Math.cos(angle),
          aimY: Math.sin(angle),
        };
      }),
    );
    events.push({ type: "greatweaver-hatch", x: cocoon.x, y: cocoon.y });
  }
}

// Her young.

export function youngOf(state: GameState): Weaverling[] {
  return state.enemies.filter((enemy): enemy is Weaverling => enemy.kind === "weaverling");
}

const newYoung = (at: Point): Weaverling => ({
  kind: "weaverling",
  ...newMember(at, YOUNG.hitPoints),
  state: "running",
  ...{ aimX: 0, aimY: -1, angle: 0, part: 0, around: 0, hub: 0 },
});

/** Young come into the fight, but never more than `most` at a time. */
function joinYoung(state: GameState, young: Weaverling[]): void {
  joinFight(state, young.slice(0, Math.max(YOUNG.most - youngOf(state).length, 0)));
}

/** The young pour from her back: along the spokes, first the strong ones and then the thin ones, or in arms that turn. */
export function pourYoung(state: GameState, boss: GreatWeaver, whirl: boolean): void {
  const runner = (angle: number, delay: number, around: number): Weaverling => ({
    ...newYoung(boss),
    delayTicks: ticksOf(delay),
    ...{ angle, part: 0.05, around, hub: boss.hub },
  });
  const young: Weaverling[] = [];
  if (whirl) {
    const side = random(state) < 0.5 ? -1 : 1;
    const first = random(state) * 2 * Math.PI;
    const arms = 3;
    const row = 11;
    for (let number = 0; number < row; number++)
      for (let arm = 0; arm < arms; arm++)
        young.push(
          runner(
            first + (arm / arms) * 2 * Math.PI + side * number * 0.34,
            number * YOUNG.rowSeconds,
            side * 0.42,
          ),
        );
  } else {
    for (let number = 0; number < BOSS.web.spokes * 2; number++) {
      // First the strong spokes two times, then the thin ones two times.
      const turn = Math.floor(number / 8);
      const spoke = (number % 8) * 2 + (turn < 2 ? 0 : 1);
      young.push(runner(spokeAngle(spoke), turn * 0.34 + (turn < 2 ? 0 : 0.42), 0));
    }
  }
  joinYoung(state, young);
}

/** The direction of a run, and the run itself. */
function run(young: Weaverling, speed: number): void {
  young.x += young.aimX * speed * TICK_SECONDS;
  young.y += young.aimY * speed * TICK_SECONDS;
}

/** One of her young for one tick. */
export function moveWeaverling(state: GameState, young: Weaverling): void {
  if (young.delayTicks > 0) {
    young.delayTicks -= 1;
    young.stateTicks = 0;
    return;
  }
  switch (young.state) {
    case "waiting":
      return;
    case "running": {
      young.angle += young.around * TICK_SECONDS;
      young.part += (YOUNG.runSpeed / BOSS.web.halfWidth) * TICK_SECONDS;
      const to = webPlace(young.hub, young.angle, young.part);
      const far = Math.hypot(to.x - young.x, to.y - young.y);
      if (far > 0.01) {
        young.aimX = (to.x - young.x) / far;
        young.aimY = (to.y - young.y) / far;
      }
      young.x = to.x;
      young.y = to.y;
      return;
    }
    case "scattering":
      run(young, YOUNG.runSpeed);
      if (young.stateTicks >= ticksOf(YOUNG.scatterSeconds)) setState(young, "hunting");
      return;
    case "hunting": {
      const goal = aimPointOf(state, young);
      const now = Math.atan2(young.aimY, young.aimX);
      const most = YOUNG.turn * TICK_SECONDS;
      const turn = shortestTurn(now, Math.atan2(goal.y - young.y, goal.x - young.x));
      const next = now + clamp(turn, -most, most);
      young.aimX = Math.cos(next);
      young.aimY = Math.sin(next);
      run(young, YOUNG.huntSpeed);
      if (young.stateTicks >= ticksOf(YOUNG.huntSeconds)) setState(young, "leaving");
      return;
    }
    case "leaving":
      run(young, YOUNG.runSpeed);
      return;
  }
}

/** While it waits on her back, one of her young does not hurt. */
export function isYoungHarmless(young: Weaverling): boolean {
  return young.delayTicks > 0;
}

/** Young that ran out of the field are gone. `startAttacks` of their kind calls it. */
export function youngLeave(state: GameState): void {
  const isGone = (enemy: GameState["enemies"][number]) =>
    enemy.kind === "weaverling" &&
    (Math.abs(enemy.x) > FIELD.width / 2 + 60 || Math.abs(enemy.y) > FIELD.height / 2 + 60);
  if (state.enemies.some(isGone)) state.enemies = state.enemies.filter((enemy) => !isGone(enemy));
}
