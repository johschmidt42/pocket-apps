import { PROCESSIONARY, type ProcessionaryGroup } from "../content/enemies.ts";
import { isWrapped } from "./cocoons.ts";
import { OUT_OF_FIELD, setState, ticksOf, type Heading, type Point } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import type { Chain, Enemy, GameState, Processionary, Side, TrailPoint } from "./state.ts";
import { aimPointOf } from "./target.ts";

// The oak processionary caterpillars ("Eichenprozessionsspinner"): chains of caterpillars, nose to tail. The head of a
// chain picks the way and spins the thread (`Chain.trail`). Each caterpillar sits on the thread, its way `behind` the
// head. The chain moves as one: the head moves the chain, and each caterpillar reads its place from the thread. A gap
// closes, because each caterpillar wants to sit right behind the one in front of it.

/** The side edge from which a chain comes: the chains come in turns from the left and from the right. */
function edgeOf(chain: number): Side {
  return chain % 2 === 0 ? -1 : 1;
}

/** The x of the head at its start: out of the field, at its side edge. */
function startXOf(chain: number): number {
  return edgeOf(chain) * (FIELD.width / 2 + OUT_OF_FIELD);
}

/** The height of a row of the zigzag. */
function rowY(row: number): number {
  return PROCESSIONARY.rows[row] ?? 0;
}

/** The row in which a chain comes in: the chains take the rows in turns, so that two chains do not cross at once. */
function firstRowOf(chain: number): number {
  return chain % PROCESSIONARY.rows.length;
}

/** Adds the chains of a wave to the list. Each caterpillar waits out of the field, on the thread of its chain. */
export function addProcessionaries(group: ProcessionaryGroup, enemies: Enemy[]): void {
  for (let chain = 0; chain < group.chains; chain++) {
    for (let place = 0; place < group.length; place++) {
      const behind = place * PROCESSIONARY.spacing;
      const x = startXOf(chain) + edgeOf(chain) * behind;
      const y = rowY(firstRowOf(chain));
      enemies.push({
        kind: "processionary",
        id: enemies.length + 1,
        x,
        y,
        prevX: x,
        prevY: y,
        hitPoints: place === 0 ? PROCESSIONARY.headHitPoints : PROCESSIONARY.hitPoints,
        state: "waiting",
        stateTicks: 0,
        delayTicks: ticksOf(chain * PROCESSIONARY.chainGapSeconds),
        gasTicks: 0,
        chain,
        behind,
        head: place === 0,
        aimX: 0,
        aimY: -1,
      });
    }
  }
}

/** The chain with this number, or `undefined` before its head started. */
export function chainOf(state: GameState, id: number): Chain | undefined {
  return state.chains.find((chain) => chain.id === id);
}

/** A new chain: its thread lies straight in its first row, out of the field at its side edge, up to its head. */
function startChain(id: number, length: number): Chain {
  const edge = edgeOf(id);
  const way = length * PROCESSIONARY.spacing;
  const trail: TrailPoint[] = [];
  for (let at = 0; at <= way; at += PROCESSIONARY.spacing / 2) {
    trail.push({ x: startXOf(id) + edge * (way - at), y: rowY(firstRowOf(id)), at });
  }
  return {
    id,
    trail,
    crawled: way,
    heading: edge === -1 ? 0 : Math.PI,
    path: "entering",
    row: firstRowOf(id),
    // It crawls to the other side.
    side: edge === -1 ? 1 : -1,
    pathTicks: 0,
    hairTicks: ticksOf(PROCESSIONARY.hairs.firstSeconds),
  };
}

/** The point of the thread at a way from the start of the chain, with the direction of the thread there. */
export function pointOn(chain: Chain, at: number): Heading {
  const { trail } = chain;
  // Most caterpillars sit near the head: look from the newest point back.
  let index = trail.length - 1;
  while (index > 0 && (trail[index - 1]?.at ?? 0) > at) index -= 1;
  const after = trail[index];
  const before = trail[Math.max(index - 1, 0)];
  if (after === undefined || before === undefined) return { x: 0, y: 0, aimX: 0, aimY: -1 };
  const span = after.at - before.at;
  const part = span <= 0 ? 0 : Math.min(Math.max((at - before.at) / span, 0), 1);
  const dx = after.x - before.x;
  const dy = after.y - before.y;
  const length = Math.hypot(dx, dy);
  return {
    x: before.x + dx * part,
    y: before.y + dy * part,
    aimX: length < 1e-6 ? 0 : dx / length,
    aimY: length < 1e-6 ? -1 : dy / length,
  };
}

