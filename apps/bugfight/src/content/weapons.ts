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
  /** Each level of the fire power adds this damage: 20 % of the first one. */
  damagePerLevel: 1.6,
  /** Two stones of one shot fly side by side, with this distance. */
  gap: 12,
  /**
   * A piercing stone (`SeedCore` "pierce") flies on through this many enemies. After each enemy that it flies through,
   * it keeps `pierceDamage` of its damage. (With its full damage, it was much stronger than the splitting stone: it
   * hit two ants of a block nearly always. With 75 %, the second hit kills no flying ant at the fire power 1 and 2:
   * the splitting stone is better against blocks of weak ants, the piercing stone against columns and tough enemies.
   * The user's question, measured with the bot on 2026-12-10.) The steps 2 and 3 of the
   * way make the second hit stronger, and the step 4 adds one more enemy (the user's plan, 2026-12-23; before, 1, 2 and 3
   * enemies with 75, 85 and 100 %).
   */
  pierceThrough: [1, 1, 1, 2],
  pierceDamage: [0.7, 0.85, 1, 1],
  /**
   * A splitting stone (`SeedCore` "split") bursts at its hit into `count` splinters. They fly on up, `angle` (radians)
   * to the left and to the right, at `speed` of the speed of the stone, each with `damage` of its damage and `radius`
   * of its radius. The steps 2 and 3 of the way make the splinters stronger, and the step 4 adds one more (the user's plan,
   * 2026-12-23; before, 2, 3 and 4 splinters with 50 %).
   */
  split: {
    count: [2, 2, 2, 3],
    angle: 0.55,
    speed: 0.85,
    damage: [0.3, 0.4, 0.5, 0.5],
    radius: 0.7,
    aim: { reach: 230, least: 0.2, slanted: 1.15, most: 1.75 },
  },
  /**
   * The barrels (`SeedBarrel`): a double barrel shoots twice the stones side by side, `gap` times as far apart, each
   * with `damage` of the damage; a long barrel shoots its stones `speed` times as fast, with `damage` of the damage.
   * Measured with the bot (2026-12-10): the double barrel clears blocks of ants, wasps and the soldiers of the queen
   * faster, the long barrel tough single enemies, fire ants and the seed cracker. With 60 % for each stone of the
   * double barrel, one stone no longer killed a plain ant; with 1.4 times the speed, the long barrel won everywhere.
   * The damage grows with each step of the way. Since 2026-12-23, the double barrel does 50, 60 and 70 % (before 70, 80
   * and 90 %): with all hits, it was as strong as the long barrel, and wider (the user). The long barrel does 125, 140 and 150 % (before 140, 160 and 180 %). The step 4
   * of both is the plan of the user: a third stone, and one power shot each second.
   */
  barrels: {
    double: { damage: [0.5, 0.6, 0.7, 0.7], count: [2, 2, 2, 3], gap: 2 },
    long: {
      speed: 1.25,
      damage: [1.25, 1.4, 1.5, 1.5],
      /** From the step `step` on, each `every`-th shot is a power shot: it does `damage` times the damage and is larger. */
      power: { step: 4, every: 6, damage: 2, size: 1.45 },
    },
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
   * The fork of the drum (2026-12-13), each way with 3 steps:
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
   * The coatings of the stones (`SeedCoat`, the fork of chapter 5). They come on top of each kind of stone (the user,
   * 2026-12-14: an addition to the choice that he made, not a new one). Each hit of a stone coats an enemy: a piercing
   * stone each enemy in its row. The splinters have no coating. A boss does not burn and does not stick (the user's wish,
   * 2026-12-10): a coating does nothing to it.
   *
   * The two coatings are two answers (the user, 2026-12-24): the chili only hurts, the resin only slows. Until 102.2, the
   * chili did 120 to 190 % more damage for each hit and jumped to other enemies, and the resin made the stones up to 180 %
   * stronger: much too strong.
   *
   * The chili: a stone sets the enemy on fire. The fire burns `pulses` times, one time each `pulseSeconds`, also through
   * armor and plates. Each pulse does `burn` of the damage of a plain stone at this strength (the barrel does not count).
   * An enemy burns only once: a new hit starts the time again, but makes the fire no stronger. A fire never goes over to another
   * enemy. From the step `flare.step` on, a fire that burns out with no new hit ends in a flare: its last pulse does
   * `flare.damage` of the damage. So the player lights an enemy and shoots at the next one.
   */
  chili: {
    burn: [0.15, 0.2, 0.25, 0.25],
    pulses: 6,
    pulseSeconds: 0.5,
    flare: { step: 4, damage: 1 },
  },
  /**
   * The resin: each hit sticks the enemy for `seconds`, and the enemies in `splash` too. A sticky enemy moves and attacks
   * with `slow` of its speed. The stones hurt it no more than others. From the step `stiff.step` on, the resin gets hard at the
   * hit number `stiff.hits` on an enemy that sticks: it stands still for `stiff.seconds`, one time in its life.
   */
  resin: {
    seconds: [2, 3, 4, 4],
    slow: 0.5,
    splash: 80,
    stiff: { step: 4, hits: 4, seconds: 1 },
  },
  /**
   * The attachments on the barrel (`SeedTop`, the fork of chapter 4). They go on top of the barrel, the stones, the coating
   * and the drum, and replace none of them.
   *
   * The fan: each shot also throws a small stone to each side, `angle` (radians, 17 degrees) from straight up, with `damage` of the
   * damage of a plain stone and `size` of its radius. A double barrel throws them one time for each shot, not for each
   * stone. They are plain stones, without the coating and the kind of the stones (the user, 2026-12-16). They cost no round, thus the refill drum gets none of them back. They are never a blast stone
   * of the finale drum and never a pearl. From the step `bank.step` on, they bounce once off the top or a side of the field, as from a mirror (the
   * user, 2026-12-24). (Until 89.1: 30, 40 and 50 % of the damage; the user, 2026-12-21: much too
   * strong.)
   */
  fan: { angle: 0.3, damage: [0.15, 0.2, 0.25, 0.25], size: 0.72, bank: { step: 4 } },
  /**
   * The sight ("Visier", the user, 2026-12-21: it takes the place of the crank, and the fire rate comes only from the rush of
   * sugar). Each stone that hits the same enemy makes the next stones stronger on it: `more` damage for each hit, up to
   * `most` hits (10, 15 or 20 %; until 102.1, 15, 20 or 25 %; until 101.1, 20, 30 or 40 %). After `seconds` with no hit on it, the marks are gone. It works on bosses
   * too (the user, 2026-12-22): they fall in 93, 91 and 89 % of the time (the bot, 10 bosses). Some kinds slip out of the
   * sight (`UNSIGHTED` in `sim/sight.ts`).
   */
  sight: {
    more: [0.01, 0.015, 0.02, 0.02],
    most: 10,
    seconds: 1,
    /**
     * From the step `step` on, the stones of Seven bend a little to an enemy with this many `marks` (the user, 2026-12-24: "not
     * too strong"): `turn` radians per second, only for an enemy at most `cone` radians beside their way. Seven still has to aim.
     */
    home: { step: 4, marks: 3, turn: 0.35, cone: 0.35 },
  },
  /**
   * The triggers (`SeedTrigger`, the fork of chapter 8). A trigger decides how Seven fires. It works with each other part.
   *
   * The rapid fire: while he fires without a pause, the gun gets warm. After `warmSeconds`, it fires `faster` more shots per
   * second. Without a shot (a pause, or an empty drum), it is cold again after `coldSeconds`. The rush of sugar and the warm
   * gun do not multiply: the faster one counts (as with the old crank, the user, 2026-12-14).
   *
   * The drawn shot: after `restSeconds` without a shot, the trigger is drawn. An empty drum that is full again has it drawn
   * too, also when it fills faster. The next shot then does `damage` times the damage, is `size` times as large, and flies on
   * through each enemy that it kills. A boss stops it.
   */
  triggers: {
    rapid: { faster: [0.18, 0.26, 0.34], warmSeconds: 2, coldSeconds: 0.6 },
    drawn: { damage: [4, 6, 8], restSeconds: 1.1, size: 1.9 },
  },
};

