import { levelOf } from "./tuning.ts";

/** A weapon of Seven. It sprays puffs of gas. All lengths are in field units, all times in seconds. */
export type Weapon = {
  name: string;
  /** The number of puffs that one stream makes in one second. */
  puffsPerSecond: number;
  /** The speed of a new puff. */
  speed: number;
  /** A puff starts with a speed between `speed * (1 - speedSpread)` and `speed * (1 + speedSpread)`. */
  speedSpread: number;
  /** The direction of a puff differs from that of its stream by at most this angle, in radians. */
  angleSpread: number;
  /** How fast a puff becomes slower. A higher number stops it earlier. */
  drag: number;
  /** A puff goes away after this time. */
  seconds: number;
  /** The radius of a puff at its start and at its end. */
  startRadius: number;
  endRadius: number;
  /** The damage of one touch of a puff. */
  damage: number;
};

/**
 * "Zitronella-Nebel": a wide cloud for a short distance. Strong against a group, weak against one
 * hard enemy. It reaches about 260 units: Seven must fly near to the enemies.
 */
export const ZITRONELLA: Weapon = {
  name: "Zitronella-Nebel",
  puffsPerSecond: 30,
  speed: 625,
  speedSpread: 0.12,
  angleSpread: 0.05,
  drag: 2.2,
  seconds: 1.1,
  startRadius: 18,
  endRadius: 56,
  damage: 0.65,
};

/** One stream of puffs. All streams start at the one nozzle of Seven. */
export type Stream = {
  /** The direction, in radians from straight up. A positive angle points to the right. */
  angle: number;
};

const DEGREES = Math.PI / 180;

/**
 * The streams of a level of the fire power. Level 1 has one stream straight up.
 * Each level adds one stream and makes the fan of the streams 6 degrees wider.
 */
export function streamsOf(level: number): Stream[] {
  const count = levelOf(level);
  const fan = 6 * (count - 1) * DEGREES;
  return Array.from({ length: count }, (_, index) => ({
    angle: count === 1 ? 0 : -fan / 2 + (fan * index) / (count - 1),
  }));
}

/** A higher level makes the puffs larger and stronger. Level 1 gives 1. */
export function powerOf(level: number): { radius: number; damage: number } {
  const steps = levelOf(level) - 1;
  return { radius: 1 + 0.03 * steps, damage: 1 + 0.1 * steps };
}

/** The weapons of the game. The player sees the weapon on Seven. */
export type WeaponName = "lens" | "seeds" | "dandelion" | "spray";

export const WEAPONS: WeaponName[] = ["lens", "seeds", "dandelion", "spray"];

/**
 * The kinds of gauge. A gauge limits the use of a weapon and locks it for a moment when it is used up:
 * - "tank": a pressure that spraying uses and that comes back (the gas).
 * - "magazine": rounds that each use takes and that grow back one by one (the drum, the dandelion clock).
 * - "heat": a heat that grows while the weapon burns and goes down again (the lens).
 *
 * The state of each gauge is in `Gauges` in `sim/state.ts`. The cockpit has one look for each kind.
 */
export type GaugeKind = "tank" | "magazine" | "heat";

/** The gauge of each weapon. A new weapon chooses one kind here. */
export const GAUGE_KINDS = {
  lens: "heat",
  seeds: "magazine",
  dandelion: "magazine",
  spray: "tank",
} as const satisfies Record<WeaponName, GaugeKind>;

/** The weapons with a magazine. */
export type MagazineWeapon = {
  [W in WeaponName]: (typeof GAUGE_KINDS)[W] extends "magazine" ? W : never;
}[WeaponName];

/** True if the weapon has a magazine. */
export function isMagazineWeapon(weapon: WeaponName): weapon is MagazineWeapon {
  return GAUGE_KINDS[weapon] === "magazine";
}

/**
 * The numbers of a magazine. A use (a shot or a puff) takes rounds. Without uses, the magazine fills again, round by
 * round. An empty magazine locks the weapon until it is full again. See `sim/magazine.ts`.
 */
export type MagazineSpec = {
  /** The rounds in a full magazine. */
  rounds: number;
  /** The uses per second while the player holds the button. */
  usesPerSecond: number;
  /** An empty magazine is full again after this time. Until then, the weapon is locked. */
  refillSeconds: number;
  /** A magazine that is not empty starts to fill again after this time without a use. */
  refillDelaySeconds: number;
};

