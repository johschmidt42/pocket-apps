import { z } from "zod";
import { BLOCK_KINDS, BODY_GAP, bodyOf, ENEMY_KINDS, roomOf, type AntGroup } from "./enemies.ts";
import {
  BOSS_CHOICES,
  BOSS_WAVES,
  ENEMY_CHOICES,
  GROUP_OF,
  WAVES,
  type EnemyChoice,
  type Wave,
} from "./waves.ts";

/**
 * A round of the demo: up to `MAX_WAVES` waves one after the other, each with up to `MAX_KINDS` kinds of enemies, and
 * three settings for the whole round. The player builds it on the setup screen. See "The round" in DESIGN.md.
 */

/** A round has at most this many waves, and a wave at most this many choices of enemies. */
export const MAX_WAVES = 5;
export const MAX_KINDS = 3;

/** The enemies that the setup screen offers for a wave: each choice, but not "all" (the player builds it). */
export const WAVE_CHOICES = ENEMY_CHOICES.filter(
  (choice): choice is Exclude<EnemyChoice, "all"> => choice !== "all",
);

/** The three steps of a setting. */
export const STEPS = ["low", "normal", "high"] as const;
export type Step = (typeof STEPS)[number];
const stepSchema = z.enum(STEPS);

/**
 * The settings of a round: the number of the enemies, their hit points and the pollen they drop. Until 90.0, a fourth
 * setting made the drops (`content/drops.ts`) come more or less often: the talismans do this now (the user,
 * 2026-12-21). An old file keeps the field: the schema drops it.
 */
export const SETTINGS = ["amount", "toughness", "pollen"] as const;
export type Setting = (typeof SETTINGS)[number];
const roundSettingsSchema = z.object({
  amount: stepSchema,
  toughness: stepSchema,
  pollen: stepSchema,
});
export type RoundSettings = z.infer<typeof roundSettingsSchema>;

/** The factor of each step of each setting. */
export const FACTORS: Record<Setting, Record<Step, number>> = {
  amount: { low: 0.5, normal: 1, high: 1.5 },
  toughness: { low: 0.5, normal: 1, high: 2 },
  pollen: { low: 0.5, normal: 1, high: 2 },
};

/**
 * The dice: a wave with it is a random wave. At the start of each game, it gets 1 to 3 random choices of the enemies
 * (see `rollRound()`).
 */
export const RANDOM = "random";

/** An item of a wave: a choice of the enemies, or the dice. */
const waveItemSchema = z.enum([...ENEMY_CHOICES, RANDOM] as const);
export type WaveItem = z.infer<typeof waveItemSchema>;

/** The items of a wave on the setup screen: each choice, and the dice at the end. */
export const WAVE_ITEMS: readonly WaveItem[] = [...WAVE_CHOICES, RANDOM];

/** The families of the enemies on the setup screen: it shows one family at a time. */
export const FAMILIES = [
  "ants",
  "wings",
  "beetles",
  "crawlers",
  "field",
  "cave",
  "autumn",
] as const;
export type Family = (typeof FAMILIES)[number];

/** The choices of each family. Each choice of a wave is in one family. */
export const FAMILY_CHOICES: Record<Family, readonly (typeof WAVE_CHOICES)[number][]> = {
  ants: [
    "ants",
    "carpenters",
    "fireants",
    "leafcutters",
    "woodants",
    "armyants",
    "kamikazes",
    "trapjaws",
    "guards",
  ],
  wings: [
    "hoverflies",
    "mosquitoes",
    "anopheles",
    "wasps",
    "hornets",
    "cuckoowasps",
    "houseflies",
    "fruitflies",
    "greenbottles",
    "damselflies",
    "mayflies",
    "mealmoths",
    "fungusgnats",
    "owlbutterflies",
  ],
  // The bugs are here too: to the player, they look like beetles. The whiteflies are bugs too (as the froghoppers), and the
  // wings have no more room.
  beetles: [
    "beetles",
    "chafers",
    "bombardiers",
    "mortars",
    "stinkbugs",
    "harlequins",
    "fireflies",
    "glowworms",
    "divingbeetles",
    "waterscorpions",
    "whirligigs",
    "striders",
    "froghoppers",
    "whiteflies",
  ],
  crawlers: [
    "caterpillars",
    "peacocks",
    "processionaries",
    "earwigs",
    "weavers",
    "argiopes",
    "mothers",
    "cellarspiders",
    "woodlice",
    "cockroaches",
    "millipedes",
    "silverfish",
    "mealybugs",
  ],
  // The guests of the sunflower field (chapter 7): the wings and the beetles are full.
  field: ["locusts", "clickbeetles", "crabspiders", "robberflies", "cicadas"],
  // The guests of the cave (chapter 8).
  cave: ["springtails", "cavecrickets", "trapdoors", "whipspiders", "spitters"],
  // The guests of the autumn garden (chapter 9).
  autumn: ["admirals", "acornweevils", "ivybees", "craneflies", "wintermoths"],
};