/**
 * The kind of the stones of the "Kernspucker" (the first fork, the user's wish of 2026-12-10: a choice with
 * consequences): "plain" stones, "pierce" (a stone flies on through one enemy: strong against columns and chains) or
 * "split" (a stone bursts at its hit into two splinters that fly on to the sides: strong against blocks and swarms).
 */
export const SEED_CORES = ["plain", "pierce", "split"] as const;
export type SeedCore = (typeof SEED_CORES)[number];

/**
 * The coating of the stones (the fork of chapter 5), on top of their kind: "none", "chili" (the enemy burns: strong when
 * the player lights one after the other) or "resin" (the enemies stick and are slower for a short time: strong against
 * divers and crowds).
 */
export const SEED_COATS = ["none", "chili", "resin"] as const;
export type SeedCoat = (typeof SEED_COATS)[number];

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

/**
 * The attachment on the barrel (the fork of chapter 4): "none", "fan" (two small stones more to the sides: strong against
 * enemies that stand far apart) or "sight" (each hit on the same enemy makes the next ones stronger: strong against tough enemies and bosses).
 */
export const SEED_TOPS = ["none", "fan", "sight"] as const;
export type SeedTop = (typeof SEED_TOPS)[number];

/**
 * The trigger (the fork of chapter 8): "plain", "rapid" (the longer Seven fires without a pause, the faster it gets: strong for
 * a player who stays on his target) or "drawn" (after a short rest, the first stone is a big one: strong for a player who
 * dodges and picks his shots).
 */