/** The caterpillars of a chain that live, from the head to the end. */
export function membersOf(state: GameState, chain: number): Processionary[] {
  const members: Processionary[] = [];
  for (const enemy of state.enemies) {
    if (enemy.kind === "processionary" && enemy.chain === chain && enemy.hitPoints > 0) {
      members.push(enemy);
    }
  }
  return members.sort((a, b) => a.behind - b.behind);
}

/** The same angle, between minus half a turn and half a turn. */
function turnOf(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

/** The point to which the head crawls now, on its part of the way. */
function targetOf(chain: Chain, head: Point, player: Point): Point {
  const sideX = (side: number) => side * (FIELD.width / 2 - PROCESSIONARY.edge);
  switch (chain.path) {
    case "entering":
      // Into the field, along its first row.
      return { x: -sideX(chain.side), y: rowY(chain.row) };
    case "snaking":
      return { x: sideX(chain.side), y: rowY(chain.row) };
    case "milling": {
      // A point on the circle around Seven, a little ahead of the head. The circle gets smaller.
      const part = Math.min(chain.pathTicks / ticksOf(PROCESSIONARY.millSeconds), 1);
      const radius =
        PROCESSIONARY.millFrom + (PROCESSIONARY.millTo - PROCESSIONARY.millFrom) * part;
      const angle = Math.atan2(head.y - player.y, head.x - player.x) + PROCESSIONARY.millAhead;
      return { x: player.x + Math.cos(angle) * radius, y: player.y + Math.sin(angle) * radius };
    }
  }
}

/** The next part of the way, when the head reached its point or the circle is over. */
function nextPath(chain: Chain, head: Point): void {
  const set = (path: Chain["path"]) => {
    chain.path = path;
    chain.pathTicks = 0;
  };
  switch (chain.path) {
    case "entering":
      set("snaking");
      return;
    case "snaking":
      // One row lower and to the other side. After the lowest row, the circle around Seven.
      chain.side = chain.side === 1 ? -1 : 1;
      if (chain.row + 1 < PROCESSIONARY.rows.length) {
        chain.row += 1;
        return;
      }
      set("milling");
      return;
    case "milling":
      // Back to the top row, to the side that is farther away.
      chain.row = 0;
      chain.side = head.x < 0 ? 1 : -1;
      set("snaking");
      return;
  }
}

/** The head crawls one tick on its way and spins the thread. */
function crawlHead(state: GameState, chain: Chain, head: Processionary): void {
  chain.pathTicks += 1;
  const target = targetOf(chain, head, aimPointOf(state, head));
  const reached = Math.hypot(target.x - head.x, target.y - head.y) < PROCESSIONARY.reach;
  const millOver =
    chain.path === "milling" && chain.pathTicks >= ticksOf(PROCESSIONARY.millSeconds);
  if ((reached && chain.path !== "milling") || millOver) nextPath(chain, head);

  // It turns to its point, at most with its turn speed.
  const wanted = Math.atan2(target.y - head.y, target.x - head.x);
  const turn = turnOf(wanted - chain.heading);
  const most = PROCESSIONARY.turnSpeed * TICK_SECONDS;
  chain.heading += Math.max(-most, Math.min(most, turn));

  const way = PROCESSIONARY.speed * TICK_SECONDS;
  const last = chain.trail.at(-1);
  const from = last ?? { x: head.x, y: head.y };
  chain.crawled += way;
  chain.trail.push({
    x: from.x + Math.cos(chain.heading) * way,
    y: from.y + Math.sin(chain.heading) * way,
    at: chain.crawled,
  });
}

/** The caterpillars of the chain close the gaps: each one wants to sit right behind the one in front of it. */
function closeGaps(members: Processionary[]): void {
  const most = PROCESSIONARY.catchUp * TICK_SECONDS;
  members.forEach((member, place) => {
    const wanted = place * PROCESSIONARY.spacing;
    if (member.behind > wanted) member.behind = Math.max(wanted, member.behind - most);
  });
}

/** The thread that no caterpillar needs is gone. One point stays before the last caterpillar. */
function trimThread(chain: Chain, members: Processionary[]): void {
  const end = chain.crawled - (members.at(-1)?.behind ?? 0);
  const firstNeeded = chain.trail.findIndex((point) => point.at >= end);
  if (firstNeeded > 1) chain.trail.splice(0, firstNeeded - 1);
}

/**
 * A caterpillar shoots two stinging hairs: one to each side of its body. The hair on the side of Seven turns to him, at
 * most by `aim` radians: the hairs of a chain come from many places and meet where he is.
 */
function shootHairs(state: GameState, { x, y, aimX, aimY }: Processionary): void {
  const { speed, radius, aim } = PROCESSIONARY.hairs;
  const heading = Math.atan2(aimY, aimX);
  const target = aimPointOf(state, null);
  const toSeven = turnOf(Math.atan2(target.y - y, target.x - x) - heading);
  for (const side of [-1, 1]) {
    const straight = (side * Math.PI) / 2;
    const turn = toSeven * side > 0 ? Math.max(-aim, Math.min(aim, toSeven - straight)) : 0;
    const angle = heading + straight + turn;
    const speedX = Math.cos(angle) * speed;
    const speedY = Math.sin(angle) * speed;
    state.drops.push({ x, y, prevX: x, prevY: y, speedX, speedY, radius });
  }
}

/**
 * The wave of the stinging hairs of a chain, for one tick: it runs from the head to the end. Each caterpillar in the
 * field bristles up, and each second one shoots. A wrapped caterpillar takes no part. After the last one, the chain
 * waits for the next wave. After the end of a game, no hair flies.
 */
function waveOfHairs(
  state: GameState,
  chain: Chain,
  members: Processionary[],
  events: SimEvent[],
): void {
  const { againSeconds, bristleSeconds, rippleSeconds, every } = PROCESSIONARY.hairs;
  chain.hairTicks -= 1;
  if (chain.hairTicks >= 0 || state.over !== null) return;
  const since = -chain.hairTicks - 1;
  const bristle = ticksOf(bristleSeconds);
  const ripple = ticksOf(rippleSeconds);
  members.forEach((member, place) => {
    if (member.state === "waiting" || isWrapped(state, member)) return;
    const own = since - place * ripple;
    if (own === 0) setState(member, "bristling");
    if (own !== bristle || member.state !== "bristling") return;
    setState(member, "crawling");
    if (place % every !== 0) return;
    shootHairs(state, member);
    // One soft sound for four caterpillars: a long chain would rattle.
    if (place % (4 * every) === 0) events.push({ type: "enemy-spit", x: member.x, y: member.y });
  });
  if (since < members.length * ripple + bristle) return;
  chain.hairTicks = ticksOf(againSeconds);
  // A caterpillar that moved up to the front in the wave calms down too.
  for (const member of members) if (member.state === "bristling") setState(member, "crawling");
}

/**
 * Moves one caterpillar for one tick. The head of a chain moves the whole chain: it crawls, spins the thread and lets
 * the others close their gaps. Each caterpillar then takes its place on the thread. A wrapped caterpillar stops its
 * whole chain: the ones behind it cannot pass it on the thread, and the head does not leave them.
 */
export function moveProcessionary(
  state: GameState,
  caterpillar: Processionary,
  group: ProcessionaryGroup,
  events: SimEvent[],
): void {
  if (caterpillar.head) {
    // The head of the next chain waits for its time.
    if (caterpillar.state === "waiting" && caterpillar.stateTicks < caterpillar.delayTicks) return;
    let chain = chainOf(state, caterpillar.chain);
    if (chain === undefined) {
      chain = startChain(caterpillar.chain, group.length);
      state.chains.push(chain);
    }
    const members = membersOf(state, caterpillar.chain);
    if (!members.some((member) => isWrapped(state, member))) crawlHead(state, chain, caterpillar);
    closeGaps(members);
    trimThread(chain, members);
    waveOfHairs(state, chain, members, events);
  }
  const chain = chainOf(state, caterpillar.chain);
  if (chain === undefined) return;
  const place = pointOn(chain, chain.crawled - caterpillar.behind);
  caterpillar.x = place.x;
  caterpillar.y = place.y;
  caterpillar.aimX = place.aimX;
  caterpillar.aimY = place.aimY;
  const inField = Math.abs(place.x) < FIELD.width / 2 + PROCESSIONARY.radius;
  if (caterpillar.state === "waiting" && inField) {
    setState(caterpillar, "crawling");
  }
}

/**
 * When the head of a chain dies, the next caterpillar is the new head. The chain goes back to its place: the thread in
 * front of it is gone. The chain does not stop: the new head crawls on along the way of the old head.
 */
export function passTheHead(state: GameState, dead: Processionary): void {
  if (!dead.head) return;
  const chain = chainOf(state, dead.chain);
  // The dead head has no hit points: it is not among the members.
  const members = membersOf(state, dead.chain);
  const next = members[0];
  if (chain === undefined || next === undefined) return;
  const shift = next.behind;
  for (const member of members) member.behind -= shift;
  next.head = true;
  dead.head = false;
  chain.crawled -= shift;
  const place = pointOn(chain, chain.crawled);
  while ((chain.trail.at(-1)?.at ?? 0) > chain.crawled && chain.trail.length > 2) chain.trail.pop();
  chain.trail.push({ x: place.x, y: place.y, at: chain.crawled });
  chain.heading = Math.atan2(place.aimY, place.aimX);
}