/**
 * The primary weapons. The player chooses one of them on the setup screen: the "Brennglas" or the "Kernspucker". In
 * the game, Seven carries his primary weapon (the key 1) and the gas (the key 2).
 */
export const PRIMARY_WEAPONS = ["lens", "seeds", "dandelion"] as const;
export type PrimaryWeapon = (typeof PRIMARY_WEAPONS)[number];
/** The primary weapon of a new game: the "Kernspucker" (the user's wish). */
export const DEFAULT_PRIMARY: PrimaryWeapon = "seeds";

/** The other weapon of the two that Seven carries: the primary weapon and the gas. The mouse wheel changes it. */
export function nextWeapon(weapon: WeaponName, primary: PrimaryWeapon): WeaponName {
  return weapon === "spray" ? primary : "spray";
}

/**
 * "Kernspucker": shoots cherry stones from a drum, as a revolver does. A stone is fast and hard,
 * hits only the first enemy and is gone. Strong against one enemy, weak against a group.
 */
export const SEED_SHOOTER = {
  name: "Kernspucker",
  /**
   * The drum: 24 stones, 6 shots per second. An empty drum is full again after 1.2 seconds. A drum that is not empty
   * starts to fill again after 0.4 second without a shot.
   */
  magazine: {
    rounds: 24,
    usesPerSecond: 6,
    refillSeconds: 1.2,
    refillDelaySeconds: 0.4,
  } satisfies MagazineSpec,
  speed: 1700,
  radius: 7,
  // One stone kills an ant.
  damage: 8,
  /** Two stones of one shot fly side by side, with this distance. */
  gap: 12,
  /**
   * A piercing stone (`SeedCore` "pierce") flies on through this many enemies. After each enemy that it flies through,
   * it keeps `pierceDamage` of its damage. (With its full damage, it was much stronger than the splitting stone: it
   * hit two ants of a block nearly always. With 75 %, the second hit kills no flying ant at the fire power 1 and 2:
   * the splitting stone is better against blocks of weak ants, the piercing stone against columns and tough enemies.
   * The user's question, measured with the bot on 2026-12-10.) Both numbers grow with each step of the way
   * (`WAY_STEPS` in `content/forks.ts`): with more enemies alone, the steps 2 and 3 changed nearly nothing (the bot,
   * 2026-12-13).
   */
  pierceThrough: [1, 2, 3],
  pierceDamage: [0.75, 0.85, 1],
  /**
   * A splitting stone (`SeedCore` "split") bursts at its hit into `count` splinters. They fly on up, `angle` (radians)
   * to the left and to the right, at `speed` of the speed of the stone, each with `damage` of its damage and `radius`
   * of its radius. `count` grows with each step of the way.
   */
  split: {
    count: [2, 3, 4],
    angle: 0.55,
    speed: 0.85,
    damage: 0.5,
    radius: 0.7,
    aim: { reach: 230, least: 0.2, slanted: 1.15, most: 1.75 },
  },
  /**
   * The barrels (`SeedBarrel`): a double barrel shoots twice the stones side by side, `gap` times as far apart, each
   * with `damage` of the damage; a long barrel shoots its stones `speed` times as fast, with `damage` of the damage.
   * Measured with the bot (2026-12-10): the double barrel clears blocks of ants, wasps and the soldiers of the queen
   * faster, the long barrel tough single enemies, fire ants and the seed cracker. With 60 % for each stone of the
   * double barrel, one stone no longer killed a plain ant; with 1.4 times the speed, the long barrel won everywhere.
   * The damage grows with each step of the way.
   */
  barrels: {
    double: { damage: [0.7, 0.8, 0.9], gap: 2 },
    long: { speed: 1.25, damage: [1.4, 1.6, 1.8] },
  },
  /**
   * The drums (`SeedDrum`): a big drum holds `rounds` times the stones; a fast drum fills again in `refill` of the
   * time, and starts sooner. Measured with the bot (2026-12-10): both are about equal, 5 to 15 % faster than the plain
   * drum; with 1.5 times the stones, the big drum was weaker than the fast one.
   *
   * The second fork of the drum: a "refill" drum gets back the stones in an enemy that a stone kills, at most `most`
   * (it rewards hits, and the drum seldom gets empty); with a "finale" drum, the last shot of a full drum is a blast stone,
   * `size` times as large: at its hit, it bursts and hurts each enemy in `radius` with `damage` times the damage of a
   * stone (it rewards an empty drum). The user found a rest pulse dull (2026-12-10): the finale took its place.
   * The refill drum gets back the stones that hit the enemy: 1 for a kill with one stone, up to 3 for a tough enemy
   * (the user's wish, 2026-12-10: no stones out of nothing). Measured with the bot (2026-12-10): the refill drum clears swarms of weak enemies faster (army ants 7.0 s
   * against 8.5 s plain, mosquitoes 6.4 s against 7.4 s at fire power 3; flying ants 19.1 s against 24.6 s at fire
   * power 1), the finale drum divers, wasps, beetles and bosses (the seed cracker 49.2 s and 4.3 spots lost against
   * 60.8 s and 6). With 6 times the damage in a radius of 120, the finale won nearly everywhere.
   *
   * The fork of chapter 3 (2026-12-13), each way with 3 steps:
   * - "refill": a boss never dies in between: it gives back each `boss`-th shot that hits it. From the step 2 on, a stone
   *   that came back is fresh: it hits with `damage` times the damage. (More stones back for each kill did nothing: an
   *   enemy that a stone kills gives back all its stones already.)
   * - "finale": the last `blasts` stones of the drum are blast stones.
   */
  drums: {
    big: { rounds: 2 },
    fast: { refill: 0.5 },
    refill: { most: 3, boss: 2, damage: [1, 1.3, 1.6] },
    finale: { blasts: [1, 2, 3], radius: 120, damage: 4, size: 1.8 },
  },
  /**
   * The chili stone (`SeedCore` "chili"): its hit has `damage` of the damage, and sets the enemy on fire. Each hit adds
   * `burn` times its own damage to the fire. The fire burns all of it in the `seconds` after the last hit, in
   * `pulsesPerSecond` pulses. The fire burns through armor and plates. A boss does not burn (the user's wish,
   * 2026-12-10): a chili stone hits it with the full damage. Measured with the bot (2026-12-10): strong against tough
   * and armored enemies (rhino beetles 10.4 s against 21.1 s plain, guard ants 12.2 s against 33.0 s at fire power 3),
   * a little slower against swarms of weak ants and mosquitoes.
   *
   * The fork of chapter 4 (2026-12-14), each way with 3 steps: `burn` grows with each step. From the step 2 on, the fire
   * jumps from an enemy that dies in it to the nearest `jumps` enemies in `jumpReach`, with `jumpBurn` times the damage of
   * the stone. Measured with the bot (2026-12-14): the seven levels of chapter 3, all enemies 1.4 times as tough, fire
   * power 5, four games each; the seconds of all levels, with the double and the long barrel. The piercing stones with
   * their step 3: 1513 and 1585 s; chili with its first step: 1616 and 1711 s, with its step 3: 1243 and 1346 s. It loses
   * as few spots. Thus the first step is a real choice, and the next ones are worth their pollen.
   */
  chili: {
    damage: 1.2,
    burn: [1.5, 1.65, 1.8],
    seconds: 1.5,
    pulsesPerSecond: 4,
    jumps: [0, 1, 2],
    jumpReach: 210,
    jumpBurn: 1,
  },
  /**
   * The resin stone (`SeedCore` "resin"): its hit has `damage` of the damage, and sticks the enemy for `seconds`. A
   * sticky enemy moves and attacks with `slow` of its speed. A boss does not stick (the user's wish, 2026-12-10).
   * Measured with the bot (2026-12-10, fire power 3): as fast as plain, but safer against waves with divers. Thus the
   * chili stone kills bosses faster, the resin stone keeps Seven alive in the waves.
   *
   * The fork of chapter 4 (2026-12-14), each way with 3 steps: the stone splashes, and each enemy in `splash` sticks too,
   * but only for `splashSeconds`. A sticky enemy takes `more` times the damage of a stone. The same games as for the
   * chili stone: 1489 and 1702 s with the first step, 1402 and 1543 s with the step 3. Lost spots with the first step:
   * 11.8 and 22.0; the piercing stones: 20.0 and 18.3. A stone hits a boss with the plain damage.
   */
  resin: {
    damage: 1.2,
    seconds: 1.5,
    slow: 0.35,
    splash: [95, 115, 135],
    splashSeconds: 0.9,
    more: [1.3, 1.45, 1.6],
  },
};

