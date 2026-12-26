import { DEFAULT_DIFFICULTY, startSpots, type Difficulty } from "./difficulties.ts";
import { withPlaceThings } from "./place-things.ts";
import type { FieldView } from "./field-view.ts";
import { NO_SEEDHEADS } from "./seedheads.ts";
import { PINWHEEL, PINWHEEL_POLLEN } from "./pinwheel.ts";
import type { BossHeart, ChanceDrop } from "./drops.ts";
import type { CampaignProgress } from "../schema.ts";
import { waveOfChoices } from "./rounds.ts";
import { ALL_POLLEN_BONUS, NO_DAMAGE_BONUS, PLAYER } from "./tuning.ts";
import { NO_UPGRADES, POWER_PRICES, UPGRADE_NAMES, type Upgrades } from "./upgrades.ts";
import {
  NO_FORKS,
  BARREL_FORK,
  COATING_FORK,
  TOP_FORK,
  DRUM_FORK,
  TRIGGER_FORK,
  STONE_FORK,
  withWay,
  type Fork,
  type ForkWay,
  FORK_WAYS,
  forkOf,
  wayStepsOf,
  type WaySteps,
  type ForkId,
} from "./forks.ts";
import { START_SPECIALS } from "./gear.ts";
import { COMPANIONS, GIFTS, openGiftsIn, type Gift } from "./gifts.ts";
import { NO_TALISMANS, TALISMAN, TALISMANS } from "./talismans.ts";
import {
  ONLY_SPOTS,
  soldIn,
  soldInAll,
  withGift,
  type PlannedStock,
  type Sold,
} from "./workshop.ts";
import { EGG_THIEVES } from "./egg-thieves.ts";
import { FLOOD } from "./flood.ts";
import { PUFFBALLS } from "./puffballs.ts";
import { ROLLERS } from "./rollers.ts";
import { BOTTLES } from "./bottles.ts";
import { POPCORN, POPCORN_POLLEN } from "./popcorn.ts";
import { COAL, COAL_LAMPS, COAL_POLLEN } from "./coal.ts";
import { PEARL_POLLEN, PEARL } from "./pearl.ts";
import { FROG_POLLEN, FROG } from "./frog.ts";
import { STORM_POLLEN, STORM } from "./storm.ts";
import { CHESTNUTS, CHESTNUTS_POLLEN } from "./chestnuts.ts";
import { KITE, KITE_POLLEN } from "./kite.ts";
import { FROST, FROST_POLLEN } from "./frost.ts";
import { CANDLES, CANDLES_POLLEN } from "./candles.ts";
import { FEEDING, FEEDING_POLLEN } from "./feeding.ts";
import { POISON, POISON_POLLEN } from "./poison.ts";
import { HARVESTER_GUESTS, HARVESTER_POLLEN } from "./harvester.ts";
import { ORGAN, ORGAN_POLLEN } from "./dripstone-organ.ts";
import { CURTAIN_CROWDS, CURTAIN_POLLEN, GLOW_CURTAINS } from "./glow-curtain.ts";
import { ECHO_CROWDS, ECHO_OLMS, ECHO_POLLEN, ECHO_ROWS } from "./echo-lake.ts";
import { HEAT, HEAT_POLLEN } from "./heat.ts";
import { BALES, BALES_POLLEN } from "./bales.ts";
import { MOUSETRAPS, MOUSETRAPS_POLLEN } from "./mousetraps.ts";
import { SWATTER, SWATTER_POLLEN } from "./swatter.ts";
import type { SceneForm, SceneName } from "./scenes.ts";
import type { MusicPiece } from "./music.ts";
import { ANT_QUEEN, HONEY, NUPTIAL, ROOF, type EnemyKindName } from "./enemies.ts";
import {
  BOSS_WAVES,
  withCrawlers,
  withMoves,
  type BossChoice,
  type EnemyChoice,
  type Wave,
  type CrawlerMoves,
  type WaveMoves,
} from "./waves.ts";
import { SPECIAL, type PrimaryWeapon } from "./weapons.ts";

/**
 * The campaign (see CAMPAIGN.md): parts one after the other, each at one location, each with its levels. The player
 * plays the levels in their order. Today the campaign has the tutorial in the garden and chapters 1 to 5 (the ant nest,
 * the forest floor, the picnic, the pond and the vaulted cellar).
 */

/**
 * The flows of the campaign, a setting (the user's wish, 2026-12-08). "levels": the player starts each level on the
 * map. "journey": a part of the campaign is one flight, and its levels are only checkpoints (CAMPAIGN.md "The
 * journey").
 */
export const CAMPAIGN_FLOWS = ["levels", "journey"] as const;

/** The ids of the levels. A new level gets a new id: the data file keeps the ids of the levels that the player won. */
export const LEVEL_IDS = [
  "first-wings",
  "toolbox",
  "rain",
  "workshop",
  "mini-boss",
  "fork-workshop",
  "nest-entrance",
  "tunnels",
  "nuptial-flight",
  "bullet-ant",
  "nest-workshop",
  "storerooms",
  "honey-chamber",
  "fungus-garden",
  "seed-cracker",
  "cracker-workshop",
  "crumbling-roof",
  "flood",
  "brood-chambers",
  "queen-workshop",
  "queen",
  "barrel-workshop",
  "forest-edge",
  "dead-wood",
  "puffballs",
  "leaf-road",
  "giant-leafcutter",
  "leafcutter-workshop",
  "mushroom-glade",
  "egg-thieves",
  "spider-thicket",
  "giant-centipede",
  "centipede-workshop",
  "leaf-litter",
  "ball-rollers",
  "old-oak",
  "beetle-workshop",
  "stag-beetle",
  "drum-workshop",
  "picnic-lawn",
  "picnic-blanket",
  "fly-swatter",
  "cream-cake",
  "fly-lord",
  "fly-workshop",
  "melon",
  "grill",
  "popcorn",
  "harvestman",
  "harvestman-workshop",
  "jam-jars",
  "bottle-run",
  "paper-nest",
  "wasp-workshop",
  "wasp-queen",
  "coating-workshop",
  "misty-shore",
  "reeds",
  "frog",
  "water-lilies",
  "emperor-dragonfly",
  "dragonfly-workshop",
  "before-storm",
  "thunderstorm",
  "wild-brook",
  "master-builder",
  "builder-workshop",
  "day-dance",
  "water-pearl",
  "black-water",
  "mosquito-workshop",
  "giant-mosquito",
  "attachment-workshop",
  "cellar-stairs",
  "pantry",
  "mousetraps",
  "wine-cellar",
  "deathwatch",
  "deathwatch-workshop",
  "coal-cellar",
  "coal-chute",
  "boiler-room",
  "roach-king",
  "roach-workshop",
  "old-drain",
  "candlelight",
  "old-vault",
  "woodlouse-workshop",
  "iron-woodlouse",
  "potting-workshop",
  "seed-trays",
  "tomato-house",
  "pest-control",
  "orchid-house",
  "walking-leaf",
  "leaf-workshop",
  "cactus-house",
  "midday-heat",
  "palm-house",
  "atlas-moth",
  "moth-workshop",
  "bog-bench",
  "feeding-time",
  "jungle",
  "mantis-workshop",
  "praying-mantis",
  "field-workshop",
  "morning-dew",
  "long-rows",
  "the-harvester",
  "big-blossoms",
  "diva",
  "diva-workshop",
  "crosswind",
  "the-pinwheel",
  "poppy-strip",
  "black-biker",
  "biker-workshop",
  "stubble-field",
  "rolling-bales",
  "scarecrow",
  "knight-workshop",
  "green-knight",
  "cave-workshop",
  "cave-mouth",
  "dripstones",
  "dripstone-organ",
  "crystal-hall",
  "blind-watchman",
  "watchman-workshop",
  "silk-gallery",
  "glowing-curtain",
  "trapdoors",
  "the-count",
  "count-workshop",
  "black-lake",
  "the-echo",
  "the-larder",
  "weaver-workshop",
  "great-weaver",
  "autumn-workshop",
  "windfall",
  "under-the-oak",
  "chestnut-rain",
  "ivy-wall",
  "drillmaster",
  "drill-workshop",
  "pumpkin-patch",
  "the-kite",
  "morning-fog",
  "fog-crow",
  "crow-workshop",
  "cold-night",
  "first-frost",
  "last-feast",
  "thorn-workshop",
  "thorn-king",
] as const;
export type LevelId = (typeof LEVEL_IDS)[number];

/**
 * The hazards of the hazard levels: the shower of rain, which lasts `seconds`, the nuptial flight, which lasts until
 * its last swarm is gone (`NUPTIAL` in `content/enemies.ts`), the honey chamber, which lasts until its last pass of
 * honeypot ants is gone (`HONEY`), the flood, which lasts until its last raft is gone (`FLOOD` in `content/flood.ts`),
 * the puffballs, which last until none is left (`PUFFBALLS` in `content/puffballs.ts`), the egg thieves, which last
 * until the saved eggs are open (`EGG_THIEVES` in `content/egg-thieves.ts`), the ball rollers, which last until the
 * last beetle is gone (`ROLLERS` in `content/rollers.ts`), the bottle run, which lasts until its finish (`BOTTLES` in
 * `content/bottles.ts`), the fly swatter, which lasts until its last stroke breaks it (`SWATTER` in
 * `content/swatter.ts`), the popcorn, which lasts until the last kernel is gone and the fresh muffins gave their
 * pollen (`POPCORN` in `content/popcorn.ts`), the pond frog that sees only what moves (`FROG` in `content/frog.ts`),
 * the thunderstorm, which lasts until its last lightning burned the cattails (`STORM` in `content/storm.ts`), the
 * water pearl, which lasts until its last picture is gone (`PEARL` in `content/pearl.ts`), the mousetraps, which last
 * until the giant trap has the paw of the mouse (`MOUSETRAPS` in `content/mousetraps.ts`), the candles, which last until all
 * flames stand high after the great gust (`CANDLES` in `content/candles.ts`), the coal chute, which lasts until the
 * last lump of its last load is gone (`COAL` in `content/coal.ts`), the pest control, which lasts until the last
 * pest is gone (`POISON` in `content/poison.ts`), the midday heat, which lasts until the
 * last drop on the roof and the last guest are gone (`HEAT` in `content/heat.ts`), "Feeding Time", which lasts until
 * the flytraps are fed or its last swarm is gone (`FEEDING` in `content/feeding.ts`), the pinwheel, which lasts until its
 * last crowd is gone and the wheel took off (`PINWHEEL` in `content/pinwheel.ts`), the harvester, which lasts until its
 * last fuse blew and its tank gave its seeds (`HARVESTER` in `content/harvester.ts`), the rolling bales of straw,
 * which play from the side and last until the last bale and the last guest are gone (`BALES` in `content/bales.ts`), the dripstone organ, which
 * lasts until its last crowd is gone and it played its last piece (`ORGAN` in `content/dripstone-organ.ts`), the glowing
 * curtain, which lasts until the last curtain of glue and the last guest are gone (`GLOW_CURTAIN` in
 * `content/glow-curtain.ts`), the echo, which lasts until the way over the dark lake is over (`ECHO_LAKE` in
 * `content/echo-lake.ts`), the chestnut rain, which lasts until the giant husk is cracked (`CHESTNUTS` in
 * `content/chestnuts.ts`), the kite, which lasts until its last crowd is gone and its string breaks (`KITE` in
 * `content/kite.ts`), and the first frost, which lasts until the sun comes up and breaks all ice (`FROST` in
 * `content/frost.ts`).
 */
export const HAZARDS = [
  "rain",
  "nuptial",
  "honey",
  "flood",
  "puffballs",
  "eggs",
  "rollers",
  "bottles",
  "swatter",
  "popcorn",
  "pearl",
  "frog",
  "storm",
  "mousetraps",
  "candles",
  "coal",
  "feeding",
  "poison",
  "heat",
  "pinwheel",
  "harvester",
  "bales",
  "organ",
  "curtain",
  "echo",
  "chestnuts",
  "kite",
  "frost",
] as const;
export type Hazard = (typeof HAZARDS)[number];

/** The hazards that play from the side: Seven flies to the right (`FieldView`). */
const SIDE_HAZARDS: readonly Hazard[] = ["bales"];

/**
 * What stands at the place of a workshop (`ShopPlace`):
 * - "tree": the tree with the shop of the mechanic on its deck, and the mechanic (the first workshop, in the garden).
 * - "mark": only the round mark where Seven lands, with no mechanic: for a workshop before its model is made (so the
 *   workshops of the ant nest started, 2026-12-09).
 * - "mound": a high mound of earth at the ant nest, with the workshop on its flat top, a bottle cap where
 *   Seven lands, and a sister of the mechanic: an ant-mimic jumping spider (`models/antspider.ts`, the user agreed on
 *   2026-12-09). It is high, as the deck of the tree: the workshop is larger than the small ants on the floor.
 * - "brood": the same mound at the brood, just before the queen: redder earth, and the workshop is an empty
 *   pupa case with a curtain of silk.
 * - "stump": the stump of a tree in the forest, with the workshop on its cut top.
 * - "basket": a closed picnic basket of wicker at the picnic, with the workshop on its lid.
 * - "raft": a raft of sticks and bark on the pond, tied with grass. It lies on lily pads and rocks a little on the water.
 * - "barrel": the head of a large wine barrel in the vaulted cellar, with the bench of the mechanic under a hanging lamp.
 * - "pot": a large clay pot full of potting soil in the greenhouse, with the bench of the mechanic on the soil in the sun.
 * - "flower": the disc of a giant sunflower in the sunflower field, with its petals around the bench of the mechanic.
 * - "geode": a round stone in the cave, broken open, with crystals around a floor of agate, in the light of glowing fungi.
 * - "pumpkin": a giant pumpkin in the autumn garden, open at its top, with a warm light under its floor of boards.
 */
export const SHOP_STANDS = [
  "tree",
  "mark",
  "mound",
  "brood",
  "stump",
  "basket",
  "raft",
  "barrel",
  "pot",
  "flower",
  "geode",
  "pumpkin",
] as const;
export type ShopStand = (typeof SHOP_STANDS)[number];

/**
 * The tricks that Seven flies just before he lands at a workshop (the user's wish, 2026-12-09: a variation at each
 * workshop): "flip" is a somersault forward, "twist" a somersault with a full twist.
 */
export const TRICKS = ["flip", "twist"] as const;
export type Trick = (typeof TRICKS)[number];

/** The length of each trick in seconds: the motion of Seven, and the time that the scene gives it before he lands. */
export const TRICK_SECONDS: Record<Trick, number> = { flip: 0.85, twist: 1 };

/**
 * What Seven shows on his flight to a workshop: a trick just before he lands (`TRICKS`), or "loops": two loops on the
 * first part of a long flight (`LOOPS` in `sim/lesson.ts`). Never both (the user, 2026-12-09).
 */
export const STUNTS = [...TRICKS, "loops"] as const;
export type Stunt = (typeof STUNTS)[number];

/**
 * The place of a workshop in the field: the shop of the mechanic (`stand` "tree") or the mark where Seven lands
 * ("mark"). Optional: `stand` (default "tree") and the `trick` of Seven on his flight (default none).
 */
export type ShopPlace = {
  x: number;
  y: number;
  stand?: ShopStand;
  trick?: Stunt;
  /** Optional. True: the old scarab waits there with a gift, not the mechanic (`gifts` of the level). */
  mentor?: boolean;
};

/**
 * What the mechanic says in a workshop (the user's wish, 2026-12-09: the sister in the nest has her own words):
 * "promise" (the mechanic in the garden, in the tutorial), "fork" (her sister at the fork of the stones), "disguise" (her sister in the
 * tunnels, about her false antennas), "grains" (her sister after the seed cracker), "ahead" (her sister just before the
 * queen: she ran ahead). In the forest, the mechanic herself: "barrel" (the fork of the barrel), "leaves" (after the giant
 * leafcutter), "legs" (after the giant centipede) and "pincers" (just before the stag beetle). At the picnic: "cake" (the
 * first workshop, on the lawn), "flies" (after the Lord of the Flies), "stilts" (after the harvestman) and "sting" (just
 * before the queen of the wasps). At the pond: "top" (the fork of the attachment, on a raft of bark), "wings" (after
 * the Emperor Dragonfly), "pebbles" (after the Master Builder) and "whine" (just before the giant mosquito). In the cellar:
 * "coating" (the fork of the coating, on the stairs), "clock" (after the Deathwatch), "head" (after the Cockroach King) and
 * "iron" (just before the Iron Woodlouse). In the greenhouse: "sun" (the first workshop, on the potting bench), "veins" (after
 * the Walking Leaf), "dust" (after the Atlas Moth) and "prayer" (just before the praying mantis). In the sunflower field:
 * "harvest" (the fork of the drum, at the edge of the field), "encore" (after the Diva), "road" (after the Black Biker) and
 * "lances" (just before the Green Knight). In the cave: "dark" (the fork of the trigger, at the mouth), "watch" (after the Blind
 * Watchman), "cape" (after the Count) and "thread" (just before the Great Weaver). In the autumn garden: "cider" (the first
 * workshop, under the apple trees), "sawdust" (after the Drillmaster), "feathers" (after the Fog Crow) and "thorns" (just
 * before the Thorn King).
 */
export const WORKSHOP_GREETINGS = [
  "promise",
  "fork",
  "disguise",
  "grains",
  "ahead",
  "barrel",
  "leaves",
  "legs",
  "pincers",
  "cake",
  "flies",
  "stilts",
  "sting",
  "coating",
  "wings",
  "pebbles",
  "whine",
  "top",
  "clock",
  "head",
  "iron",
  "sun",
  "veins",
  "dust",
  "prayer",
  "harvest",
  "encore",
  "road",
  "lances",
  "dark",
  "watch",
  "cape",
  "thread",
  "cider",
  "sawdust",
  "feathers",
  "thorns",
] as const;
export type WorkshopGreeting = (typeof WORKSHOP_GREETINGS)[number];

