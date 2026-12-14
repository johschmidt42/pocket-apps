import { expect, test } from "vitest";
import { ANT, BEETLE, BOMBARDIER, CATERPILLAR, EARWIG, NEST, STINK } from "../content/enemies.ts";
import { MUZZLE_Y } from "../content/tuning.ts";
import {
  CHESTNUT_ROCKET,
  SILK_BOMB,
  SNOWBERRIES,
  SPECIAL,
  type SpecialWeapon,
} from "../content/weapons.ts";
import { FIRST_ANTS, WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { NO_UPGRADES } from "../content/upgrades.ts";
import { refillCharges, specialHits, switchSpecial } from "./specials.ts";
import { createState, type Enemy, type GameState, type SpecialShot } from "./state.ts";
import { step } from "./step.ts";

const PRESS: Input = { ...NO_INPUT, special: true };

function run(state: GameState, ticks: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < ticks; tick++) events.push(...step(state, NO_INPUT));
  return events;
}

/** Runs until the first special shot bursts. Returns the events. */
function runUntilBurst(state: GameState): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < 2 * TICKS_PER_SECOND; tick++) {
    events.push(...step(state, NO_INPUT));
    if (state.specialBursts.length > 0) return events;
  }
  throw new Error("No burst after 2 seconds.");
}

/** A shot at the end of its way: it bursts at its place in the next call of `specialHits()`. */
function shotAt(kind: SpecialWeapon, x: number, y: number): SpecialShot {
  return { kind, x, y, prevX: x, prevY: y, startY: y - 2000, speedY: 0, age: 100000 };
}

/** One enemy of this kind of the wave of all enemies, in the field at this place. */
function enemyAt(state: GameState, kind: Enemy["kind"], x: number, y: number): Enemy {
  const enemy = state.enemies.find((candidate) => candidate.kind === kind)!;
  enemy.state = kind === "earwig" ? "clinging" : kind === "caterpillar" ? "falling" : "hovering";
  enemy.x = x;
  enemy.y = y;
  return enemy;
}

test("a press fires one charge: a rocket flies up from Seven, faster and faster, and bursts at the end of its reach", () => {
  const state = createState();
  const { player } = state;
  expect(player).toMatchObject({ special: "rocket", charges: SPECIAL.charges });
  const fired = step(state, PRESS);
  expect(fired).toContainEqual({
    type: "special-fired",
    kind: "rocket",
    x: player.x,
    y: player.y + MUZZLE_Y,
  });
  expect(player.charges).toBe(SPECIAL.charges - 1);
  // A second press at once fires nothing: a double click does not cost two charges.
  step(state, PRESS);
  expect(player.charges).toBe(SPECIAL.charges - 1);
  expect(state.specials).toHaveLength(1);

  const rocket = state.specials[0]!;
  run(state, 10);
  const slow = rocket.speedY;
  run(state, 10);
  expect(rocket.speedY).toBeGreaterThan(slow);
  // No enemy is in the field yet: it flies to the end of its reach.
  const events = runUntilBurst(state);
  const burst = events.find((event) => event.type === "rocket-burst")!;
  expect(burst.y - (player.y + MUZZLE_Y)).toBeGreaterThanOrEqual(CHESTNUT_ROCKET.reach);
  expect(burst.y - (player.y + MUZZLE_Y)).toBeLessThan(CHESTNUT_ROCKET.reach + 20);
  expect(state.specials).toHaveLength(0);

  // After the pause, the next press fires the next charge.
  step(state, PRESS);
  expect(player.charges).toBe(SPECIAL.charges - 2);
});

test("with no charge left, a press fires nothing, and the sim tells it. A new wave fills the charges", () => {
  const state = createState();
  state.player.charges = 0;
  expect(step(state, PRESS)).toContainEqual({ type: "special-empty" });
  expect(state.specials).toHaveLength(0);
  refillCharges(state);
  expect(state.player.charges).toBe(SPECIAL.charges);
});

test("a dead Seven fires nothing", () => {
  const state = createState();
  state.over = "lost";
  step(state, PRESS);
  expect(state.player.charges).toBe(SPECIAL.charges);
});

test("a rocket bursts at the first enemy that it touches and kills a group of ants", () => {
  const state = createState(1, { ants: { ...FIRST_ANTS, swayDistance: 0 } });
  state.player.immortal = true;
  // The block of ants is at its place. Seven is under its middle.
  run(state, 6 * TICKS_PER_SECOND);
  const before = state.enemies.length;
  state.player.x = state.enemies.find((enemy) => enemy.state === "formation")!.x;
  step(state, PRESS);
  const events = runUntilBurst(state);
  const burst = events.find((event) => event.type === "rocket-burst")!;
  // It burst under the block, long before the end of its reach.
  expect(burst.y - state.player.y).toBeLessThan(CHESTNUT_ROCKET.reach);
  expect(before - state.enemies.length).toBeGreaterThanOrEqual(3);
});