/**
 * The kind of the stones of the "Kernspucker" (a prototype of the upgrades, the user's wish of 2026-12-10: a choice
 * with consequences): "plain" stones, and two forks. The first fork: "pierce" (a stone flies on through one enemy:
 * strong against columns and chains) or "split" (a stone bursts at its hit into two splinters that fly on to the
 * sides: strong against blocks and swarms). The second fork: "chili" (the enemy burns on: strong against tough and
 * armored enemies; a boss does not burn) or "resin" (the enemy sticks and is slower for a short time: strong against divers and rammers). The
 * player takes one of the two ways of a fork.
 */
export const SEED_CORES = ["plain", "pierce", "split", "chili", "resin"] as const;
export type SeedCore = (typeof SEED_CORES)[number];

/**
 * The barrel of the "Kernspucker" (a prototype of the upgrades, 2026-12-10): the plain "single" barrel, a "double"
 * barrel (twice the stones side by side, each weaker: strong against swarms and wide blocks) or a "long" barrel (one
 * faster, stronger stone: strong against bosses and fast divers). The player takes one of the two ways.
 */
export const SEED_BARRELS = ["single", "double", "long"] as const;
export type SeedBarrel = (typeof SEED_BARRELS)[number];

/**
 * The drum of the "Kernspucker" (a prototype of the upgrades, 2026-12-10): the "plain" drum, and two forks. The first
 * fork: a "big" drum (more stones: long bursts) or a "fast" drum (it fills again much faster: short bursts). The second
 * fork: "refill" (each kill gives stones back) or "finale" (the last stone of the drum bursts). The player takes one
 * of the two ways of a fork.
 */