/** The ids of the parts of the campaign. */
export const PART_IDS = [
  "tutorial",
  "chapter1",
  "chapter2",
  "chapter3",
  "chapter4",
  "chapter5",
  "chapter6",
  "chapter7",
  "chapter8",
  "chapter9",
] as const;
export type PartId = (typeof PART_IDS)[number];

/**
 * The parts whose map has no painted picture yet (`MAP_PICTURES`; a test checks that both agree). Their map shows the scene of the
 * game behind a dark veil, thus the game draws it.
 */
export const PARTS_WITHOUT_PICTURE: readonly PartId[] = [
  "chapter6",
  "chapter7",
  "chapter8",
  "chapter9",
];

/**
 * One step of a lesson (`sim/lesson.ts`). It shows a hint and waits until Seven does what it asks:
 * - "fly": Seven flies to each of its flowers (places in the field).
 * - "shoot": its enemies come (for example aphids), and Seven shoots them all.
 * - "collect": Seven collects all pollen in the field.
 * - "empty": Seven fires until the magazine of his primary weapon is empty, and waits until it is full again.
 * - "spray": its enemies come (a swarm), and Seven takes the gas and sprays them all. Only the gas hurts them
 *   (`gasOnly` of the aphids). No lesson has this step now: the campaign has no gas (`CAMPAIGN_WEAPONS`).
 * - "rocket": its enemies come (a group), and Seven fires a special shot at them. The step fills his charges first. If
 *   the group is dead and he fired no special shot, the group comes again.
 * - "silk": the same with the silk bomb: it must wrap one of the enemies, and then Seven shoots them all. Optional:
 *   `chargeBubble`: Seven has no charge at the start. A bubble with a charge comes, and a new one after each miss.
 * - "catch": a bubble with its drop floats down, and Seven catches it. A bubble that he missed comes again. Optional:
 *   its enemies (`wave`), which he then shoots too.
 * - "visit": a short scene with no control of the player: the shop of the mechanic (a hollow in a tree at this
 *   place) or a mark comes, and Seven flies to it by himself (the workshop).
 */
export type LessonStep =
  | { kind: "fly"; flowers: { x: number; y: number }[] }
  | { kind: "shoot"; wave: Wave }
  | { kind: "collect" }
  | { kind: "empty" }
  | { kind: "spray"; wave: Wave }
  | { kind: "rocket"; wave: Wave }
  | { kind: "silk"; wave: Wave; chargeBubble?: boolean }
  | { kind: "catch"; drop: ChanceDrop; wave?: Wave }
  | ({ kind: "visit" } & ShopPlace);

/**
 * One level of the campaign. Each kind of level has its fields:
 * - "waves": waves of enemies, one after the other. Each wave is a list of choices of the enemies, as on the setup
 *   screen. `amount` makes the waves smaller or larger (1 is the normal number of enemies). With `onlyPrimary`, Seven
 *   has only his primary weapon: no gas and no special weapon (the first level of the tutorial).
 * - "lesson": a level with waves that teaches the controls: first its `steps`, then its waves. With `calm`, its ants
 *   do not spit.
 * - "hazard": no waves of enemies: one hazard for the whole level. Each hazard level can name a form of the scene of its part (`form`). The hazard
 *   is the shower of rain of the garden (`sim/rain.ts`): for `seconds`, raindrops fall, Seven dodges them, and he
 *   shoots the big ones for pollen. Or it is the nuptial flight of the ant nest (`sim/nuptial.ts`): swarms of winged
 *   ants fly through the field, and Seven shoots them; it has no `seconds`, it ends after its last swarm. Or it is the
 *   honey chamber (`sim/honey.ts`): honeypot ants fly slowly through the field and lay drops of honey; Seven dodges
 *   the drops and shoots the ants. It ends after its last pass. Or it is the flood (`sim/flood.ts`): rafts of fire ants
 *   drift down, and jets of water shoot out of the walls. It ends after its last raft. Or it is the puffballs
 *   (`sim/puffballs.ts`): the wind blows them through the field, and a shot one bursts into smaller ones. It ends when
 *   none is left. Or it is the egg thieves (`sim/egg-thieves.ts`): ground beetles steal the eggs of the ladybugs, and
 *   Seven brings them back. Each saved egg gives pollen at the end. Or it is the ball rollers (`sim/rollers.ts`):
 *   beetles roll balls of earth down, and Seven pushes the balls back over them. It ends when the last beetle is gone.
 *   Or it is the bottle run (`sim/bottles.ts`): Seven races over the set table, between bottles and glasses. It ends at
 *   its finish.
 *   Or it is the fly swatter (`sim/swatter.ts`): its shadow follows Seven, and it squashes the flies under it. Or it is
 *   the popcorn (`sim/popcorn.ts`): hot kernels fall to the muffins that Seven guards, and a shot one pops those near it.
 *   Or it is the water pearl (`sim/pearl.ts`): a drop of water bounces off the back of Seven and breaks water plants.
 * - "boss": a boss fight. Only the boss has pollen: all of it falls when it bursts (`sim/pollen-budget.ts`).
 *   The player beats each boss only one time (`isClosed()`). Each boss drops a heart (`heartOf()`).
 * - "workshop": no enemies, and the player controls nothing: a tree comes in at the right, the mechanic waves out of
 *   her shop, a hollow in it (`shop`, a place in the field), and Seven flies to her by himself. Or only a mark comes
 *   (`shop.stand`). Then the workshop opens: the player buys things of its `stock` with
 *   pollen (`content/workshop.ts`). It can name a form of the scene of its part (`form`). A workshop with a `fork` is
 *   the first level of a chapter: it sells as the others, and the player also takes one of the two ways of the fork,
 *   for free (the user, 2026-12-13). He goes on only with a way. Each later workshop sells the other way of the fork
 *   too. The player visits each workshop only one time (`isClosed()`).
 * The encounter comes later (see CAMPAIGN.md).
 */
export type CampaignLevel = {
  /**
   * The grains of pollen that the level has in all, when nothing hurts Seven and he gets each one (the user's wish,
   * 2026-12-12: fixed sums, so that the prices of the workshops can fit them). 0 in a workshop. The enemies share them
   * (`sim/pollen-budget.ts`); the bonuses (`bonusesOf()`) come on top.
   */
  pollen: number;
} & (
  | {
      id: LevelId;
      kind: "waves";
      waves: EnemyChoice[][];
      amount: number;
      onlyPrimary: boolean;
      /** Optional. The form of the scene of its part: the place changes a little with each level (`SCENE_FORMS`). */
      form?: SceneForm;
      /**
       * Optional. The moves of the blocks of each wave, in the order of the waves: the way in, the motion at the places
       * and, for a block alone, the formation (null: the classic block from the corners that sways). The user's wishes:
       * long, complex paths first (2026-12-07), and much more variety (2026-12-10): no two waves of a level have the
       * same motion or the same way in. In a mixed wave, a kind can have its own way in (`own`, 2026-12-12).
       */
      moves?: (WaveMoves | null)[];
      /** Optional. The way in of the runners on the floor of each wave (null: "mixed"): `content/crawlers.ts`. */
      crawlers?: (CrawlerMoves | null)[];
      /** Optional. Its own music, in place of the music of its part. */
      music?: MusicPiece;
      /** Optional. True if the roof crumbles in each wave: rocks fall through the field (`ROOF.waves`). */
      roof?: boolean;
      /**
       * Optional. "side": Seven flies to the right, and the enemies come from the right ("The level from the side" in
       * `DESIGN.md`). Its waves can have only the kinds of `SIDE_KINDS` (`sim/side-view.ts`).
       */
      view?: FieldView;
    }
  | {
      id: LevelId;
      kind: "lesson";
      steps: LessonStep[];
      waves: EnemyChoice[][];
      amount: number;
      onlyPrimary: boolean;
      calm: boolean;
      /** Optional. Enemies of these kinds do not hold the next wave: they stay and fight on with it. */
      staying?: EnemyKindName[];
      /**
       * Optional. A bubble with a drop for each wave after the lesson, in the order of the waves: it comes with the
       * enemies of its wave, with its hint, and again when Seven missed it (`sim/lesson.ts`). Without it, none.
       */
      bubbles?: ChanceDrop[];
    }
  | { id: LevelId; kind: "hazard"; hazard: "rain"; seconds: number; form?: SceneForm }
  | {
      id: LevelId;
      kind: "hazard";
      hazard: Exclude<Hazard, "rain">;
      form?: SceneForm;
    }
  | {
      id: LevelId;
      kind: "boss";
      boss: BossChoice;
      /** Optional. The form of the scene of its part: the hall of the boss. */
      form?: SceneForm;
      /** Optional. The drops come this many times as often in this fight. Without it, 1. */
      drops?: number;
    }
  | {
      id: LevelId;
      kind: "workshop";
      shop: ShopPlace;
      /** What the workshop sells. */
      stock: PlannedStock;
      form?: SceneForm;
      /** Optional. What the mechanic says (`WORKSHOP_GREETINGS`); "promise" without it. */
      greeting?: WorkshopGreeting;
      /** Optional. The fork of the workshop: the player takes one of its ways (`content/forks.ts`). */
      fork?: Fork;
      /** Optional. The gift of the mentor (`content/gifts.ts`): Seven gets it before the workshop sells anything. */
      gifts?: readonly Gift[];
      /**
       * Optional. True for the first workshop (in the tutorial): the bench shows the drawings of the things that come
       * later.
       */
      drawings?: boolean;
    }
);

/** A part of the campaign: its location and its levels. */
export type CampaignPart = {
  id: PartId;
  scene: SceneName;
  /** These kinds of enemies have this many times their hit points in the part: Seven comes with a stronger weapon. */
  tougher?: Partial<Record<EnemyKindName, number>>;
  /**
   * Optional. All enemies of the part have this many times their hit points, on top of `tougher`: also the new kinds and
   * the bosses. Below 1, it makes a chapter weaker as a whole. The numbers of chapters 4 to 7 are from before 100.2, when the fire power grew
   * much faster (3.8 times at the level 7, now 2.2 times).
   */
  toughness?: number;
  levels: CampaignLevel[];
};

/** The most steps of each upgrade that the workshops of a chapter sell. */
/**
 * The ways of these forks, with all their steps: a way that Seven has can always get better, in each workshop (the user,
 * 2026-12-23). So can the special weapons (`ALL_POWERS`). The strength and the magazine keep a limit for each chapter.
 */
function allSteps(...forks: ForkId[]): WaySteps {
  const steps = (id: ForkId) => (forks.includes(id) ? wayStepsOf(id) : 0);
  return {
    stones: steps("stones"),
    barrel: steps("barrel"),
    drum: steps("drum"),
    coating: steps("coating"),
    top: steps("top"),
    trigger: steps("trigger"),
  };
}
const ALL_POWERS = POWER_PRICES.length;

const CHAPTER_1_UPGRADES: Upgrades = { strength: 2, magazine: 1, charges: 0 };
const CHAPTER_2_UPGRADES: Upgrades = { strength: 3, magazine: 2, charges: 1 };
const CHAPTER_3_UPGRADES: Upgrades = { strength: 4, magazine: 3, charges: 2 };
const CHAPTER_4_UPGRADES: Upgrades = { strength: 5, magazine: 4, charges: 2 };

/**
 * The stock of a workshop of chapter 1. The rocket is for sale from its first workshop on, and the power of the silk
 * bomb: Seven has the silk bomb from the start. (An old save can have the rocket from the tutorial: then the silk bomb is
 * for sale.)
 */
const STOCK_OF_CHAPTER_1: PlannedStock = {
  upgrades: CHAPTER_1_UPGRADES,
  waySteps: allSteps("stones"),
  specials: ["rocket", "silk"],
  powerSteps: ALL_POWERS,
  talismans: 2,
  talismanPlaces: 1,
};

/** The stock of a workshop of chapter 2: one more step of each thing. */
const STOCK_OF_CHAPTER_2: PlannedStock = {
  upgrades: CHAPTER_2_UPGRADES,
  waySteps: allSteps("stones", "barrel"),
  specials: ["rocket", "silk"],
  powerSteps: ALL_POWERS,
  talismans: 2,
  talismanPlaces: 1,
};

/**
 * The stock of a workshop of chapter 3: one more step of each thing, the snowberries, and the second
 * place for a talisman (the third place comes in chapter 6, the user, 2026-12-17).
 */
export const STOCK_OF_CHAPTER_3: PlannedStock = {
  upgrades: CHAPTER_3_UPGRADES,
  waySteps: allSteps("stones", "barrel"),
  specials: ["rocket", "silk", "berries"],
  powerSteps: ALL_POWERS,
  talismans: 2,
  talismanPlaces: 2,
};

/**
 * The stock of a workshop of chapter 4: one more step of the strength, the magazine and the barrel, the attachment
 * on the barrel, and the touch-me-not. The kinds of stones stay on the bench: a player with only one
 * step of them can still buy the others.
 */
export const STOCK_OF_CHAPTER_4: PlannedStock = {
  upgrades: CHAPTER_4_UPGRADES,
  waySteps: allSteps("stones", "barrel", "top"),
  specials: ["rocket", "silk", "berries", "balsam"],
  powerSteps: ALL_POWERS,
  talismans: 2,
  talismanPlaces: 2,
};

/**
 * The stocks of the four workshops of chapter 5 (2026-12-14). New: the coating of the stones (their second layer; until 102.0
 * in chapter 4) and the champagne cork.
 * The strength and the magazine have no new step: the fire power 6 is the one of the whole chapter.
 * - `fork`: the first level of the chapter, with the fork of the coating (`COATING_FORK`).
 * - `first`: after the first mini boss. The cork is new.
 * - `second`: after the second mini boss.
 * - `third`: before the end boss.
 */
const CHAPTER_5_FORK: PlannedStock = {
  upgrades: CHAPTER_4_UPGRADES,
  waySteps: allSteps("stones", "barrel", "coating", "top"),
  specials: ["rocket", "silk", "berries", "balsam"],
  powerSteps: ALL_POWERS,
  talismans: 2,
  talismanPlaces: 2,
};
const CHAPTER_5_FIRST: PlannedStock = {
  ...CHAPTER_5_FORK,
  specials: ["rocket", "silk", "berries", "balsam", "cork"],
};
export const STOCKS_OF_CHAPTER_5 = {
  fork: CHAPTER_5_FORK,
  first: CHAPTER_5_FIRST,
  second: CHAPTER_5_FIRST,
  third: CHAPTER_5_FIRST,
} satisfies Record<string, PlannedStock>;

/**
 * The stocks of the four workshops of chapter 6 (Claude's plan, 2026-12-21). All ways up to here have their last steps. The chapter
 * sells its new things one workshop after the other:
 * - `first`: the first level of the chapter, on the potting bench. The bark doll and the third place for a talisman are
 *   new. It has no fork and no gift: the user tests without one first (2026-12-26).
 * - `second`: after the Walking Leaf. The fifth step of the magazine is new.
 * - `third`: after the Atlas Moth. The fire power 7 is new.
 * - `fourth`: before the praying mantis.
 */
const CHAPTER_6_FIRST: PlannedStock = {
  ...CHAPTER_5_FIRST,
  specials: ["rocket", "silk", "berries", "balsam", "cork", "doll"],
  talismanPlaces: 3,
};
const CHAPTER_6_SECOND: PlannedStock = {
  ...CHAPTER_6_FIRST,
  upgrades: { ...CHAPTER_4_UPGRADES, magazine: 5 },
};
const CHAPTER_6_THIRD: PlannedStock = {
  ...CHAPTER_6_SECOND,
  upgrades: { ...CHAPTER_6_SECOND.upgrades, strength: 6 },
};
export const STOCKS_OF_CHAPTER_6 = {
  first: CHAPTER_6_FIRST,
  second: CHAPTER_6_SECOND,
  third: CHAPTER_6_THIRD,
  fourth: CHAPTER_6_THIRD,
} satisfies Record<string, PlannedStock>;

/**
 * The stocks of the four workshops of chapter 7 (Claude's plan, 2026-12-22). The magazine and the ways of the earlier forks
 * have no new step. The strength has its two last ones (the user, 2026-12-23): one in `first`, one in `third`. New are the
 * two last special weapons and the fork of the drum (the user, 2026-12-23: it was in chapter 3 before), with all its steps.
 * - `first`: the first level of the chapter, at the edge of the field, with the fork. The whirl spring is new.
 * - `second`: after the Diva. The air vortex is new, the strongest special weapon of the game.
 * - `third`: after the Black Biker. The last step of the strength is new.
 */
const CHAPTER_7_FIRST: PlannedStock = {
  ...CHAPTER_6_THIRD,
  upgrades: { ...CHAPTER_6_THIRD.upgrades, strength: 7 },
  waySteps: allSteps("stones", "barrel", "coating", "top", "drum"),
  specials: [...CHAPTER_6_FIRST.specials, "spring"],
};
const CHAPTER_7_SECOND: PlannedStock = {
  ...CHAPTER_7_FIRST,
  specials: [...CHAPTER_7_FIRST.specials, "vortex"],
};
const CHAPTER_7_THIRD: PlannedStock = {
  ...CHAPTER_7_SECOND,
  upgrades: { ...CHAPTER_7_SECOND.upgrades, strength: 8 },
};
export const STOCKS_OF_CHAPTER_7 = {
  first: CHAPTER_7_FIRST,
  second: CHAPTER_7_SECOND,
  third: CHAPTER_7_THIRD,
  fourth: CHAPTER_7_THIRD,
} satisfies Record<string, PlannedStock>;

/**
 * The stock of all workshops of chapter 8 (Claude's plan, 2026-12-23). New is the fork of the trigger, with all its steps. All
 * other upgrades have their last steps in chapter 7: the player who has them saves his pollen for the trigger.
 */
