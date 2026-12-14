// The numbers of the popcorn ("Popcorn!"): the second hazard level of chapter 3, at the grill of the picnic (2026-12-13,
// after the old game "Missile Command"). Kernels of corn jump out of a hot pan and fall to five muffins. Seven guards the
// muffins. A shot kernel pops into a popcorn, and its burst pops the kernels near to it: a chain. The real thing: a kernel
// has a drop of water in its hard shell. At 180 degrees, the steam breaks the shell, and the starch foams up to 40 times
// its size. See `sim/popcorn.ts`. All lengths are in field units, all times in seconds.

/**
 * The sizes of a kernel: a small one; one that splits in the air into three small ones; a big one that takes more shots;
 * the giant one of the finale.
 */
export const KERNEL_SIZES = ["small", "split", "big", "giant"] as const;
export type KernelSize = (typeof KERNEL_SIZES)[number];

/**
 * A kernel jumps out of the pan at `at` seconds and is at its goal after `fly` seconds. `to` is the number of a muffin
 * (from the left), or Seven at the start of its flight. `beside`: it lands this far beside the middle of its goal.
 */
export type KernelStart = {
  at: number;
  size: KernelSize;
  to: number | "seven";
  beside: number;
  fly: number;
};

/** The kernels of a wave in the order of their times, and the times at which the pan rattles: a round comes. */
export type PopcornGroup = { kernels: readonly KernelStart[]; rattles: readonly number[] };

/** What a kernel of one size is like. */
export type KernelBody = {
  radius: number;
  /** A weapon hits it in this radius. */
  target: number;
  hitPoints: number;
  /** Its burst reaches this far, and pops other kernels there. */
  burst: number;
};

/** One kernel after the other, each `gap` seconds later, to these goals. */
function row(
  at: number,
  gap: number,
  fly: number,
  goals: readonly KernelStart["to"][],
  size: KernelSize = "small",
): KernelStart[] {
  // A kernel to the middle muffin falls beside its middle: Seven starts there, and it does not hit him at once.
  return goals.map((to, index) => ({
    at: at + index * gap,
    size,
    to,
    beside: to === 2 ? 46 : 0,
    fly,
  }));
}

/** A bunch: `count` kernels close together to one goal. One good shot pops all of them. */
function bunch(at: number, to: number, count: number, fly: number): KernelStart[] {
  return Array.from({ length: count }, (_, index) => ({
    at: at + index * 0.17,
    size: "small" as const,
    to,
    beside: (((index * 2) % 5) - 2) * 48,
    fly,
  }));
}

/** Five rounds. Each one is faster and fuller than the one before, with a short rest between them. */
const ROUNDS: readonly { rattle: number; kernels: readonly KernelStart[] }[] = [
  // The first kernel falls slowly to the muffin under Seven: the player sees what happens.
  {
    rattle: 1,
    kernels: [...row(1.9, 1.5, 6.2, [2, 1, 3]), ...row(6.2, 1, 5.8, [0, 4, "seven"])],
  },
  // The first bunch, and the first one that splits.
  {
    rattle: 13.4,
    kernels: [
      ...row(14.2, 1.1, 5.6, [3, 0]),
      ...bunch(16.6, 2, 4, 5.8),
      ...row(18.4, 1.4, 5.8, [1, 3], "split"),
      ...row(21, 0.9, 5.2, [0, 4]),
    ],
  },
  // Two bunches at a time, and the first big one.
  {
    rattle: 27.6,
    kernels: [
      ...bunch(28.4, 1, 5, 5.6),
      ...bunch(29.2, 3, 5, 5.6),
      ...row(31.6, 0, 7, [2], "big"),
      ...row(32.6, 1, 5, ["seven", 0, 4]),
      ...row(35, 0.5, 5.2, [0, 4], "split"),
    ],
  },
  // Fast.
  {
    rattle: 41,
    kernels: [
      ...row(41.8, 0.45, 5, [0, 1, 2, 3, 4]),
      ...row(44.4, 0.8, 5.2, [1, 3], "split"),
      ...row(45.6, 0, 6.6, [0], "big"),
      ...row(46.6, 1, 4.8, ["seven", 3]),
      ...bunch(47.4, 4, 5, 5.4),
      ...row(49.2, 1, 5, [2, 1]),
    ],
  },
  // The finale: the pan boils over. In the middle of it, the giant kernel comes.
  {
    rattle: 54,
    kernels: [
      ...bunch(55, 0, 5, 5.4),
      ...bunch(55.6, 4, 5, 5.4),
      ...row(56.8, 0, 5.8, [2], "split"),
      ...row(57.6, 0, 8.4, [2], "giant"),
      ...bunch(58.4, 1, 6, 5.4),
      ...bunch(59.2, 3, 6, 5.4),
      ...row(60.6, 0.6, 5.4, ["seven", 0, 4]),
      ...row(62.6, 1, 5.8, [1, 3], "split"),
    ],
  },
];

