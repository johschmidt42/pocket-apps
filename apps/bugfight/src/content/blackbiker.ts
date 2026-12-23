import type { MiniBossPhase } from "./enemies.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Black Biker ("Der Schwarze Brummer", Xylocopa violacea, the violet carpenter bee), the second mini
// boss of chapter 7 (the sunflower field, its strip of wildflowers). Real biology: it is the largest bee of the land, deep
// black, with a dull violet shine on its wings, and it hums very low. It gnaws round holes and long passages into dry, old
// wood, and the sawdust falls out of the hole. Here it is a rocker: it flies as a heavy motorbike. See `sim/blackbiker.ts`
// (its moves), `sim/blackbiker-roads.ts` (its roads), `sim/blackbiker-post.ts` (the old post of the fence) and
// `sim/blackbiker-gang.ts` (its gang). All lengths are in field units, all times in seconds, all angles in radians.

/** The boss fight with the Black Biker: the height of the line on which it hangs between two attacks. */
export type BlackBikerGroup = {
  /** The height of its line, in field units from the middle of the field (y up). */
  top: number;
};

/** The post of the old fence and the small bees of its gang: the post comes with it, the gang comes in the fight. */
export type BikerPostGroup = { count: number };
export type BikerBeeGroup = { count: number };

/**
 * The attacks of the Black Biker (`BLACK_BIKER`):
 * - "race": dust shows a road. It races along the road and drifts in the curves: splinters fly to the outside.
 * - "burnout": it stands, turns around itself, and its wings throw gusts of splinters.
 * - "ram": a line follows Seven, then it races along it with its hard forehead. The post stops it.
 * - "drill": it dives into the old post and comes out of one of the holes. Sawdust falls out of the right one before.
 * - "gang": it calls its gang. They race through the field in a V, then the gang circles Seven as a wheel with a gap.
 */
export type BikerAttack = "race" | "burnout" | "ram" | "drill" | "gang";

/**
 * The forms of its roads (`roadOf()` in `sim/blackbiker-roads.ts`):
 * - "hairpin": down on one side of Seven, a narrow curve under him, and up on the other side.
 * - "lap": one large lap around the field.
 * - "eight": two long lines that cross each other, with a curve in each low corner.
 * - "snake": in rows from side to side, each one lower.
 * - "arrow": the road of the gang: down through the field, a wide curve, and up again.
 */
export type RoadForm = "hairpin" | "lap" | "eight" | "snake" | "arrow";

/** One phase of the Black Biker. */
export type BikerPhase = {
  /** The phase starts when its hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Its attacks, in this order, again and again. No attack comes two times in a row. */
  attacks: readonly BikerAttack[];
  /** Between two attacks it hangs on its line for this time. */
  pauseSeconds: number;
  /** The races, one after the other: the roads of each race. Two roads show at the same time. */
  races: readonly (readonly RoadForm[])[];
  /** It revs up for this time: the dust shows its road. */
  revSeconds: number;
  /** Its speed on a straight road and in a curve. */
  straight: number;
  curve: number;
  /** In a curve, this many splinters fly to the outside each time. */
  spray: number;
  /** The rams in one attack: one after the other. */
  rams: number;
  /** The gusts of a burnout, and the wings that throw them (3: also the exhaust). */
  burnoutSeconds: number;
  arms: 2 | 3;
  /** It comes out of the post this many times. */
  looks: number;
  /** The sawdust falls for this time before it comes out. */
  tellSeconds: number;
  /** The small bees of its gang. */
  gang: number;
};