export const STOCK_OF_CHAPTER_8: PlannedStock = {
  ...CHAPTER_7_THIRD,
  waySteps: allSteps("stones", "barrel", "coating", "top", "drum", "trigger"),
};

/**
 * The stock of all workshops of chapter 9 (Claude's plan, 2026-12-23): the same as in chapter 8. The gift of this chapter is
 * open (the user decides): until then, its first level is a plain workshop.
 */
export const STOCK_OF_CHAPTER_9: PlannedStock = STOCK_OF_CHAPTER_8;

/**
 * The tougher enemies of chapter 2 (the user, 2026-12-13: the ants, the rhinoceros beetles and the spiders died too fast
 * with the fire power and the barrel that he had there). All ants, the rhinoceros beetles and the rose chafers
 * have 1.5 times their life (before 2026-12-23, up to 2 times: too much for the weaker strength of 100.2).
 */
const CHAPTER_2_TOUGHER: Partial<Record<EnemyKindName, number>> = {
  ant: 1.5,
  fireant: 1.5,
  leafcutter: 1.5,
  armyant: 1.5,
  kamikaze: 1.5,
  woodant: 1.5,
  carpenter: 1.5,
  trapjaw: 1.5,
  beetle: 1.5,
  chafer: 1.47,
  weaver: 1.5,
  argiope: 1.5,
  mother: 1.5,
  processionary: 1.5,
  firefly: 1,
  glowworm: 1.5,
};

/**
 * The tougher enemies of chapter 3, as in chapter 2: Seven brings the fire power 4, two forks and the special weapons. The
 * new guests of the picnic (hover flies, flies, harlequins, cuckoo wasps) are not in the list: their own life is for this
 * chapter. All have 1.8 times their life (1.6 was too weak), the fireflies 1.2 times
 * (the user, 2026-12-24; before, 1.3 times).
 * The hornets have 1.5 times their life (120), the bombardier beetles and the stink bugs 1.2 times, the caterpillars 2 times, and 4 times in chapter 4 (the user, 2026-12-24).
 */
const CHAPTER_3_TOUGHER: Partial<Record<EnemyKindName, number>> = {
  ant: 1.8,
  fireant: 1.8,
  leafcutter: 1.8,
  armyant: 1.8,
  kamikaze: 1.8,
  woodant: 1.8,
  carpenter: 1.8,
  trapjaw: 1.8,
  beetle: 1.8,
  bombardier: 1.2,
  stinkbug: 1.2,
  chafer: 1.765,
  caterpillar: 2,
  peacock: 1.8,
  firefly: 1.2,
  hornet: 1.5,
  wasp: 1.8,
};

/**
 * The tougher enemies of chapter 4: Seven brings the fire power 5, the third step of his stones and an attachment. In
 * 102.0, the coating moved to chapter 5. The chili and the resin helped most against the tough guests of the pond (from the
 * whirligig beetles to the mayflies): they have 0.7 times their life now. The bosses stay as they are: they never burned.
 * The known kinds have 1.1 times their life of the chapter before where they came (the user, 2026-12-24: no enemy may have less life than in an
 * earlier chapter; the test is `sim/enemy-growth.test.ts`).
 */
const CHAPTER_4_TOUGHER: Partial<Record<EnemyKindName, number>> = {
  ant: 2.357,
  fireant: 2.83,
  leafcutter: 2.83,
  kamikaze: 2.83,
  woodant: 2.83,
  carpenter: 2.83,
  bombardier: 1.89,
  peacock: 2.83,
  firefly: 1.886,
  hornet: 2.36,
  mosquito: 2.2,
  anopheles: 1.8,
  hoverfly: 1.571,
  fruitfly: 1.571,
  harlequin: 1.571,
  cuckoowasp: 1.571,
  whirligig: 0.7,
  strider: 0.7,
  damselfly: 0.7,
  divingbeetle: 0.7,
  waterscorpion: 0.7,
  mayfly: 0.7,
  caterpillar: 5.72,
  harlequinlead: 1.571,
};

/**
 * The life of the known kinds from chapter 5 on, as a part of their plain life. The user, 2026-12-24: no growth from chapter 5
 * on for now, because the user did not play these chapters yet. Thus each kind keeps the life of the last chapter up to
 * chapter 4 where it came (`toughness * tougher`), and a kind that comes later the life of its first chapter. A kind that is not in the
 * list has the `toughness` of its chapter. Since 103.0, the eleven known kinds that come in chapter 5 have 10 % more there (the user,
 * 2026-12-24), and keep that life in the later chapters. (Until 101.1, each chapter had its own list, and an ant had 2.8 times its life in
 * chapter 5 and 3.2 times in chapter 9.)
 */
const KNOWN_LIFE: Partial<Record<EnemyKindName, number>> = {
  ant: 1.815,
  fireant: 2.178,
  leafcutter: 2.178,
  kamikaze: 1.98,
  woodant: 1.98,
  carpenter: 2.178,
  beetle: 1.5,
  stinkbug: 1.2,
  caterpillar: 4,
  firefly: 1.452,
  hornet: 1.65,
  wasp: 1.8,
  mother: 1.5,
  eggcluster: 1,
  housefly: 1.1,
  greenbottle: 1.1,
  hoverfly: 1.21,
  fruitfly: 1.21,
  harlequin: 1.1,
  harlequinlead: 1.1,
  mosquito: 1.694,
  anopheles: 1.386,
  whirligig: 0.49,
  damselfly: 0.49,
  divingbeetle: 0.49,
  // The guests of the cellar and of the greenhouse that come again in the cave.
  mealmoth: 0.77,
  silverfish: 0.77,
  cellarspider: 0.77,
  fungusgnat: 0.5,
};

/** The nine known kinds in the waves of chapter 6. */
const KNOWN_IN_CHAPTER_6 = [
  ...["ant", "leafcutter", "fireant", "carpenter", "woodant", "kamikaze"],
  ...["caterpillar", "hoverfly", "mosquito"],
];

/**
 * The life of the known kinds from chapter 6 on: the nine kinds in its waves have 10 % more there (the user, 2026-12-26), and
 * keep it in the later chapters.
 */
const KNOWN_LIFE_FROM_6: Partial<Record<EnemyKindName, number>> = Object.fromEntries(
  Object.entries(KNOWN_LIFE).map(([kind, life]) => [
    kind,
    KNOWN_IN_CHAPTER_6.includes(kind) ? life * 1.1 : life,
  ]),
);

/** The factors of the known kinds in a chapter with this toughness: together, they give the life of the list. */
function knownIn(
  toughness: number,
  known = KNOWN_LIFE_FROM_6,
): Partial<Record<EnemyKindName, number>> {
  return Object.fromEntries(Object.entries(known).map(([kind, life]) => [kind, life / toughness]));
}

/** The toughness of the chapters 5 to 7: their new guests and their bosses. The chapters 8 and 9 have 1. */
const LATER_TOUGHNESS = { chapter5: 0.55, chapter6: 0.5, chapter7: 0.43 };

/** The other guests of the cellar are 1.4 times as tough as at first (1.5 times until 102.0). */
const CHAPTER_5_TOUGHER: Partial<Record<EnemyKindName, number>> = {
  ...knownIn(LATER_TOUGHNESS.chapter5, KNOWN_LIFE),
  woodlouse: 1.4,
  cockroach: 1.4,
  millipede: 1.4,
};
const CHAPTER_6_TOUGHER = knownIn(LATER_TOUGHNESS.chapter6);
const CHAPTER_7_TOUGHER = knownIn(LATER_TOUGHNESS.chapter7);
const CHAPTER_8_TOUGHER: Partial<Record<EnemyKindName, number>> = {
  ...KNOWN_LIFE_FROM_6,
  // Seven comes with more strength than in the first tests of these two bosses.
  count: 1.35,
  greatweaver: 1.2,
};
const CHAPTER_9_TOUGHER = KNOWN_LIFE_FROM_6;