export const POPCORN = {
  kernels: ROUNDS.flatMap(({ kernels }) => kernels).toSorted((one, other) => one.at - other.at),
  rattles: ROUNDS.map(({ rattle }) => rattle),
  /** The middle of the pan, and the part of it out of which the kernels jump. */
  pan: { x: 0, y: 402, radius: 148, mouth: 92 },
  /** The muffins, from the left. A kernel burns a muffin when it lands this near to its middle. */
  muffins: [-480, -240, 0, 240, 480].map((x, index) => ({ x, y: index % 2 === 0 ? -384 : -372 })),
  muffinRadius: 62,
  /** The kernels fly a curve: first to the side, then they fall faster and faster. This far over the pan, it turns. */
  bow: { up: 26, out: 1.06 },
  /**
   * In this first part of its flight, a kernel is high over the cloth: it jumps out of the pan to its side, larger in the
   * picture, and no weapon reaches it. Without this, Seven under the pan pops all kernels before the player sees a chain.
   */
  hop: 0.2,
  sizes: {
    small: { radius: 20, target: 27, hitPoints: 5, burst: 105 },
    split: { radius: 25, target: 31, hitPoints: 5, burst: 130 },
    big: { radius: 42, target: 46, hitPoints: 100, burst: 190 },
    giant: { radius: 78, target: 80, hitPoints: 400, burst: 1500 },
  } satisfies Record<KernelSize, KernelBody>,
  /** A kernel that splits does so in this part of its flight. It blinks for `warn` of it before. */
  split: { part: 0.5, warn: 0.12, pieces: 3 },
  /** The burst of a kernel grows, stays and is gone. The burst of the giant one needs longer. */
  burst: { growSeconds: 0.26, staySeconds: 0.2, giantSeconds: 1.1 },
  /** The burst of another kernel takes this from a big one. */
  burstDamage: 45,
  /** The giant kernel also burns the muffins beside its goal, up to this distance. */
  giantReach: 300,
  /** A kernel that hit Seven pops. This near to him, it counts. */
  sevenReach: 30,
  /** Each further kernel of a chain gives so many grains, but the fresh muffins keep their pollen. */
  pollen: { chain: 1, muffin: 9 },
  /** A chain of so many kernels is a big one: the words show for `wordSeconds`. */
  bigChain: 6,
  wordSeconds: 1.8,
  /** At the end: a short rest, then one fresh muffin after the other gives its pollen, then the last picture. */
  end: { restSeconds: 1, muffinSeconds: 0.36, pictureSeconds: 1.6 },
  /** The hint at the start shows for this time. */
  hintSeconds: 5.5,
};

/** The body of a kernel of the kind. Each size has its own (`POPCORN.sizes`). */
export const KERNEL = {
  radius: POPCORN.sizes.small.radius,
  hitPoints: POPCORN.sizes.small.hitPoints,
};

/** All pollen of the level: half of it is in the muffins, half of it in the chains. */
export const POPCORN_POLLEN = 90;