test("the burst hurts much in the middle and less at the edge, and it is a blast: it hurts armor", () => {
  const state = createState(1, { ...WAVES.all, wasps: { nests: 1, top: 300, wasps: 0 } });
  const middle = enemyAt(state, "nest", 0, 0);
  const edge = enemyAt(state, "bombardier", CHESTNUT_ROCKET.blastRadius, 0);
  const earwig = enemyAt(state, "earwig", 30, 40);
  const beetle = enemyAt(state, "beetle", -40, 20);
  const far = enemyAt(state, "ant", 500, 0);
  const edgeBefore = edge.hitPoints;
  state.specials.push(shotAt("rocket", 0, 0));
  const events: SimEvent[] = [];
  specialHits(state, events);
  expect(events).toContainEqual({ type: "rocket-burst", x: 0, y: 0, size: 1 });
  expect(middle.hitPoints).toBe(NEST.hitPoints - CHESTNUT_ROCKET.centerDamage);
  expect(edgeBefore - edge.hitPoints).toBeCloseTo(CHESTNUT_ROCKET.edgeDamage);
  // A stone does a third of its damage to an earwig with closed wing covers. The burst hurts it fully.
  expect(earwig.hitPoints).toBeLessThan(EARWIG.hitPoints * (1 - EARWIG.armorFactor));
  expect(state.enemies).not.toContain(earwig);
  // The burst breaks the plates of a beetle: they take its damage first.
  expect(beetle.kind === "beetle" && beetle.armor).toBeLessThan(BEETLE.plateArmor);
  expect(beetle.hitPoints).toBe(BEETLE.hitPoints);
  expect(events.some((event) => event.type === "armor-broke")).toBe(true);
  // An enemy out of the circle and an enemy that waits out of the field are not hurt.
  expect(far.hitPoints).toBe(ANT.hitPoints);
});

test("the burst destroys the enemy shots in its circle and blows the stink clouds away", () => {
  const state = createState(1, { ...WAVES.ants, stinkbugs: { count: 1, top: 270 } });
  state.drops.push(
    { x: 50, y: 0, prevX: 50, prevY: 0, speedX: 0, speedY: -300, radius: 8 },
    { x: 400, y: 0, prevX: 400, prevY: 0, speedX: 0, speedY: -300, radius: 8 },
  );
  state.stinkBombs.push({
    x: 0,
    y: 60,
    prevX: 0,
    prevY: 60,
    speedX: 0,
    speedY: 0,
    targetX: 0,
    targetY: -200,
    ticks: 50,
  });
  const cloud = { x: 100, y: 0, prevX: 100, prevY: 0, pushX: 0, pushY: 0, age: 0, life: 900 };
  state.clouds.push(
    { ...cloud, radius: 60, size: 60, look: 0.5 },
    { ...cloud, x: 0, radius: 60, size: 60, look: 0.5 },
    { ...cloud, x: 600, radius: 60, size: 60, look: 0.5 },
  );
  state.specials.push(shotAt("rocket", 0, 0));
  specialHits(state, []);
  expect(state.drops.map((drop) => drop.x)).toEqual([400]);
  expect(state.stinkBombs).toHaveLength(0);
  // A cloud flies away from the middle. A cloud right in the middle flies up. A far cloud stays.
  expect(state.clouds[0]!.pushX).toBe(STINK.pushMost);
  expect(state.clouds[1]!.pushY).toBe(STINK.pushMost);
  expect(state.clouds[2]!.pushX).toBe(0);
});

test("the burst tears each cell of a web in its circle open", () => {
  const state = createState(1, { weavers: WAVES.weavers.weavers! });
  state.player.immortal = true;
  state.player.x = -760;
  // Both webs are done.
  run(state, 7 * TICKS_PER_SECOND);
  const web = state.webs[0]!;
  expect(web.cells.every((cell) => !cell.open)).toBe(true);
  // The burst is at the edge of the web: the weaver in the middle lives, and its web stays.
  state.specials.push(shotAt("rocket", web.x + 130, web.y));
  const events = run(state, 3);
  expect(events.some((event) => event.type === "web-torn")).toBe(true);
  const open = web.cells.filter((cell) => cell.open).length;
  expect(open).toBeGreaterThan(0);
  expect(open).toBeLessThan(web.cells.length);
});