export const CAMPAIGN: CampaignPart[] = [
  {
    id: "tutorial",
    scene: "garden",
    levels: [
      // The first lesson: the flight, the "Kernspucker", its drum and the pollen. Then a small block of calm ants.
      {
        id: "first-wings",
        pollen: 15,
        kind: "lesson",
        steps: [
          {
            kind: "fly",
            flowers: [
              { x: -480, y: -120 },
              { x: 0, y: 120 },
              { x: 480, y: -120 },
            ],
          },
          // The aphids float under the hint at the top of the field: it must not hide them.
          { kind: "shoot", wave: { aphids: { count: 6, top: 150 } } },
          { kind: "collect" },
          { kind: "empty" },
        ],
        waves: [["ants"]],
        amount: 0.5,
        onlyPrimary: true,
        calm: true,
      },
      // The second lesson: the silk bomb against a group, and each kind of drop to catch. Then ants that spit, together
      // with caterpillars, and then fire ants: another kind of ant comes (the user's wish). The step with the gas (a
      // swarm that only the gas hurts) is gone: the campaign has no gas (`CAMPAIGN_WEAPONS`, the user's choice of
      // 2026-12-10). The step with the chestnut rocket is gone too: Seven has only the silk bomb in the tutorial (the
      // user, 2026-12-21). The rocket comes in the workshops of chapter 1.
      {
        id: "toolbox",
        pollen: 25,
        kind: "lesson",
        steps: [
          // A raindrop falls on Seven and takes a spot: he cannot move while it falls (the user, 2026-12-21). Then a
          // bubble with a spot comes.
          { kind: "catch", drop: "spot" },
          // A bubble with a charge, and then the silk bomb against a tight group: it wraps the group, and Seven
          // shoots it. A miss brings a new bubble with a charge, until the silk bomb wraps one.
          {
            kind: "silk",
            wave: { aphids: { count: 8, top: 150, width: 0.16 } },
            chargeBubble: true,
          },
        ],
        // The sugar rush comes with the first ants, and the shield of dew with the fire ants (the user, 2026-12-21).
        bubbles: ["rush", "shield"],
        waves: [["ants", "caterpillars"], ["fireants"]],
        // The fire ants come when the flying ants are dead: the caterpillars stay (the user's wish).
        staying: ["caterpillar"],
        amount: 0.7,
        onlyPrimary: false,
        calm: false,
      },
      // The hazard level: a shower of rain (the user wanted it in the tutorial: the player meets each kind of level
      // early).
      { id: "rain", pollen: 20, kind: "hazard", hazard: "rain", seconds: 35 },
      // The first workshop, before the mini boss (the user's wish). It sells only spots: the strength and the magazine
      // come in chapter 1 (the user, 2026-12-12).
      {
        id: "workshop",
        pollen: 0,
        kind: "workshop",
        // The entrance of the shop at the foot of the tree, right of the middle.
        shop: { x: 230, y: 60 },
        stock: ONLY_SPOTS,
        // The first workshop: the mechanic shows what she and her sisters make for later.
        drawings: true,
      },
      { id: "mini-boss", pollen: 40, kind: "boss", boss: "bigcaterpillar" },
    ],
  },
  {
    // Chapter 1: the ant nest, with the queen of the ants at its end. Nearly all enemies are ants: each level brings
    // kinds of ants that the player has not met yet, and the levels get longer and harder. The plan of the user
    // (2026-12-07): five levels with waves, two hazard levels and two workshops, the second one just before the queen.
    // Today: six levels with waves (in one of them, the roof crumbles), two hazard levels, two mini bosses with at least
    // 3 levels between them, a workshop after each mini boss and one before the queen (the user, 2026-12-10). The user found the cave-in no fun: the
    // nuptial flight took its place, and the honey chamber came (2026-12-10). See "Chapter 1" in CAMPAIGN.md.
    id: "chapter1",
    scene: "antnest",
    levels: [
      // The fork of the stones, the first level of the chapter (the user's decision, 2026-12-10: the player chooses
      // his way before the chapter and plays the whole chapter with it): on a mound at the entrance of the nest, a
      // sister of the mechanic offers the piercing and the splitting stones.
      {
        id: "fork-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "mound" },
        stock: STOCK_OF_CHAPTER_1,
        form: "trails",
        greeting: "fork",
        fork: STONE_FORK,
      },
      // At the entrance of the nest, above ground: the flying ants that the player knows, then the fire ants, then the
      // wood ants that build their mounds there. The leafcutter ants come only with other ants: alone, their leaves do
      // no harm (the user).
      {
        id: "nest-entrance",
        pollen: 40,
        kind: "waves",
        form: "trails",
        waves: [["ants"], ["fireants"], ["ants", "leafcutters"], ["woodants"]],
        // The flying ants draw a heart and turn in rings; the wheels of the fire ants turn and drift; then the flying
        // ants come from the sides while the leafcutter ants fall as rain; the wood ants come as a helix of two strands,
        // and their squads fly a figure eight.
        moves: [
          { formation: "ring", entry: "heart", motion: "orbit" },
          { formation: "wheels", entry: "swoop", motion: "sway" },
          { entry: "sides", motion: "dive", own: { leafcutters: { entry: "rain" } } },
          { formation: "squads", entry: "helix", motion: "figure8" },
        ],
        amount: 0.8,
        onlyPrimary: false,
      },
      // The tunnels, opened along the brook (the form "brookside"): the carpenter ants that dive. (The guard ants were in this level and in later ones: the user found
      // them no fun, 2026-12-08.)
      {
        id: "tunnels",
        pollen: 50,
        kind: "waves",
        form: "brookside",
        waves: [
          ["carpenters"],
          ["leafcutters", "woodants"],
          ["fireants", "woodants"],
          ["ants", "carpenters"],
        ],
        // The pillars of the carpenter ants rise from under the bottom edge and swing; the leafcutter ants drop in as a
        // fountain while the wood ants close around Seven as the jaws of an ant; the fire ants and the wood ants fly by
        // from the sides; the last flying ants zigzag through the field while the carpenter ants come from the sides.
        moves: [
          { formation: "pillars", entry: "rise", motion: "pendulum" },
          { entry: "fountain", motion: "bounce", own: { woodants: { entry: "pincer" } } },
          { motion: "flyby" },
          {
            entry: "zigzag",
            motion: "orbit",
            own: { carpenters: { entry: "sides", formation: "checker" } },
          },
        ],
        amount: 0.85,
        onlyPrimary: false,
      },
      // The hazard level: the nuptial flight. Swarms of winged ants fly up from the meadow over the nest, and Seven shoots them. (The
      // cave-in was here first: the user found it no fun. The nuptial flight replaced it, 2026-12-10.)
      { id: "nuptial-flight", pollen: 60, kind: "hazard", hazard: "nuptial", form: "meadow" },
      // The first mini boss of the chapter (the user's wish, 2026-12-10: the bullet ant comes first, and at least 3
      // levels lie between two mini bosses): the bullet ant lurks in her burrow in the floor, before a bank of earth.
      { id: "bullet-ant", pollen: 50, kind: "boss", boss: "bulletant", form: "burrow" },
      // The first workshop of the chapter, just after the bullet ant (the user, 2026-12-10: a workshop comes after each
      // mini boss): on a high mound of earth before the bank. A sister of the mechanic runs it, an ant-mimic jumping
      // spider. Seven flies two loops on his way. (Later, a workshop with a fork comes at the start of each chapter.)
      {
        id: "nest-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "mound", trick: "loops" },
        stock: STOCK_OF_CHAPTER_1,
        form: "burrow",
        greeting: "disguise",
      },
      // The storerooms: first the columns of the army ants alone, then the kinds of ants together.
      {
        id: "storerooms",
        pollen: 50,
        kind: "waves",
        form: "stores",
        waves: [
          ["armyants"],
          ["leafcutters", "carpenters"],
          ["fireants", "carpenters"],
          ["ants", "fireants", "leafcutters"],
        ],
        // The leafcutter ants fly a large lying eight, then the bands sweep from side to side and come lower at each
        // turn; the fire ants rise while the carpenter ants cross the field as a snake; at the end, three kinds come on
        // three ways. (The lanes were in the third wave: with the carpenter ants that dive, they took twice as long for
        // the bot and were too hard after the first workshop.)
        moves: [
          null,
          { entry: "eight", motion: "sweep", own: { carpenters: { entry: "corners" } } },
          { entry: "rise", motion: "sway", own: { carpenters: { entry: "snake" } } },
          {
            entry: "loop",
            motion: "orbit",
            own: {
              fireants: { entry: "sides", formation: "checker" },
              leafcutters: { entry: "rain" },
            },
          },
        ],
        amount: 0.9,
        onlyPrimary: false,
      },
      // The second hazard level (the user's wish, 2026-12-10, after the big ships of Chicken Invaders 3): in the
      // storerooms, where the nest keeps its honey, honeypot ants fly slowly through the field on long paths and lay
      // drops of honey. Seven dodges the drops and shoots the ants for pollen.
      { id: "honey-chamber", pollen: 56, kind: "hazard", hazard: "honey", form: "stores" },
      // The fungus garden of the leafcutter ants: the kamikaze ants alone, mixed waves, and the trap-jaw ants alone.
      {
        id: "fungus-garden",
        pollen: 60,
        kind: "waves",
        form: "hollow",
        waves: [
          ["kamikazes"],
          ["carpenters", "woodants"],
          ["trapjaws"],
          ["armyants", "carpenters", "ants"],
        ],
        // The kamikaze ants come as one ball that bursts in the middle of the field into their staggered rows, and a
        // wave runs through them; the carpenter ants fly a spiral while the wood ants drop in as a fountain.
        moves: [
          { formation: "checker", entry: "burst", motion: "ripple" },
          { entry: "spiral", motion: "split", own: { woodants: { entry: "fountain" } } },
          null,
          { motion: "flyby" },
        ],
        amount: 1,
        onlyPrimary: false,
      },
      // The second mini boss of the chapter (the user's wish, 2026-12-10: each chapter has a mini boss; this chapter
      // of the ants has two): the seed cracker guards the granary of the harvester ants.
      { id: "seed-cracker", pollen: 60, kind: "boss", boss: "seedcracker", form: "granary" },
      // The second workshop, just after the seed cracker: on a mound in the granary. Seven flies a somersault.
      {
        id: "cracker-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "mound", trick: "flip" },
        stock: STOCK_OF_CHAPTER_1,
        form: "granary",
        greeting: "grains",
      },
      // The roof crumbles (the user's wish, 2026-12-08: a level with waves and falls at the same time, a mix of both):
      // in each wave, rocks fall through the field while the ants fight.
      {
        id: "crumbling-roof",
        pollen: 60,
        kind: "waves",
        form: "hollow",
        waves: [
          ["fireants"],
          ["ants", "leafcutters"],
          ["carpenters", "woodants"],
          ["armyants", "fireants"],
        ],
        // The fire ants come as a helix and turn in coils that get larger and smaller; the ants and the leafcutter
        // ants come on a spiral and as rain, and fly from edge to edge, a step lower at each turn (first they slid as in lanes:
        // half of them were always out of the field and did not shoot, the user, 2026-12-23); the carpenter ants
        // zigzag while the wood ants come from the sides; the last fire ants draw a heart.
        moves: [
          { formation: "coil", entry: "helix", motion: "breathe" },
          { entry: "spiral", motion: "sweep", own: { leafcutters: { entry: "rain" } } },
          { entry: "zigzag", motion: "dive", own: { woodants: { entry: "sides" } } },
          { entry: "heart", motion: "sway" },
        ],
        amount: 0.85,
        onlyPrimary: false,
        roof: true,
      },
      // The third hazard level (the user's wish, 2026-12-12: at least 3 levels before each boss): after the roof
      // crumbled, water breaks into the nest. Rafts of fire ants drift down, and jets of water shoot out of the walls.
      { id: "flood", pollen: 60, kind: "hazard", hazard: "flood", form: "brookside" },
      // Near the queen: her brood chambers, the longest level.
      {
        id: "brood-chambers",
        pollen: 70,
        kind: "waves",
        // The deep drums of the cave: the music of the levels before it was too calm for the last level before the queen
        // (the user, 2026-12-23).
        music: "musicCave",
        form: "nursery",
        waves: [
          ["fireants", "woodants"],
          ["armyants", "carpenters"],
          ["trapjaws", "fireants", "leafcutters"],
          ["kamikazes", "carpenters", "ants"],
          ["woodants", "leafcutters", "carpenters"],
        ],
        // The longest level: in each wave with bands, each kind has its own way in.
        moves: [
          { entry: "spiral", motion: "figure8", own: { woodants: { entry: "rain" } } },
          { motion: "flyby" },
          { entry: "fountain", motion: "sweep", own: { leafcutters: { entry: "snake" } } },
          {
            entry: "corners",
            motion: "split",
            own: { kamikazes: { entry: "burst" }, carpenters: { entry: "rise" } },
          },
          {
            entry: "eight",
            motion: "sway",
            own: { woodants: { entry: "sides" }, carpenters: { entry: "pincer" } },
          },
        ],
        amount: 1,
        onlyPrimary: false,
      },
      // The third workshop, just before the queen, at the brood in the sun: the last pollen buy strength for her.
      // Seven flies a somersault with a twist. (Its mound is at the right, as the first one: the menu of the workshop
      // covers the left side.)
      {
        id: "queen-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 80, stand: "brood", trick: "twist" },
        stock: STOCK_OF_CHAPTER_1,
        form: "nursery",
        greeting: "ahead",
      },
      // The queen fights in front of her hill, the painted picture of the user: no other level has its look (the user's
      // wish, 2026-12-08; the hill since 2026-12-15).
      // It is the longest fight: the drops come more often than in the levels (the user's wish, 2026-12-12).
      { id: "queen", pollen: 100, kind: "boss", boss: "antqueen", form: "anthill", drops: 1.75 },
    ],
  },
  {
    // Chapter 2: the forest floor (Claude's plan, 2026-12-13; the user let Claude decide). After the ants of chapter 1,
    // the other insects come: beetles, caterpillars, stink bugs, spiders. Nearly each level brings kinds that the player has
    // not met yet. The giant leafcutter is the mini boss: her ants cut the leaves of the forest. The levels get darker from
    // the sunny edge of the forest to the old oak, where the stag beetle lives. See "Chapter 2" in CAMPAIGN.md.
    id: "chapter2",
    scene: "forest",
    tougher: CHAPTER_2_TOUGHER,
    levels: [
      // The fork of the barrel, the first level of the chapter: a double barrel or a long barrel.
      {
        id: "barrel-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "stump" },
        stock: STOCK_OF_CHAPTER_2,
        form: "edge",
        greeting: "barrel",
        fork: BARREL_FORK,
      },
      // At the sunny edge of the forest: wood ants, rose chafers that drop on Seven, processionary caterpillars that walk
      // as chains, and the green caterpillars. (The peacock caterpillars and the green ones changed places in chapters 2 to 4:
      // the user, 2026-12-16, a wave of only green ones was too easy.)
      {
        id: "forest-edge",
        pollen: 60,
        kind: "waves",
        form: "edge",
        waves: [
          ["woodants"],
          ["chafers", "ants"],
          ["processionaries"],
          ["caterpillars", "woodants"],
          ["carpenters", "chafers"],
        ],
        moves: [
          { formation: "wheels", entry: "eight", motion: "orbit" },
          { entry: "fountain", motion: "sway" },
          null,
          { entry: "pincer", motion: "sweep" },
          { formation: "coil", entry: "snake", motion: "breathe" },
        ],
        amount: 1.1,
        onlyPrimary: false,
      },
      // Around the fallen trunks: the rhinoceros beetles, the carpenter ants that live in the wood, the earwigs that hide
      // under the bark, and the first bombardier beetles.
      {
        id: "dead-wood",
        pollen: 70,
        kind: "waves",
        form: "deadwood",
        waves: [
          ["beetles"],
          ["carpenters", "earwigs"],
          ["bombardiers", "fireants"],
          ["beetles", "carpenters"],
          ["bombardiers", "earwigs", "ants"],
        ],
        moves: [
          null,
          { entry: "burst", motion: "figure8" },
          { entry: "rise", motion: "bounce" },
          { entry: "helix", motion: "sway" },
          { entry: "corners", motion: "pendulum" },
        ],
        amount: 1.15,
        onlyPrimary: false,
      },
      // The first hazard level of the chapter, on the glade: the wind blows ripe puffballs through the field. A shot one
      // bursts into two smaller ones, and gusts blow all of them to the side.
      { id: "puffballs", pollen: 72, kind: "hazard", hazard: "puffballs", form: "glade" },
      // The road of the leafcutter ants to their mother: they carry leaves, and other insects walk with them.
      {
        id: "leaf-road",
        pollen: 70,
        kind: "waves",
        form: "leafroad",
        waves: [
          ["leafcutters", "woodants"],
          ["kamikazes", "chafers"],
          ["processionaries", "trapjaws"],
          ["armyants", "caterpillars"],
          ["leafcutters", "bombardiers", "carpenters"],
        ],
        moves: [
          { entry: "heart", motion: "split", own: { woodants: { entry: "sides" } } },
          { entry: "spiral", motion: "orbit" },
          null,
          null,
          { entry: "snake", motion: "sweep", own: { carpenters: { entry: "loop" } } },
        ],
        amount: 1.2,
        onlyPrimary: false,
      },
      // The mini boss of the chapter: the giant leafcutter on her road of leaves.
      {
        id: "giant-leafcutter",
        pollen: 70,
        kind: "boss",
        boss: "giantcutter",
        form: "leafroad",
      },
      // The workshop just after the giant leafcutter: on a stump at the road.
      {
        id: "leafcutter-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "stump", trick: "flip" },
        stock: STOCK_OF_CHAPTER_2,
        form: "leafroad",
        greeting: "leaves",
      },
      // Between the mushrooms: the stink bugs with their clouds, and the mortar beetles.
      {
        id: "mushroom-glade",
        pollen: 70,
        kind: "waves",
        form: "glade",
        waves: [
          ["stinkbugs"],
          ["mortars", "ants"],
          ["caterpillars", "stinkbugs"],
          ["mortars", "woodants"],
          ["stinkbugs", "bombardiers"],
        ],
        moves: [
          null,
          { entry: "loop", motion: "dive" },
          null,
          { entry: "burst", motion: "bounce" },
          null,
        ],
        amount: 1.2,
        onlyPrimary: false,
      },
      // The second hazard level of the chapter: golden ground beetles steal the eggs of the ladybugs. Seven shoots them and
      // brings the eggs back. Each saved egg gives pollen.
      { id: "egg-thieves", pollen: 80, kind: "hazard", hazard: "eggs", form: "thicket" },
      // In the dark thicket: the webs of the orb weavers, the fireflies and their females, and the spider mothers.
      {
        id: "spider-thicket",
        pollen: 80,
        kind: "waves",
        form: "thicket",
        waves: [
          ["weavers"],
          ["glowworms"],
          ["mothers", "caterpillars"],
          ["argiopes", "kamikazes"],
          ["weavers", "fireflies"],
        ],
        moves: [
          { entry: "rain", motion: "sway" },
          null,
          null,
          { formation: "wings", entry: "spiral", motion: "ripple" },
          null,
        ],
        amount: 1.3,
        onlyPrimary: false,
      },
      // The second mini boss of the chapter: the giant centipede in its heap of dead leaves (`content/centipede.ts`).
      { id: "giant-centipede", pollen: 70, kind: "boss", boss: "centipede" },
      // The workshop just after the giant centipede.
      {
        id: "centipede-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "stump", trick: "twist" },
        stock: STOCK_OF_CHAPTER_2,
        form: "litter",
        greeting: "legs",
      },
      // Over the old leaves. (The hornets of this level are gone: the user wants none in chapter 2, 2026-12-23.) Under the
      // leaves lurk the earwigs, the trap-jaw ants and the stink bugs.
      {
        id: "leaf-litter",
        pollen: 70,
        kind: "waves",
        form: "litter",
        waves: [
          ["earwigs", "chafers"],
          ["trapjaws", "carpenters"],
          ["armyants"],
          ["kamikazes", "chafers"],
          ["beetles", "fireants", "stinkbugs"],
        ],
        moves: [
          null,
          { entry: "rise", motion: "pendulum" },
          null,
          { entry: "fountain", motion: "bounce" },
          { entry: "helix", motion: "sway" },
        ],
        amount: 1.25,
        onlyPrimary: false,
      },
      // The third hazard level of the chapter, in the deep litter before the old oak: beetles roll balls of earth and leaves
      // down. A stone does not break a ball, but it pushes it back: the ball runs over its beetles.
      { id: "ball-rollers", pollen: 70, kind: "hazard", hazard: "rollers", form: "litter" },
      // At the old oak: the longest level, with nearly all kinds of the chapter.
      {
        id: "old-oak",
        pollen: 90,
        kind: "waves",
        form: "oak",
        waves: [
          ["bombardiers", "beetles"],
          ["carpenters", "processionaries"],
          ["mothers", "woodants"],
          ["mortars", "stinkbugs"],
          ["argiopes", "fireants"],
          ["beetles", "chafers", "carpenters"],
        ],
        moves: [
          null,
          { entry: "zigzag", motion: "dive" },
          { entry: "swoop", motion: "figure8" },
          null,
          { entry: "pincer", motion: "ripple" },
          { entry: "corners", motion: "orbit" },
        ],
        amount: 1.35,
        onlyPrimary: false,
      },
      // The last workshop, just before the stag beetle.
      {
        id: "beetle-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 80, stand: "stump", trick: "flip" },
        stock: STOCK_OF_CHAPTER_2,
        form: "oak",
        greeting: "pincers",
      },
      // The end boss of the chapter: the stag beetle on the stump of the old oak (`content/stagbeetle.ts`).
      {
        id: "stag-beetle",
        pollen: 120,
        kind: "boss",
        boss: "stagbeetle",
        form: "sapstump",
        // As with the queen of the ants: his small ants are there for the drops (the user, 2026-12-23).
        drops: 3.5,
      },
    ],
  },
  {
    // Chapter 3: the picnic (Claude's plan, 2026-12-13; the user let Claude decide). The chapter of the good fliers: the
    // food pulls hover flies, house flies, fruit flies, greenbottles, harlequin ladybugs and wasps. The day passes from noon
    // on the lawn to the dusk at the grill, and the last levels are in the paper nest of the wasps. See "Chapter 3" in
    // CAMPAIGN.md.
    id: "chapter3",
    scene: "picnic",
    tougher: CHAPTER_3_TOUGHER,
    levels: [
      // The first level of the chapter: the mentor brings the little firefly. (Until 99.0, the fork of the drum. The id is from it.)
      {
        id: "drum-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "basket" },
        stock: STOCK_OF_CHAPTER_3,
        form: "lawn",
        greeting: "cake",
        gifts: COMPANIONS,
      },
      // On the lawn at noon: the hover flies, the base enemy of the chapter, and the first house flies.
      {
        id: "picnic-lawn",
        pollen: 70,
        kind: "waves",
        form: "lawn",
        waves: [
          ["hoverflies"],
          ["houseflies"],
          ["hoverflies", "chafers"],
          ["houseflies", "fireants"],
          ["hoverflies", "caterpillars"],
        ],
        moves: [
          { formation: "daisy", entry: "carousel", motion: "scatter" },
          null,
          { entry: "cascade", motion: "dart" },
          { entry: "braid", motion: "march" },
          { entry: "curls", motion: "sway" },
        ],
        amount: 1.15,
        onlyPrimary: false,
      },
      // Over the blanket: ants from the lawn carry the crumbs away, and the first cloud of fruit flies comes.
      {
        id: "picnic-blanket",
        pollen: 80,
        kind: "waves",
        form: "blanket",
        waves: [
          ["houseflies", "leafcutters"],
          ["fruitflies"],
          ["armyants", "hoverflies"],
          ["fruitflies", "carpenters"],
          ["houseflies", "hoverflies", "peacocks"],
        ],
        moves: [
          { entry: "cascade", motion: "bounce" },
          null,
          { entry: "helix", motion: "orbit" },
          { entry: "pincer", motion: "dive" },
          { entry: "braid", motion: "dart" },
        ],
        amount: 1.35,
        onlyPrimary: false,
      },
      // The first hazard level: a person hits at the flies.
      {
        id: "fly-swatter",
        pollen: SWATTER_POLLEN,
        kind: "hazard",
        hazard: "swatter",
        form: "blanket",
      },
      // Over the cream cake: the greenbottles and their bombs.
      {
        id: "cream-cake",
        pollen: 80,
        kind: "waves",
        form: "cake",
        waves: [
          ["greenbottles"],
          ["fruitflies", "hoverflies"],
          ["greenbottles", "houseflies"],
          ["kamikazes", "chafers"],
          ["greenbottles", "fruitflies", "fireants"],
        ],
        moves: [
          null,
          { entry: "curls", motion: "figure8" },
          null,
          { entry: "heart", motion: "sweep" },
          { entry: "cascade", motion: "march" },
        ],
        amount: 1.4,
        onlyPrimary: false,
      },
      // The mini boss: the Lord of the Flies. He brings his own cake: thus the form is the blanket, not the cake.
      { id: "fly-lord", pollen: 80, kind: "boss", boss: "flylord", form: "blanket" },
      {
        id: "fly-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "basket", trick: "flip" },
        stock: STOCK_OF_CHAPTER_3,
        form: "cake",
        greeting: "flies",
      },
      // At the melon: the harlequin ladybugs, the rivals of Seven.
      {
        id: "melon",
        pollen: 80,
        kind: "waves",
        form: "melon",
        waves: [
          ["harlequins"],
          ["fruitflies", "stinkbugs"],
          ["harlequins", "hoverflies"],
          ["houseflies", "trapjaws"],
          ["harlequins", "greenbottles"],
        ],
        moves: [null, null, { entry: "braid", motion: "split" }, null, null],
        amount: 1.65,
        onlyPrimary: false,
      },
      // At the grill in the dusk: the light of the embers pulls the fireflies and the hornets.
      {
        id: "grill",
        pollen: 80,
        kind: "waves",
        form: "grill",
        waves: [
          ["fireants"],
          ["hornets", "houseflies"],
          ["bombardiers", "hoverflies"],
          ["harlequins", "fireflies"],
          ["hornets", "greenbottles", "woodants"],
        ],
        moves: [
          { formation: "windmill", entry: "curls", motion: "orbit" },
          null,
          { entry: "swoop", motion: "split" },
          null,
          { entry: "helix", motion: "figure8" },
        ],
        amount: 1.55,
        onlyPrimary: false,
      },
      // The second hazard level: hot kernels fly out of the pan on the grill.
      { id: "popcorn", pollen: POPCORN_POLLEN, kind: "hazard", hazard: "popcorn", form: "grill" },
      // The second mini boss: the harvestman on his eight legs.
      { id: "harvestman", pollen: 80, kind: "boss", boss: "harvestman", form: "grill" },
      {
        id: "harvestman-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "basket", trick: "twist" },
        stock: STOCK_OF_CHAPTER_3,
        form: "grill",
        greeting: "stilts",
      },
      // Between the jam jars: the wasps with their nests, for the first time in the campaign, and the cuckoo wasps.
      {
        id: "jam-jars",
        pollen: 80,
        kind: "waves",
        form: "jars",
        waves: [
          ["wasps", "hoverflies"],
          ["cuckoowasps"],
          ["hoverflies"],
          ["wasps", "fruitflies"],
          ["cuckoowasps", "kamikazes"],
        ],
        moves: [
          { entry: "braid", motion: "sway" },
          null,
          { formation: "hourglass", entry: "cascade", motion: "swap" },
          null,
          { entry: "spiral", motion: "dart" },
        ],
        amount: 1.65,
        onlyPrimary: false,
      },
      // The third hazard level: the fast flight between the bottles.
      { id: "bottle-run", pollen: 80, kind: "hazard", hazard: "bottles", form: "jars" },
      // In the paper nest: the longest level.
      {
        id: "paper-nest",
        pollen: 100,
        kind: "waves",
        form: "paper",
        waves: [
          ["hoverflies"],
          ["wasps", "harlequins"],
          ["greenbottles", "carpenters"],
          ["hornets", "fruitflies"],
          ["cuckoowasps", "houseflies"],
          ["wasps", "hornets", "hoverflies"],
        ],
        moves: [
          { formation: "chevrons", entry: "carousel", motion: "march" },
          null,
          { entry: "braid", motion: "dive" },
          null,
          null,
          { entry: "curls", motion: "dart" },
        ],
        amount: 1.75,
        onlyPrimary: false,
      },
      // The last workshop, just before the queen of the wasps.
      {
        id: "wasp-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 80, stand: "basket", trick: "loops" },
        stock: STOCK_OF_CHAPTER_3,
        form: "paper",
        greeting: "sting",
      },
      // The end boss of the chapter: the queen of the wasps in her hall of combs.
      { id: "wasp-queen", pollen: 130, kind: "boss", boss: "waspqueen", form: "comb" },
    ],
  },
  {
    // Chapter 4: the pond (Claude's plan, 2026-12-14; only the end boss is the user's choice). The idea is the surface of the
    // water: things are over it, on it and under it. The day passes from the misty morning over a thunderstorm to the black
    // water at night. See "Chapter 4" in CAMPAIGN.md.
    id: "chapter4",
    scene: "pond",
    tougher: CHAPTER_4_TOUGHER,
    toughness: 0.7,
    levels: [
      // The fourth fork, the first level of the chapter: an attachment on top of the barrel. (The id is older than 102.0: the
      // coating was here before. The ids stay, because the saves have them.)
      {
        id: "coating-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "raft" },
        stock: STOCK_OF_CHAPTER_4,
        form: "mist",
        greeting: "top",
        fork: TOP_FORK,
      },
      // The misty shore: the things on the surface, the whirligig beetles and the water striders.
      {
        id: "misty-shore",
        pollen: 80,
        kind: "waves",
        form: "mist",
        waves: [
          ["whirligigs"],
          ["hoverflies"],
          ["striders"],
          ["whirligigs", "fireants"],
          ["striders", "mosquitoes"],
        ],
        moves: [
          null,
          { formation: "lily", entry: "skipping", motion: "ringwave" },
          null,
          { entry: "surface", motion: "march" },
          null,
        ],
        amount: 1.7,
        onlyPrimary: false,
      },
      // In the reeds: the damselflies between the stalks.
      {
        id: "reeds",
        pollen: 80,
        kind: "waves",
        form: "reeds",
        waves: [
          ["damselflies"],
          ["mosquitoes", "leafcutters"],
          ["damselflies", "whirligigs"],
          ["carpenters"],
          ["damselflies", "hoverflies"],
        ],
        moves: [
          null,
          { entry: "pincer", motion: "sweep" },
          null,
          { formation: "fish", entry: "surface", motion: "current" },
          { entry: "braid", motion: "dart" },
        ],
        amount: 1.7,
        onlyPrimary: false,
      },
      // The first hazard level: the frog sees only what moves.
      { id: "frog", pollen: FROG_POLLEN, kind: "hazard", hazard: "frog", form: "lilies" },
      // Between the water lilies: the diving beetles come up from below.
      {
        id: "water-lilies",
        pollen: 80,
        kind: "waves",
        form: "lilies",
        waves: [
          ["divingbeetles"],
          ["hoverflies"],
          ["divingbeetles", "mosquitoes"],
          ["harlequins", "fruitflies"],
          ["divingbeetles", "leafcutters"],
          ["mosquitoes", "fruitflies"],
        ],
        moves: [
          null,
          { formation: "paperboat", entry: "whirlpool", motion: "tide" },
          null,
          null,
          { entry: "curls", motion: "split" },
          null,
        ],
        amount: 1,
        onlyPrimary: false,
      },
      // The first mini boss: the Emperor Dragonfly, first a larva in the water, then a hunter in the air.
      { id: "emperor-dragonfly", pollen: 90, kind: "boss", boss: "dragonfly", form: "lilies" },
      {
        id: "dragonfly-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "raft", trick: "flip" },
        stock: STOCK_OF_CHAPTER_4,
        form: "lilies",
        greeting: "wings",
      },
      // Before the storm: the ants swarm, and the hornets hunt them. The first wind drives them over the water.
      {
        id: "before-storm",
        pollen: 80,
        kind: "waves",
        form: "storm",
        waves: [
          ["ants"],
          ["hornets", "whirligigs"],
          ["woodants", "ants"],
          ["damselflies", "divingbeetles"],
          ["hornets", "fireants"],
        ],
        moves: [
          { formation: "windmill", entry: "whirlpool", motion: "current" },
          null,
          { entry: "skipping", own: { woodants: { entry: "cascade" } }, motion: "bounce" },
          null,
          { entry: "helix", motion: "dive" },
        ],
        amount: 1.6,
        onlyPrimary: false,
      },
      // The second hazard level: the lightning jumps from cattail to cattail.
      { id: "thunderstorm", pollen: STORM_POLLEN, kind: "hazard", hazard: "storm", form: "storm" },
      // The wild brook: the water scorpions wait between drifting leaves.
      {
        id: "wild-brook",
        pollen: 80,
        kind: "waves",
        form: "brook",
        waves: [
          ["waterscorpions"],
          ["leafcutters", "striders"],
          ["waterscorpions", "mosquitoes"],
          ["carpenters", "bombardiers"],
          ["waterscorpions", "whirligigs"],
        ],
        moves: [
          null,
          { entry: "surface", motion: "march" },
          null,
          { entry: "snake", motion: "orbit" },
          null,
        ],
        amount: 1.8,
        onlyPrimary: false,
      },
      // The second mini boss: the Master Builder in its house of stones and lost things.
      { id: "master-builder", pollen: 90, kind: "boss", boss: "caddis", form: "brook" },
      {
        id: "builder-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "raft", trick: "twist" },
        stock: STOCK_OF_CHAPTER_4,
        form: "brook",
        greeting: "pebbles",
      },
      // The dance of a day: the mayflies have only this evening.
      {
        id: "day-dance",
        pollen: 80,
        kind: "waves",
        form: "dusk",
        waves: [
          ["mayflies"],
          ["fireflies", "damselflies"],
          ["mayflies", "hoverflies"],
          ["cuckoowasps", "striders"],
          ["mayflies", "caterpillars"],
        ],
        moves: [null, null, { entry: "carousel", motion: "breathe" }, null, null],
        amount: 1.7,
        onlyPrimary: false,
      },
      // The third hazard level: a pearl of water breaks the plants on the pond (a tribute to Breakout and Arkanoid).
      { id: "water-pearl", pollen: PEARL_POLLEN, kind: "hazard", hazard: "pearl", form: "dusk" },
      // The black water: the longest level, with nearly all guests of the chapter.
      {
        id: "black-water",
        pollen: 110,
        kind: "waves",
        form: "swamp",
        waves: [
          ["anopheles"],
          ["divingbeetles", "waterscorpions"],
          ["fireants"],
          ["damselflies", "striders"],
          ["mayflies", "kamikazes"],
          ["anopheles", "whirligigs", "waterscorpions"],
        ],
        moves: [
          null,
          null,
          { formation: "lily", entry: "whirlpool", motion: "ringwave" },
          null,
          { entry: "skipping", motion: "figure8" },
          null,
        ],
        amount: 1.3,
        onlyPrimary: false,
      },
      // The last workshop, just before the giant mosquito.
      {
        id: "mosquito-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 80, stand: "raft", trick: "loops" },
        stock: STOCK_OF_CHAPTER_4,
        form: "swamp",
        greeting: "whine",
      },
      // The end boss of the chapter (the user's choice): the giant mosquito over the moon in the water.
      { id: "giant-mosquito", pollen: 140, kind: "boss", boss: "giantmosquito", form: "mirror" },
    ],
  },
  {
    // Chapter 5: the vaulted cellar (Claude's plan, 2026-12-14). The idea is light and dark: the lamps are a tool of the
    // player. The way goes down, from the last daylight at the stairs to the old vault under the house. See "Chapter 5"
    // in CAMPAIGN.md.
    id: "chapter5",
    scene: "cellar",
    tougher: CHAPTER_5_TOUGHER,
    toughness: LATER_TOUGHNESS.chapter5,
    levels: [
      // The fifth fork, the first level of the chapter: a coating on top of the stones. (Until 102.0, the attachment.)
      {
        id: "attachment-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "barrel" },
        stock: STOCKS_OF_CHAPTER_5.fork,
        form: "stairs",
        greeting: "coating",
        fork: COATING_FORK,
      },
      // The cellar stairs: the first lamps, and the woodlice, balls for a game of billiards.
      {
        id: "cellar-stairs",
        pollen: 80,
        kind: "waves",
        form: "stairs",
        waves: [
          ["woodlice"],
          ["hoverflies"],
          ["woodlice", "ants"],
          ["fruitflies", "leafcutters"],
          ["woodlice"],
        ],
        moves: [
          null,
          { formation: "chevrons", entry: "cascade", motion: "ringwave" },
          { entry: "sides", motion: "march" },
          { entry: "curls", motion: "bounce" },
          null,
        ],
        crawlers: [
          { woodlice: "rack" },
          null,
          { woodlice: "caravans" },
          null,
          { woodlice: "break" },
        ],
        amount: 1.05,
        onlyPrimary: false,
      },
      // The pantry: the moths in the light. A lamp that flares draws them into one place.
      {
        id: "pantry",
        pollen: 80,
        kind: "waves",
        form: "pantry",
        waves: [
          ["mealmoths"],
          ["leafcutters"],
          ["mealmoths", "fruitflies"],
          ["houseflies", "woodlice"],
          ["mealmoths", "hoverflies"],
        ],
        moves: [
          null,
          { formation: "hourglass", entry: "zigzag", motion: "tide" },
          null,
          null,
          { entry: "pincer", motion: "figure8" },
        ],
        crawlers: [null, null, null, { woodlice: "rows" }, null],
        amount: 1.7,
        onlyPrimary: false,
      },
      // The first hazard level: the mousetraps, a chain reaction over a floor that runs.
      {
        id: "mousetraps",
        pollen: MOUSETRAPS_POLLEN,
        kind: "hazard",
        hazard: "mousetraps",
        form: "pantry",
      },
      // The wine cellar: the cellar spiders on their long legs, and the silverfish in the joints of the floor.
      {
        id: "wine-cellar",
        pollen: 80,
        kind: "waves",
        form: "wine",
        waves: [
          ["silverfish"],
          ["mosquitoes"],
          ["cellarspiders"],
          ["silverfish", "mealmoths"],
          ["cellarspiders", "silverfish"],
        ],
        amount: 1.3,
        onlyPrimary: false,
      },
      // The first mini boss: the Deathwatch in its barrel fights as a clock.
      { id: "deathwatch", pollen: 90, kind: "boss", boss: "deathwatch", form: "wine" },
      {
        id: "deathwatch-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "barrel", trick: "flip" },
        stock: STOCKS_OF_CHAPTER_5.first,
        form: "wine",
        greeting: "clock",
      },
      // The coal cellar: the cockroaches run from the light.
      {
        id: "coal-cellar",
        pollen: 80,
        kind: "waves",
        form: "coal",
        waves: [
          ["cockroaches"],
          ["fireants"],
          ["cockroaches", "ants"],
          ["woodlice", "carpenters"],
          ["cockroaches", "woodlice"],
        ],
        moves: [
          null,
          { formation: "squads", entry: "carousel", motion: "current" },
          { entry: "snake", motion: "sweep" },
          { entry: "rise", motion: "split" },
          null,
        ],
        crawlers: [
          { cockroaches: "joints" },
          null,
          { cockroaches: "sides" },
          { woodlice: "rows" },
          { cockroaches: "joints", woodlice: "caravans" },
        ],
        amount: 0.85,
        onlyPrimary: false,
      },
      // The second hazard level: big lumps of coal break into small ones (a tribute to Asteroids).
      { id: "coal-chute", pollen: COAL_POLLEN, kind: "hazard", hazard: "coal", form: "coal" },
      // The boiler: the millipedes on the warm pipes.
      {
        id: "boiler-room",
        pollen: 80,
        kind: "waves",
        form: "boiler",
        waves: [
          ["millipedes"],
          ["fireflies"],
          ["millipedes", "hoverflies"],
          ["fireants", "cockroaches"],
          ["millipedes", "fireflies"],
        ],
        moves: [
          null,
          null,
          { entry: "braid", motion: "swap" },
          { entry: "heart", motion: "dive" },
          null,
        ],
        crawlers: [null, null, null, { cockroaches: "sides" }, null],
        amount: 0.8,
        onlyPrimary: false,
      },
      // The second mini boss: the Cockroach King loses his head, and both parts fight on.
      { id: "roach-king", pollen: 90, kind: "boss", boss: "roachking", form: "boiler" },
      {
        id: "roach-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "barrel", trick: "twist" },
        stock: STOCKS_OF_CHAPTER_5.second,
        form: "boiler",
        greeting: "head",
      },
      // The old drain: all that likes it wet and dirty.
      {
        id: "old-drain",
        pollen: 80,
        kind: "waves",
        form: "drain",
        waves: [
          ["silverfish", "anopheles"],
          ["greenbottles"],
          ["cellarspiders", "cockroaches"],
          ["mosquitoes", "houseflies"],
          ["millipedes", "silverfish"],
        ],
        crawlers: [null, null, { cockroaches: "sides" }, null, null],
        amount: 1.15,
        onlyPrimary: false,
      },
      // The third hazard level: Seven keeps the candles burning.
      {
        id: "candlelight",
        pollen: CANDLES_POLLEN,
        kind: "hazard",
        hazard: "candles",
        form: "vault",
      },
      // The old vault: the longest level, with nearly all guests of the chapter.
      {
        id: "old-vault",
        pollen: 110,
        kind: "waves",
        form: "vault",
        waves: [
          ["mealmoths", "silverfish"],
          ["ants"],
          ["cellarspiders", "woodlice"],
          ["millipedes", "fruitflies"],
          ["cockroaches", "anopheles"],
          ["mealmoths", "cellarspiders", "cockroaches"],
        ],
        moves: [
          null,
          { formation: "daisy", entry: "whirlpool", motion: "ripple" },
          null,
          null,
          null,
          null,
        ],
        crawlers: [
          null,
          null,
          { woodlice: "rack" },
          null,
          { cockroaches: "joints" },
          { cockroaches: "mixed" },
        ],
        amount: 1.15,
        onlyPrimary: false,
      },
      // The last workshop, just before the Iron Woodlouse.
      {
        id: "woodlouse-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 80, stand: "barrel", trick: "loops" },
        stock: STOCKS_OF_CHAPTER_5.third,
        form: "vault",
        greeting: "iron",
      },
      // The end boss of the chapter: the Iron Woodlouse on the cover of the old well.
      { id: "iron-woodlouse", pollen: 150, kind: "boss", boss: "ironwoodlouse", form: "well" },
    ],
  },
  {
    // Chapter 6: the greenhouse (Claude's plan, 2026-12-21). The idea is that the plants fight back: the Venus flytraps
    // are a tool of the player. The way goes from the potting bench through the glass houses to the dome of the mantis.
    // See "Chapter 6" in CAMPAIGN.md.
    id: "chapter6",
    scene: "greenhouse",
    tougher: CHAPTER_6_TOUGHER,
    toughness: LATER_TOUGHNESS.chapter6,
    levels: [
      // The first level of the chapter: the workshop on the potting bench. The double holster was its gift from 100.0 to
      // 103.0. The user wants to choose another gift later (2026-12-26).
      {
        id: "potting-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "pot" },
        stock: STOCKS_OF_CHAPTER_6.first,
        form: "potting",
        greeting: "sun",
      },
      // The seed trays: the fungus gnats rise out of the soil.
      {
        id: "seed-trays",
        pollen: 80,
        kind: "waves",
        form: "potting",
        waves: [
          ["fungusgnats"],
          ["ants"],
          ["fungusgnats", "fireants"],
          ["leafcutters", "fungusgnats"],
          ["fungusgnats", "hoverflies"],
        ],
        moves: [
          null,
          { formation: "wheels", entry: "spiral", motion: "orbit" },
          { entry: "fountain", motion: "pendulum" },
          { entry: "swoop", motion: "sweep" },
          { entry: "loop", motion: "bounce" },
        ],
        amount: 1.4,
        onlyPrimary: false,
      },
      // The tomato house: the potato beetles play volleyball with a tomato.
      {
        id: "tomato-house",
        pollen: 80,
        kind: "waves",
        form: "tomatoes",
        waves: [
          ["potatobeetles"],
          ["fireants"],
          ["potatobeetles", "fungusgnats"],
          ["potatobeetles", "carpenters"],
          ["mosquitoes", "potatobeetles"],
        ],
        moves: [
          null,
          { formation: "coil", entry: "helix", motion: "pendulum" },
          null,
          { entry: "fountain", motion: "dart" },
          null,
        ],
        amount: 1.7,
        onlyPrimary: false,
      },
      // The first hazard level: Seven takes the sprayer of the gardener, and one sick pest makes the next one sick.
      {
        id: "pest-control",
        pollen: POISON_POLLEN,
        kind: "hazard",
        hazard: "poison",
        form: "tomatoes",
      },
      // The orchid house: the froghoppers and their foam.
      {
        id: "orchid-house",
        pollen: 80,
        kind: "waves",
        form: "orchids",
        waves: [
          ["froghoppers"],
          ["hoverflies"],
          ["froghoppers", "potatobeetles"],
          ["woodants", "froghoppers"],
          ["froghoppers", "fungusgnats"],
        ],
        moves: [
          null,
          { formation: "lily", entry: "eight", motion: "breathe" },
          null,
          { entry: "zigzag", motion: "march" },
          null,
        ],
        amount: 1.25,
        onlyPrimary: false,
      },
      // The first mini boss: the Walking Leaf hides among the leaves that fall.
      { id: "walking-leaf", pollen: 90, kind: "boss", boss: "walkingleaf", form: "orchids" },
      {
        id: "leaf-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "pot", trick: "flip" },
        stock: STOCKS_OF_CHAPTER_6.second,
        form: "orchids",
        greeting: "veins",
      },
      // The cactus house: the mealybugs in their wax wool, carried by their ants.
      {
        id: "cactus-house",
        pollen: 80,
        kind: "waves",
        form: "cacti",
        waves: [
          ["mealybugs"],
          ["froghoppers"],
          ["mealybugs", "fungusgnats"],
          ["fireants", "potatobeetles"],
          ["mealybugs", "froghoppers"],
        ],
        moves: [
          { formation: "pillars", entry: "rain", motion: "sway" },
          null,
          { entry: "sides", motion: "split" },
          { entry: "corners", motion: "figure8" },
          { entry: "rise", motion: "dive" },
        ],
        amount: 1.15,
        onlyPrimary: false,
      },
      // The second hazard level: the drops on the glass of the roof focus the sun.
      { id: "midday-heat", pollen: HEAT_POLLEN, kind: "hazard", hazard: "heat", form: "cacti" },
      // The palm house: the owl butterflies with the eyes on their wings.
      {
        id: "palm-house",
        pollen: 80,
        kind: "waves",
        form: "palmhouse",
        waves: [
          ["owlbutterflies"],
          ["leafcutters"],
          ["owlbutterflies", "potatobeetles"],
          ["mealybugs", "owlbutterflies"],
          ["owlbutterflies", "froghoppers"],
        ],
        moves: [
          null,
          { formation: "windmill", entry: "burst", motion: "scatter" },
          null,
          { motion: "flyby" },
          null,
        ],
        amount: 0.75,
        onlyPrimary: false,
      },
      // The second mini boss: the Atlas Moth, with the heads of snakes on its wings.
      { id: "atlas-moth", pollen: 90, kind: "boss", boss: "atlasmoth", form: "palmhouse" },
      {
        id: "moth-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "pot", trick: "twist" },
        stock: STOCKS_OF_CHAPTER_6.third,
        form: "palmhouse",
        greeting: "dust",
      },
      // The bog bench: among the pitcher plants and the sundews.
      {
        id: "bog-bench",
        pollen: 80,
        kind: "waves",
        form: "carnivores",
        waves: [
          ["fungusgnats", "potatobeetles"],
          ["kamikazes"],
          ["froghoppers", "mealybugs"],
          ["owlbutterflies"],
          ["mealybugs", "fireants"],
        ],
        moves: [
          null,
          { formation: "fish", entry: "cascade", motion: "ripple" },
          { entry: "braid", motion: "swap" },
          null,
          { motion: "lanes" },
        ],
        amount: 1.0,
        onlyPrimary: false,
      },
      // The third hazard level: Seven feeds the swarms to the large hungry flytraps.
      {
        id: "feeding-time",
        pollen: FEEDING_POLLEN,
        kind: "hazard",
        hazard: "feeding",
        form: "carnivores",
      },
      // The jungle: the longest level, with nearly all guests of the chapter.
      {
        id: "jungle",
        pollen: 110,
        kind: "waves",
        form: "carnivores",
        waves: [
          ["owlbutterflies", "fungusgnats"],
          ["ants"],
          ["froghoppers", "potatobeetles"],
          ["mealybugs", "hoverflies"],
          ["owlbutterflies", "froghoppers"],
          ["mealybugs", "owlbutterflies", "fungusgnats"],
        ],
        moves: [
          null,
          { formation: "paperboat", entry: "whirlpool", motion: "tide" },
          null,
          { entry: "curls", motion: "sweep", own: { hoverflies: { entry: "heart" } } },
          null,
          { entry: "snake", motion: "bounce" },
        ],
        amount: 0.7,
        onlyPrimary: false,
      },
      // The last workshop, under the glass dome, just before the mantis.
      {
        id: "mantis-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 80, stand: "pot", trick: "loops" },
        stock: STOCKS_OF_CHAPTER_6.fourth,
        form: "dome",
        greeting: "prayer",
      },
      // The end boss of the chapter: the praying mantis on the crown of a large plant under the dome.
      { id: "praying-mantis", pollen: 150, kind: "boss", boss: "mantis", form: "dome" },
    ],
  },
  {
    // Chapter 7: the sunflower field at the harvest (Claude's plan, 2026-12-22). The ripe sunflowers are a tool of the
    // player. The way goes from the dew of the morning to the last light of the evening. See "Chapter 7" in CAMPAIGN.md.
    id: "chapter7",
    scene: "sunflowers",
    tougher: CHAPTER_7_TOUGHER,
    toughness: LATER_TOUGHNESS.chapter7,
    levels: [
      // The first level of the chapter: the fork of the drum, at the edge of the field.
      {
        id: "field-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "flower" },
        stock: STOCKS_OF_CHAPTER_7.first,
        form: "edge",
        greeting: "harvest",
        fork: DRUM_FORK,
      },
      // The edge of the field in the dew: the locusts come in rivers.
      {
        id: "morning-dew",
        pollen: 80,
        kind: "waves",
        form: "edge",
        waves: [
          ["locusts"],
          ["hoverflies"],
          ["locusts", "ants"],
          ["caterpillars", "hoverflies"],
          ["locusts", "kamikazes"],
        ],
        moves: [
          null,
          { formation: "daisy", entry: "carousel", motion: "breathe" },
          { entry: "sides", motion: "pendulum" },
          { entry: "rise", motion: "sweep" },
          { entry: "swoop", motion: "dive" },
        ],
        amount: 1.4,
        onlyPrimary: false,
      },
      // The long rows: the click beetles dive with their hard backs in front.
      {
        id: "long-rows",
        pollen: 80,
        kind: "waves",
        form: "rows",
        waves: [
          ["clickbeetles"],
          ["fireants"],
          ["clickbeetles", "hoverflies"],
          ["locusts", "carpenters"],
          ["clickbeetles", "ants"],
        ],
        moves: [
          null,
          { formation: "pillars", entry: "zigzag", motion: "march" },
          { entry: "heart", motion: "sway" },
          { entry: "corners", motion: "split" },
          { motion: "lanes" },
        ],
        amount: 1.2,
        onlyPrimary: false,
      },
      // The first hazard level: a combine harvester drives through the field.
      {
        id: "the-harvester",
        pollen: HARVESTER_POLLEN,
        kind: "hazard",
        hazard: "harvester",
        form: "rows",
      },
      // The big blossoms: the crab spiders lie in wait on the petals.
      {
        id: "big-blossoms",
        pollen: 80,
        kind: "waves",
        form: "blossoms",
        waves: [
          ["crabspiders"],
          ["hoverflies"],
          ["crabspiders", "locusts"],
          ["woodants", "clickbeetles"],
          ["crabspiders", "kamikazes"],
        ],
        moves: [
          null,
          { formation: "hourglass", entry: "braid", motion: "swap" },
          null,
          { entry: "cascade", motion: "ripple" },
          { entry: "burst", motion: "scatter" },
        ],
        amount: 1.0,
        onlyPrimary: false,
      },
      // The first mini boss: the Diva, a giant cicada, and her song.
      { id: "diva", pollen: 90, kind: "boss", boss: "diva", form: "blossoms" },
      {
        id: "diva-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "flower", trick: "flip" },
        stock: STOCKS_OF_CHAPTER_7.second,
        form: "blossoms",
        greeting: "encore",
      },
      // The crosswind: the only level with waves from the side. Seven flies to the right, and the enemies come with the wind.
      {
        id: "crosswind",
        pollen: 80,
        kind: "waves",
        form: "gale",
        view: "side",
        waves: [
          ["hoverflies"],
          ["locusts"],
          ["kamikazes"],
          ["locusts", "damselflies"],
          ["woodants"],
          ["hornets", "mosquitoes"],
        ],
        moves: [
          { formation: "wedge", entry: "snake", motion: "sweep" },
          null,
          { formation: "squads", entry: "helix", motion: "scatter" },
          null,
          { formation: "wings", entry: "pincer", motion: "tide" },
          null,
        ],
        amount: 1.7,
        onlyPrimary: false,
      },
      // The second hazard level: the toy pinwheel, and Seven drives it with his stones.
      {
        id: "the-pinwheel",
        pollen: PINWHEEL_POLLEN,
        kind: "hazard",
        hazard: "pinwheel",
        form: "wildflowers",
      },
      // The poppy strip: the robber flies aim at the place where Seven will be.
      {
        id: "poppy-strip",
        pollen: 80,
        kind: "waves",
        form: "wildflowers",
        waves: [
          ["robberflies"],
          ["leafcutters", "clickbeetles"],
          ["robberflies", "crabspiders"],
          ["locusts", "fireants"],
          ["robberflies", "hoverflies"],
        ],
        moves: [
          null,
          { entry: "loop", motion: "bounce" },
          null,
          { entry: "spiral", motion: "orbit" },
          { entry: "curls", motion: "figure8" },
        ],
        amount: 1.2,
        onlyPrimary: false,
      },
      // The second mini boss: the Black Biker, a giant carpenter bee.
      { id: "black-biker", pollen: 90, kind: "boss", boss: "blackbiker", form: "wildflowers" },
      {
        id: "biker-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "flower", trick: "twist" },
        stock: STOCKS_OF_CHAPTER_7.third,
        form: "wildflowers",
        greeting: "road",
      },
      // The stubble field in the heat of the afternoon: the cicadas sing on their stalks.
      {
        id: "stubble-field",
        pollen: 80,
        kind: "waves",
        form: "stubble",
        waves: [
          ["cicadas"],
          ["ants"],
          ["cicadas", "clickbeetles"],
          ["robberflies", "locusts"],
          ["cicadas", "fireants"],
        ],
        moves: [
          null,
          { formation: "windmill", entry: "fountain", motion: "tide" },
          null,
          null,
          { entry: "snake", motion: "pendulum" },
        ],
        amount: 0.9,
        onlyPrimary: false,
      },
      // The third hazard level, from the side: the wind rolls the round bales over the field.
      {
        id: "rolling-bales",
        pollen: BALES_POLLEN,
        kind: "hazard",
        hazard: "bales",
        form: "gale",
      },
      // The scarecrow: the longest level, with nearly all guests of the chapter.
      {
        id: "scarecrow",
        pollen: 110,
        kind: "waves",
        form: "scarecrow",
        waves: [
          ["locusts", "robberflies"],
          ["carpenters"],
          ["crabspiders", "clickbeetles"],
          ["cicadas", "mosquitoes"],
          ["clickbeetles", "hoverflies"],
          ["locusts", "cicadas", "robberflies"],
        ],
        moves: [
          null,
          { formation: "wedge", motion: "flyby" },
          null,
          null,
          { formation: "daisy", entry: "burst", motion: "breathe" },
          null,
        ],
        amount: 0.85,
        onlyPrimary: false,
      },
      // The last workshop, on the largest flower of the field, just before the knight.
      {
        id: "knight-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 80, stand: "flower", trick: "loops" },
        stock: STOCKS_OF_CHAPTER_7.fourth,
        form: "sunset",
        greeting: "lances",
      },
      // The end boss of the chapter: the Green Knight, a giant bush-cricket, in the last light of the evening.
      { id: "green-knight", pollen: 150, kind: "boss", boss: "greenknight", form: "sunset" },
    ],
  },
  {
    // Chapter 8: the cave (Claude's plan, 2026-12-23). The cocoons at the edges are a tool of the player, and a danger. The way
    // goes from the daylight at the mouth down to the web of the Great Weaver. See "Chapter 8" in CAMPAIGN.md.
    id: "chapter8",
    scene: "cave",
    tougher: CHAPTER_8_TOUGHER,
    levels: [
      // The first level of the chapter: the fork of the trigger, in the last daylight.
      {
        id: "cave-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "geode" },
        stock: STOCK_OF_CHAPTER_8,
        form: "mouth",
        greeting: "dark",
        fork: TRIGGER_FORK,
      },
      // The mouth of the cave: crowds of springtails flip through the air.
      {
        id: "cave-mouth",
        pollen: 80,
        kind: "waves",
        form: "mouth",
        waves: [
          ["springtails"],
          ["mosquitoes"],
          ["springtails", "ants"],
          ["fungusgnats", "hoverflies"],
          ["springtails", "kamikazes"],
        ],
        moves: [
          null,
          null,
          { entry: "corners", motion: "march" },
          { entry: "fountain", motion: "breathe" },
          { entry: "swoop", motion: "dive" },
        ],
        amount: 1.3,
        onlyPrimary: false,
      },
      // The dripstones: the cave crickets feel their way with long antennas, and leap when they find Seven.
      {
        id: "dripstones",
        pollen: 80,
        kind: "waves",
        form: "dripstones",
        waves: [
          ["cavecrickets"],
          ["carpenters"],
          ["cavecrickets", "springtails"],
          ["mealmoths", "mosquitoes"],
          ["cavecrickets", "ants"],
        ],
        moves: [
          null,
          { formation: "pillars", motion: "lanes" },
          null,
          null,
          { formation: "wedge", entry: "sides", motion: "pendulum" },
        ],
        amount: 1.1,
        onlyPrimary: false,
      },
      // The first hazard level: Seven plays an organ of stone.
      {
        id: "dripstone-organ",
        pollen: ORGAN_POLLEN,
        kind: "hazard",
        hazard: "organ",
        form: "dripstones",
      },
      // The crystal hall: the whip spiders strike from far away.
      {
        id: "crystal-hall",
        pollen: 80,
        kind: "waves",
        form: "crystals",
        waves: [
          ["whipspiders"],
          ["hoverflies"],
          ["whipspiders", "springtails"],
          ["woodants", "cavecrickets"],
          ["whipspiders", "kamikazes"],
        ],
        moves: [
          null,
          { formation: "daisy", entry: "carousel", motion: "swap" },
          null,
          { entry: "cascade", motion: "ripple" },
          { entry: "burst", motion: "scatter" },
        ],
        amount: 0.6,
        onlyPrimary: false,
      },
      // The first mini boss: the Blind Watchman. He hears the shots.
      { id: "blind-watchman", pollen: 90, kind: "boss", boss: "watchman", form: "crystals" },
      {
        id: "watchman-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "geode", trick: "flip" },
        stock: STOCK_OF_CHAPTER_8,
        form: "crystals",
        greeting: "watch",
      },
      // The silk gallery: the spitting spiders throw their glue.
      {
        id: "silk-gallery",
        pollen: 80,
        kind: "waves",
        form: "silk",
        waves: [
          ["spitters"],
          ["mealmoths", "hoverflies"],
          ["spitters", "springtails"],
          ["cellarspiders", "mosquitoes"],
          ["spitters", "fireants"],
        ],
        moves: [
          null,
          { entry: "braid", motion: "sweep" },
          null,
          null,
          { formation: "squads", entry: "pincer", motion: "split" },
        ],
        amount: 0.9,
        onlyPrimary: false,
      },
      // The second hazard level: curtains of glowing threads sink down.
      {
        id: "glowing-curtain",
        pollen: CURTAIN_POLLEN,
        kind: "hazard",
        hazard: "curtain",
        form: "glowthreads",
      },
      // The trapdoors: the ground is full of lids, and a spider waits under each one.
      {
        id: "trapdoors",
        pollen: 80,
        kind: "waves",
        form: "burrows",
        waves: [
          ["trapdoors"],
          ["ants"],
          ["trapdoors", "silverfish"],
          ["cavecrickets", "whipspiders"],
          ["trapdoors", "leafcutters"],
        ],
        moves: [
          null,
          { formation: "windmill", entry: "curls", motion: "tide" },
          null,
          null,
          { formation: "wedge", entry: "snake", motion: "figure8" },
        ],
        amount: 0.65,
        onlyPrimary: false,
      },
      // The second mini boss: the Count, a bat in its cape.
      { id: "the-count", pollen: 90, kind: "boss", boss: "count", form: "roost" },
      {
        id: "count-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "geode", trick: "twist" },
        stock: STOCK_OF_CHAPTER_8,
        form: "roost",
        greeting: "cape",
      },
      // The black lake: guests of the water that never saw the sun.
      {
        id: "black-lake",
        pollen: 80,
        kind: "waves",
        form: "lake",
        waves: [
          ["whirligigs"],
          ["anopheles"],
          ["divingbeetles", "springtails"],
          ["fireflies"],
          ["whirligigs", "kamikazes"],
        ],
        moves: [null, null, null, null, { entry: "zigzag", motion: "swap" }],
        amount: 1.2,
        onlyPrimary: false,
      },
      // The third hazard level: only the echo of the stones shows what is there.
      { id: "the-echo", pollen: ECHO_POLLEN, kind: "hazard", hazard: "echo", form: "lake" },
      // The larder of the Great Weaver: the longest level, with nearly all guests of the chapter.
      {
        id: "the-larder",
        pollen: 110,
        kind: "waves",
        form: "larder",
        waves: [
          ["spitters", "springtails"],
          ["carpenters"],
          ["whipspiders", "springtails"],
          ["mothers", "mosquitoes"],
          ["trapdoors", "fungusgnats"],
          ["spitters", "cavecrickets", "springtails"],
        ],
        moves: [null, { formation: "hourglass", motion: "flyby" }, null, null, null, null],
        amount: 0.4,
        onlyPrimary: false,
      },
      // The last workshop, at the edge of her shaft.
      {
        id: "weaver-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 80, stand: "geode", trick: "loops" },
        stock: STOCK_OF_CHAPTER_8,
        form: "lair",
        greeting: "thread",
      },
      // The end boss of the chapter: the Great Weaver in the middle of her web.
      { id: "great-weaver", pollen: 150, kind: "boss", boss: "greatweaver", form: "lair" },
    ],
  },
  {
    // Chapter 9: the autumn garden (Claude's plan, 2026-12-23). The chestnut husks at the edges are a tool of the player. The
    // way goes from a golden day in October to the first night with frost. See "Chapter 9" in CAMPAIGN.md.
    id: "chapter9",
    scene: "autumn",
    tougher: CHAPTER_9_TOUGHER,
    levels: [
      // The first level of the chapter: a plain workshop under the apple trees, until the gift of the chapter is clear.
      {
        id: "autumn-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "pumpkin" },
        stock: STOCK_OF_CHAPTER_9,
        form: "orchard",
        greeting: "cider",
      },
      // Windfall: the red admirals drank from the old fruit. They reel, and so do their shots.
      {
        id: "windfall",
        pollen: 80,
        kind: "waves",
        form: "orchard",
        waves: [
          ["admirals"],
          ["hoverflies"],
          ["admirals", "ants"],
          ["harlequins"],
          ["admirals", "leafcutters"],
        ],
        moves: [
          null,
          { formation: "daisy", entry: "carousel", motion: "breathe" },
          { entry: "fountain", motion: "sway" },
          null,
          { formation: "wedge", entry: "swoop", motion: "dive" },
        ],
        amount: 1.2,
        onlyPrimary: false,
      },
      // Under the oak: the acorn weevils bore their snout into the ground and spin.
      {
        id: "under-the-oak",
        pollen: 80,
        kind: "waves",
        form: "oak",
        waves: [
          ["acornweevils"],
          ["woodants"],
          ["acornweevils", "hoverflies"],
          ["stinkbugs", "mosquitoes"],
          ["acornweevils", "fireants"],
        ],
        moves: [
          null,
          { formation: "chevrons", motion: "flyby" },
          { entry: "heart", motion: "orbit" },
          null,
          { formation: "squads", entry: "pincer", motion: "scatter" },
        ],
        amount: 1.1,
        onlyPrimary: false,
      },
      // The first hazard level: the wind shakes the chestnut tree.
      {
        id: "chestnut-rain",
        pollen: CHESTNUTS_POLLEN,
        kind: "hazard",
        hazard: "chestnuts",
        form: "chestnuts",
      },
      // The ivy wall: the ivy bees hold on to each other in a rolling ball.
      {
        id: "ivy-wall",
        pollen: 80,
        kind: "waves",
        form: "ivy",
        waves: [
          ["ivybees"],
          ["carpenters"],
          ["ivybees", "admirals"],
          ["hornets", "mosquitoes"],
          ["ivybees", "kamikazes"],
        ],
        moves: [
          null,
          { formation: "wings", entry: "braid", motion: "tide" },
          null,
          null,
          { entry: "corners", motion: "split" },
        ],
        amount: 1.0,
        onlyPrimary: false,
      },
      // The first mini boss: the Drillmaster, a giant wood wasp, on his pile of logs.
      { id: "drillmaster", pollen: 90, kind: "boss", boss: "drillmaster", form: "woodpile" },
      {
        id: "drill-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "pumpkin", trick: "flip" },
        stock: STOCK_OF_CHAPTER_9,
        form: "woodpile",
        greeting: "sawdust",
      },
      // The pumpkin patch: the crane flies throw off their legs.
      {
        id: "pumpkin-patch",
        pollen: 80,
        kind: "waves",
        form: "pumpkins",
        waves: [
          ["craneflies"],
          ["ants"],
          ["craneflies", "acornweevils"],
          ["ivybees", "leafcutters"],
          ["craneflies", "carpenters"],
        ],
        moves: [
          null,
          { formation: "windmill", entry: "curls", motion: "swap" },
          null,
          { entry: "cascade", motion: "march" },
          { formation: "pillars", entry: "zigzag", motion: "pendulum" },
        ],
        amount: 1.1,
        onlyPrimary: false,
      },
      // The second hazard level: Seven steers a kite with his stones.
      { id: "the-kite", pollen: KITE_POLLEN, kind: "hazard", hazard: "kite", form: "meadow" },
      // The morning fog: a mix of the guests.
      {
        id: "morning-fog",
        pollen: 80,
        kind: "waves",
        form: "fog",
        waves: [
          ["admirals", "craneflies"],
          ["kamikazes"],
          ["fireflies"],
          ["ivybees", "hoverflies"],
          ["acornweevils", "mosquitoes"],
        ],
        moves: [
          null,
          { formation: "hourglass", entry: "helix", motion: "ripple" },
          null,
          { entry: "loop", motion: "bounce" },
          null,
        ],
        amount: 1.0,
        onlyPrimary: false,
      },
      // The second mini boss: the Fog Crow. Her shade comes first.
      { id: "fog-crow", pollen: 90, kind: "boss", boss: "fogcrow", form: "fog" },
      {
        id: "crow-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 110, stand: "pumpkin", trick: "twist" },
        stock: STOCK_OF_CHAPTER_9,
        form: "fog",
        greeting: "feathers",
      },
      // A cold night: the dust of the winter moths freezes to stars of ice.
      {
        id: "cold-night",
        pollen: 80,
        kind: "waves",
        form: "frost",
        waves: [
          ["wintermoths"],
          ["carpenters"],
          ["wintermoths", "craneflies"],
          ["fireflies", "hoverflies"],
          ["wintermoths", "woodants"],
        ],
        moves: [
          null,
          { formation: "coil", entry: "spiral", motion: "sweep" },
          null,
          { entry: "rise", motion: "figure8" },
          { formation: "wedge", motion: "lanes" },
        ],
        amount: 0.75,
        onlyPrimary: false,
      },
      // The third hazard level: ice grows into the field.
      { id: "first-frost", pollen: FROST_POLLEN, kind: "hazard", hazard: "frost", form: "frost" },
      // The last feast: the longest level, with nearly all guests of the chapter.
      {
        id: "last-feast",
        pollen: 110,
        kind: "waves",
        form: "feast",
        waves: [
          ["admirals", "acornweevils"],
          ["fireants"],
          ["ivybees", "craneflies"],
          ["wintermoths", "hornets"],
          ["harlequins", "hoverflies"],
          ["admirals", "ivybees", "wintermoths"],
        ],
        moves: [
          null,
          { formation: "wheels", entry: "whirlpool", motion: "breathe" },
          null,
          null,
          { entry: "burst", motion: "dart" },
          null,
        ],
        amount: 0.8,
        onlyPrimary: false,
      },
      // The last workshop, at the edge of the great heap of leaves.
      {
        id: "thorn-workshop",
        pollen: 0,
        kind: "workshop",
        shop: { x: 480, y: 80, stand: "pumpkin", trick: "loops" },
        stock: STOCK_OF_CHAPTER_9,
        form: "leafpile",
        greeting: "thorns",
      },
      // The end boss of the chapter: the Thorn King, a giant hedgehog. He sleeps under the leaves.
      { id: "thorn-king", pollen: 150, kind: "boss", boss: "thornking", form: "leafpile" },
    ],
  },
];