export const SEED_DRUMS = ["plain", "big", "fast", "refill", "finale"] as const;
export type SeedDrum = (typeof SEED_DRUMS)[number];

/** The magazine of the "Kernspucker" with its drum: more stones, or a faster fill. */
export function withDrum(spec: MagazineSpec, drum: SeedDrum): MagazineSpec {
  switch (drum) {
    case "plain":
    case "refill":
    case "finale":
      return spec;
    case "big":
      return { ...spec, rounds: Math.round(spec.rounds * SEED_SHOOTER.drums.big.rounds) };
    case "fast":
      return {
        ...spec,
        refillSeconds: spec.refillSeconds * SEED_SHOOTER.drums.fast.refill,
        refillDelaySeconds: spec.refillDelaySeconds * SEED_SHOOTER.drums.fast.refill,
      };
  }
}

/**
 * The stones of one shot at a level of the fire power. Each level makes a stone a quarter stronger than the level before.
 * It never adds a stone: only the barrel does (the user, 2026-12-13: with the double barrel, the level 4 gave four
 * barrels). A stone also gets a little larger with each level: the player sees that it is stronger.
 */
export function seedsOf(level: number): Seeds {
  const steps = levelOf(level) - 1;
  return {
    count: 1,
    damage: SEED_SHOOTER.damage * 1.25 ** steps,
    radius: SEED_SHOOTER.radius * (1 + 0.04 * steps),
  };
}

/** The value of a step of a way, from 1. Over the last one, the last one. */
export function ofStep(values: readonly number[], step: number): number {
  return values[Math.min(Math.max(step, 1), values.length) - 1] ?? 1;
}

/** The stones of one shot: how many side by side, and the damage and the radius of each. */
type Seeds = { count: number; damage: number; radius: number };

/**
 * The stones of one shot through a barrel: a double barrel shoots twice the stones side by side and farther apart, each
 * weaker; a long barrel shoots faster and stronger stones. Each step of its way (from 1) makes the stones stronger.
 */
export function barrelOf(
  barrel: SeedBarrel,
  seeds: Seeds,
  step = 1,
): Seeds & { speed: number; gap: number } {
  const { speed, gap } = SEED_SHOOTER;
  switch (barrel) {
    case "single":
      return { ...seeds, speed, gap };
    case "double": {
      const double = SEED_SHOOTER.barrels.double;
      return {
        ...seeds,
        count: seeds.count * 2,
        damage: seeds.damage * ofStep(double.damage, step),
        speed,
        gap: gap * double.gap,
      };
    }
    case "long": {
      const long = SEED_SHOOTER.barrels.long;
      return {
        ...seeds,
        damage: seeds.damage * ofStep(long.damage, step),
        speed: speed * long.speed,
        gap,
      };
    }
  }
}