test("a caterpillar that a rocket kills bursts in the same tick", () => {
  const state = createState(1, WAVES.all);
  state.player.immortal = true;
  const caterpillar = enemyAt(state, "caterpillar", 0, 200);
  // A caterpillar with a long fuse holds still.
  if (caterpillar.kind === "caterpillar") {
    caterpillar.state = "fusing";
    caterpillar.fuseTicks = 1000;
  }
  state.specials.push(shotAt("rocket", 0, 230));
  const events = step(state, NO_INPUT);
  expect(state.enemies).not.toContain(caterpillar);
  expect(events).toContainEqual(expect.objectContaining({ type: "blast", x: 0 }));
  expect(events.findIndex((event) => event.type === "rocket-burst")).toBeLessThan(
    events.findIndex((event) => event.type === "blast"),
  );
  expect(CATERPILLAR.hitPoints).toBeLessThan(CHESTNUT_ROCKET.edgeDamage);
});

test("a silk bomb flies forward in a fixed time and bursts into a net at the end of its way", () => {
  const state = createState();
  state.player.special = "silk";
  step(state, PRESS);
  const events = runUntilBurst(state);
  const burst = events.find((event) => event.type === "silk-burst")!;
  expect(burst.y - (state.player.y + MUZZLE_Y)).toBeCloseTo(SILK_BOMB.reach, 0);
  expect(state.tick).toBeGreaterThanOrEqual(SILK_BOMB.seconds * TICKS_PER_SECOND);
});

test("a shot that leaves the field at the top bursts at the edge", () => {
  const state = createState();
  state.player.y = 300;
  state.player.special = "silk";
  step(state, PRESS);
  const events = runUntilBurst(state);
  const burst = events.find((event) => event.type === "silk-burst")!;
  expect(burst.y).toBeLessThanOrEqual(480);
});

test("the net wraps each enemy in its circle, catches the enemy shots and hurts nobody", () => {
  const state = createState(1, WAVES.all);
  const near = enemyAt(state, "bombardier", 100, 50);
  const far = enemyAt(state, "beetle", 400, 0);
  state.drops.push({ x: -60, y: 0, prevX: -60, prevY: 0, speedX: 0, speedY: -300, radius: 8 });
  state.specials.push(shotAt("silk", 0, 0));
  const events: SimEvent[] = [];
  specialHits(state, events);
  expect(events).toEqual([{ type: "silk-burst", x: 0, y: 0, size: 1 }]);
  expect(state.cocoons.map((cocoon) => cocoon.id)).toEqual([near.id]);
  expect(state.cocoons.some((cocoon) => cocoon.id === far.id)).toBe(false);
  expect(near.hitPoints).toBe(48);
  expect(state.drops).toHaveLength(0);
});

test("with steps of its power, the burst of the rocket has a larger circle and does more damage", () => {
  /** The burst of a rocket next to a bombardier, with these steps of its power. */
  const burst = (steps: number, distance: number) => {
    const state = createState(1, WAVES.all);
    state.player.powers = { rocket: steps };
    const bombardier = enemyAt(state, "bombardier", distance, 0);
    const before = bombardier.hitPoints;
    state.specials.push(shotAt("rocket", 0, 0));
    const events: SimEvent[] = [];
    specialHits(state, events);
    return { damage: before - bombardier.hitPoints, events };
  };
  const plain = burst(0, 60);
  const strong = burst(2, 60);
  expect(plain.damage).toBeGreaterThan(0);
  expect(strong.damage).toBeGreaterThan(plain.damage * (1 + 2 * SPECIAL.blast.power));
  expect(strong.events).toContainEqual({
    type: "rocket-burst",
    x: 0,
    y: 0,
    size: 1 + 2 * SPECIAL.blast.radius,
  });
  // A bombardier out of the plain circle is in the larger one.
  const outside = CHESTNUT_ROCKET.blastRadius * 1.1 + BOMBARDIER.radius;
  expect(burst(0, outside).damage).toBe(0);
  expect(burst(2, outside).damage).toBeGreaterThan(0);
});

test("with a step of its power, the net holds the enemies longer, and the steps of another weapon do not count", () => {
  const state = createState(1, WAVES.all);
  state.player.powers = { silk: 1, rocket: 3 };
  enemyAt(state, "bombardier", 50, 0);
  state.specials.push(shotAt("silk", 0, 0));
  specialHits(state, []);
  expect(state.cocoons[0]?.wrapTicks).toBe(
    Math.round(Math.round(SILK_BOMB.wrapSeconds * TICKS_PER_SECOND) * (1 + SPECIAL.blast.power)),
  );
});