/** All levels of the campaign in their order, with their part. */
export const CAMPAIGN_LEVELS: { part: CampaignPart; level: CampaignLevel }[] = CAMPAIGN.flatMap(
  (part) => part.levels.map((level) => ({ part, level })),
);

/**
 * True if the drops come by chance in this level: after the level that teaches them (its lesson has the step "catch").
 * Before it, the player does not know them yet. The level that teaches them has only its own drop (the user's wish:
 * one rush in the tutorial level is enough).
 */
export function dropsIn(level: CampaignLevel): boolean {
  const teaches = CAMPAIGN_LEVELS.findIndex(
    ({ level: one }) => one.kind === "lesson" && one.steps.some((step) => step.kind === "catch"),
  );
  return CAMPAIGN_LEVELS.findIndex(({ level: one }) => one.id === level.id) > teaches;
}

/**
 * The factor of the drops that come by chance in this level (`round.drops`): 0 before the player knows them
 * (`dropsIn()`).
 */
export function dropFactorIn(level: CampaignLevel): number {
  if (!dropsIn(level)) return 0;
  return level.kind === "boss" ? (level.drops ?? 1) : 1;
}

/**
 * The weapons of Seven in the campaign: always the "Kernspucker". The special weapons are in the progress (`specials`).
 * The campaign has no gas (`gas`): the user removed it on 2026-12-10, for now. The free play keeps it.
 */