/**
 * "Brennglas": a burning glass in front of Seven. It focuses the sun into a beam straight up. The beam hits the first
 * enemy in its line at once, at each distance. While it stays on the same enemy, the spot gets hotter (the focus)
 * and burns more. A new target starts cool again. Burning heats the lens: a full lens is locked until it is cool.
 * Strong against one enemy at a long distance, for a calm aim. Weak against a group and a fast target.
 */
export const BURNING_GLASS = {
  name: "Brennglas",
  /** The damage per second at full focus, at level 1. */
  damage: 40,
  /** A cool spot (no focus yet) does this part of the full damage. */
  coolShare: 0.35,
  /** The focus grows from 0 to full in this time, while the beam stays on one enemy. */
  focusSeconds: 0.6,
  /** The beam burns its target this many times per second. */
  burnsPerSecond: 10,
  /** The half width of the beam at level 1: a thin line. It hits an enemy whose body is this near to its line. */
  halfWidth: 3,
  /** After this time of burning, the lens is full of heat. Then it is locked until it is cool again. */
  heatSeconds: 3.5,
  /** A full lens is cool again after this time without burning. */
  coolSeconds: 1.6,
};

/** The beam at a level of the fire power. Each level makes it stronger, wider and faster to focus. */
export function lensOf(level: number): { damage: number; halfWidth: number; focusSeconds: number } {
  const steps = levelOf(level) - 1;
  return {
    damage: BURNING_GLASS.damage * (1 + 0.2 * steps),
    halfWidth: BURNING_GLASS.halfWidth * (1 + 0.2 * steps),
    focusSeconds: BURNING_GLASS.focusSeconds * (1 - 0.04 * steps),
  };
}

/**
 * The special weapons. The player chooses one of them on the setup screen: the chestnut rocket, the silk bomb, the
 * snowberries or the touch-me-not. Seven fires it with the right mouse button (or the key F). He has only a few charges.
 */
export const SPECIAL_WEAPONS = ["rocket", "silk", "berries", "balsam"] as const;
export type SpecialWeapon = (typeof SPECIAL_WEAPONS)[number];
/** The special weapon of a new game: the chestnut rocket. */
export const DEFAULT_SPECIAL: SpecialWeapon = "rocket";

/**
 * What all special weapons share. The upgrades of the workshop make them stronger (`content/upgrades.ts`): each step of
 * "blast" makes the circle of the burst `blast.radius` larger and its effect `blast.power` stronger (the damage of the
 * rocket, the snowberries and the touch-me-not, the time in the cocoon of the silk bomb). Each step of "charges" gives one more charge.
 */
export const SPECIAL = {
  /** The charges at the start of a level, without upgrades. */
  charges: 3,
  blast: { radius: 0.12, power: 0.25 },
  /** After a shot, the next one is possible after this time. Thus a double click does not fire two charges. */
  pauseSeconds: 0.45,
};

/**
 * The chestnut rocket: a spiky green chestnut shell that flies straight up from Seven, faster and faster. It bursts at
 * the first enemy that it touches, or at the end of its reach. The burst hurts all enemies in a big circle, more in
 * the middle. It is a blast: it hurts an earwig with armor fully and breaks the plates of a beetle. It also destroys
 * the enemy shots in the circle.
 */
export const CHESTNUT_ROCKET = {
  /** The speed at the start, the gain of speed per second, and the top speed. */
  speed: 380,
  thrust: 3200,
  topSpeed: 1500,
  /** It bursts after this way up, if it hits nothing before. */
  reach: 520,
  /** The radius of the shell: it bursts when it touches the body of an enemy. */
  radius: 14,
  /** The radius of the burst. */
  blastRadius: 150,
  /** The damage in the middle of the burst, and at its edge. Between the two, it falls in a straight line. */
  centerDamage: 100,
  edgeDamage: 35,
};