/** The family of an item of a wave, or `null`: the dice has none. */
export function familyOf(item: WaveItem): Family | null {
  return (
    FAMILIES.find((family) => FAMILY_CHOICES[family].some((choice) => choice === item)) ?? null
  );
}

/** What a round fights: its waves, or one boss alone (the tabs "Waves" and "Bosses" of the setup). */
export const FIGHTS = ["waves", "boss"] as const;
export type Fight = (typeof FIGHTS)[number];

/**
 * A round: `MAX_WAVES` waves, each a list of up to `MAX_KINDS` items. An empty wave is not played. A round with no
 * enemies at all cannot start (`canFight()`): the player can take out the last enemy before he puts in the next one
 * (the user, 2026-12-21). With the fight "boss", the round fights its boss instead: it keeps its waves for the next
 * fight with waves. The data file keeps the last round (see `schema.ts`): the schema checks it.
 */
export const roundSchema = z.object({
  fight: z.enum(FIGHTS),
  boss: z.enum(BOSS_CHOICES),
  waves: z.array(z.array(waveItemSchema).max(MAX_KINDS)).length(MAX_WAVES),
  settings: roundSettingsSchema,
});
export type Round = z.infer<typeof roundSchema>;

export const DEFAULT_ROUND: Round = {
  fight: "waves",
  boss: "bigcaterpillar",
  waves: [["ants"], [], [], [], []],
  settings: { amount: "normal", toughness: "normal", pollen: "normal" },
};

/** A round with one wave of one choice: for the option `?enemies=` and for the tests. */
export function roundOf(choice: EnemyChoice): Round {
  return { ...DEFAULT_ROUND, waves: [[choice], [], [], [], []] };
}

/** True if a game can start with the round: a boss fight, or a round with enemies in at least one wave. */
export function canFight(round: Round): boolean {
  return round.fight === "boss" || round.waves.some((wave) => wave.length > 0);
}

/**
 * Adds an item to a wave, or takes it out if it is in the wave. A full wave takes no more choices. The dice makes the
 * wave a random wave: it replaces the choices, and a choice replaces the dice.
 */
export function toggleChoice(round: Round, wave: number, item: WaveItem): Round {
  const items = round.waves[wave];
  if (items === undefined) return round;
  // A choice in a random wave replaces the dice.
  const choices = item === RANDOM ? items : items.filter((other) => other !== RANDOM);
  let next: WaveItem[];
  if (items.includes(item)) {
    next = items.filter((other) => other !== item);
  } else if (item === RANDOM) {
    next = [RANDOM];
  } else if (choices.length < MAX_KINDS) {
    next = [...choices, item];
  } else {
    return round;
  }
  return { ...round, waves: round.waves.map((other, index) => (index === wave ? next : other)) };
}

/** True if the item is a choice of the enemies, not the dice. */
const isChoice = (item: WaveItem): item is EnemyChoice => item !== RANDOM;

/**
 * The waves of the round with the dice rolled: a random wave gets 1 to 3 different random choices. `random` gives
 * numbers from 0 to 1: the game gives a generator with its seed, so that the same game rolls the same waves. The
 * waves keep their places: an empty wave stays empty.
 */