export const CAMPAIGN_WEAPONS: { primary: PrimaryWeapon; gas: boolean } = {
  primary: "seeds",
  gas: false,
};

/** The progress at the start: no level won, and no pollen. The data file keeps the progress (`schema.ts`). */
export const NEW_PROGRESS: CampaignProgress = {
  cleared: [],
  pollen: 0,
  upgrades: NO_UPGRADES,
  spots: PLAYER.spots,
  forks: NO_FORKS,
  ways: {},
  specials: START_SPECIALS,
  powers: {},
  talismans: NO_TALISMANS,
  gifts: [],
  shelf: null,
  seenTalismans: [],
  earned: {},
  bonuses: { noDamage: [], allPollen: [] },
};

/** The most steps of each upgrade that the workshops among these levels sell. */
function upgradesSoldIn(levels: CampaignLevel[]): Upgrades {
  const shops = levels.filter((level) => level.kind === "workshop");
  return UPGRADE_NAMES.reduce<Upgrades>(
    (most, name) => ({
      ...most,
      [name]: Math.max(0, ...shops.map(({ stock }) => stock.upgrades[name])),
    }),
    NO_UPGRADES,
  );
}

/** The progress with a way that Seven owns and uses, at its first step. */
function withOwnWay(progress: CampaignProgress, way: ForkWay): CampaignProgress {
  return {
    ...progress,
    ways: { ...progress.ways, [way]: 1 },
    forks: withWay(progress.forks, way),
  };
}

