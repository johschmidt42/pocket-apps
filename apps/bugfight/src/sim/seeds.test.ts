import { describe, expect, test } from "vitest";
import { ANT } from "../content/enemies.ts";
import {
  barrelOf,
  SEED_SHOOTER,
  seedsOf,
  type SeedCoat,
  type SeedCore,
} from "../content/weapons.ts";
import { BOSS_WAVES, FIRST_ANTS } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import { countStone, refundStones, shoot, splintersOf } from "./seeds.ts";
import { TALISMAN } from "../content/talismans.ts";
import { step } from "./step.ts";

const FIRE: Input = { ...NO_INPUT, fire: true };

/** A game with the "Kernspucker" and one ant straight over Seven that never spits. */
function withSeeds(): GameState {
  const state = createState(1, { ants: { ...FIRST_ANTS, columns: 1, rows: 1, swayDistance: 0 } });
  state.enemies[0]!.state = "formation";
  state.seed = 0;
  state.player.primary = "seeds";
  step(state, { ...NO_INPUT, weapon: "primary" });
  return state;
}

function run(state: GameState, seconds: number, input: Input): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    events.push(...step(state, input));
  }
  return events;
}

const count = (events: SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

test("a key changes between the primary weapon and the gas, and each weapon is used only when Seven carries it", () => {
  const state = createState();
  // Seven starts with his primary weapon. The default is the "Kernspucker".
  expect(state.player.primary).toBe("seeds");
  expect(state.player.weapon).toBe("seeds");
  step(state, FIRE);
  expect(state.seeds).toHaveLength(1);
  step(state, { ...FIRE, weapon: "spray" });
  expect(state.player.weapon).toBe("spray");
  expect(state.player.gauges.spray.active).toBe(true);
  expect(state.seeds).toHaveLength(1);
  step(state, { ...FIRE, weapon: "primary" });
  expect(state.player.weapon).toBe("seeds");
  expect(state.player.gauges.spray.active).toBe(false);

  // With the burning glass as the primary weapon, the key 1 gives the lens.
  const other = createState();
  other.player.primary = "lens";
  other.player.weapon = "spray";
  step(other, { ...FIRE, weapon: "primary" });
  expect(other.player.weapon).toBe("lens");
  expect(other.player.gauges.lens.active).toBe(true);
  expect(other.puffs).toHaveLength(0);
});

test("the mouse wheel changes between the primary weapon and the gas", () => {
  const state = createState();
  state.player.primary = "seeds";
  state.player.weapon = "seeds";
  step(state, { ...NO_INPUT, weapon: "next" });
  expect(state.player.weapon).toBe("spray");
  step(state, { ...NO_INPUT, weapon: "next" });
  expect(state.player.weapon).toBe("seeds");
});

test("the weapon shoots at its rate, one stone of the drum per shot", () => {
  const state = withSeeds();
  state.player.x = 500;
  const events = run(state, 0.5, FIRE);
  const shots = Math.ceil(0.5 * SEED_SHOOTER.magazine.usesPerSecond);
  expect(count(events, "seed-shot")).toBe(shots);
  expect(state.player.gauges.seeds.rounds).toBe(SEED_SHOOTER.magazine.rounds - shots);
});

test("a stone flies straight up and leaves the field", () => {
  const state = withSeeds();
  state.player.x = 500;
  step(state, FIRE);
  const stone = state.seeds[0]!;
  expect(stone.x).toBe(500);
  const startY = stone.y;
  run(state, 0.25, NO_INPUT);
  expect(stone.x).toBe(500);
  expect(stone.y - startY).toBeCloseTo(SEED_SHOOTER.speed * 0.25, 0);
  run(state, 1, NO_INPUT);
  expect(state.seeds).toHaveLength(0);
});

test("an empty drum locks the weapon until the drum is full again", () => {
  const state = withSeeds();
  state.player.x = 500;
  const emptySeconds = SEED_SHOOTER.magazine.rounds / SEED_SHOOTER.magazine.usesPerSecond;
  const events = run(state, emptySeconds, FIRE);
  expect(count(events, "seed-shot")).toBe(SEED_SHOOTER.magazine.rounds);
  expect(count(events, "drum-empty")).toBe(1);
  expect(state.player.gauges.seeds.locked).toBe(true);

  // The player holds the button. The drum fills stone by stone, and Seven does not shoot.
  const during = run(state, SEED_SHOOTER.magazine.refillSeconds * 0.5, FIRE);
  expect(count(during, "seed-shot")).toBe(0);
  expect(state.player.gauges.seeds.rounds).toBeGreaterThan(0);
  expect(state.player.gauges.seeds.rounds).toBeLessThan(SEED_SHOOTER.magazine.rounds);

  const after = run(state, SEED_SHOOTER.magazine.refillSeconds * 0.6, FIRE);
  expect(state.player.gauges.seeds.locked).toBe(false);
  expect(count(after, "seed-shot")).toBeGreaterThan(0);
});

test("a drum that is not empty fills again after a short pause", () => {
  const state = withSeeds();
  state.player.x = 500;
  run(state, 0.5, FIRE);
  const left = state.player.gauges.seeds.rounds;
  expect(left).toBeLessThan(SEED_SHOOTER.magazine.rounds);
  run(state, SEED_SHOOTER.magazine.refillDelaySeconds - 0.05, NO_INPUT);
  expect(state.player.gauges.seeds.rounds).toBe(left);
  run(state, SEED_SHOOTER.magazine.refillSeconds, NO_INPUT);
  expect(state.player.gauges.seeds.rounds).toBe(SEED_SHOOTER.magazine.rounds);
});

test("a stone hurts the first enemy that it touches and is gone", () => {
  const state = withSeeds();
  const ant = state.enemies[0]!;
  // An enemy that is harder than an ant: it lives on after one stone.
  ant.hitPoints = 20;
  step(state, FIRE);
  const events = run(state, 0.5, NO_INPUT);
  expect(ant.hitPoints).toBe(20 - SEED_SHOOTER.damage);
  expect(count(events, "enemy-hit")).toBe(1);
  expect(state.seeds).toHaveLength(0);
});

test("one stone kills an ant, and the last ant wins the game", () => {
  const state = withSeeds();
  expect(SEED_SHOOTER.damage).toBeGreaterThanOrEqual(ANT.hitPoints);
  step(state, FIRE);
  const events = run(state, 0.5, NO_INPUT);
  expect(count(events, "enemy-died")).toBe(1);
  expect(state.enemies).toHaveLength(0);
  expect(state.over).toBe("won");
});

test("a higher level makes the stones stronger and larger, and never adds a stone", () => {
  expect(seedsOf(1)).toEqual({ count: 1, damage: 8, radius: SEED_SHOOTER.radius });
  for (const level of [2, 3, 4, 10]) {
    expect(seedsOf(level).count).toBe(1);
    expect(seedsOf(level).damage).toBeCloseTo(
      seedsOf(level - 1).damage + SEED_SHOOTER.damagePerLevel,
    );
  }
  // A stone gets a little larger with each level.
  expect(seedsOf(2).radius).toBeGreaterThan(seedsOf(1).radius);
  expect(seedsOf(10).radius).toBeCloseTo(SEED_SHOOTER.radius * 1.36);

  const state = withSeeds();
  state.player.x = 500;
  state.player.level = 7;
  state.player.barrel = "double";
  step(state, FIRE);
  // Two stones at each level: only the barrel gives the number.
  expect(state.seeds.map((stone) => stone.x)).toEqual([488, 512]);
  expect(state.seeds[0]?.radius).toBe(seedsOf(7).radius);
  expect(state.player.gauges.seeds.rounds).toBe(SEED_SHOOTER.magazine.rounds - 1);
});

test("the weapon that Seven does not carry fills again", () => {
  const state = withSeeds();
  state.player.x = 500;
  run(state, 0.7, FIRE);
  expect(state.player.gauges.seeds.rounds).toBeLessThan(SEED_SHOOTER.magazine.rounds);
  // Seven changes to the gas and sprays. The drum fills in this time.
  step(state, { ...NO_INPUT, weapon: "spray" });
  run(state, 2, FIRE);
  expect(state.player.gauges.seeds.rounds).toBe(SEED_SHOOTER.magazine.rounds);
  expect(state.player.gauges.spray.pressure).toBeLessThan(1);
});

/** A game with two ants straight over Seven, one over the other, that never spit. The stones are of the kind `core`. */
function twoInLine(core: SeedCore, coat: SeedCoat = "none"): GameState {
  const state = createState(1, { ants: { ...FIRST_ANTS, columns: 1, rows: 2, swayDistance: 0 } });
  for (const ant of state.enemies) {
    ant.state = "formation";
    ant.hitPoints = 1000;
  }
  state.seed = 0;
  state.player.primary = "seeds";
  state.player.core = core;
  state.player.coat = coat;
  step(state, { ...NO_INPUT, weapon: "primary" });
  return state;
}

/** The ants that a stone hurt, by the hit points that they lost. */
const hurtAnts = (state: GameState) => state.enemies.filter((enemy) => enemy.hitPoints < 1000);

describe("the kinds of stones (a prototype of the upgrades)", () => {
  test("a plain stone hurts only the first ant in its way", () => {
    const state = twoInLine("plain");
    step(state, FIRE);
    run(state, 0.5, NO_INPUT);
    expect(hurtAnts(state)).toHaveLength(1);
  });

  test("a piercing stone flies on through the first ant and hurts the second one too, each one time, the second one less", () => {
    const state = twoInLine("pierce");
    step(state, FIRE);
    expect(state.seeds[0]?.kind).toBe("piercer");
    const events = run(state, 0.5, NO_INPUT);
    expect(hurtAnts(state)).toHaveLength(2);
    expect(count(events, "seed-pierce")).toBe(1);
    const losses = state.enemies.map((ant) => 1000 - ant.hitPoints).sort((a, b) => b - a);
    expect(losses[0]).toBeCloseTo(SEED_SHOOTER.damage);
    expect(losses[1]).toBeCloseTo(SEED_SHOOTER.damage * SEED_SHOOTER.pierceDamage[0]!);
  });

  test("a boss stops a piercing stone: what is behind the boss is safe", () => {
    const state = createState(1, BOSS_WAVES.bigcaterpillar);
    const boss = state.enemies[0]!;
    run(state, 8, NO_INPUT);
    Object.assign(state.player, {
      immortal: true,
      primary: "seeds",
      core: "pierce",
      special: null,
    });
    step(state, { ...NO_INPUT, weapon: "primary" });
    state.seeds = [];
    const before = boss.hitPoints;
    const events: SimEvent[] = [];
    for (let tick = 0; tick < 4 * TICKS_PER_SECOND && boss.hitPoints === before; tick++) {
      state.player.x = boss.x;
      events.push(...step(state, FIRE));
    }
    expect(boss.hitPoints).toBeLessThan(before);
    expect(count(events, "seed-pierce")).toBe(0);
  });

  test("a splitting stone bursts at its first hit into two weaker splinters that fly on to the sides", () => {
    const state = twoInLine("split");
    step(state, FIRE);
    let events: SimEvent[] = [];
    for (
      let tick = 0;
      tick < TICKS_PER_SECOND && state.seeds.every((seed) => seed.kind !== "splinter");
      tick++
    ) {
      events = step(state, NO_INPUT);
    }
    expect(count(events, "seed-split")).toBe(1);
    const splinters = state.seeds.filter((seed) => seed.kind === "splinter");
    expect(splinters).toHaveLength(SEED_SHOOTER.split.count[0]!);
    expect(splinters.map((seed) => Math.sign(seed.speedX)).sort()).toEqual([-1, 1]);
    for (const splinter of splinters) {
      expect(splinter.speedY).toBeGreaterThan(0);
      expect(splinter.damage).toBe(SEED_SHOOTER.damage * SEED_SHOOTER.split.damage[0]!);
      expect(splinter.radius).toBeLessThan(SEED_SHOOTER.radius);
    }
    // The splinters fly to the sides, out of the field: none hits the first ant again.
    run(state, 1.5, NO_INPUT);
    expect(state.seeds).toHaveLength(0);
    const first = state.enemies.find((enemy) => enemy.hitPoints < 1000);
    expect(1000 - (first?.hitPoints ?? 0)).toBe(SEED_SHOOTER.damage);
  });
});

describe("the steps of the way of the stones", () => {
  test("a piercing stone goes through one enemy, and through two with the last step", () => {
    for (const step of [1, 2, 3, 4]) {
      const state = withSeeds();
      state.player.core = "pierce";
      state.player.coreStep = step;
      shoot(state, true, []);
      expect(state.seeds[0]?.pierce).toBe(SEED_SHOOTER.pierceThrough[step - 1]);
    }
  });

  test("a splitting stone bursts into stronger splinters with each step, and into a third one with the last step", () => {
    const state = withSeeds();
    state.player.core = "split";
    shoot(state, true, []);
    const [seed] = state.seeds;
    expect([1, 2, 3, 4].map((step) => splintersOf(seed!, state.enemies[0]!, step).length)).toEqual(
      SEED_SHOOTER.split.count,
    );
    // Three splinters: one flies straight on.
    expect(splintersOf(seed!, state.enemies[0]!, 4)[1]?.speedX).toBeCloseTo(0);
  });

  // `across`: where the stone hits the ant, from its middle.
  test.each([
    { coreStep: 1, across: 0 },
    { coreStep: 1, across: -22 },
    { coreStep: 1, across: 22 },
    { coreStep: 4, across: 12 },
  ])(
    "the outer splinters hit the neighbors at a slant of an ant in a block: $coreStep, $across",
    ({ coreStep, across }) => {
      const state = createState(1, { ants: { ...FIRST_ANTS, swayDistance: 0 } });
      // The whole block is in its place, and no ant dies.
      for (const enemy of state.enemies) {
        enemy.state = "formation";
        enemy.hitPoints = 1000;
      }
      state.player.core = "split";
      state.player.coreStep = coreStep;
      step(state, NO_INPUT);
      const lowest = Math.min(...state.enemies.map(({ y }) => y));
      const row = state.enemies.filter(({ y }) => Math.abs(y - lowest) < 1);
      const target = row.toSorted((one, other) => Math.abs(one.x) - Math.abs(other.x))[0]!;
      state.player.x = target.x + across;
      step(state, { ...FIRE, weapon: "primary" });
      run(state, 1.2, NO_INPUT);
      const hit = state.enemies
        .filter(({ hitPoints }) => hitPoints < 1000)
        .map(({ x, y }) => [
          Math.round((x - target.x) / FIRST_ANTS.spacingX),
          Math.round((y - lowest) / FIRST_ANTS.spacingY),
        ]);
      expect(hit).toEqual(
        expect.arrayContaining([
          [0, 0],
          [-1, 1],
          [1, 1],
        ]),
      );
    },
  );

  test("the splinters do not fly to an enemy that no stone can hit", () => {
    const state = createState(1, { ants: { ...FIRST_ANTS, columns: 2, rows: 1 } });
    const [hit, other] = state.enemies;
    Object.assign(hit!, { x: 0, y: 0, state: "formation" });
    Object.assign(other!, { x: 120, y: 85, state: "formation" });
    shoot(state, true, []);
    const seed = { ...state.seeds[0]!, x: 0, y: -20 };
    const right = () => {
      const last = splintersOf(seed, hit!, 1, state.enemies).at(-1)!;
      return Math.atan2(last.speedX, last.speedY);
    };
    expect(right()).toBeCloseTo(Math.atan2(120, 105));
    other!.state = "waiting";
    expect(right()).toBeCloseTo(SEED_SHOOTER.split.angle);
  });

  test("the horn of the rhino beetle makes the stones stronger, but only with few spots", () => {
    const damageWith = (spots: number) => {
      const state = withSeeds();
      state.player.talismans = ["horn"];
      state.player.spots = spots;
      shoot(state, true, []);
      return state.seeds[0]?.damage;
    };
    const { horn } = TALISMAN;
    expect(damageWith(horn.spots + 1)).toBe(SEED_SHOOTER.damage);
    expect(damageWith(horn.spots)).toBe(SEED_SHOOTER.damage * horn.damage);
  });
});

describe("the barrels (a prototype of the upgrades)", () => {
  test("a double barrel shoots twice the stones side by side, each weaker", () => {
    const state = withSeeds();
    state.player.barrel = "double";
    step(state, FIRE);
    expect(state.seeds).toHaveLength(2);
    expect(new Set(state.seeds.map((seed) => seed.x)).size).toBe(2);
    for (const seed of state.seeds) {
      expect(seed.damage).toBeCloseTo(SEED_SHOOTER.damage * SEED_SHOOTER.barrels.double.damage[0]!);
      expect(seed.speedY).toBe(SEED_SHOOTER.speed);
    }
  });

  test("a long barrel shoots one faster and stronger stone", () => {
    const state = withSeeds();
    state.player.barrel = "long";
    step(state, FIRE);
    const { long } = SEED_SHOOTER.barrels;
    expect(state.seeds).toEqual([
      expect.objectContaining({
        speedY: SEED_SHOOTER.speed * long.speed,
        damage: SEED_SHOOTER.damage * long.damage[0]!,
        radius: SEED_SHOOTER.radius,
      }),
    ]);
  });

  test("get stronger with each step of their way", () => {
    const seeds = seedsOf(1);
    const { double, long } = SEED_SHOOTER.barrels;
    expect(barrelOf("double", seeds, 2).damage).toBe(seeds.damage * double.damage[1]!);
    expect(barrelOf("long", seeds, 3).damage).toBe(seeds.damage * long.damage[2]!);
    // Over the last step, the last one counts.
    expect(barrelOf("long", seeds, 9)).toEqual(barrelOf("long", seeds, 4));
  });

  test("the double barrel gets a third tube with its last step", () => {
    const state = withSeeds();
    Object.assign(state.player, { barrel: "double", barrelStep: 4 });
    step(state, FIRE);
    expect(state.seeds).toHaveLength(3);
    const [left, middle, right] = state.seeds.map(({ x }) => x);
    expect(middle).toBeCloseTo(state.player.x);
    expect(right! - middle!).toBeCloseTo(middle! - left!);
  });

  test("each sixth shot of the long barrel with its last step is a power shot: twice the damage, golden and larger", () => {
    const shots = (barrelStep: number) => {
      const state = withSeeds();
      Object.assign(state.player, { barrel: "long", barrelStep });
      const { usesPerSecond } = SEED_SHOOTER.magazine;
      state.enemies = [];
      const seen = new Set<GameState["seeds"][number]>();
      let power = 0;
      for (let tick = 0; tick < (12.5 / usesPerSecond) * TICKS_PER_SECOND; tick++) {
        power += count(step(state, FIRE), "power-shot");
        for (const seed of state.seeds) seen.add(seed);
      }
      return { seeds: [...seen], power };
    };
    const plain = shots(3);
    expect(plain.power).toBe(0);
    const { seeds, power } = shots(4);
    expect(power).toBe(2);
    const golden = seeds.flatMap((seed, index) => (seed.glow?.kind === "power" ? [index] : []));
    expect(golden).toEqual([5, 11]);
    expect(seeds[5]!.damage).toBeCloseTo(2 * seeds[4]!.damage);
    expect(seeds[5]!.radius).toBeGreaterThan(seeds[4]!.radius);
  });

  test("a single barrel gives the stones of the level as they are", () => {
    const seeds = seedsOf(4);
    expect(barrelOf("single", seeds)).toEqual({
      ...seeds,
      speed: SEED_SHOOTER.speed,
      gap: SEED_SHOOTER.gap,
    });
    expect(barrelOf("double", seeds).count).toBe(seeds.count * 2);
  });
});

describe("the coating of the stones", () => {
  test("chili: the stone hits as before, sets the ant on fire, and the fire burns its own damage", () => {
    const state = twoInLine("plain", "chili");
    step(state, FIRE);
    expect(state.seeds[0]).toMatchObject({ kind: "stone", coat: "chili" });
    const events = run(state, 0.5, NO_INPUT);
    expect(count(events, "seed-burn")).toBe(1);
    const [ant] = hurtAnts(state);
    const { chili } = SEED_SHOOTER;
    expect(state.burns).toEqual([expect.objectContaining({ id: ant!.id })]);
    // The fire burns all of its damage in its time, in pulses.
    run(state, chili.pulses * chili.pulseSeconds, NO_INPUT);
    expect(state.burns).toHaveLength(0);
    expect(1000 - ant!.hitPoints).toBeCloseTo(
      SEED_SHOOTER.damage * (1 + chili.pulses * chili.burn[0]!),
    );
  });

  test("resin: the stone hits as before and sticks the ant, until the resin dries", () => {
    const state = twoInLine("plain", "resin");
    state.player.coatStep = 3;
    step(state, FIRE);
    expect(state.seeds[0]).toMatchObject({ kind: "stone", coat: "resin" });
    const events = run(state, 0.5, NO_INPUT);
    expect(count(events, "seed-stick")).toBe(1);
    const [ant] = hurtAnts(state);
    expect(1000 - ant!.hitPoints).toBeCloseTo(SEED_SHOOTER.damage);
    expect(state.sticky).toEqual([expect.objectContaining({ id: ant!.id })]);
    run(state, SEED_SHOOTER.resin.seconds[2]!, NO_INPUT);
    expect(state.sticky).toHaveLength(0);
  });

  test("a piercing stone sets each ant in its row on fire, or sticks it", () => {
    const burning = twoInLine("pierce", "chili");
    step(burning, FIRE);
    expect(count(run(burning, 0.5, NO_INPUT), "seed-burn")).toBe(2);
    expect(burning.burns).toHaveLength(2);
    const sticky = twoInLine("pierce", "resin");
    step(sticky, FIRE);
    expect(count(run(sticky, 0.5, NO_INPUT), "seed-stick")).toBe(2);
  });

  test.each(["chili", "resin"] as const)(
    "a splinter has no coating, also from a stone with %s",
    (coat) => {
      const state = twoInLine("split", coat);
      step(state, FIRE);
      const [hit] = state.enemies;
      expect(state.seeds[0]).toMatchObject({ coat });
      const splinters = splintersOf(state.seeds[0]!, hit!);
      expect(splinters).toHaveLength(2);
      for (const splinter of splinters) {
        expect(splinter).toMatchObject({ kind: "splinter" });
        expect(splinter).not.toHaveProperty("coat");
      }
    },
  );

  test.each(["chili", "resin"] as const)("does nothing to a boss: %s", (coat) => {
    const hitBoss = (player: Partial<GameState["player"]>) => {
      const state = createState(1, BOSS_WAVES.seedcracker);
      const boss = state.enemies.find((enemy) => enemy.kind === "seedcracker")!;
      Object.assign(boss, { state: "hovering", x: 0, y: 0, prevX: 0, prevY: 0 });
      state.enemies = [boss];
      Object.assign(state.player, { x: 0, primary: "seeds", ...player });
      step(state, { ...NO_INPUT, weapon: "primary" });
      step(state, FIRE);
      const before = boss.hitPoints;
      run(state, 0.3, NO_INPUT);
      return {
        lost: before - boss.hitPoints,
        burns: state.burns.length,
        sticky: state.sticky.length,
      };
    };
    const plain = hitBoss({});
    expect(plain.lost).toBeGreaterThan(0);
    expect(hitBoss({ coat })).toEqual({ lost: plain.lost, burns: 0, sticky: 0 });
  });
});

describe("the refill and the finale drums (the fork of chapter 7)", () => {
  test("the last shot of the finale drum is a blast stone: it bursts and hurts each enemy near it", () => {
    const state = twoInLine("plain");
    state.player.drum = "finale";
    state.player.gauges.seeds.rounds = 2;
    // The shot before the blast stone tells that the blast stone is next.
    expect(count(step(state, FIRE), "finale-ready")).toBe(1);
    // Before, the last stones tick: from 6 stones left.
    const ticking = twoInLine("plain");
    ticking.player.drum = "finale";
    ticking.player.gauges.seeds.rounds = 8;
    const ticks = run(ticking, 1, FIRE).flatMap((event) =>
      event.type === "finale-tick" ? [event.left] : [],
    );
    expect(ticks).toEqual([6, 5, 4, 3, 2]);
    expect(state.seeds.at(-1)?.finale).toBe(false);
    run(state, 0.2, FIRE);
    const blast = state.seeds.find((seed) => seed.finale);
    expect(blast?.radius).toBeCloseTo(SEED_SHOOTER.radius * SEED_SHOOTER.drums.finale.size);
    const events = run(state, 1, NO_INPUT);
    expect(count(events, "finale-blast")).toBe(1);
    // Both ants are near the blast: each one loses the damage of the blast; the first one also the hits.
    const losses = state.enemies.map((ant) => 1000 - ant.hitPoints).sort((a, b) => a - b);
    expect(losses[0]).toBeGreaterThanOrEqual(
      SEED_SHOOTER.damage * SEED_SHOOTER.drums.finale.damage,
    );
  });

  test("each step of the finale drum gives one more blast stone, and the stones before them glow more and more", () => {
    for (const [index, blasts] of SEED_SHOOTER.drums.finale.blasts.entries()) {
      const state = withSeeds();
      state.enemies[0]!.hitPoints = 100_000;
      state.player.drum = "finale";
      state.player.drumStep = index + 1;
      state.player.gauges.seeds.rounds = blasts + 3;
      const drum: GameState["seeds"] = [];
      for (let tick = 0; tick < 1.5 * TICKS_PER_SECOND && drum.length < blasts + 3; tick++) {
        // A copy: a blast stone that burst is a plain one.
        if (count(step(state, FIRE), "seed-shot") > 0) drum.push({ ...state.seeds.at(-1)! });
      }
      expect(drum.map(({ finale }) => finale)).toEqual([
        ...[false, false, false],
        ...Array.from({ length: blasts }, () => true),
      ]);
      const heats = drum.flatMap(({ glow }) => (glow?.kind === "ember" ? [glow.heat] : []));
      expect(heats).toHaveLength(3);
      expect(heats).toEqual([...heats].sort((a, b) => a - b));
    }
  });

  test("a plain drum shoots no blast stone", () => {
    const state = withSeeds();
    state.player.gauges.seeds.rounds = 1;
    step(state, FIRE);
    expect(state.seeds.some((seed) => seed.finale)).toBe(false);
  });

  test("a kill gives the refill drum back the stones in the enemy: 1 for one stone, at most 3", () => {
    /** The stones back when the first ant dies after `hits` stones (each stone takes 1 hit point). */
    const back = (hits: number, drum: "refill" | "plain" = "refill") => {
      const state = twoInLine("plain");
      state.player.drum = drum;
      state.player.gauges.seeds.rounds = 10;
      for (const ant of state.enemies) ant.hitPoints = hits * SEED_SHOOTER.damage - 1;
      const events = run(state, 3, FIRE);
      return events.flatMap((event) => (event.type === "stones-back" ? [event.stones] : []))[0];
    };
    expect(back(1)).toBe(1);
    expect(back(2)).toBe(2);
    expect(back(5)).toBe(SEED_SHOOTER.drums.refill.most);
    expect(back(2, "plain")).toBeUndefined();
  });

  test("the two stones of a double barrel are one stone of the drum: a kill gives back no more than Seven shot", () => {
    const state = twoInLine("plain");
    state.player.drum = "refill";
    state.player.barrel = "double";
    state.player.gauges.seeds.rounds = 10;
    for (const ant of state.enemies) ant.hitPoints = 1;
    const ant = state.enemies[0]!;
    state.stoneHits = [{ id: ant.id, hits: 2 }];
    const events: SimEvent[] = [];
    refundStones(state, {}, ant, events);
    expect(events).toEqual([{ type: "stones-back", x: ant.x, y: ant.y, stones: 1 }]);
    expect(state.player.gauges.seeds.rounds).toBe(11);
  });

  test("a boss gives back each second shot that hits it", () => {
    const state = createState(1, BOSS_WAVES.seedcracker);
    const boss = state.enemies[0]!;
    state.player.drum = "refill";
    state.player.gauges.seeds.rounds = 4;
    const seed = { x: 5, y: 60 } as GameState["seeds"][number];
    const events: SimEvent[] = [];
    for (let hit = 0; hit < 5; hit++) countStone(state, seed, boss, events);
    expect(SEED_SHOOTER.drums.refill.boss).toBe(2);
    expect(events).toEqual([
      { type: "stones-back", x: 5, y: 60, stones: 1 },
      { type: "stones-back", x: 5, y: 60, stones: 1 },
    ]);
    expect(state.player.gauges.seeds.rounds).toBe(6);
  });

  test("a stone that came back hits harder from the step 2 on, and glows; in the sugar rush it stays in the drum", () => {
    const shot = (drumStep: number, rushTicks = 0) => {
      const state = withSeeds();
      state.player.drum = "refill";
      state.player.drumStep = drumStep;
      state.player.freshStones = 1;
      state.player.rushTicks = rushTicks;
      step(state, FIRE);
      return { seed: state.seeds[0]!, fresh: state.player.freshStones };
    };
    const plain = shot(1);
    expect(plain.seed.glow).toBeUndefined();
    expect(plain.fresh).toBe(0);
    const { damage } = SEED_SHOOTER.drums.refill;
    for (const at of [2, 3]) {
      const { seed } = shot(at);
      expect(seed.glow).toEqual({ kind: "fresh" });
      expect(seed.damage / plain.seed.damage).toBeCloseTo(damage[at - 1]!);
    }
    expect(shot(3, 60)).toMatchObject({ fresh: 1 });
  });

  test("a full refill drum gets no stones back, and the counts of the dead enemies go away", () => {
    const state = twoInLine("plain");
    state.player.drum = "refill";
    for (const ant of state.enemies) ant.hitPoints = 1;
    step(state, FIRE);
    state.player.gauges.seeds.rounds = SEED_SHOOTER.magazine.rounds;
    expect(count(run(state, 0.5, NO_INPUT), "stones-back")).toBe(0);
    expect(state.stoneHits).toEqual([]);
    // An enemy that dies in another way keeps its count until the next stone hits.
    state.stoneHits = [{ id: 999, hits: 2 }];
    step(state, FIRE);
    run(state, 0.5, NO_INPUT);
    expect(state.stoneHits.some((hits) => hits.id === 999)).toBe(false);
  });
});