export function rollRound(round: Round, random: () => number): EnemyChoice[][] {
  return round.waves.map((items) => {
    if (!items.includes(RANDOM)) return items.filter(isChoice);
    const count = 1 + Math.floor(random() * MAX_KINDS);
    const left = [...WAVE_CHOICES];
    const rolled: EnemyChoice[] = [];
    while (rolled.length < count && left.length > 0) {
      const [choice] = left.splice(Math.floor(random() * left.length), 1);
      if (choice !== undefined) rolled.push(choice);
    }
    return rolled;
  });
}

/** The round with another step of one setting. */
export function withStep(round: Round, setting: Setting, step: Step): Round {
  return { ...round, settings: { ...round.settings, [setting]: step } };
}

/** The waves that the round plays, in their order: the waves with enemies. */
export function playedWaves<Item>(waves: Item[][]): Item[][] {
  return waves.filter((items) => items.length > 0);
}

// The mixed wave.

/** The group keys of a wave. */
type GroupKey = keyof Wave;

/**
 * The groups that a choice brings into a mixed wave. The glowworms need the fireflies that they lure. The webs of the
 * weavers come without the small block of ants behind them: in a mix, the other choices are the enemies behind them.
 */
const GROUPS_OF: Record<EnemyChoice, GroupKey[]> = {
  ants: ["ants"],
  carpenters: ["carpenters"],
  fireants: ["fireants"],
  leafcutters: ["leafcutters"],
  woodants: ["woodants"],
  armyants: ["armyants"],
  kamikazes: ["kamikazes"],
  hoverflies: ["hoverflies"],
  trapjaws: ["trapjaws"],
  mosquitoes: ["mosquitoes"],
  anopheles: ["anopheles"],
  fireflies: ["fireflies"],
  glowworms: ["glowworms", "fireflies"],
  caterpillars: ["caterpillars"],
  peacocks: ["peacocks"],
  processionaries: ["processionaries"],
  earwigs: ["earwigs"],
  beetles: ["beetles"],
  chafers: ["chafers"],
  guards: ["guards"],
  bombardiers: ["bombardiers"],
  mortars: ["mortars"],
  stinkbugs: ["stinkbugs"],
  wasps: ["wasps"],
  hornets: ["hornets"],
  harlequins: ["harlequins"],
  cuckoowasps: ["cuckoowasps"],
  weavers: ["weavers"],
  argiopes: ["argiopes"],
  mothers: ["mothers"],
  houseflies: ["houseflies"],
  fruitflies: ["fruitflies"],
  greenbottles: ["greenbottles"],
  divingbeetles: ["divingbeetles"],
  waterscorpions: ["waterscorpions"],
  whirligigs: ["whirligigs"],
  striders: ["striders"],
  damselflies: ["damselflies"],
  mayflies: ["mayflies"],
  woodlice: ["woodlice"],
  cockroaches: ["cockroaches"],
  cellarspiders: ["cellarSpiders"],
  millipedes: ["millipedes"],
  mealmoths: ["mealmoths"],
  silverfish: ["silverfish"],
  fungusgnats: ["fungusgnats"],
  whiteflies: ["whiteflies"],
  froghoppers: ["froghoppers"],
  mealybugs: ["mealybugs"],
  owlbutterflies: ["owlbutterflies"],
  crabspiders: ["crabspiders"],
  robberflies: ["robberflies"],
  cicadas: ["cicadas"],
  locusts: ["locusts"],
  clickbeetles: ["clickbeetles"],
  springtails: ["springtails"],
  cavecrickets: ["cavecrickets"],
  trapdoors: ["trapdoors"],
  whipspiders: ["whipspiders"],
  spitters: ["spitters"],
  ivybees: ["ivybees"],
  craneflies: ["craneflies"],
  admirals: ["admirals"],
  acornweevils: ["acornweevils"],
  wintermoths: ["wintermoths"],
  all: ["ants", "mosquitoes", "caterpillars", "earwigs", "beetles", "bombardiers"],
};