/** The first way of each fork in the workshops of these levels, in their order. */
function firstWays(levels: readonly CampaignLevel[]): ForkWay[] {
  return levels.flatMap((level) =>
    level.kind === "workshop" && level.fork !== undefined ? [level.fork.ways[0]] : [],
  );
}

/** The progress with the gifts of the workshops of these levels, in their order: of two gifts, the first one. */
function withGifts(progress: CampaignProgress, levels: readonly CampaignLevel[]): CampaignProgress {
  return levels.reduce(
    (now, level) =>
      (level.kind === "workshop" ? (level.gifts ?? []) : []).slice(0, 1).reduce(withGift, now),
    progress,
  );
}

/**
 * The progress of a player who won all levels before this level, with no pollen: for tests of a later level. From the
 * parts before its part, he has all upgrades. In the part of the level, he has bought nothing. He has the first way of each
 * fork that he passed and each gift: no player can pass a fork without a way.
 */
export function progressBefore(id: LevelId): CampaignProgress {
  const index = Math.max(
    CAMPAIGN_LEVELS.findIndex(({ level }) => level.id === id),
    0,
  );
  const part = CAMPAIGN_LEVELS[index]?.part;
  const before = CAMPAIGN_LEVELS.slice(0, index);
  const past = before.filter((entry) => entry.part !== part).map(({ level }) => level);
  const levels = before.map(({ level }) => level);
  const progress = firstWays(levels).reduce<CampaignProgress>(withOwnWay, {
    ...NEW_PROGRESS,
    cleared: levels.map(({ id: won }) => won),
    upgrades: upgradesSoldIn(past),
    specials: START_SPECIALS,
  });
  return withGifts(progress, levels);
}

/**
 * The progress of a player who won all levels (`?campaign=all`): for tests of the whole map. The workshops are closed
 * then, so he has all their upgrades, the first way of each fork and all gifts.
 */
export function progressOfAll(): CampaignProgress {
  const all: CampaignProgress = {
    ...NEW_PROGRESS,
    cleared: [...LEVEL_IDS],
    specials: START_SPECIALS,
    // All pollen of each second level: the map shows both marks.
    earned: Object.fromEntries(
      CAMPAIGN_LEVELS.filter((_, index) => index % 2 === 0).map(({ level }) => [
        level.id,
        mostPollenOf(level),
      ]),
    ),
    upgrades: upgradesSoldIn(CAMPAIGN_LEVELS.map(({ level }) => level)),
  };
  const levels = CAMPAIGN_LEVELS.map(({ level }) => level);
  return withGifts(firstWays(levels).reduce<CampaignProgress>(withOwnWay, all), levels);
}

/**
 * This progress with all things that the workshops sell, on their last step (`?owned=all`): for a look at a workshop where
 * nothing is left to buy. Two talismans lie on its shelf: one that he wears and one that he does not.
 */
export function withAllOwned(progress: CampaignProgress): CampaignProgress {
  const specials = [
    ...new Set(
      CAMPAIGN_LEVELS.flatMap(({ level }) =>
        level.kind === "workshop" ? level.stock.specials : [],
      ),
    ),
  ];
  const gifted = GIFTS.reduce(withGift, progress);
  return {
    ...gifted,
    upgrades: progressOfAll().upgrades,
    ways: Object.fromEntries(FORK_WAYS.map((way) => [way, wayStepsOf(forkOf(way).id)])),
    specials: { ...gifted.specials, owned: specials },
    powers: Object.fromEntries(specials.map((special) => [special, SPECIAL.featureStep])),
    talismans: { owned: [...TALISMANS], worn: ["clover", "amber", "cherries"], places: 3 },
    shelf: ["clover", "thistle"],
    seenTalismans: [...TALISMANS],
  };
}

/** The next level to play: the first level that the player has not won. Null after the last level. */
export function nextLevel(progress: CampaignProgress): CampaignLevel | null {
  return CAMPAIGN_LEVELS.find(({ level }) => !progress.cleared.includes(level.id))?.level ?? null;
}

/**
 * The levels that the map shows: the levels that the player won, and the next level. He can play them
 * (`canPlay()`), but not a closed one (`isClosed()`).
 */
export function openLevels(progress: CampaignProgress): CampaignLevel[] {
  const next = nextLevel(progress);
  return CAMPAIGN_LEVELS.map(({ level }) => level).filter(
    (level) => level === next || progress.cleared.includes(level.id),
  );
}

/**
 * True for a workshop that the player visited and for a boss that he beat: both come only one time (the user's wishes,
 * 2026-12-12). The other levels he plays again for the pollen that he missed.
 */
export function isClosed(level: CampaignLevel, progress: CampaignProgress): boolean {
  return (
    (level.kind === "workshop" || level.kind === "boss") && progress.cleared.includes(level.id)
  );
}

/** True if the player can play the level: the next one, or again a level that he won and that is not closed. */
export function canPlay(level: CampaignLevel, progress: CampaignProgress): boolean {
  return openLevels(progress).includes(level) && !isClosed(level, progress);
}

/** The level that the map shows: the chosen level, or after the last level the last level. */
export function shownLevel(level: CampaignLevel | null): CampaignLevel | undefined {
  return level ?? CAMPAIGN_LEVELS.at(-1)?.level;
}

/** The parts in which the player can play a level now (see `openLevels()`), in their order. */
export function openParts(progress: CampaignProgress): CampaignPart[] {
  const open = openLevels(progress);
  return CAMPAIGN.filter((part) => part.levels.some((level) => open.includes(level)));
}

/**
 * The level that the map shows when the player goes to a part: the next level if it is in the part, else the last
 * level of the part that the player can play.
 */
export function levelToShowIn(
  part: CampaignPart,
  progress: CampaignProgress,
): CampaignLevel | undefined {
  const next = nextLevel(progress);
  if (next !== null && part.levels.includes(next)) return next;
  return part.levels.filter((level) => canPlay(level, progress)).at(-1);
}

/**
 * The workshop at the start of a chapter: its first level (the fork workshop; in chapters 3 and 6, it has a gift in place of the fork), or null.
 * The tutorial starts with a lesson.
 */
export function chapterWorkshop(part: CampaignPart): CampaignLevel | null {
  const [first] = part.levels;
  return first?.kind === "workshop" ? first : null;
}

/**
 * The number of workshops of its part up to this level, without the workshop at the start of the chapter
 * (`chapterWorkshop()`). A workshop counts itself: with each of them, the fight gets a variation of its music (the user's
 * wish, 2026-12-13), and the workshop already plays it (2026-12-23).
 */
export function workshopsUpTo(level: CampaignLevel): number {
  const part = partOf(level);
  const start = chapterWorkshop(part);
  return part.levels
    .slice(0, part.levels.indexOf(level) + 1)
    .filter((entry) => entry.kind === "workshop" && entry !== start).length;
}

/**
 * The most steps of each thing that the workshops before this level sold, in the order of the campaign (`newsOf()`). At a fork,
 * the player saw both ways on the cards of the choice: they count as sold before. Null if no workshop before this level sold
 * a thing: there, all things are new.
 */
export function soldBefore(level: CampaignLevel): Sold | null {
  const index = CAMPAIGN_LEVELS.findIndex((entry) => entry.level === level);
  if (index < 0) throw new Error(`The level ${level.id} is not in the campaign.`);
  const before = CAMPAIGN_LEVELS.slice(0, index).flatMap((entry) =>
    entry.level.kind === "workshop" ? [soldIn(entry.level.stock)] : [],
  );
  if (Object.keys(soldInAll(before)).length === 0) return null;
  const choice: Sold =
    level.kind === "workshop" && level.fork !== undefined
      ? Object.fromEntries(level.fork.ways.map((way) => [way, 1]))
      : {};
  return soldInAll([...before, choice]);
}

/** The moves of the blocks of a wave of a level, or null for the classic block that sways. */
export function movesOfWave(level: CampaignLevel, index: number): WaveMoves | null {
  return level.kind === "waves" ? (level.moves?.[index] ?? null) : null;
}