export const BLACK_BIKER = {
  /** The circle of its thorax. Its head and its abdomen are circles of their own (`body`). */
  radius: 62,
  hitPoints: 17000,
  /** The figure is this much larger than its parts (`models/blackbiker.ts`). */
  size: 4,
  /** Its head and its abdomen: their middles from the middle of the thorax along its way, and their radii. */
  body: { head: 66, headRadius: 46, tail: -88, tailRadius: 62 },
  /**
   * The part of the damage that it takes: at most times, on its forehead while it races, on its side in a curve, in its
   * look out of the post, and in its weak moment after a crash. In its entrance and its cries, nothing hurts it.
   */
  damage: { body: 1, front: 0.25, curve: 1.15, look: 1.3, open: 1.8 },
  /** A hit counts as a hit on its forehead if it is this far before its middle (the cosine of the angle to its way). */
  frontCosine: 0.62,
  entrySeconds: ARRIVAL.seconds,
  /**
   * Its entrance: the engine hums far away. Its shadow races over the ground two times (one each `passSeconds`, from
   * `quietSeconds` on). Then it races in and brakes in the middle with a skid mark (`brakeSeconds`), looks at Seven and
   * revs up (`lookSeconds`). `again`: the short entrance of a new try, with one shadow.
   */
  entrance: {
    quietSeconds: 0.35,
    passSeconds: 0.75,
    passes: 2,
    brakeSeconds: 0.75,
    lookSeconds: 1.15,
    again: { quietSeconds: 0.15, passes: 1, brakeSeconds: 0.6, lookSeconds: 0.45 },
  },
  roarSeconds: 1.8,
  rageSeconds: 1.9,
  mouthY: -96,
  /** On its line it follows the place of Seven at `follow` of his distance, at most `speed`, at most `side` from the middle. */
  hover: { speed: 210, follow: 0.5, side: 330, bob: 9, keep: 185 },
  /**
   * The race. It gets faster and slower at `gain` (field units per second, each second). In a curve, its body turns
   * `drift` more than its way. The spray flies out of a curve every `sprayGap` field units of the road, at `spraySpeed`.
   * It jumps over the post: it gets `leap` larger. At the end of its road it brakes for `brakeSeconds`.
   * `skidAt`: this much damage on its side in the curves of one road makes it slip. Then it skids for `skidSeconds` and
   * lies there dizzy for `dizzySeconds`: its weak moment.
   */
  race: {
    gain: 3000,
    drift: 0.6,
    sprayGap: 46,
    spraySpeed: 300,
    sprayRadius: 11,
    leap: 0.28,
    brakeSeconds: 0.35,
    skidAt: 340,
    skidSeconds: 0.7,
    skidWay: 210,
    dizzySeconds: 2.2,
    /** From phase 3, its exhaust burns: a spark lies on the road every `emberGap` for `emberSeconds`. */
    emberGap: 40,
    emberSeconds: 0.95,
    emberRadius: 24,
  },
  /**
   * The burnout: it flies to the middle in `goSeconds`, revs up for `revSeconds`, then it turns around itself at `turn`
   * radians per second. Each `gustSeconds`, each wing throws a gust of `gust` splinters, `apart` from each other. From
   * phase 2, it stops after half of the time for `flipSeconds` and turns the other way.
   */
  burnout: {
    y: 120,
    goSeconds: 0.5,
    revSeconds: 0.75,
    turn: 1.75,
    gustSeconds: 0.2,
    gust: 3,
    apart: 0.13,
    slowest: 235,
    step: 38,
    radius: 11,
    flipSeconds: 0.45,
  },
  /**
   * The ram: a line follows Seven for `aimSeconds`, and it is fixed for the last `lockSeconds`. Then it races along the
   * line at `speed` to the edge of the field. From phase 2, splinters fly to both sides every `sprayGap`. The post stops
   * it: it is dizzy for `dizzySeconds`, and the post loses `postDamage` of its full hit points.
   */
  ram: {
    aimSeconds: 1.15,
    nextSeconds: 0.75,
    lockSeconds: 0.36,
    speed: 1550,
    edge: 95,
    sprayGap: 95,
    spraySpeed: 150,
    stopSeconds: 0.4,
    dizzySeconds: 2.8,
    postDamage: 0.5,
  },
  /**
   * The drill: it flies to the post in `goSeconds` and gnaws for `gnawSeconds`. In the wood, it crawls to its next hole.
   * It comes out in `outSeconds`, spits a fan of `fan` plugs after `spitSeconds` and stays for `staySeconds`. Two other
   * holes shoot out a plug of wood (`plugSpeed`) as it comes out. Then it goes back in `backSeconds`.
   */
  drill: {
    goSeconds: 0.55,
    gnawSeconds: 0.7,
    crawlSeconds: 0.3,
    outSeconds: 0.16,
    spitSeconds: 0.3,
    staySeconds: 1.15,
    backSeconds: 0.22,
    fan: 5,
    apart: 0.24,
    plugSpeed: 330,
    plugRadius: 17,
    /** When the post breaks around it, it loses this part of its full hit points and lies there dizzy. */
    wreckDamage: 0.03,
    wreckDizzySeconds: 2.4,
  },
  /** It whistles for its gang for `whistleSeconds`. After the road of the gang, it waits `restSeconds` on its line. */
  gang: { whistleSeconds: 0.75, restSeconds: 1.6 },
  phases: {
    1: {
      from: 1,
      attacks: ["race", "burnout", "ram", "drill"],
      pauseSeconds: 0.8,
      races: [["hairpin"], ["lap"]],
      revSeconds: 1.15,
      straight: 1000,
      curve: 620,
      spray: 1,
      rams: 1,
      burnoutSeconds: 2.8,
      arms: 2,
      looks: 2,
      tellSeconds: 0.75,
      gang: 0,
    },
    2: {
      from: 2 / 3,
      attacks: ["gang", "drill", "race", "ram", "burnout", "race"],
      pauseSeconds: 0.65,
      races: [["eight"], ["snake"], ["hairpin"]],
      revSeconds: 1,
      straight: 1080,
      curve: 660,
      spray: 2,
      rams: 1,
      burnoutSeconds: 3.4,
      arms: 2,
      looks: 2,
      tellSeconds: 0.65,
      gang: 3,
    },
    3: {
      from: 1 / 3,
      attacks: ["race", "ram", "burnout", "race", "gang", "drill"],
      pauseSeconds: 0.5,
      races: [
        ["hairpin", "eight"],
        ["snake", "hairpin"],
        ["eight", "lap"],
      ],
      revSeconds: 1.05,
      straight: 1200,
      curve: 730,
      spray: 2,
      rams: 2,
      burnoutSeconds: 3.6,
      arms: 3,
      looks: 3,
      tellSeconds: 0.55,
      gang: 4,
    },
  } satisfies Record<MiniBossPhase, BikerPhase>,
  /** At its death, this many clumps of pollen. */
  lootClumps: 14,
};