/**
 * The groups that have a place in a band across the field (a `top`), from the highest band down. In a mixed wave,
 * each of these groups gets its own band. The other groups have their places at the edges (the earwigs), on their
 * threads (the weavers, the mothers), low on blades of grass (the glowworms), or they come one after the other (the
 * caterpillars). The house flies, the damselflies, the mayflies, the cellar spiders, the silverfish (on the floor) and
 * the owl butterflies (on their wide loops) need the whole upper part of the field, and the river of the locusts all of it. The row of the
 * trap-jaw ants is over the blocks: a block can dive or circle down (`BAND_MOTIONS`), and all blocks under it move with it.
 * The wood ants have the highest band of the blocks: their fans aim at Seven, and from high up, the gaps of a fan are wide.
 */
const BANDED: GroupKey[] = [
  "greenbottles",
  "wasps",
  "bombardiers",
  "mortars",
  "beetles",
  "chafers",
  "guards",
  "stinkbugs",
  "hornets",
  "harlequins",
  "cuckoowasps",
  "fruitflies",
  "trapjaws",
  "woodants",
  "ants",
  "carpenters",
  "fireants",
  "leafcutters",
  "kamikazes",
  "hoverflies",
  // The block of mealybugs: each pair needs the room of a bug and its ant.
  "mealybugs",
  "fireflies",
  "mosquitoes",
  "anopheles",
  "mealmoths",
  // A cloud of whiteflies, and the places of the fungus gnats: they dive from there.
  "whiteflies",
  "fungusgnats",
  // They swim on the water, under all that flies.
  "striders",
  "whirligigs",
  // They run over the floor, under all that flies.
  "woodlice",
  // They are a wall on the floor: the others are safe behind it.
  "millipedes",
  // They sit on the leaves, under all that flies.
  "froghoppers",
  "clickbeetles",
];

/** The height of each band, for 2 and for 3 groups in bands. One group keeps its own height. */
const BAND_TOPS: Record<number, number[]> = { 2: [400, 230], 3: [420, 300, 170] };

/** In a band, a block has at most this many rows, and a block is at most this wide. */
const BAND_ROWS = 2;
const BLOCK_WIDTH = 1150;

/** A count times a factor, at least `least`. */
const scaled = (count: number, factor: number, least = 1): number =>
  Math.max(Math.round(count * factor), least);

/** A block with about `factor` times its members. In a band, it has at most `BAND_ROWS` rows. */
function scaleBlock(block: AntGroup, factor: number, inBand: boolean): AntGroup {
  const members = block.columns * block.rows * factor;
  const rows = inBand
    ? Math.min(block.rows, BAND_ROWS)
    : Math.min(Math.max(Math.round(block.rows * Math.sqrt(factor)), 1), 5);
  const columns = Math.min(Math.max(Math.round(members / rows), 2), 12);
  return {
    ...block,
    rows,
    columns,
    spacingX: Math.min(block.spacingX, BLOCK_WIDTH / (columns - 1)),
    flights: Math.min(block.flights, rows),
  };
}