/** The form of the scene of a level, or null: the scene of its part as it is (see `SCENE_FORMS`). */
export function formOf(level: CampaignLevel): SceneForm | null {
  return level.kind === "lesson" ? null : (level.form ?? null);
}

/** The number of the chapter of a level: 0 for the tutorial (`PART_IDS`). */
export function chapterOf(level: CampaignLevel): number {
  return PART_IDS.indexOf(partOf(level).id);
}

/** The part of a level. */
export function partOf(level: CampaignLevel): CampaignPart {
  const found = CAMPAIGN_LEVELS.find((entry) => entry.level === level);
  if (found === undefined) throw new Error(`The level ${level.id} is not in the campaign.`);
  return found.part;
}

/**
 * The highest fire power that Seven can have at the end of the part of this level: the workshop shows it. The tutorial
 * sells no fire power: there, it is the highest one of the next part.
 */
export function highestFirePower(level: CampaignLevel): number {
  const part = CAMPAIGN.indexOf(partOf(level));
  const soldUpTo = (last: number) =>
    upgradesSoldIn(CAMPAIGN.slice(0, last + 1).flatMap(({ levels }) => levels)).strength;
  return 1 + (soldUpTo(part) || soldUpTo(part + 1));
}

/** The two bonuses of a won level, in grains. Each one is 0 if Seven did not earn it. */
export type Bonuses = {
  /** A part of the pollen that he collected, if he took no damage (`NO_DAMAGE_BONUS`). */
  noDamage: number;
  /**
   * A part of the pollen of the level, if he collected all of it (`ALL_POLLEN_BONUS`). A boss fight has no such bonus
   * (the user's wish, 2026-12-12).
   */
  allPollen: number;
};

/** The bonuses of a won level in which Seven collected `pollen` grains. */
export function bonusesOf(level: CampaignLevel, pollen: number, hurt: boolean): Bonuses {
  return {
    noDamage: hurt ? 0 : Math.round(pollen * NO_DAMAGE_BONUS),
    allPollen:
      level.kind !== "boss" && pollen >= level.pollen
        ? Math.round(level.pollen * ALL_POLLEN_BONUS)
        : 0,
  };
}

/** The pollen of a won level with its bonuses. */
function withBonuses(level: CampaignLevel, pollen: number, hurt: boolean): number {
  const { noDamage, allPollen } = bonusesOf(level, pollen, hurt);
  return pollen + noDamage + allPollen;
}

/** The most pollen that a level gives: all its pollen and both bonuses. */
export function mostPollenOf(level: CampaignLevel): number {
  return withBonuses(level, level.pollen, false);
}

/** True if Seven has all pollen that this level gives: there is nothing more to earn. A workshop has none. */
export function hasAllPollen(progress: CampaignProgress, level: CampaignLevel): boolean {
  return level.pollen > 0 && (progress.earned[level.id] ?? 0) >= mostPollenOf(level);
}

/**
 * The new grains of a won level: its pollen and its bonuses, without the grains that Seven earned in the level before. A
 * level gives its pollen only one time: a new try gives only what he missed (the sums of the levels are fixed).
 */
export function newPollen(
  progress: CampaignProgress,
  level: CampaignLevel,
  pollen: number,
  hurt: boolean,
): number {
  return Math.max(withBonuses(level, pollen, hurt) - (progress.earned[level.id] ?? 0), 0);
}

/**
 * The grains that the pollen pouch (`TALISMAN.pouch`) adds to the `gain` of a won level. They do not count in `earned`: the
 * level still gives its own pollen only one time.
 */
export function pouchPollen(progress: CampaignProgress, gain: number): number {
  return progress.talismans.worn.includes("pouch") ? Math.round(gain * TALISMAN.pouch.extra) : 0;
}

/**
 * The grains that the thistle head (`TALISMAN.thistle`) adds to the `gain` of a won level. As the grains of the pouch, they
 * do not count in `earned`.
 */
export function thistlePollen(progress: CampaignProgress, gain: number): number {
  return progress.talismans.worn.includes("thistle")
    ? Math.round(gain * TALISMAN.thistle.pollen)
    : 0;
}

/**
 * The pollen of Seven while he plays a level: what he has, and the grains of this game that he does not have yet. The
 * bonuses come only at the end.
 */
export function pollenInGame(
  progress: CampaignProgress,
  level: CampaignLevel,
  pollen: number,
): number {
  return progress.pollen + Math.max(pollen - (progress.earned[level.id] ?? 0), 0);
}

/**
 * The heart that the boss of a level drops (`BOSS_HEARTS`): the end boss of a part gives Seven all his spots back for
 * the next chapter, a mini boss gives one spot (the user's wishes, 2026-12-12). Null in a level without a boss.
 */
export function heartOf(level: CampaignLevel): BossHeart | null {
  if (level.kind !== "boss") return null;
  return partOf(level).levels.at(-1) === level ? "heart" : "little-heart";
}

/**
 * The progress after a won level: the level counts as won, Seven keeps its new pollen (`newPollen()`) with the grains of
 * his talismans (`pouchPollen()`, `thistlePollen()`), and the spots with which his next level starts
 * (`startSpots()`). The map keeps the bonuses that he got in it (`bonusesWon()`).
 */
export function progressAfterWin(
  progress: CampaignProgress,
  level: CampaignLevel,
  pollen: number,
  hurt: boolean,
  spots: number,
  difficulty: Difficulty = DEFAULT_DIFFICULTY,
): CampaignProgress {
  const cleared = progress.cleared.includes(level.id)
    ? progress.cleared
    : [...progress.cleared, level.id];
  const gain = newPollen(progress, level, pollen, hurt);
  return {
    ...progress,
    cleared,
    pollen: progress.pollen + gain + pouchPollen(progress, gain) + thistlePollen(progress, gain),
    earned:
      gain === 0
        ? progress.earned
        : { ...progress.earned, [level.id]: (progress.earned[level.id] ?? 0) + gain },
    spots: startSpots(difficulty, spots),
    bonuses: withBonusesWon(progress.bonuses, level, pollen, hurt),
  };
}

/** The bonuses of the map: the ids of the levels in which Seven got each bonus (`CampaignProgress.bonuses`). */
type BonusLists = CampaignProgress["bonuses"];

/** The list of the bonuses with this level in it, if it is not there yet. */
function withLevel(list: readonly string[], id: string): string[] {
  return list.includes(id) ? [...list] : [...list, id];
}

/**
 * The lists of the bonuses after a won level: a bonus counts when it gave pollen, as on the screen after the level
 * (a lit symbol there is a lit symbol on the map). A workshop has no bonus.
 */
function withBonusesWon(
  lists: BonusLists,
  level: CampaignLevel,
  pollen: number,
  hurt: boolean,
): BonusLists {
  if (level.kind === "workshop") return lists;
  const { noDamage, allPollen } = bonusesOf(level, pollen, hurt);
  return {
    noDamage: noDamage > 0 ? withLevel(lists.noDamage, level.id) : lists.noDamage,
    allPollen: allPollen > 0 ? withLevel(lists.allPollen, level.id) : lists.allPollen,
  };
}

/**
 * The bonuses that Seven got in a level at least once, for the map (the user's wish, 2026-12-15). A level that gave all its
 * pollen gave both: only one game with both bonuses gives that sum (also from a file of before version 14). A boss fight
 * has no bonus for all pollen.
 */
export function bonusesWon(
  progress: CampaignProgress,
  level: CampaignLevel,
): { noDamage: boolean; allPollen: boolean } {
  const complete = hasAllPollen(progress, level);
  return {
    noDamage: complete || progress.bonuses.noDamage.includes(level.id),
    allPollen: level.kind !== "boss" && (complete || progress.bonuses.allPollen.includes(level.id)),
  };
}

/** True while the player can skip the tutorial: he has not won all its levels. */
export function canSkipTutorial({ cleared }: CampaignProgress): boolean {
  return tutorialLevels().some((level) => !cleared.includes(level.id));
}

/**
 * The pollen that Seven has at least after he skips the tutorial (the user, 2026-12-13): a start for his first
 * upgrade. (The cheapest one costs 90.)
 */
export const SKIP_POLLEN = 50;

/**
 * The progress after the player skips the tutorial: all its levels count as won, without their pollen. He can still play
 * them on the map and earn it, but not its workshop and its boss (`isClosed()`). He starts chapter 1 with all spots, as
 * with the heart of its boss, and with at least `SKIP_POLLEN` pollen. He keeps his silk bomb (`START_SPECIALS`).
 */
export function progressAfterSkip(progress: CampaignProgress): CampaignProgress {
  const missing = tutorialLevels().filter((level) => !progress.cleared.includes(level.id));
  return {
    ...progress,
    cleared: [...progress.cleared, ...missing.map((level) => level.id)],
    pollen: Math.max(progress.pollen, SKIP_POLLEN),
    spots: PLAYER.spots,
  };
}

/** The levels of the tutorial: the first part of the campaign. */
function tutorialLevels(): CampaignLevel[] {
  return CAMPAIGN.filter((part) => part.id === "tutorial").flatMap((part) => part.levels);
}

/** True if Seven has only his primary weapon in the level: no gas and no special weapon. */
export function onlyPrimaryIn(level: CampaignLevel): boolean {
  switch (level.kind) {
    case "waves":
    case "lesson":
      return level.onlyPrimary;
    case "hazard":
    case "boss":
    case "workshop":
      return false;
  }
}

/** The view of a hazard: most play from the front. */
export function viewOfHazard(hazard: Hazard): FieldView {
  return SIDE_HAZARDS.includes(hazard) ? "side" : "front";
}

/** The view of a level: from the front, or from the side. */
export function viewOfLevel(level: CampaignLevel): FieldView {
  switch (level.kind) {
    case "waves":
      return level.view ?? "front";
    case "hazard":
      return viewOfHazard(level.hazard);
    case "lesson":
    case "boss":
    case "workshop":
      return "front";
  }
}

/** The waves of lists of choices of the enemies, with an amount. */
function choiceWaves(waves: EnemyChoice[][], amount: number): Wave[] {
  return waves.map((choices) => waveOfChoices(choices, amount));
}

/** A wave whose flying ants do not spit. */
function calmed(wave: Wave): Wave {
  return wave.ants === undefined ? wave : { ...wave, ants: { ...wave.ants, calm: true } };
}

/** The speed of the water in the wild brook: there, the dead leaves and the water scorpions drift faster than in the pond. */
const BROOK_FLOW = 135;

/**
 * The waves of a level, in their order: the waves of its choices of the enemies, or its boss. In the cellar, they have the
 * lamps of its form, in the greenhouse its flytraps, and in the sunflower field (and at two places of the forest) its ripe heads. In
 * the cave, they have its cocoons. In the autumn garden, they have its chestnut husks.
 */
export function wavesOfLevel(level: CampaignLevel): Wave[] {
  const boss = level.kind === "boss";
  const { scene } = partOf(
    CAMPAIGN_LEVELS.find((one) => one.level.id === level.id)?.level ?? level,
  );
  return plainWavesOf(level).map((wave) =>
    withPlaceThings(wave, scene, formOf(level), { boss, plain: level.kind === "waves" }),
  );
}

function plainWavesOf(level: CampaignLevel): Wave[] {
  switch (level.kind) {
    case "waves":
      return choiceWaves(level.waves, level.amount).map((wave, index) => {
        const moves = movesOfWave(level, index);
        const ran = withCrawlers(wave, level.crawlers?.[index] ?? {});
        const moved = moves === null ? ran : withMoves(ran, moves);
        if (level.form === "brook" && moved.waterscorpions !== undefined)
          return { ...moved, waterscorpions: { ...moved.waterscorpions, flow: BROOK_FLOW } };
        return level.roof === true ? { ...moved, cavein: ROOF.waves } : moved;
      });
    case "lesson": {
      const waves = choiceWaves(level.waves, level.amount);
      return level.calm ? waves.map(calmed) : waves;
    }
    case "hazard":
      return [hazardWave(level)];
    case "boss":
      return [
        level.form === "anthill" ? gathering(BOSS_WAVES[level.boss]) : BOSS_WAVES[level.boss],
      ];
    case "workshop":
      return [];
  }
}

/** The wave of a hazard level: the rain lasts as long as its level says, each other hazard has its own wave. */
function hazardWave(level: Extract<CampaignLevel, { kind: "hazard" }>): Wave {
  return level.hazard === "rain"
    ? { rain: { seconds: level.seconds } }
    : waveOfHazard(level.hazard);
}

/** The wave of each hazard. The rain is not here: it lasts as long as its level says. */
const HAZARD_WAVES: Record<Exclude<Hazard, "rain">, Wave> = {
  nuptial: { nuptial: { swarms: NUPTIAL.swarms } },
  honey: { honey: { passes: HONEY.passes } },
  flood: { flood: { rafts: FLOOD.rafts, jets: FLOOD.jets } },
  puffballs: { puffballs: { balls: PUFFBALLS.balls, gusts: PUFFBALLS.gusts } },
  eggs: { eggThieves: { thieves: EGG_THIEVES.thieves } },
  rollers: { rollers: { balls: ROLLERS.balls, pins: ROLLERS.pins } },
  bottles: { bottles: { sections: BOTTLES.sections } },
  swatter: { swatter: { swats: SWATTER.swats, flies: SWATTER.flies } },
  popcorn: { popcorn: { kernels: POPCORN.kernels, rattles: POPCORN.rattles } },
  pearl: { pearl: { pictures: PEARL.pictures } },
  coal: { coal: { loads: COAL.loads }, lamps: COAL_LAMPS },
  frog: {
    frog: { visits: FROG.visits, swarms: FROG.swarms, nuts: FROG.nuts, baits: FROG.baits },
  },
  storm: {
    storm: {
      plants: STORM.plants,
      strikes: STORM.strikes,
      clegs: STORM.clegs,
      gusts: STORM.gusts,
    },
  },
  // Both bring their own light: the bulbs over the traps are brighter, and the candles are the lamps.
  mousetraps: {
    mousetraps: { stretches: MOUSETRAPS.stretches, finale: MOUSETRAPS.finale },
    lamps: MOUSETRAPS.lamps,
  },
  candles: {
    candles: {
      moths: CANDLES.moths,
      drafts: CANDLES.drafts,
      drops: CANDLES.drops,
      chimes: CANDLES.chimes,
      gust: CANDLES.gust,
    },
    lamps: CANDLES.lamps,
  },
  // The large hungry flytraps stand at the edges: the wave brings them.
  feeding: {
    feeding: { swarms: FEEDING.swarms, goal: FEEDING.goal },
    flytraps: FEEDING.traps,
  },
  poison: { poison: { guests: POISON.guests, cans: POISON.cans } },
  heat: { heat: { drops: HEAT.drops, guests: HEAT.guests, noon: HEAT.noon } },
  // The wheel is the toy of the level: no ripe heads.
  pinwheel: {
    pinwheel: { crowds: PINWHEEL.crowds, winds: PINWHEEL.winds, goal: PINWHEEL.goal },
    seedheads: NO_SEEDHEADS,
  },
  harvester: { harvester: HARVESTER_GUESTS },
  // The bales bring their wasps: the wave needs their group, with no nest and no wasp of its own.
  bales: {
    bales: { bales: BALES.bales, guests: BALES.guests },
    wasps: { nests: 0, wasps: 0, top: 300 },
  },
  organ: { organ: { crowds: ORGAN.crowds, drops: ORGAN.drops, spikes: ORGAN.spikes } },
  curtain: { glowCurtain: { curtains: GLOW_CURTAINS, crowds: CURTAIN_CROWDS } },
  echo: { echoLake: { rows: ECHO_ROWS, olms: ECHO_OLMS, crowds: ECHO_CROWDS } },
  chestnuts: {
    chestnuts: {
      gusts: CHESTNUTS.gusts,
      feasts: CHESTNUTS.feasts,
      guests: CHESTNUTS.guests,
      goal: CHESTNUTS.goal,
    },
  },
  kite: { kite: { crowds: KITE.crowds, gusts: KITE.gusts, moths: KITE.moths } },
  frost: { frost: { guests: FROST.guests, waves: FROST.waves, warm: FROST.warm } },
};

/** The wave of a hazard. The free play takes it for `?hazard=` (`game.ts`). */
export function waveOfHazard(hazard: Exclude<Hazard, "rain">): Wave {
  return HAZARD_WAVES[hazard];
}

/** The wave of the queen in her hall: she comes after her court (`gatherSeconds`). */
function gathering(wave: Wave): Wave {
  if (wave.antQueen === undefined) return wave;
  return { ...wave, antQueen: { ...wave.antQueen, gatherSeconds: ANT_QUEEN.gatherSeconds } };
}

/** The kinds of enemies of a level that do not hold its next wave (see `RoundState.staying`). */
export function stayingIn(level: CampaignLevel): EnemyKindName[] {
  return level.kind === "lesson" ? (level.staying ?? []) : [];
}

/** The bubbles of the waves after the lesson of a level (`bubbles` of a lesson). None in the other levels. */
export function bubblesOf(level: CampaignLevel): ChanceDrop[] {
  return level.kind === "lesson" ? (level.bubbles ?? []) : [];
}

/**
 * The steps of the lesson of a level, or null: a lesson has its steps, the workshop asks Seven to visit the shop. The
 * mentor waits there while Seven does not have his gift yet (`gifts`: the ones that he has).
 */
export function lessonOf(level: CampaignLevel, gifts: readonly Gift[] = []): LessonStep[] | null {
  switch (level.kind) {
    case "lesson":
      return level.steps;
    case "workshop":
      return [
        {
          kind: "visit",
          ...level.shop,
          mentor: openGiftsIn(level, { gifts: [...gifts] }) !== null,
        },
      ];
    case "waves":
    case "hazard":
    case "boss":
      return null;
  }
}