export const SEED_TRIGGERS = ["plain", "rapid", "drawn"] as const;
export type SeedTrigger = (typeof SEED_TRIGGERS)[number];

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
 * The stones of one shot at a level of the fire power. Each level adds the same damage (`damagePerLevel`):
 * the first levels count the most, and the curve gets flatter (the user, 2026-12-23; before, each level was a quarter stronger than
 * the one before, and the level 7 did 3.8 times the damage of the level 1).
 * It never adds a stone: only the barrel does (the user, 2026-12-13: with the double barrel, the level 4 gave four
 * barrels). A stone also gets a little larger with each level: the player sees that it is stronger.
 */
export function seedsOf(level: number): Seeds {
  const steps = levelOf(level) - 1;
  return {
    count: 1,
    damage: SEED_SHOOTER.damage + SEED_SHOOTER.damagePerLevel * steps,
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
 * The stones of one shot through a barrel: a double barrel shoots two stones side by side and farther apart (three with its last
 * step), each weaker; a long barrel shoots faster and stronger stones. Each step of its way (from 1) makes the stones stronger.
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
        count: seeds.count * ofStep(double.count, step),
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
 * snowberries, the touch-me-not, the champagne cork or the bark doll. Seven fires it with the right mouse button (or the key F). He has
 * only a few charges.
 */
export const SPECIAL_WEAPONS = [
  "rocket",
  "silk",
  "berries",
  "balsam",
  "cork",
  "doll",
  "spring",
  "vortex",
] as const;
export type SpecialWeapon = (typeof SPECIAL_WEAPONS)[number];
/** The special weapon of a new game: the chestnut rocket. */
export const DEFAULT_SPECIAL: SpecialWeapon = "rocket";

/**
 * What all special weapons share. The workshop makes them stronger (`content/upgrades.ts`): each step of the power of a
 * special weapon makes the circle of its burst `blast.radius` larger and its effect `blast.power` stronger (the damage of the
 * rocket, the snowberries, the touch-me-not and the cork, the time in the cocoon of the
 * silk bomb). Each step of "charges" gives one more charge to all of them.
 */
export const SPECIAL = {
  /** The charges at the start of a level, without upgrades. */
  charges: 3,
  blast: { radius: 0.12, power: 0.25 },
  /**
   * This step of the power, the last one, makes nothing larger or stronger: it gives the special weapon its own feature
   * (the user, 2026-12-22), for example the linked cocoons of the silk bomb.
   */
  featureStep: 3,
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
  /**
   * The feature of the last step: three small chestnuts fly on out of the burst, up and to both sides, and burst too. They fly
   * over the enemies for `freeSeconds`: else all three burst at once in the same swarm. `part` is the part of the damage
   * (the user: 50 %), `size` the part of the radius.
   */
  small: {
    angles: [-1.05, 0, 1.05],
    speed: 620,
    seconds: 0.36,
    freeSeconds: 0.14,
    part: 0.5,
    size: 0.62,
  },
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
  /** The feature of the last step: a hit on one cocoon of a net does this part of its damage to all others (the user: 50 %). */
  linkPart: 0.5,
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
   * (7 to 10 against 4), but no kill of a wood ant or a carpenter ant, which the rocket kills. One step of power, and
   * the wood ants die too. With the damage 45, the berries were twice as good as the rocket everywhere.
   */
  blastRadius: 82,
  damage: 22,
  /**
   * The feature of the last step: each enemy that a berry hurts burns, for this part of the damage more, in the time of the
   * fire of the chili. A boss does not burn.
   */
  fire: 0.9,
};

/**
 * The touch-me-not ("Springkraut", from chapter 4 on). Its ripe pods burst at the lightest touch and fling their seeds
 * several meters. Seven throws one big pod. At the end of its way (or at an enemy), it opens into ripe pods (`places`), which
 * stay in the field as mines. A pod bursts when an enemy touches it, or at the end of its time. Its seeds hurt all enemies
 * in a circle and destroy the enemy shots there. Its own use: Seven puts it in the way before the enemies come.
 *
 * Until 90.0, the seeds of a pod set off the other pods: a chain. The pods hung so near that one touch burst all five in
 * less than half a second, and the touch-me-not was one wide burst, as the snowberries (the user, 2026-12-21). Now each
 * pod is a mine of its own: the five pods hang farther apart and close a zone for 7 seconds.
 */
export const TOUCH_ME_NOT = {
  /** The way forward of the big pod, and the time of its flight. */
  reach: 330,
  seconds: 0.5,
  /** The radius of the big pod: it opens when it touches the body of an enemy. */
  radius: 13,
  /** The ripe pods: their places around the place where the big pod opened, and the time until they hang there. */
  places: [
    { x: 0, y: 60 },
    { x: -170, y: 15 },
    { x: 170, y: 15 },
    { x: -330, y: -35 },
    { x: 330, y: -35 },
  ],
  openSeconds: 0.35,
  /** A pod that nothing touches bursts after this time. In the last `warnSeconds`, it trembles. */
  staySeconds: 7,
  warnSeconds: 0.9,
  /** A pod bursts when the body of an enemy comes this near to its middle. */
  touchRadius: 20,
  /**
   * The circle that the seeds of one pod reach, and their damage (the same in the whole circle). Measured with the chain
   * and a circle of 112, with one charge into a wave with toughness 1.4 (2026-12-14, the average kills of 30 throws;
   * rocket, berries, pods): ants 2.7, 6.4, 6.1; army ants 1.6, 0, 5.1; wood ants 3.0, 0, 5.0; mosquitoes 2.9, 1.0, 1.8;
   * beetles and guards 0 for all. Without the chain (90.0), the circle is smaller: a mine catches the enemies near it.
   */
  blastRadius: 95,
  damage: 40,
  /** The feature of the last step: a pod that burst grows again at its place, one time, in this time. */
  regrowSeconds: 1.2,
};

/**
 * The champagne cork ("Sektkorken", from chapter 5 on). A cork flies out of a bottle with up to 40 km/h: the gas in the
 * wine has three times the pressure of a car tire. It pops off with a bang and foam, and then it is a pinball: it bounces
 * off each enemy that it hits and off the edges of the field. After a bounce, it seeks the next enemy. Its own use: single
 * enemies all over the field, also behind each other.
 */
export const CHAMPAGNE_CORK = {
  speed: 1150,
  /** The radius of the cork: it bounces when it touches the body of an enemy. */
  radius: 17,
  /**
   * The hits on enemies, each with this damage. After the last one, or at the end of its time, it bursts. (Until 2026-12-22: 8
   * hits with 18. It was the strongest special weapon without any aim.)
   */
  bounces: 6,
  damage: 15,
  seconds: 3.6,
  /**
   * After a bounce, it seeks the nearest enemy in `reach`. One nearer than `least` counts only without another one: the
   * cork flies in long lines that the eye can follow.
   */
  seek: { reach: 620, least: 130 },
  /** The foam of a bounce destroys the enemy shots in this radius. */
  foamRadius: 70,
  /** The burst of foam at its end: its radius, and its damage (the same in the whole circle). */
  blastRadius: 120,
  blastDamage: 22,
  /**
   * The feature of the last step: each bounce leaves a cloud of foam. It swallows the enemy shots, and it bites the enemies in
   * it.
   */
  trail: { seconds: 2.5, radius: 54, biteDamage: 4, biteSeconds: 0.5 },
};

/**
 * The bark doll ("Rindenpuppe"; the user's idea of 2026-12-17: a decoy, as a special weapon). A small ladybug that the
 * mechanic carved from bark. Seven throws it just above himself. It stands there, and the enemies aim their new shots
 * and their dives at it, not at Seven. The bosses do not fall for it. An enemy shot that touches it is gone. At the end
 * of its time, it breaks. It does no damage. Each step of its power makes the time longer and the doll larger.
 */
export const BARK_DOLL = {
  /** The way up of the throw, and the time of the flight. */
  reach: 110,
  seconds: 0.25,
  /** The radius of the doll in its flight: it lands at the first enemy that it touches. */
  radius: 22,
  /** It stands for this time (the user, 2026-12-17: 5 s). */
  standSeconds: 5,
  /** It catches each enemy shot that comes nearer than this to its middle. */
  catchRadius: 24,
  /**
   * At the end of its time it bursts (the user, 2026-12-22): damage in this circle, and the enemy shots in it are gone. The
   * enemies that dive at the doll are near then.
   */
  blast: { radius: 150, damage: 40 },
  /**
   * The feature of the last step: each shot that the doll catches flies back as a stone, to the nearest enemy, also to a
   * boss.
   */
  back: { damage: 14, speed: 900, radius: 7 },
};

/**
 * PROTOTYPE (2026-12-21, branch `proto/bugfight-specials`): the whirl spring ("Wirbelfeder"), the idea of the user. The
 * mechanic winds a spring into the "Kernspucker". Seven lets it go: he spins one time around himself and fires a full
 * drum of stones all around him, evenly. Then his drum is empty and fills again. Its own use: Seven is in the middle of
 * a swarm, and the enemies come from all sides. It replaces the watering can of the first prototype: too strong.
 */
export const WHIRL_SPRING = {
  /** No flight: the spring lets go on Seven at once. The special shot lives for one tick. */
  radius: 6,
  /** Seven spins one time in this time. The stones leave the barrel one by one, as a spiral. */
  spinSeconds: 0.5,
  /** The speed of the stones: a little slower than the plain stones, so that the ring is visible. */
  speed: 1100,
  /** The feature of the last step: while Seven spins, the enemy shots in this radius around him are gone. */
  sweepRadius: 210,
};

/**
 * PROTOTYPE (2026-12-21, branch `proto/bugfight-specials`): the air vortex ("Luftstrudel"), the wish of the user in place of
 * the ant-lion funnel. Seven throws a gust forward. It turns into a vortex of air for 4 seconds, and it pulls as a
 * gravity: the enemy shots in it fall fast into its eye and are gone. The enemies in it are caught: they circle around
 * the eye and take damage. After the vortex, they fly back to their path. A boss is too heavy: near the eye, it takes the
 * damage, but it does not circle. Its own use: it gathers a swarm and its shots at one place.
 */
export const AIR_VORTEX = {
  /** The gust flies forward this far in this time, and opens the vortex there. */
  reach: 300,
  seconds: 0.45,
  radius: 14,
  /** The vortex stays for this time. In the first and the last `closeSeconds`, it grows and fades. */
  staySeconds: 4,
  closeSeconds: 0.4,
  /** The vortex pulls the enemies and the shots in this radius. */
  pullRadius: 230,
  /** The enemies circle at this distance from the eye. They get there at `slideSpeed`. */
  orbit: 95,
  slideSpeed: 260,
  /** The speed of the enemies on their circle, in field units per second. */
  orbitSpeed: 420,
  /** The shots: they fall to the eye at `fall` (more near the eye), and turn with `spin`. In `eye`, they are gone. */
  fall: 520,
  spin: 380,
  eye: 22,
  /**
   * The damage of one bite to each enemy that circles, and the time between two bites. A boss in `bossRadius` of the eye
   * takes it too. (Until 2026-12-22: a bite each 0.25 s, about 100 damage in all; the user: too much damage.)
   */
  biteDamage: 6.5,
  biteSeconds: 0.5,
  bossRadius: 90,
  /**
   * The feature of the last step: in its last `pullSeconds`, the vortex pulls its enemies into the eye. Then it bursts and hurts
   * all enemies in `radius`.
   */
  implosion: { pullSeconds: 0.6, radius: 200, damage: 45 },
};
/** The game holds for this time at the burst of each special weapon: only the rocket does. */
export const SPECIAL_HIT_STOP_SECONDS: Record<SpecialWeapon, number | null> = {
  rocket: 0.06,
  silk: null,
  berries: null,
  balsam: null,
  cork: null,
  doll: null,
  spring: null,
  vortex: null,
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