/** The wave with about `factor` times the enemies of each group. Each group keeps at least one. */
function scaleWave(wave: Wave, factor: number, banded: Set<GroupKey>): Wave {
  if (factor === 1 && banded.size < 2) return wave;
  const inBand = banded.size >= 2;
  const block = (group: AntGroup | undefined) =>
    group === undefined ? undefined : scaleBlock(group, factor, inBand);
  const withCount = <Group extends { count: number }>(group: Group | undefined) =>
    group === undefined ? undefined : { ...group, count: scaled(group.count, factor) };
  const scaledWave: LooseWave = {
    lamps: wave.lamps,
    flytraps: wave.flytraps,
    seedheads: wave.seedheads,
    cocoons: wave.cocoons,
    husks: wave.husks,
    ants: block(wave.ants),
    carpenters: block(wave.carpenters),
    fireants: block(wave.fireants),
    leafcutters: block(wave.leafcutters),
    woodants: block(wave.woodants),
    kamikazes: block(wave.kamikazes),
    hoverflies: block(wave.hoverflies),
    mealybugs: block(wave.mealybugs),
    armyants: wave.armyants && {
      ...wave.armyants,
      length: scaled(wave.armyants.length, factor, 4),
    },
    mosquitoes: wave.mosquitoes && {
      ...wave.mosquitoes,
      squads: scaled(wave.mosquitoes.squads, factor),
    },
    anopheles: wave.anopheles && {
      ...wave.anopheles,
      squads: scaled(wave.anopheles.squads, factor),
    },
    fireflies: withCount(wave.fireflies),
    glowworms: withCount(wave.glowworms),
    caterpillars: withCount(wave.caterpillars),
    peacocks: withCount(wave.peacocks),
    processionaries: wave.processionaries && {
      ...wave.processionaries,
      length: scaled(wave.processionaries.length, factor, 3),
    },
    earwigs: withCount(wave.earwigs),
    beetles: withCount(wave.beetles),
    chafers: withCount(wave.chafers),
    guards: withCount(wave.guards),
    trapjaws: withCount(wave.trapjaws),
    bombardiers: withCount(wave.bombardiers),
    // The mortar beetles are always two: with more, there were too many rings on the ground (the user, 2026-12-23).
    mortars: wave.mortars,
    stinkbugs: withCount(wave.stinkbugs),
    wasps: wave.wasps && { ...wave.wasps, wasps: scaled(wave.wasps.wasps, factor) },
    hornets: withCount(wave.hornets),
    harlequins: withCount(wave.harlequins),
    cuckoowasps: withCount(wave.cuckoowasps),
    houseflies: withCount(wave.houseflies),
    fruitflies: withCount(wave.fruitflies),
    greenbottles: withCount(wave.greenbottles),
    divingbeetles: withCount(wave.divingbeetles),
    waterscorpions: withCount(wave.waterscorpions),
    whirligigs: withCount(wave.whirligigs),
    striders: withCount(wave.striders),
    damselflies: withCount(wave.damselflies),
    mayflies: withCount(wave.mayflies),
    woodlice: withCount(wave.woodlice),
    cockroaches: withCount(wave.cockroaches),
    cellarSpiders: withCount(wave.cellarSpiders),
    millipedes: withCount(wave.millipedes),
    mealmoths: withCount(wave.mealmoths),
    silverfish: withCount(wave.silverfish),
    fungusgnats: withCount(wave.fungusgnats),
    whiteflies: withCount(wave.whiteflies),
    froghoppers: withCount(wave.froghoppers),
    owlbutterflies: withCount(wave.owlbutterflies),
    crabspiders: withCount(wave.crabspiders),
    robberflies: withCount(wave.robberflies),
    cicadas: withCount(wave.cicadas),
    locusts: withCount(wave.locusts),
    clickbeetles: withCount(wave.clickbeetles),
    springtails: withCount(wave.springtails),
    cavecrickets: withCount(wave.cavecrickets),
    trapdoors: withCount(wave.trapdoors),
    whipspiders: withCount(wave.whipspiders),
    spitters: withCount(wave.spitters),
    ivybees: withCount(wave.ivybees),
    craneflies: withCount(wave.craneflies),
    admirals: withCount(wave.admirals),
    acornweevils: withCount(wave.acornweevils),
    wintermoths: withCount(wave.wintermoths),
    weavers: withCount(wave.weavers),
    argiopes: withCount(wave.argiopes),
    mothers: withCount(wave.mothers),
    // A boss is one: the amount does not change it. The soldiers and the carriers come only with their queen.
    bigCaterpillar: wave.bigCaterpillar,
    seedCracker: wave.seedCracker,
    bigSeeds: wave.bigSeeds,
    giantCutter: wave.giantCutter,
    leafBlades: wave.leafBlades,
    bulletAnt: wave.bulletAnt,
    antQueen: wave.antQueen,
    soldiers: wave.soldiers,
    bearers: wave.bearers,
    stagBeetle: wave.stagBeetle,
    stagBranches: wave.stagBranches,
    ironWoodlouse: wave.ironWoodlouse,
    ironParts: wave.ironParts,
    mantis: wave.mantis,
    oothecas: wave.oothecas,
    mantisNymphs: wave.mantisNymphs,
    greenKnight: wave.greenKnight,
    knightSquires: wave.knightSquires,
    knightShields: wave.knightShields,
    greatWeaver: wave.greatWeaver,
    weaverNets: wave.weaverNets,
    weaverCocoons: wave.weaverCocoons,
    weaverlings: wave.weaverlings,
    thornKing: wave.thornKing,
    centipede: wave.centipede,
    centipedeSegments: wave.centipedeSegments,
    harvestman: wave.harvestman,
    harvestmanFeet: wave.harvestmanFeet,
    roachKing: wave.roachKing,
    roachKingHead: wave.roachKingHead,
    flylord: wave.flylord,
    courtiers: wave.courtiers,
    pupae: wave.pupae,
    caddis: wave.caddis,
    caddisParts: wave.caddisParts,
    caddisThings: wave.caddisThings,
    caddisNets: wave.caddisNets,
    deathwatch: wave.deathwatch,
    deathwatchParts: wave.deathwatchParts,
    waspQueen: wave.waspQueen,
    paperWalls: wave.paperWalls,
    waspGuards: wave.waspGuards,
    dragonfly: wave.dragonfly,
    giantMosquito: wave.giantMosquito,
    mosquitoDoubles: wave.mosquitoDoubles,
    eggRafts: wave.eggRafts,
    wrigglers: wave.wrigglers,
    hatchlings: wave.hatchlings,
    walkingLeaf: wave.walkingLeaf,
    fallenLeaves: wave.fallenLeaves,
    leafNymphs: wave.leafNymphs,
    atlasMoth: wave.atlasMoth,
    blackBiker: wave.blackBiker,
    bikerPosts: wave.bikerPosts,
    bikerBees: wave.bikerBees,
    watchman: wave.watchman,
    watchCrystals: wave.watchCrystals,
    diva: wave.diva,
    divaChoir: wave.divaChoir,
    theCount: wave.theCount,
    countMoths: wave.countMoths,
    countBats: wave.countBats,
    fogCrow: wave.fogCrow,
    crowThings: wave.crowThings,
    drillmaster: wave.drillmaster,
    drillGrubs: wave.drillGrubs,
    drillLogs: wave.drillLogs,
    // The aphids come only in a lesson: the amount does not change them.
    aphids: wave.aphids,
    // The rain comes only in its level: the amount does not change it.
    rain: wave.rain,
    // The crumbling roof comes only in its level: the amount does not change it.
    cavein: wave.cavein,
    nuptial: wave.nuptial,
    honey: wave.honey,
    flood: wave.flood,
    puffballs: wave.puffballs,
    eggThieves: wave.eggThieves,
    rollers: wave.rollers,
    bottles: wave.bottles,
    swatter: wave.swatter,
    popcorn: wave.popcorn,
    coal: wave.coal,
    pearl: wave.pearl,
    frog: wave.frog,
    storm: wave.storm,
    mousetraps: wave.mousetraps,
    candles: wave.candles,
    feeding: wave.feeding,
    // The guests of the hazards of the greenhouse come in their own small waves: the amount does not change them.
    poison: wave.poison,
    heat: wave.heat,
    pinwheel: wave.pinwheel,
    harvester: wave.harvester,
    bales: wave.bales,
    organ: wave.organ,
    glowCurtain: wave.glowCurtain,
    echoLake: wave.echoLake,
    chestnuts: wave.chestnuts,
    kite: wave.kite,
    frost: wave.frost,
  };
  return withoutEmpty(scaledWave);
}