test("Seven changes to the next special weapon that he carries, and each one keeps its charges", () => {
  const { player } = createState();
  switchSpecial(player);
  expect(player).toMatchObject({ special: "rocket", spareSpecials: [] });
  player.charges = 1;
  player.spareSpecials = [{ kind: "silk", charges: 3 }];
  switchSpecial(player);
  expect(player).toMatchObject({
    special: "silk",
    charges: 3,
    spareSpecials: [{ kind: "rocket", charges: 1 }],
  });
});

test("the mouse wheel changes the special weapon in the campaign, where Seven has no gas", () => {
  const state = createState();
  state.player.hasGas = false;
  state.player.spareSpecials = [{ kind: "silk", charges: 2 }];
  step(state, { ...NO_INPUT, weapon: "next" });
  expect(state.player).toMatchObject({ special: "silk", charges: 2, weapon: state.player.primary });
});

test("a refill fills all special weapons, with the charges of the upgrade", () => {
  const state = createState();
  state.player.upgrades = { ...NO_UPGRADES, charges: 1 };
  state.player.charges = 0;
  state.player.spareSpecials = [{ kind: "silk", charges: 0 }];
  refillCharges(state);
  expect(state.player.charges).toBe(SPECIAL.charges + 1);
  expect(state.player.spareSpecials).toEqual([{ kind: "silk", charges: SPECIAL.charges + 1 }]);
});

/** One ant that stands still, with many hit points, and Seven with the snowberries under it. */
function underAnt(away: number): { state: GameState; ant: Enemy } {
  const state = createState(1, { ants: { ...FIRST_ANTS, columns: 1, rows: 1, swayDistance: 0 } });
  const ant = state.enemies[0]!;
  ant.state = "formation";
  step(state, NO_INPUT);
  ant.hitPoints = 1000;
  state.player.special = "berries";
  state.player.x = ant.x;
  state.player.y = ant.y - MUZZLE_Y - away;
  return { state, ant };
}

/** Seven throws a handful, and the berries pop. Returns all events. */
const throwOne = (state: GameState) => [...step(state, PRESS), ...run(state, TICKS_PER_SECOND)];

const popsIn = (events: SimEvent[]) =>
  events.flatMap((event) => (event.type === "berries-burst" ? [event] : []));

test("a press throws a handful of snowberries in a fan: each one pops at the end of its way", () => {
  const state = createState();
  state.enemies = [];
  state.player.special = "berries";
  const { x, y } = state.player;
  step(state, PRESS);
  expect(state.specials).toHaveLength(SNOWBERRIES.fan.length);
  expect(state.player.charges).toBe(SPECIAL.charges - 1);
  const pops = popsIn(run(state, TICKS_PER_SECOND));
  expect(pops).toHaveLength(SNOWBERRIES.fan.length);
  // They pop far to the left and to the right, each near the end of its way.
  const ways = pops.map((pop) => Math.hypot(pop.x - x, pop.y - y - MUZZLE_Y)).sort((a, b) => a - b);
  const reaches = SNOWBERRIES.fan.map(({ reach }) => reach).sort((a, b) => a - b);
  ways.forEach((way, index) => {
    expect(Math.abs(way - reaches[index]!)).toBeLessThan(20);
  });
  expect(Math.max(...pops.map((pop) => pop.x - x))).toBeGreaterThan(220);
  expect(Math.min(...pops.map((pop) => pop.x - x))).toBeLessThan(-220);
});

test("one handful hurts an enemy only one time, also when some berries pop at it", () => {
  const { state, ant } = underAnt(100);
  const events = throwOne(state);
  expect(
    popsIn(events).filter((pop) => Math.hypot(pop.x - ant.x, pop.y - ant.y) < 60).length,
  ).toBeGreaterThan(1);
  expect(1000 - ant.hitPoints).toBeCloseTo(SNOWBERRIES.damage);
  // The next handful hurts it again.
  throwOne(state);
  expect(1000 - ant.hitPoints).toBeCloseTo(2 * SNOWBERRIES.damage);
});

test("the power of the snowberries makes the pops larger and stronger, and a pop destroys the enemy shots in it", () => {
  const { state, ant } = underAnt(150);
  state.player.powers = { berries: 2 };
  const shot = {
    x: ant.x + 40,
    y: ant.y + 30,
    prevX: 0,
    prevY: 0,
    speedX: 0,
    speedY: 0,
    radius: 8,
  };
  state.drops = [shot] as GameState["drops"];
  const events = throwOne(state);
  expect(popsIn(events)[0]?.size).toBeCloseTo(1 + 2 * SPECIAL.blast.radius);
  expect(1000 - ant.hitPoints).toBeCloseTo(SNOWBERRIES.damage * (1 + 2 * SPECIAL.blast.power));
  expect(state.drops).toHaveLength(0);
});