/**
 * The silk bomb: a ball of silk that the mechanic (the jumping spider) made for Seven. Seven throws it forward. It
 * flies in a short arc and bursts at the end of its way, or earlier at the first enemy that it touches. The burst is
 * a net of silk: each enemy in it is wrapped in a cocoon. A wrapped enemy does not move and does not attack, and its
 * times wait. It takes damage as usual. The silk does no damage itself. The net also catches the enemy shots in it.
 */
export const SILK_BOMB = {
  /** The way forward to the burst, and the time of the flight. */
  reach: 360,
  seconds: 0.55,
  /** The radius of the ball: it bursts when it touches the body of an enemy. */
  radius: 13,
  /** The radius of the net. */
  netRadius: 160,
  /** An enemy stays in its cocoon for this time. */
  wrapSeconds: 3,
  /**
   * A boss is strong: it tears the silk after this part of the time, 1.2 seconds (the user, 2026-12-14: "Darf silk bomb
   * einen boss so lange halten können?"). Before, five charges with all steps of the upgrade held a boss for 26 seconds.
   */
  bossPart: 0.4,
  /** After the cocoon tears, the enemy glides back into its path in this time: it does not jump. */
  settleSeconds: 0.5,
};

/**
 * The snowberries ("Knallerbsen", from chapter 3 on): the white berries of the snowberry bush pop when somebody steps on
 * them. Seven throws a handful in a wide fan. Each berry pops at the first enemy that it touches, or at the end of its
 * way. A pop hurts all enemies in its small circle and destroys the enemy shots there. One handful hurts each enemy
 * only one time: many small blasts over a wide area, good against clouds of small enemies, weak against one strong one.
 */
export const SNOWBERRIES = {
  /**
   * The berries of one handful, from the left to the right: the angle from straight up in radians, and the way to its
   * end. The near ones and the far ones take turns: the pops fill the whole area of the fan.
   */
  fan: [
    { angle: -0.72, reach: 400 },
    { angle: -0.5, reach: 290 },
    { angle: -0.36, reach: 450 },
    { angle: -0.17, reach: 330 },
    { angle: 0, reach: 480 },
    { angle: 0.17, reach: 330 },
    { angle: 0.36, reach: 450 },
    { angle: 0.5, reach: 290 },
    { angle: 0.72, reach: 400 },
  ],
  speed: 880,
  /** The radius of a berry: it pops when it touches the body of an enemy. */
  radius: 8,
  /**
   * The radius of one pop, and its damage (the same in the whole circle). Measured with one charge into a wave of the
   * toughness of chapter 3 (2026-12-13): nearly twice the kills of a rocket in a swarm of ants, army ants or mosquitoes
   * (7 to 10 against 4), but no kill of a wood ant or a carpenter ant, which the rocket kills. One step of "Blast", and
   * the wood ants die too. With the damage 45, the berries were twice as good as the rocket everywhere.
   */
  blastRadius: 82,
  damage: 22,
};

/**
 * The touch-me-not ("Springkraut", from chapter 4 on). Its ripe pods burst at the lightest touch and fling their seeds
 * several meters. Seven throws one big pod. At the end of its way (or at an enemy), it opens into ripe pods (`places`), which
 * stay in the field as mines. A pod bursts when an enemy touches it, or at the end of its time. Its seeds hurt all enemies
 * in a circle, destroy the enemy shots there, and touch the other pods: a chain. Its own use: Seven puts it in the way
 * before the enemies come.
 */
export const TOUCH_ME_NOT = {
  /** The way forward of the big pod, and the time of its flight. */
  reach: 330,
  seconds: 0.5,
  /** The radius of the big pod: it opens when it touches the body of an enemy. */
  radius: 13,
  /** The ripe pods: their places around the place where the big pod opened, and the time until they hang there. */
  places: [
    { x: 0, y: 48 },
    { x: -104, y: 10 },
    { x: 104, y: 10 },
    { x: -190, y: -42 },
    { x: 190, y: -42 },
  ],
  openSeconds: 0.35,
  /** A pod that nothing touches bursts after this time. In the last `warnSeconds`, it trembles. */
  staySeconds: 7,
  warnSeconds: 0.9,
  /** A pod bursts when the body of an enemy comes this near to its middle. */
  touchRadius: 20,
  /**
   * The circle that the seeds of one pod reach, and their damage (the same in the whole circle). Measured with one charge
   * into a wave with toughness 1.4 (2026-12-14, the average kills of 30 throws; rocket, berries, pods): ants 2.7, 6.4,
   * 6.1; army ants 1.6, 0, 5.1; wood ants 3.0, 0, 5.0; mosquitoes 2.9, 1.0, 1.8; beetles and guards 0 for all.
   */
  blastRadius: 112,
  damage: 40,
  /** The seeds need this time to the next pod: the chain runs from pod to pod, and the player sees it. */
  chainSeconds: 0.11,
};