/** A wave with each key, and `undefined` for a group that it does not have. */
type LooseWave = { [Key in GroupKey]-?: Wave[Key] | undefined };

/** The wave without the keys of the groups that it does not have. */
function withoutEmpty(wave: LooseWave): Wave {
  const clean: Wave = {};
  for (const [key, group] of Object.entries(wave)) {
    if (group !== undefined) Object.assign(clean, { [key]: group });
  }
  return clean;
}

/** The largest radius of the kinds of enemies of a group. */
function radiusOf(key: GroupKey): number {
  return Math.max(
    ...ENEMY_KINDS.filter((kind) => GROUP_OF[kind] === key).map((kind) => bodyOf(kind).radius),
  );
}

/** How far the lowest row of a group is under its top: the rows of a block, with the room of its kind. */
function depthOf(wave: Wave, key: GroupKey): number {
  const kind = BLOCK_KINDS.find((each) => GROUP_OF[each] === key);
  const block = kind === undefined ? undefined : wave[GROUP_OF[kind]];
  if (kind === undefined || block === undefined) return 0;
  return (block.rows - 1) * Math.max(block.spacingY, roomOf(kind));
}

/**
 * Each group of the wave in its band: the first one highest. A band is at its height in `BAND_TOPS`, or lower if the
 * group over it needs the room: the bodies of two bands keep the gap of a formation (`BODY_GAP`; the user, 2026-12-10:
 * the ants were sometimes much too close, and the rows of two blocks touched).
 */
