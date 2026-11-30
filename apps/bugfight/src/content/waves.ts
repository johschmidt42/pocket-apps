import type { EnemyKindName } from "./enemies.ts";

/**
 * A wave as data: a block of flying ants, some squads of mosquitoes, some caterpillars on silk threads,
 * some earwigs at the side edges and a row of rhinoceros beetles. The ants fly in from the two top corners,
 * take their places in the block, and the block moves to the left and to the right. The mosquitoes come in
 * from the top edge and float in their squads. The caterpillars drift down from the top edge, one after the
 * other. The earwigs sit on stems at the left and the right edge. The beetles and the bombardiers fly in from
 * the top edge and float in a row each. The stink bugs fly in from the top edge and cruise over the field.
 * A wasp nest hangs from a twig at the top, and its wasps swarm around it. The orb weavers lower themselves from the top
 * edge and spin their webs across the field.
 * All lengths are in field units, all times in seconds.
 */
export type Wave = {
  /** The block of ants. A wave with no ants has 0 rows. */
  columns: number;
  rows: number;
  /** The distance between two places of the block. */
  spacingX: number;
  spacingY: number;
  /** The height of the top row. */
  top: number;
  /** The block moves this far to each side, and needs this time for one full move to both sides. */
  swayDistance: number;
  swaySeconds: number;
  /** One enemy needs this time from the corner to its place. */
  entrySeconds: number;
  /** The enemies of one corner start one after the other, with this time between two of them. */
  entryGapSeconds: number;
  /** The number of squads of mosquitoes. 0 for a wave with no mosquitoes. */
  squads: number;
  /** The height of the top row of each squad. */
  squadTop: number;
  /** The number of caterpillars. They come one after the other. */
  caterpillars: number;
  /** The number of earwigs. They take turns at the left and the right edge. */
  earwigs: number;
  /** The height of the top place of the earwigs. */
  earwigTop: number;
  /** The number of rhinoceros beetles. They float in a row. */
  beetles: number;
  /** The height of the row of the beetles. */
  beetleTop: number;
  /** The number of bombardier beetles. They float in a row. */
  bombardiers: number;
  /** The height of the row of the bombardiers. */
  bombardierTop: number;
  /** The number of stink bugs. They cruise over the field and drop stink bombs. */
  stinkbugs: number;
  /** The height of the highest places of the stink bugs. */
  stinkbugTop: number;
  /** The number of wasp nests. They hang in a row at the top. */
  nests: number;
  /** The height of the middle of the nests. */
  nestTop: number;
  /** The number of wasps at the start. They fly in from the top edge to the swarm around their nest. */
  wasps: number;
  /** The number of orb weavers. Each one spins one web. The webs hang in a row. */
  weavers: number;
  /** The height of the middle of the webs. */
  weaverTop: number;
};

/** The wave of the prototype: 40 flying ants in 4 rows of 10. */
export const FIRST_WAVE: Wave = {
  columns: 10,
  rows: 4,
  spacingX: 120,
  spacingY: 85,
  top: 330,
  swayDistance: 180,
  swaySeconds: 6,
  entrySeconds: 2.2,
  entryGapSeconds: 0.12,
  squads: 0,
  squadTop: 300,
  caterpillars: 0,
  earwigs: 0,
  earwigTop: 200,
  beetles: 0,
  beetleTop: 250,
  bombardiers: 0,
  bombardierTop: 300,
  stinkbugs: 0,
  stinkbugTop: 270,
  nests: 0,
  nestTop: 300,
  wasps: 0,
  weavers: 0,
  weaverTop: 130,
};

/** The enemies that the player can choose on the title screen of the demo. */
export const ENEMY_CHOICES = [
  "ants",
  "mosquitoes",
  "caterpillars",
  "earwigs",
  "beetles",
  "bombardiers",
  "stinkbugs",
  "wasps",
  "weavers",
  "all",
] as const;

export type EnemyChoice = (typeof ENEMY_CHOICES)[number];

/** The kinds of enemies of each choice, in the order in which the title screen shows them. */
export const KINDS_OF: Record<EnemyChoice, EnemyKindName[]> = {
  ants: ["ant"],
  mosquitoes: ["mosquito"],
  caterpillars: ["caterpillar"],
  earwigs: ["earwig"],
  beetles: ["beetle"],
  bombardiers: ["bombardier"],
  stinkbugs: ["stinkbug"],
  wasps: ["wasp", "nest"],
  weavers: ["weaver", "ant"],
  all: ["ant", "mosquito", "caterpillar", "earwig", "beetle", "bombardier"],
};

/** The wave for each choice. */
export const WAVES: Record<EnemyChoice, Wave> = {
  ants: FIRST_WAVE,
  // 16 mosquitoes in 4 squads.
  mosquitoes: { ...FIRST_WAVE, rows: 0, squads: 4, squadTop: 300 },
  // 14 caterpillars, one after the other.
  caterpillars: { ...FIRST_WAVE, rows: 0, caterpillars: 14 },
  // 6 earwigs: 3 at each edge.
  earwigs: { ...FIRST_WAVE, rows: 0, earwigs: 6 },
  // 3 rhinoceros beetles in a row.
  beetles: { ...FIRST_WAVE, rows: 0, beetles: 3 },
  // 4 bombardier beetles in a row.
  bombardiers: { ...FIRST_WAVE, rows: 0, bombardiers: 4 },
  // 4 stink bugs over the field.
  stinkbugs: { ...FIRST_WAVE, rows: 0, stinkbugs: 4 },
  // One wasp nest at the top, and 4 wasps that fly in at the start. The nest makes more wasps until it breaks.
  wasps: { ...FIRST_WAVE, rows: 0, nests: 1, nestTop: 290, wasps: 4 },
  // Two orb weavers with one web each, and a small block of ants behind the webs (higher up). The player sees at once
  // what the webs are for. The block sways less, so that the webs cover most of it.
  weavers: {
    ...FIRST_WAVE,
    columns: 6,
    rows: 2,
    spacingX: 110,
    spacingY: 80,
    top: 360,
    swayDistance: 100,
    weavers: 2,
    weaverTop: 130,
  },
  // 30 ants, 2 squads of mosquitoes over the block, 8 caterpillars, 2 earwigs under the block, one beetle
  // under the block (it catches the stones for the ants, as a shield), and 2 bombardiers high over the squads.
  // One bombardier alone would float in the middle, right over Seven at the start: he shot it before its
  // first shot.
  all: {
    ...FIRST_WAVE,
    rows: 3,
    top: 280,
    squads: 2,
    squadTop: 395,
    caterpillars: 8,
    earwigs: 2,
    earwigTop: 20,
    beetles: 1,
    beetleTop: 0,
    bombardiers: 2,
    bombardierTop: 425,
  },
};