/** The game holds for this time at the burst of each special weapon: only the rocket does. */
export const SPECIAL_HIT_STOP_SECONDS: Record<SpecialWeapon, number | null> = {
  rocket: 0.06,
  silk: null,
  berries: null,
  balsam: null,
};

/**
 * "Pusteblume": a dandelion clock in front of Seven. A puff blows a few of its seeds out in a fan. Each seed is a small
 * seed under a white parachute of fine hairs. It drifts and seeks its own target: it turns slowly to the nearest enemy
 * in front of it. One seed is weak, but there are many. Slow and soft, but it aims by itself: good against fast enemies
 * and enemies at the side, weak against armor.
 */
export const DANDELION = {
  name: "Pusteblume",
  /**
   * The clock: 30 seeds, 3 puffs per second. A puff takes the seeds that it blows. An empty clock grows back in 2.4
   * seconds. A clock that is not empty starts to grow again after 0.6 second without a puff.
   */
  magazine: {
    rounds: 30,
    usesPerSecond: 3,
    refillSeconds: 2.4,
    refillDelaySeconds: 0.6,
  } satisfies MagazineSpec,
  /** The seeds of one puff fly out in a fan: this angle between two seeds, in radians, plus a random part. */
  fanAngle: 0.38,
  angleSpread: 0.14,
  /** The speed of a new seed: the puff blows it out fast. Then it slows to its drift speed. */
  blowSpeed: 560,
  speedSpread: 0.15,
  /** The speed of a seed that seeks a target, and of a seed that has none. */
  seekSpeed: 330,
  driftSpeed: 120,
  /** How fast a seed gets to its new speed. A higher number is faster. */
  drag: 3.2,
  /** The largest turn of a seed to its target, in radians per second, at level 1. 3.4 was too strong (the user). */
  turnRate: 2.6,
  /**
   * A seed seeks the nearest enemy in this distance that is not behind it: the angle from its direction is at most
   * `seekAngle`, in radians.
   */
  seekRange: 480,
  /**
   * The user found the seeds too strong: they found each target, from each place. Thus a seed only sees an enemy
   * roughly in front of it (first 1.9 radians), and it steers only in the first part of its flight.
   */
  seekAngle: 0.6,
  /** A seed steers to a target only for this time. Then it only drifts and flutters. */
  seekSeconds: 1.2,
  /** A seed flutters to the side, as fluff in the air: at most this speed, about this many times per second. */
  flutter: 70,
  flutterPerSecond: 2.2,
  /** A seed goes away after this time. */
  seconds: 3.2,
  radius: 6,
  /**
   * A first try with 3 made the weapon too weak, together with the narrow view: the bot lost against all enemies.
   * The user found the homing too strong, not the damage.
   */
  damage: 4,
  /** The plates of a rhinoceros beetle take only this part of the damage of a seed: fluff cannot crack a shell. */
  plateShare: 0.5,
};

/**
 * The seeds of one puff at a level of the fire power. Each level makes a seed stronger and turn a little faster. The
 * levels 4, 7 and 10 add one seed to each puff.
 */
export function dandelionOf(level: number): { count: number; damage: number; turnRate: number } {
  const steps = levelOf(level) - 1;
  return {
    count: 3 + Math.floor(steps / 3),
    damage: DANDELION.damage * (1 + 0.15 * steps),
    turnRate: DANDELION.turnRate * (1 + 0.05 * steps),
  };
}

/** The magazine of each weapon with a magazine. */
export const MAGAZINE_SPECS: Record<MagazineWeapon, MagazineSpec> = {
  seeds: SEED_SHOOTER.magazine,
  dandelion: DANDELION.magazine,
};

/** The weapons with a magazine. */
export const MAGAZINE_WEAPONS = ["seeds", "dandelion"] as const satisfies readonly MagazineWeapon[];