function inBands(wave: Wave, banded: GroupKey[]): Wave {
  const tops = BAND_TOPS[banded.length];
  if (tops === undefined) return wave;
  const placed: Wave = { ...wave };
  let lowest = Infinity;
  let radiusAbove = 0;
  banded.forEach((key, index) => {
    const group = wave[key];
    const wanted = tops[index];
    if (group === undefined || wanted === undefined) return;
    const radius = radiusOf(key);
    const top = Math.min(wanted, lowest - radiusAbove - radius - BODY_GAP);
    Object.assign(placed, { [key]: { ...group, top } });
    lowest = top - depthOf(wave, key);
    radiusAbove = radius;
  });
  return placed;
}

/**
 * The wave of a list of choices, with `amount` times the enemies.
 * - One choice is its wave of `WAVES`.
 * - More choices bring their groups together (`GROUPS_OF`). A group that two choices bring comes one time, with the
 *   counts of both (the fireflies, and the glowworms with their fireflies). Each choice
 *   brings fewer enemies: with 2 choices 0.7 times, with 3 choices 0.6 times. Thus 3 choices are not 3 times the
 *   enemies.
 * - The groups with a band (`BANDED`) get one band each, the first one in `BANDED` highest. A block in a band has at
 *   most 2 rows and comes with no other pattern.
 */
export function waveOfChoices(choices: EnemyChoice[], amount: number): Wave {
  const [only] = choices;
  if (choices.length === 1 && only !== undefined) return scaleWave(WAVES[only], amount, new Set());
  const mixed: Wave = {};
  for (const choice of choices) {
    for (const key of GROUPS_OF[choice]) {
      const before = mixed[key];
      const group = WAVES[choice][key] ?? WAVES.all[key];
      if (group === undefined) continue;
      // Two choices bring the same group (the fireflies, and the glowworms with their fireflies): both counts come.
      const count =
        before !== undefined && "count" in before && "count" in group
          ? { count: before.count + group.count }
          : {};
      if (before === undefined || "count" in count)
        Object.assign(mixed, { [key]: { ...group, ...count } });
    }
  }
  const banded = BANDED.filter((key) => mixed[key] !== undefined);
  const share = choices.length >= 3 ? 0.6 : 0.7;
  return inBands(scaleWave(mixed, amount * share, new Set(banded)), banded);
}

/** The waves of a round with its dice rolled (see `rollRound()`), in their order, with the amount of the round. */
export function wavesOfRound(rolled: EnemyChoice[][], settings: RoundSettings): Wave[] {
  return playedWaves(rolled).map((choices) =>
    waveOfChoices(choices, FACTORS.amount[settings.amount]),
  );
}

/**
 * The waves that a game with the round plays: the waves of the round with its dice rolled, or in a boss fight the
 * wave of the boss alone. The amount of the round does not change a boss: there is one.
 */
export function wavesOfFight(round: Round, rolled: EnemyChoice[][]): Wave[] {
  switch (round.fight) {
    case "waves":
      return wavesOfRound(rolled, round.settings);
    case "boss":
      return [BOSS_WAVES[round.boss]];
  }
}