/**
 * The post of the old fence: it lies in the field, and comes with the ground. A stone hits it. It has `holes` round holes
 * (their places along it, from its middle), but only after the biker gnawed them. `circles` cover it for the hits. A new
 * phase shakes the next post off the fence, if the last one is broken: it rolls in from the top edge in `rollSeconds`.
 */
export const BIKER_POST = {
  radius: 58,
  hitPoints: 2600,
  half: 265,
  thick: 66,
  places: [
    { x: -345, y: 45, angle: 0.26 },
    { x: 345, y: 45, angle: -0.26 },
  ],
  holes: [-190, -95, 0, 95, 190],
  circles: [-207, -124, -41, 41, 124, 207],
  rollSeconds: 1.5,
};

/**
 * A small black bee of the gang. In the V, it races behind the biker. Then the gang circles Seven for `wheelSeconds`: the
 * wheel has a gap, turns at `turn` radians per second, and gets smaller from `wide` to `narrow`. Each bee shoots into the
 * wheel each `shotSeconds`. At the end, one after the other darts at Seven (it aims for `aimSeconds`) and leaves.
 */
export const BIKER_BEE = {
  radius: 27,
  hitPoints: 150,
  row: 92,
  aside: 78,
  wheelSeconds: 3.4,
  joinSeconds: 0.8,
  turn: 1.45,
  between: 1.12,
  wide: 330,
  narrow: 215,
  follow: 120,
  shotSeconds: 1.15,
  shotSpeed: 215,
  shotRadius: 11,
  aimSeconds: 0.5,
  nextSeconds: 0.32,
  dartSpeed: 980,
};
