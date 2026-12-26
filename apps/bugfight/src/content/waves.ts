import type { LampPlan } from "./lamps.ts";
import type { FlytrapPlan } from "./flytraps.ts";
import type { SeedheadPlan } from "./seedheads.ts";
import type { CocoonPlan } from "./hanging-cocoons.ts";
import type { SpitterGroup, WhipSpiderGroup } from "./spinners.ts";
import type { HuskPlan } from "./husks.ts";
import type { PinwheelGroup } from "./pinwheel.ts";
import type { OrganGroup } from "./dripstone-organ.ts";
import type { CurtainGroup } from "./glow-curtain.ts";
import type { EchoGroup } from "./echo-lake.ts";
import type { FeedingGroup } from "./feeding.ts";
import { isOneOf } from "@pocket-apps/core/one-of";
import {
  ANT_QUEEN,
  BAND_MOTIONS,
  ENTERING_MOTIONS,
  LONE_ENTRIES,
  BIG_CATERPILLAR,
  BLOCK_KINDS,
  SEED_CRACKER,
  type BandFormation,
  type BlockEntry,
  type BlockFormation,
  type BlockKind,
  type BlockMotion,
  type EnteringMotion,
  type BossInfo,
  type ChapterBossInfo,
} from "./enemies.ts";
import type { DivingbeetleGroup, WaterscorpionGroup } from "./ambush.ts";
import type { CuckooWaspGroup } from "./cuckoowasps.ts";
import type { CockroachEntry, CockroachGroup, WoodlouseEntry, WoodlouseGroup } from "./crawlers.ts";
import type { HarlequinGroup } from "./harlequins.ts";
import type { EggThiefGroup } from "./egg-thieves.ts";
import type { FloodGroup } from "./flood.ts";
import type { FruitflyGroup, GreenbottleGroup, HouseflyGroup } from "./flies.ts";
import type { DamselflyGroup, MayflyGroup } from "./dancers.ts";
import type { CellarSpiderGroup, MillipedeGroup } from "./longlegs.ts";
import type { StriderGroup, WhirligigGroup } from "./swimmers.ts";
import type { MealmothGroup, SilverfishGroup } from "./lightfolk.ts";
import type { FroghopperGroup, FungusGnatGroup, PotatoBeetleGroup } from "./pests.ts";
import type { OwlButterflyGroup } from "./owlbutterflies.ts";
import type { CicadaGroup, CrabSpiderGroup, RobberFlyGroup } from "./hunters.ts";
import type { ClickBeetleGroup, LocustGroup } from "./hoppers.ts";
import type { CaveCricketGroup, SpringtailGroup, TrapdoorGroup } from "./cave-jumpers.ts";
import type { CraneFlyGroup, IvyBeeGroup } from "./ivy-guests.ts";
import type { AcornWeevilGroup, AdmiralGroup, WinterMothGroup } from "./autumn-fliers.ts";
import type { SceneName } from "./scenes.ts";
import type { PuffballGroup } from "./puffballs.ts";
import type { RollerGroup } from "./rollers.ts";
import type { BottlesGroup } from "./bottles.ts";
import type { PopcornGroup } from "./popcorn.ts";
import type { CoalGroup } from "./coal.ts";
import type { PearlGroup } from "./pearl.ts";
import type { FrogGroup } from "./frog.ts";
import type { StormGroup } from "./storm.ts";
import type { ChestnutGroup } from "./chestnuts.ts";
import type { KiteGroup } from "./kite.ts";
import type { FrostGroup } from "./frost.ts";
import type { CandleGroup } from "./candles.ts";
import type { PoisonGroup } from "./poison.ts";
import type { HarvesterGroup } from "./harvester.ts";
import type { HeatGroup } from "./heat.ts";
import type { BaleGroup } from "./bales.ts";
import type { MousetrapGroup } from "./mousetraps.ts";
import type { SwatterGroup } from "./swatter.ts";
import { CENTIPEDE, type CentipedeGroup, type CentipedeSegmentGroup } from "./centipede.ts";
import { HARVESTMAN, type HarvestmanFootGroup, type HarvestmanGroup } from "./harvestman.ts";
import { DRAGONFLY, type DragonflyGroup } from "./dragonfly.ts";
import {
  ROACH_KING,
  ROACH_LIGHT,
  type RoachKingGroup,
  type RoachKingHeadGroup,
} from "./roachking.ts";
import { FLYLORD, type CourtierGroup, type FlylordGroup, type PupaGroup } from "./flylord.ts";
import {
  CADDIS,
  type CaddisGroup,
  type CaddisNetGroup,
  type CaddisPartGroup,
  type CaddisThingGroup,
} from "./caddis.ts";
import { DEATHWATCH, type DeathwatchGroup, type DeathwatchPartGroup } from "./deathwatch.ts";
import { ATLAS_LAMPS, ATLAS_MOTH, type AtlasMothGroup } from "./atlasmoth.ts";
import {
  BLACK_BIKER,
  type BikerBeeGroup,
  type BikerPostGroup,
  type BlackBikerGroup,
} from "./blackbiker.ts";
import { DIVA, type DivaChoirGroup, type DivaGroup } from "./diva.ts";
import { WATCHMAN, type WatchCrystalGroup, type WatchmanGroup } from "./watchman.ts";
import { THE_COUNT, type CountGroup, type CountGuestGroup } from "./count.ts";
import { FOG_CROW, type CrowThingGroup, type FogCrowGroup } from "./fogcrow.ts";
import {
  DRILLMASTER,
  type DrillGrubGroup,
  type DrillLogGroup,
  type DrillmasterGroup,
} from "./drillmaster.ts";
import { IRON_WOODLOUSE, type IronPartGroup, type IronWoodlouseGroup } from "./ironwoodlouse.ts";
import { GREEN_KNIGHT, type GreenKnightGroup, type KnightCourtGroup } from "./greenknight.ts";
import { GREAT_WEAVER, type GreatWeaverGroup, type WeaverPreyGroup } from "./greatweaver.ts";
import { THORN_KING, type ThornKingGroup } from "./thornking.ts";
import { MANTIS, type MantisBroodGroup, type MantisGroup } from "./mantis.ts";
import { STAG_BEETLE, type StagBeetleGroup, type StagBranchGroup } from "./stagbeetle.ts";
import {
  WASP_QUEEN,
  type PaperWallGroup,
  type WaspGuardGroup,
  type WaspQueenGroup,
} from "./waspqueen.ts";
import {
  GIANT_MOSQUITO,
  type EggRaftGroup,
  type GiantMosquitoGroup,
  type HatchlingGroup,
  type MosquitoDoubleGroup,
  type WrigglerGroup,
} from "./giantmosquito.ts";
import {
  WALKING_LEAF,
  type FallenLeafGroup,
  type LeafNymphGroup,
  type WalkingLeafGroup,
} from "./walkingleaf.ts";
import {
  BULLET_ANT,
  GIANT_CUTTER,
  type BulletAntGroup,
  type GiantCutterGroup,
  type LeafBladeGroup,
} from "./minibosses.ts";
import type {
  ArmyGroup,
  TrapjawGroup,
  AntGroup,
  BeetleGroup,
  AntQueenGroup,
  BigCaterpillarGroup,
  SoldierGroup,
  BearerGroup,
  BombardierGroup,
  CaterpillarGroup,
  ChaferGroup,
  GuardGroup,
  AphidGroup,
  RainGroup,
  CaveinGroup,
  NuptialGroup,
  HoneyGroup,
  SeedCrackerGroup,
  BigSeedGroup,
  EarwigGroup,
  EnemyKindName,
  FireflyGroup,
  GlowwormGroup,
  HornetGroup,
  MosquitoGroup,
  MotherGroup,
  ProcessionaryGroup,
  StinkbugGroup,
  WaspGroup,
  WeaverGroup,
} from "./enemies.ts";

/**
 * A wave as data: one group for each kind of enemy in it. A kind that is not in the wave has no group. The type of
 * each group is next to the numbers of its kind in `enemies.ts`. All lengths are in field units, all times in seconds.
 */
export type Wave = {
  /** The lamps of the cellar (chapter 5). Without them, the place is bright. */
  lamps?: LampPlan;
  /** The Venus flytraps of the greenhouse (chapter 6). */
  flytraps?: FlytrapPlan;
  /** The ripe heads of the sunflower field (chapter 7). */
  seedheads?: SeedheadPlan;
  /** The cocoons of the cave (chapter 8). */
  cocoons?: CocoonPlan;
  /** The chestnut husks of the autumn garden (chapter 9). */
  husks?: HuskPlan;
  ants?: AntGroup;
  /** The block of carpenter ants: a block as the one of the flying ants. */
  carpenters?: AntGroup;
  /** The block of fire ants: a block as the one of the flying ants. */
  fireants?: AntGroup;
  /** The block of leafcutter ants: a block as the one of the flying ants. */
  leafcutters?: AntGroup;
  /** The block of wood ants: a block as the one of the flying ants. */
  woodants?: AntGroup;
  /** The columns of army ants. */
  armyants?: ArmyGroup;
  /** The block of kamikaze ants: a block as the one of the flying ants. */
  kamikazes?: AntGroup;
  /** The block of hover flies: a block as the one of the flying ants. */
  hoverflies?: AntGroup;
  /** The trap-jaw ants: a loose row. */
  trapjaws?: TrapjawGroup;
  mosquitoes?: MosquitoGroup;
  /** The squads of malaria mosquitoes: squads as the ones of the mosquitoes. */
  anopheles?: MosquitoGroup;
  fireflies?: FireflyGroup;
  glowworms?: GlowwormGroup;
  caterpillars?: CaterpillarGroup;
  /** The caterpillars of the peacock butterfly: they come one after the other, as the caterpillars do. */
  peacocks?: CaterpillarGroup;
  processionaries?: ProcessionaryGroup;
  earwigs?: EarwigGroup;
  beetles?: BeetleGroup;
  chafers?: ChaferGroup;
  /** The guard ants: a loose row as the rose chafers. */
  guards?: GuardGroup;
  bombardiers?: BombardierGroup;
  /** The row of mortar beetles: a row as the one of the bombardiers. */
  mortars?: BombardierGroup;
  stinkbugs?: StinkbugGroup;
  /** The nests and their wasps. */
  wasps?: WaspGroup;
  hornets?: HornetGroup;
  /** The harlequin ladybugs: squads with a leader (see `content/harlequins.ts`). */
  harlequins?: HarlequinGroup;
  /** The cuckoo wasps (see `content/cuckoowasps.ts`). */
  cuckoowasps?: CuckooWaspGroup;
  /** The flies of the picnic (see `content/flies.ts`): the house flies, a cloud of fruit flies, the bombers. */
  houseflies?: HouseflyGroup;
  fruitflies?: FruitflyGroup;
  greenbottles?: GreenbottleGroup;
  /** The hunters under the water of the pond (see `content/ambush.ts`): diving beetles, water scorpions between leaves. */
  divingbeetles?: DivingbeetleGroup;
  waterscorpions?: WaterscorpionGroup;
  /** The swimmers of the pond (see `content/swimmers.ts`): whirls of whirligig beetles, and water striders. */
  whirligigs?: WhirligigGroup;
  striders?: StriderGroup;
  /** The dancers of the pond (see `content/dancers.ts`): damselflies, and the columns of the mayflies. */
  damselflies?: DamselflyGroup;
  mayflies?: MayflyGroup;
  /** The runners on the floor of the cellar (see `content/crawlers.ts`): the woodlice and the cockroaches. */
  woodlice?: WoodlouseGroup;
  cockroaches?: CockroachGroup;
  /** The cellar spiders and the millipedes (see `content/longlegs.ts`). */
  cellarSpiders?: CellarSpiderGroup;
  millipedes?: MillipedeGroup;
  /** Two kinds of the cellar (see `content/lightfolk.ts`): the meal moths love the light, the silverfish hate it. */
  mealmoths?: MealmothGroup;
  silverfish?: SilverfishGroup;
  /** Three pests of the greenhouse (see `content/pests.ts`): the fungus gnats, the potato beetles and the froghoppers. */
  fungusgnats?: FungusGnatGroup;
  potatobeetles?: PotatoBeetleGroup;
  froghoppers?: FroghopperGroup;
  weavers?: WeaverGroup;
  /** The wasp spiders: webs as the ones of the orb weavers. */
  argiopes?: WeaverGroup;
  /** The spider mothers, their egg sacs and their spiderlings. */
  mothers?: MotherGroup;
  /** The big caterpillar: a boss (see `BOSS_CHOICES`). */
  bigCaterpillar?: BigCaterpillarGroup;
  /** The queen of the ants: a boss (see `BOSS_CHOICES`), her soldiers and her carriers. */
  antQueen?: AntQueenGroup;
  soldiers?: SoldierGroup;
  bearers?: BearerGroup;
  /** The seed cracker: a boss (see `BOSS_CHOICES`), and the big seeds that it tosses. */
  seedCracker?: SeedCrackerGroup;
  bigSeeds?: BigSeedGroup;
  /** The prototypes of two mini bosses: the giant leafcutter and the bullet ant (see `content/minibosses.ts`). */
  giantCutter?: GiantCutterGroup;
  leafBlades?: LeafBladeGroup;
  bulletAnt?: BulletAntGroup;
  /** The stag beetle: the boss of chapter 2 (see `content/stagbeetle.ts`), and the pieces of bark that he throws. */
  stagBeetle?: StagBeetleGroup;
  stagBranches?: StagBranchGroup;
  /** The Iron Woodlouse: the boss of chapter 5, its flying plates and its old shells (see `content/ironwoodlouse.ts`). */
  ironWoodlouse?: IronWoodlouseGroup;
  ironParts?: IronPartGroup;
  /** The giant centipede: a mini boss of chapter 2 (see `content/centipede.ts`), and the segments of its body. */
  centipede?: CentipedeGroup;
  centipedeSegments?: CentipedeSegmentGroup;
  /** The harvestman: a mini boss of chapter 3 (see `content/harvestman.ts`), and its eight feet. */
  harvestman?: HarvestmanGroup;
  harvestmanFeet?: HarvestmanFootGroup;
  /** The Cockroach King: a mini boss of chapter 5 (see `content/roachking.ts`), and his head. */
  roachKing?: RoachKingGroup;
  roachKingHead?: RoachKingHeadGroup;
  /** The Lord of the Flies: a mini boss of chapter 3 (see `content/flylord.ts`), his courtiers and his pupae. */
  flylord?: FlylordGroup;
  courtiers?: CourtierGroup;
  pupae?: PupaGroup;
  /** The Master Builder: a mini boss of chapter 4 (see `content/caddis.ts`), the columns of its house, its things, its nets. */
  caddis?: CaddisGroup;
  caddisParts?: CaddisPartGroup;
  caddisThings?: CaddisThingGroup;
  caddisNets?: CaddisNetGroup;
  /** The Deathwatch: a mini boss of chapter 5 (see `content/deathwatch.ts`), and the things of its fight. */
  deathwatch?: DeathwatchGroup;
  deathwatchParts?: DeathwatchPartGroup;
  /** The Emperor Dragonfly: a mini boss of chapter 4 (see `content/dragonfly.ts`). */
  dragonfly?: DragonflyGroup;
  /** The Atlas Moth: a mini boss of chapter 6 (see `content/atlasmoth.ts`). */
  atlasMoth?: AtlasMothGroup;
  /** The Black Biker: a mini boss of chapter 7 (see `content/blackbiker.ts`), the post of the fence and its gang. */
  blackBiker?: BlackBikerGroup;
  bikerPosts?: BikerPostGroup;
  bikerBees?: BikerBeeGroup;
  /** The Blind Watchman: a mini boss of chapter 8 (see `content/watchman.ts`), and the crystals of his hall. */
  watchman?: WatchmanGroup;
  watchCrystals?: WatchCrystalGroup;
  /** The Diva: a mini boss of chapter 7, and the old shells of her chorus (see `content/diva.ts`). */
  diva?: DivaGroup;
  divaChoir?: DivaChoirGroup;
  /** The Count: a mini boss of chapter 8 (see `content/count.ts`), the herald moths and the small bats of his fight. */
  theCount?: CountGroup;
  countMoths?: CountGuestGroup;
  countBats?: CountGuestGroup;
  /** The Fog Crow: a mini boss of chapter 9, and her shiny things (see `content/fogcrow.ts`). */
  fogCrow?: FogCrowGroup;
  crowThings?: CrowThingGroup;
  /** The Drillmaster: a mini boss of chapter 9 (see `content/drillmaster.ts`), his grubs and his logs. */
  drillmaster?: DrillmasterGroup;
  drillGrubs?: DrillGrubGroup;
  drillLogs?: DrillLogGroup;
  /** The wasp queen: the boss of chapter 3 (see `content/waspqueen.ts`), her walls of paper and her guard. */
  waspQueen?: WaspQueenGroup;
  paperWalls?: PaperWallGroup;
  waspGuards?: WaspGuardGroup;
  /**
   * The giant mosquito: the boss of chapter 4 (see `content/giantmosquito.ts`), her doubles, her rafts of eggs, her larvae
   * and the young mosquitoes.
   */
  giantMosquito?: GiantMosquitoGroup;
  mosquitoDoubles?: MosquitoDoubleGroup;
  eggRafts?: EggRaftGroup;
  wrigglers?: WrigglerGroup;
  hatchlings?: HatchlingGroup;
  /** The Walking Leaf: the first mini boss of chapter 6 (see `content/walkingleaf.ts`), her leaves and her eggs. */
  walkingLeaf?: WalkingLeafGroup;
  fallenLeaves?: FallenLeafGroup;
  leafNymphs?: LeafNymphGroup;
  /** The praying mantis: the boss of chapter 6 (see `content/mantis.ts`), her egg cases and her nymphs. */
  mantis?: MantisGroup;
  oothecas?: MantisBroodGroup;
  mantisNymphs?: MantisBroodGroup;
  /** The Green Knight: the boss of chapter 7 (see `content/greenknight.ts`), his squires and his shield. */
  greenKnight?: GreenKnightGroup;
  knightSquires?: KnightCourtGroup;
  knightShields?: KnightCourtGroup;
  /** The Great Weaver: the boss of chapter 8 (see `content/greatweaver.ts`), her nets, her cocoons and her young. */
  greatWeaver?: GreatWeaverGroup;
  weaverNets?: WeaverPreyGroup;
  weaverCocoons?: WeaverPreyGroup;
  weaverlings?: WeaverPreyGroup;
  /** The Thorn King: the boss of chapter 9 (see `content/thornking.ts`). */
  thornKing?: ThornKingGroup;
  /** The aphids: only in a lesson of the tutorial (see `content/campaign.ts`). */
  aphids?: AphidGroup;
  /** A shower of rain: only in the hazard level of the tutorial (see `content/campaign.ts`). */
  rain?: RainGroup;
  /** The crumbling roof: only in its level with waves of chapter 1 (`roof` in `content/campaign.ts`). */
  cavein?: CaveinGroup;
  /** The nuptial flight: only in its hazard level of chapter 1 (see `content/campaign.ts`). */
  nuptial?: NuptialGroup;
  /** The honeypot ants: only in the honey chamber, a hazard level of chapter 1 (see `content/campaign.ts`). */
  honey?: HoneyGroup;
  /** The flood: only in its hazard level of chapter 1 (see `content/campaign.ts`). */
  flood?: FloodGroup;
  /** The puffballs in the wind: only in their hazard level of chapter 2 (see `content/campaign.ts`). */
  puffballs?: PuffballGroup;
  /** The egg thieves: only in their hazard level of chapter 2 (see `content/campaign.ts`). */
  eggThieves?: EggThiefGroup;
  /** The ball rollers: only in their hazard level of chapter 2 (see `content/campaign.ts`). */
  rollers?: RollerGroup;
  /** The bottle run: only in its hazard level of chapter 3 (see `content/campaign.ts`). */
  bottles?: BottlesGroup;
  /** The fly swatter and the lazy flies: only in their hazard level of chapter 3 (see `content/campaign.ts`). */
  swatter?: SwatterGroup;
  /** The popcorn: only in its hazard level of chapter 3 (see `content/campaign.ts`). */
  popcorn?: PopcornGroup;
  /** The loads of the coal chute: only in its hazard level of chapter 5 (see `content/coal.ts`). */
  coal?: CoalGroup;
  /** The water pearl: only in its hazard level of chapter 4 (see `content/campaign.ts`). */
  pearl?: PearlGroup;
  /** The pond frog that sees only what moves: only in its hazard level of chapter 4 (see `content/frog.ts`). */
  frog?: FrogGroup;
  /** The thunderstorm over the cattails: only in its hazard level of chapter 4 (see `content/storm.ts`). */
  storm?: StormGroup;
  /** The mousetraps: only in their hazard level of chapter 5 (see `content/mousetraps.ts`). */
  mousetraps?: MousetrapGroup;
  /** The candles on their wheel: only in their hazard level of chapter 5 (see `content/candles.ts`). */
  candles?: CandleGroup;
  /** The hungry flytraps and their swarms: only in the hazard level "Feeding Time" of chapter 6 (see `content/feeding.ts`). */
  feeding?: FeedingGroup;
  /** The crowds of the pest control: only in its hazard level of chapter 6 (see `content/poison.ts`). */
  poison?: PoisonGroup;
  /** The drops on the glass of the roof: only in the hazard level of the midday heat of chapter 6 (`content/heat.ts`). */
  heat?: HeatGroup;
  /** The toy pinwheel: only in its hazard level of chapter 7 (see `content/pinwheel.ts`). */
  pinwheel?: PinwheelGroup;
  /** The combine harvester: only in its hazard level of chapter 7 (see `content/harvester.ts`). */
  harvester?: HarvesterGroup;
  /** The bales of straw in the storm: only in their hazard level of chapter 7 (`content/bales.ts`). */
  bales?: BaleGroup;
  /** The dripstone organ: only in its hazard level of chapter 8 (see `content/dripstone-organ.ts`). */
  organ?: OrganGroup;
  /** The curtains of glue: only in their hazard level of chapter 8 (see `content/glow-curtain.ts`). */
  glowCurtain?: CurtainGroup;
  /** The dark lake with its rings of light: only in its hazard level of chapter 8 (see `content/echo-lake.ts`). */
  echoLake?: EchoGroup;
  /** The horse chestnut in the wind: only in its hazard level of chapter 9 (see `content/chestnuts.ts`). */
  chestnuts?: ChestnutGroup;
  /** The paper kite in the storm: only in its hazard level of chapter 9 (see `content/kite.ts`). */
  kite?: KiteGroup;
  /** The ice that grows into the field: only in its hazard level of chapter 9 (see `content/frost.ts`). */
  frost?: FrostGroup;
  /** The block of mealybugs, each one with the ant that carries it (see `content/mealybugs.ts`). */
  mealybugs?: AntGroup;
  /** The owl butterflies on their loops (see `content/owlbutterflies.ts`). */
  owlbutterflies?: OwlButterflyGroup;
  /** Three hunters of the sunflower field (see `content/hunters.ts`): the crab spiders, the robber flies and the cicadas. */
  crabspiders?: CrabSpiderGroup;
  robberflies?: RobberFlyGroup;
  cicadas?: CicadaGroup;
  /** The locusts: a river over the whole field (see `content/hoppers.ts`). */
  locusts?: LocustGroup;
  /** The click beetles (see `content/hoppers.ts`). */
  clickbeetles?: ClickBeetleGroup;
  /** Three guests of the cave (see `content/cave-jumpers.ts`): the springtails, the cave crickets and the trapdoor spiders. */
  springtails?: SpringtailGroup;
  cavecrickets?: CaveCricketGroup;
  trapdoors?: TrapdoorGroup;
  /** Two spiders of the cave (see `content/spinners.ts`): the whip spiders on their slabs, the spitting spiders on ropes. */
  whipspiders?: WhipSpiderGroup;
  spitters?: SpitterGroup;
  /** Two guests of the autumn garden (see `content/ivy-guests.ts`): the ivy bees in their balls, and the crane flies. */
  ivybees?: IvyBeeGroup;
  craneflies?: CraneFlyGroup;
  /** Three guests of the autumn garden (see `content/autumn-fliers.ts`): the red admirals, the acorn weevils, the winter moths. */
  admirals?: AdmiralGroup;
  acornweevils?: AcornWeevilGroup;
  wintermoths?: WinterMothGroup;
};

/** The group of a wave that each kind of enemy reads. The nests and the wasps share one group. */
export const GROUP_OF = {
  ant: "ants",
  carpenter: "carpenters",
  fireant: "fireants",
  leafcutter: "leafcutters",
  woodant: "woodants",
  armyant: "armyants",
  kamikaze: "kamikazes",
  hoverfly: "hoverflies",
  trapjaw: "trapjaws",
  mosquito: "mosquitoes",
  anopheles: "anopheles",
  firefly: "fireflies",
  glowworm: "glowworms",
  caterpillar: "caterpillars",
  peacock: "peacocks",
  processionary: "processionaries",
  earwig: "earwigs",
  beetle: "beetles",
  chafer: "chafers",
  guard: "guards",
  bombardier: "bombardiers",
  mortar: "mortars",
  stinkbug: "stinkbugs",
  nest: "wasps",
  wasp: "wasps",
  hornet: "hornets",
  harlequinlead: "harlequins",
  harlequin: "harlequins",
  cuckoowasp: "cuckoowasps",
  housefly: "houseflies",
  fruitfly: "fruitflies",
  greenbottle: "greenbottles",
  eggcluster: "greenbottles",
  divingbeetle: "divingbeetles",
  waterscorpion: "waterscorpions",
  whirligig: "whirligigs",
  strider: "striders",
  damselfly: "damselflies",
  mayfly: "mayflies",
  woodlouse: "woodlice",
  cockroach: "cockroaches",
  cellarspider: "cellarSpiders",
  millipede: "millipedes",
  mealmoth: "mealmoths",
  silverfish: "silverfish",
  fungusgnat: "fungusgnats",
  potatobeetle: "potatobeetles",
  froghopper: "froghoppers",
  weaver: "weavers",
  argiope: "argiopes",
  mother: "mothers",
  eggsac: "mothers",
  spiderling: "mothers",
  bigcaterpillar: "bigCaterpillar",
  antqueen: "antQueen",
  soldier: "soldiers",
  bearer: "bearers",
  aphid: "aphids",
  raindrop: "rain",
  clod: "cavein",
  drone: "nuptial",
  princess: "nuptial",
  honeypot: "honey",
  raft: "flood",
  puffball: "puffballs",
  thief: "eggThieves",
  roller: "rollers",
  rollball: "rollers",
  bottle: "bottles",
  chaser: "bottles",
  lazyfly: "swatter",
  kernel: "popcorn",
  lump: "coal",
  pearl: "pearl",
  pondtile: "pearl",
  dancemidge: "pearl",
  midge: "frog",
  waternut: "frog",
  cattail: "storm",
  cleg: "storm",
  cricket: "mousetraps",
  hawkmoth: "candles",
  seedcracker: "seedCracker",
  bigseed: "bigSeeds",
  giantcutter: "giantCutter",
  leafblade: "leafBlades",
  bulletant: "bulletAnt",
  stagbeetle: "stagBeetle",
  ironwoodlouse: "ironWoodlouse",
  ironpart: "ironParts",
  stagbranch: "stagBranches",
  centipede: "centipede",
  centipedesegment: "centipedeSegments",
  harvestman: "harvestman",
  harvestmanfoot: "harvestmanFeet",
  roachking: "roachKing",
  roachkinghead: "roachKingHead",
  flylord: "flylord",
  courtier: "courtiers",
  pupa: "pupae",
  caddis: "caddis",
  caddispart: "caddisParts",
  caddisthing: "caddisThings",
  caddisnet: "caddisNets",
  deathwatch: "deathwatch",
  deathwatchpart: "deathwatchParts",
  waspqueen: "waspQueen",
  dragonfly: "dragonfly",
  paperwall: "paperWalls",
  waspguard: "waspGuards",
  giantmosquito: "giantMosquito",
  mosquitodouble: "mosquitoDoubles",
  eggraft: "eggRafts",
  wriggler: "wrigglers",
  hatchling: "hatchlings",
  walkingleaf: "walkingLeaf",
  fallenleaf: "fallenLeaves",
  leafnymph: "leafNymphs",
  mealybug: "mealybugs",
  herder: "mealybugs",
  owlbutterfly: "owlbutterflies",
  crabspider: "crabspiders",
  robberfly: "robberflies",
  cicada: "cicadas",
  mantis: "mantis",
  ootheca: "oothecas",
  mantisnymph: "mantisNymphs",
  atlasmoth: "atlasMoth",
  locust: "locusts",
  clickbeetle: "clickbeetles",
  springtail: "springtails",
  cavecricket: "cavecrickets",
  trapdoor: "trapdoors",
  whipspider: "whipspiders",
  spitter: "spitters",
  ivybee: "ivybees",
  cranefly: "craneflies",
  admiral: "admirals",
  acornweevil: "acornweevils",
  wintermoth: "wintermoths",
  wintermothfemale: "wintermoths",
  blackbiker: "blackBiker",
  bikerpost: "bikerPosts",
  bikerbee: "bikerBees",
  watchman: "watchman",
  watchcrystal: "watchCrystals",
  diva: "diva",
  divachoir: "divaChoir",
  fogcrow: "fogCrow",
  crowthing: "crowThings",
  greenknight: "greenKnight",
  knightsquire: "knightSquires",
  knightshield: "knightShields",
  count: "theCount",
  countmoth: "countMoths",
  countbat: "countBats",
  greatweaver: "greatWeaver",
  weavernet: "weaverNets",
  weavercocoon: "weaverCocoons",
  weaverling: "weaverlings",
  thornking: "thornKing",
  drillmaster: "drillmaster",
  drillgrub: "drillGrubs",
  drilllog: "drillLogs",
} as const satisfies Record<EnemyKindName, keyof Wave>;

/** The type of the group of a kind of enemy. */
export type GroupOf<K extends EnemyKindName> = NonNullable<Wave[(typeof GROUP_OF)[K]]>;

/** The group of a kind of enemy in a wave, or `undefined` if the kind is not in the wave. */
export function groupOf<K extends EnemyKindName>(wave: Wave, kind: K): Wave[(typeof GROUP_OF)[K]] {
  return wave[GROUP_OF[kind]];
}

/** The block of ants of the prototype: 40 flying ants in 4 rows of 10. */
export const FIRST_ANTS: AntGroup = {
  columns: 10,
  rows: 4,
  spacingX: 120,
  spacingY: 85,
  top: 330,
  swayDistance: 180,
  swaySeconds: 6,
  entrySeconds: 2.2,
  entryGapSeconds: 0.12,
  formation: "block",
  entry: "corners",
  flights: 1,
  motion: "sway",
};

/** The wave of the prototype: only the block of ants. */
export const FIRST_WAVE: Wave = { ants: FIRST_ANTS };

/**
 * The way in and the motion of a block. A flyby and the lanes have no way in: their motion brings the block into the
 * field (`ENTERING_MOTIONS`, `ownsEntry()` in `sim/motions.ts`).
 */
export type BlockMoves =
  { entry: BlockEntry; motion: Exclude<BlockMotion, EnteringMotion> } | { motion: EnteringMotion };

/** The shape, the flights, the way in and the motion of a block. */
export type BlockPattern = Pick<AntGroup, "formation" | "flights"> & BlockMoves;

/** Some parts of a pattern, for example from the address options. A flyby and the lanes ignore a way in. */
export type PatternParts = Partial<Pick<AntGroup, "formation" | "entry" | "flights" | "motion">>;

/**
 * The patterns of the blocks, in the order of the games. Each new game takes the next one, and each wave of a round
 * the next one after it. The first one is the classic block from the corners. Each formation, each way in and each
 * motion comes at least two times, each time with another partner. Two patterns in a row have other motions. (The
 * user's wish, 2026-12-10: much more variety, as in Chicken Invaders.)
 */
export const BLOCK_PATTERNS: readonly BlockPattern[] = [
  { formation: "block", entry: "corners", flights: 1, motion: "sway" },
  { formation: "wedge", entry: "rise", flights: 1, motion: "dive" },
  { formation: "wheels", entry: "sides", flights: 1, motion: "sway" },
  { formation: "wings", flights: 1, motion: "flyby" },
  { formation: "ring", entry: "loop", flights: 1, motion: "orbit" },
  { formation: "squads", entry: "snake", flights: 2, motion: "figure8" },
  { formation: "wings", entry: "zigzag", flights: 2, motion: "split" },
  { formation: "block", entry: "spiral", flights: 1, motion: "pendulum" },
  { formation: "wedge", entry: "swoop", flights: 1, motion: "orbit" },
  { formation: "squads", entry: "rain", flights: 1, motion: "sway" },
  { formation: "ring", entry: "rise", flights: 1, motion: "figure8" },
  { formation: "wings", entry: "corners", flights: 2, motion: "dive" },
  { formation: "wheels", entry: "spiral", flights: 1, motion: "pendulum" },
  { formation: "block", entry: "loop", flights: 2, motion: "split" },
  { formation: "wedge", entry: "snake", flights: 2, motion: "sway" },
  { formation: "block", flights: 2, motion: "flyby" },
  { formation: "ring", entry: "swoop", flights: 1, motion: "dive" },
  { formation: "squads", entry: "zigzag", flights: 1, motion: "orbit" },
  { formation: "wheels", entry: "sides", flights: 1, motion: "figure8" },
  { formation: "wings", entry: "rain", flights: 1, motion: "pendulum" },
  // The new ones of 2026-12-11 (the user's wish: a much larger palette, as in Chicken Invaders).
  { formation: "checker", entry: "fountain", flights: 1, motion: "ripple" },
  { formation: "pillars", entry: "sides", flights: 1, motion: "sweep" },
  { formation: "coil", entry: "loop", flights: 1, motion: "breathe" },
  { formation: "block", flights: 1, motion: "lanes" },
  { formation: "wedge", entry: "fountain", flights: 1, motion: "bounce" },
  { formation: "checker", entry: "corners", flights: 2, motion: "sweep" },
  { formation: "coil", entry: "rise", flights: 1, motion: "sway" },
  { formation: "pillars", entry: "rain", flights: 1, motion: "ripple" },
  { formation: "ring", entry: "zigzag", flights: 1, motion: "breathe" },
  { formation: "checker", flights: 2, motion: "lanes" },
  { formation: "squads", entry: "fountain", flights: 1, motion: "bounce" },
  { formation: "block", entry: "swoop", flights: 2, motion: "ripple" },
  { formation: "coil", entry: "snake", flights: 1, motion: "figure8" },
  { formation: "pillars", entry: "spiral", flights: 1, motion: "bounce" },
  { formation: "wings", entry: "fountain", flights: 2, motion: "breathe" },
  { formation: "block", entry: "rise", flights: 1, motion: "sweep" },
  // The new ways in of 2026-12-12 (the user's wish: more variety of the ways in).
  { formation: "ring", entry: "heart", flights: 1, motion: "orbit" },
  { formation: "squads", entry: "helix", flights: 1, motion: "figure8" },
  { formation: "checker", entry: "burst", flights: 1, motion: "ripple" },
  { formation: "wings", entry: "pincer", flights: 1, motion: "split" },
  { formation: "pillars", entry: "eight", flights: 1, motion: "bounce" },
  { formation: "wedge", entry: "burst", flights: 1, motion: "dive" },
  { formation: "coil", entry: "helix", flights: 1, motion: "breathe" },
  { formation: "wheels", entry: "pincer", flights: 1, motion: "sway" },
  { formation: "block", entry: "heart", flights: 2, motion: "pendulum" },
  { formation: "wheels", entry: "eight", flights: 1, motion: "orbit" },
  // The new ones of 2026-12-13 (the user's wish for chapter 3: other attack formations too).
  { formation: "windmill", entry: "carousel", flights: 1, motion: "march" },
  { formation: "daisy", entry: "curls", flights: 1, motion: "scatter" },
  { formation: "chevrons", entry: "cascade", flights: 1, motion: "dart" },
  { formation: "hourglass", entry: "braid", flights: 1, motion: "swap" },
  { formation: "block", entry: "cascade", flights: 1, motion: "march" },
  { formation: "windmill", entry: "curls", flights: 1, motion: "dart" },
  { formation: "ring", entry: "carousel", flights: 1, motion: "scatter" },
  { formation: "checker", entry: "braid", flights: 1, motion: "swap" },
  { formation: "daisy", entry: "fountain", flights: 1, motion: "breathe" },
  { formation: "chevrons", entry: "swoop", flights: 1, motion: "march" },
  { formation: "hourglass", entry: "pincer", flights: 1, motion: "split" },
  { formation: "wings", entry: "braid", flights: 1, motion: "dart" },
  { formation: "block", entry: "curls", flights: 1, motion: "scatter" },
  // The moves of the pond that fit in each place (2026-12-14). The ways over the water are in `POND_PATTERNS`.
  { formation: "lily", entry: "whirlpool", flights: 1, motion: "current" },
  { formation: "fish", entry: "sides", flights: 1, motion: "ringwave" },
  { formation: "paperboat", entry: "curls", flights: 1, motion: "tide" },
];

/**
 * The patterns of the pond (chapter 4, 2026-12-14): the first ones of the free play on the water. Their ways in need water
 * (`WATER_ENTRIES`), or their shapes look best on it.
 */
export const POND_PATTERNS: readonly BlockPattern[] = [
  { formation: "lily", entry: "surface", flights: 1, motion: "ringwave" },
  { formation: "fish", entry: "skipping", flights: 1, motion: "current" },
  { formation: "paperboat", entry: "whirlpool", flights: 1, motion: "tide" },
  { formation: "ring", entry: "surface", flights: 1, motion: "orbit" },
  { formation: "checker", entry: "skipping", flights: 1, motion: "current" },
  { formation: "paperboat", entry: "surface", flights: 1, motion: "pendulum" },
  { formation: "fish", entry: "whirlpool", flights: 1, motion: "figure8" },
  { formation: "block", entry: "surface", flights: 2, motion: "tide" },
  { formation: "lily", entry: "skipping", flights: 1, motion: "ripple" },
];

/** The patterns of the free play in a scene, in the order of the games: on the pond, its own ones come first. */
export function patternsOn(scene: SceneName): readonly BlockPattern[] {
  return scene === "pond" ? ON_THE_POND : BLOCK_PATTERNS;
}
const ON_THE_POND = [...POND_PATTERNS, ...BLOCK_PATTERNS];

/** The group of a wave of each kind of block. */
type BlockGroup = (typeof GROUP_OF)[BlockKind];

/** The groups of a wave that are blocks, in the order of `BLOCK_KINDS`. */
const BLOCKS: readonly BlockGroup[] = BLOCK_KINDS.map((kind) => GROUP_OF[kind]);

/** The number of blocks in a wave. */
export function blocksIn(wave: Wave): number {
  return BLOCKS.filter((key) => wave[key] !== undefined).length;
}

/**
 * What a wave has, for its patterns and its moves:
 * - "alone": one block and no other group.
 * - "blocks": two or more blocks and no other group.
 * - "other": a group that is not a block (for example the webs of the weavers), or no block.
 */
type BlockMix = "alone" | "blocks" | "other";

function blockMixOf(wave: Wave): BlockMix {
  const blocks = blocksIn(wave);
  if (blocks === 0 || blocks < Object.keys(wave).length) return "other";
  return blocks === 1 ? "alone" : "blocks";
}

/**
 * The wave with a pattern for its blocks:
 * - A block alone gets the whole pattern.
 * - A wave of only blocks gets the way in and the motion of the pattern (`withBandMoves()`).
 * - A wave with other enemies stays: the other enemies have their places next to the blocks. For example, the webs of
 *   the weavers are in front of their small block.
 */
export function withPattern(wave: Wave, pattern: PatternParts): Wave {
  switch (blockMixOf(wave)) {
    case "alone": {
      const patterned: Wave = { ...wave };
      for (const key of BLOCKS) {
        const block = wave[key];
        if (block !== undefined) patterned[key] = { ...block, ...pattern };
      }
      return patterned;
    }
    case "blocks":
      return withBandMoves(wave, pattern);
    case "other":
      return wave;
  }
}

/**
 * A wave of blocks in the free play, with the way in and the motion of a pattern (the review, 2026-12-10). Before,
 * only a block alone got the variety. The blocks keep their formations. Only a motion that moves the bands in step
 * (`BAND_MOTIONS`) applies.
 */
function withBandMoves(wave: Wave, pattern: PatternParts): Wave {
  const { entry, motion } = pattern;
  if (motion === undefined || !isOneOf(BAND_MOTIONS, motion)) return wave;
  if (isOneOf(ENTERING_MOTIONS, motion)) return withMoves(wave, { motion });
  if (entry === undefined) return wave;
  // Only one block of a wave can come as a ball: here, all blocks have the same way in.
  return withMoves(wave, { entry: isOneOf(LONE_ENTRIES, entry) ? "corners" : entry, motion });
}

/**
 * The moves of the blocks of a wave in the campaign: the way in and the motion of each block, and the formation of a
 * block alone. A mixed wave has no formation of all its blocks: each block keeps its band
 * (`content/rounds.ts`), but `own` can give one kind of enemy its own formation in its band. Its motion is one of
 * `BAND_MOTIONS`: the bands move in step. A test checks these two rules for each level.
 */
export type WaveMoves = BlockMoves & {
  formation?: BlockFormation;
  /**
   * In a mixed wave: the own way in and the own formation of one of its blocks (the user's wish, 2026-12-12: more
   * variety of the ways in). Thus one kind comes from the sides, for example, while the other one rises.
   */
  own?: Partial<Record<BlockGroup, { entry?: BlockEntry; formation?: BandFormation }>>;
};

/**
 * The wave with its moves for each of its blocks: a block alone also gets the formation. The way in and the motion do
 * not change the places of a mixed wave, only the flight to them and the motion of the bands together. A block with
 * its `own` way in or formation keeps it.
 */
export function withMoves(wave: Wave, moves: WaveMoves): Wave {
  const { formation, own, ...rest } = moves;
  const alone = blockMixOf(wave) === "alone";
  const moved: Wave = { ...wave };
  for (const key of BLOCKS) {
    const block = wave[key];
    if (block === undefined) continue;
    moved[key] =
      alone && formation !== undefined
        ? { ...block, ...rest, formation }
        : { ...block, ...rest, ...own?.[key] };
  }
  return moved;
}

/** How the runners on the floor of a wave come in (`content/crawlers.ts`): the woodlice and the cockroaches. */
export type CrawlerMoves = { woodlice?: WoodlouseEntry; cockroaches?: CockroachEntry };

/** The wave with these ways in for its runners on the floor. A kind that is not in the wave or in the moves stays. */
export function withCrawlers(wave: Wave, moves: CrawlerMoves): Wave {
  const { woodlice, cockroaches } = wave;
  return {
    ...wave,
    ...(woodlice !== undefined &&
      moves.woodlice !== undefined && { woodlice: { ...woodlice, entry: moves.woodlice } }),
    ...(cockroaches !== undefined &&
      moves.cockroaches !== undefined && {
        cockroaches: { ...cockroaches, entry: moves.cockroaches },
      }),
  };
}

/** The ways in of the runners in the free play, one after the other: each game and each wave takes the next one. */
export const CRAWLER_PATTERNS: readonly CrawlerMoves[] = [
  { woodlice: "mixed", cockroaches: "mixed" },
  { woodlice: "break", cockroaches: "sides" },
  { woodlice: "rows", cockroaches: "joints" },
  { woodlice: "caravans", cockroaches: "mixed" },
  { woodlice: "rack", cockroaches: "joints" },
];

/** The enemies that the player can choose on the title screen of the demo. */
export const ENEMY_CHOICES = [
  "ants",
  "carpenters",
  "fireants",
  "leafcutters",
  "woodants",
  "armyants",
  "kamikazes",
  "trapjaws",
  "guards",
  "hoverflies",
  "mosquitoes",
  "anopheles",
  "fireflies",
  "glowworms",
  "caterpillars",
  "peacocks",
  "processionaries",
  "earwigs",
  "beetles",
  "chafers",
  "bombardiers",
  "mortars",
  "stinkbugs",
  "wasps",
  "hornets",
  "harlequins",
  "cuckoowasps",
  "weavers",
  "argiopes",
  "mothers",
  "houseflies",
  "fruitflies",
  "greenbottles",
  "divingbeetles",
  "waterscorpions",
  "whirligigs",
  "striders",
  "damselflies",
  "mayflies",
  "woodlice",
  "cockroaches",
  "cellarspiders",
  "millipedes",
  "mealmoths",
  "silverfish",
  "fungusgnats",
  "potatobeetles",
  "froghoppers",
  "mealybugs",
  "owlbutterflies",
  "crabspiders",
  "robberflies",
  "cicadas",
  "locusts",
  "clickbeetles",
  "springtails",
  "cavecrickets",
  "trapdoors",
  "whipspiders",
  "spitters",
  "ivybees",
  "craneflies",
  "admirals",
  "acornweevils",
  "wintermoths",
  "all",
] as const;

export type EnemyChoice = (typeof ENEMY_CHOICES)[number];

/** The kinds of enemies of each choice, in the order in which the title screen shows them. */
export const KINDS_OF: Record<EnemyChoice, EnemyKindName[]> = {
  ants: ["ant"],
  carpenters: ["carpenter"],
  fireants: ["fireant"],
  leafcutters: ["leafcutter"],
  woodants: ["woodant"],
  armyants: ["armyant"],
  kamikazes: ["kamikaze"],
  hoverflies: ["hoverfly"],
  trapjaws: ["trapjaw"],
  mosquitoes: ["mosquito"],
  anopheles: ["anopheles"],
  fireflies: ["firefly"],
  glowworms: ["glowworm", "firefly"],
  caterpillars: ["caterpillar"],
  peacocks: ["peacock"],
  processionaries: ["processionary"],
  earwigs: ["earwig"],
  beetles: ["beetle"],
  chafers: ["chafer"],
  guards: ["guard"],
  bombardiers: ["bombardier"],
  mortars: ["mortar"],
  stinkbugs: ["stinkbug"],
  wasps: ["wasp", "nest"],
  hornets: ["hornet"],
  harlequins: ["harlequinlead", "harlequin"],
  cuckoowasps: ["cuckoowasp"],
  weavers: ["weaver", "ant"],
  argiopes: ["argiope", "ant"],
  mothers: ["mother"],
  houseflies: ["housefly"],
  fruitflies: ["fruitfly"],
  greenbottles: ["greenbottle"],
  divingbeetles: ["divingbeetle"],
  waterscorpions: ["waterscorpion"],
  whirligigs: ["whirligig"],
  striders: ["strider"],
  damselflies: ["damselfly"],
  mayflies: ["mayfly"],
  woodlice: ["woodlouse"],
  cockroaches: ["cockroach"],
  cellarspiders: ["cellarspider"],
  millipedes: ["millipede"],
  mealmoths: ["mealmoth"],
  silverfish: ["silverfish"],
  fungusgnats: ["fungusgnat"],
  potatobeetles: ["potatobeetle"],
  froghoppers: ["froghopper"],
  mealybugs: ["mealybug", "herder"],
  owlbutterflies: ["owlbutterfly"],
  crabspiders: ["crabspider"],
  robberflies: ["robberfly"],
  cicadas: ["cicada"],
  locusts: ["locust"],
  clickbeetles: ["clickbeetle"],
  springtails: ["springtail"],
  cavecrickets: ["cavecricket"],
  trapdoors: ["trapdoor"],
  whipspiders: ["whipspider"],
  spitters: ["spitter"],
  ivybees: ["ivybee"],
  craneflies: ["cranefly"],
  admirals: ["admiral"],
  acornweevils: ["acornweevil"],
  wintermoths: ["wintermoth", "wintermothfemale"],
  all: ["ant", "mosquito", "caterpillar", "earwig", "beetle", "bombardier"],
};

/** The wave for each choice. */
export const WAVES: Record<EnemyChoice, Wave> = {
  ants: FIRST_WAVE,
  // 16 carpenter ants in 2 rows of 8. Fewer than the flying ants: each one is tougher, and a hit sends it at Seven.
  carpenters: {
    carpenters: {
      ...FIRST_ANTS,
      columns: 8,
      rows: 2,
      spacingX: 130,
      spacingY: 95,
      top: 320,
      swayDistance: 160,
      entryGapSeconds: 0.16,
    },
  },
  // 40 fire ants in a block as the one of the flying ants.
  fireants: { fireants: FIRST_ANTS },
  // 18 kamikaze ants in 3 rows of 6: each one bursts in a ring.
  kamikazes: {
    kamikazes: { ...FIRST_ANTS, columns: 6, rows: 3, spacingX: 150, spacingY: 95, top: 330 },
  },
  // 40 hover flies in a block as the one of the flying ants: the base enemy of chapter 3.
  hoverflies: { hoverflies: FIRST_ANTS },
  // 2 columns of 18 army ants.
  armyants: { armyants: { columns: 2, length: 18 } },
  // 24 wood ants in 3 rows of 8: they are big, and each one sprays a fan.
  woodants: {
    woodants: { ...FIRST_ANTS, columns: 8, rows: 3, spacingX: 130, spacingY: 95, top: 300 },
  },
  // 32 leafcutter ants in 4 rows of 8.
  leafcutters: {
    leafcutters: {
      ...FIRST_ANTS,
      columns: 8,
      rows: 4,
      spacingX: 135,
      spacingY: 95,
      top: 320,
      swayDistance: 150,
    },
  },
  // 16 mosquitoes in 4 squads.
  mosquitoes: { mosquitoes: { squads: 4, top: 300 } },
  // 16 malaria mosquitoes in 4 squads. Each sting has a kink.
  anopheles: { anopheles: { squads: 4, top: 300 } },
  // A swarm of 16 fireflies in two loose rows.
  fireflies: { fireflies: { count: 16, top: 330 } },
  // 3 females on tall blades of grass, and a swarm of 12 males that they lure down.
  glowworms: { fireflies: { count: 12, top: 330 }, glowworms: { count: 3, top: -60 } },
  // 14 caterpillars, one after the other.
  caterpillars: { caterpillars: { count: 14 } },
  // 12 caterpillars of the peacock butterfly, one after the other. Each one bursts into two rings of spines.
  peacocks: { peacocks: { count: 12 } },
  // 2 chains of 14 processionary caterpillars: the first one from the left, the second one 5 seconds later from the
  // right.
  processionaries: { processionaries: { chains: 2, length: 14 } },
  // 6 earwigs: 3 at each edge.
  earwigs: { earwigs: { count: 6, top: 200 } },
  // 3 rhinoceros beetles in a row.
  beetles: { beetles: { count: 3, top: 250 } },
  // 7 rose chafers in a loose row. A chafer over Seven drops on him.
  chafers: { chafers: { count: 7, top: 260 } },
  // 6 guard ants in a loose row. Now and then one curls up into a ball and bounces through the field.
  guards: { guards: { count: 6, top: 300 } },
  trapjaws: { trapjaws: { count: 12, top: 320 } },
  // 4 bombardier beetles in a row.
  bombardiers: { bombardiers: { count: 4, top: 300 } },
  // 2 mortar beetles in a row, also in a larger wave (the user, 2026-12-23; before, up to 4).
  mortars: { mortars: { count: 2, top: 300 } },
  // 4 stink bugs over the field.
  stinkbugs: { stinkbugs: { count: 4, top: 270 } },
  // One wasp nest at the top, and 4 wasps that fly in at the start. The nest makes more wasps until it breaks.
  wasps: { wasps: { nests: 1, top: 290, wasps: 4 } },
  // 4 hornets, each at its own station. Each one hunts alone, two passes in one attack.
  hornets: { hornets: { count: 4, top: 300 } },
  // One squad of harlequin ladybugs: the leader and three pairs. They attack in pairs, from both sides.
  harlequins: { harlequins: { count: 7, top: 320 } },
  // 5 cuckoo wasps. A hit rolls one up into a ball that bounces through the field.
  cuckoowasps: { cuckoowasps: { count: 5, top: 250 } },
  // Two orb weavers with one web each, and a small block of ants behind the webs (higher up). The player sees at once
  // what the webs are for. The block sways less, so that the webs cover most of it.
  weavers: {
    ants: {
      ...FIRST_ANTS,
      columns: 6,
      rows: 2,
      spacingX: 110,
      spacingY: 80,
      top: 360,
      swayDistance: 100,
    },
    weavers: { count: 2, top: 130 },
  },
  // Two wasp spiders with the same small block of ants behind their webs.
  argiopes: {
    ants: {
      ...FIRST_ANTS,
      columns: 6,
      rows: 2,
      spacingX: 110,
      spacingY: 80,
      top: 360,
      swayDistance: 100,
    },
    argiopes: { count: 2, top: 130 },
  },
  // Three spider mothers on their threads, each with her egg sac.
  mothers: { mothers: { count: 3 } },
  // 8 house flies. Each one jumps aside from a stone, and then hangs without breath.
  houseflies: { houseflies: { count: 8, top: 340 } },
  // One cloud of 60 fruit flies. Its shape tells its attack.
  fruitflies: { fruitflies: { count: 60, top: 190 } },
  // 3 greenbottles in a line. They cross the field and drop egg clusters.
  greenbottles: { greenbottles: { count: 3, top: 240 } },
  // 3 diving beetles (the user, 2026-12-14: 4 were too many). They take turns: there is always one to shoot soon.
  divingbeetles: { divingbeetles: { count: 3 } },
  // 6 water scorpions (the user, 2026-12-14: 8 were too many) between dead leaves that drift down with the water.
  waterscorpions: { waterscorpions: { count: 6, flow: 85, leafEvery: 0.55 } },
  // 38 whirligig beetles in 4 whirls: the base enemy of chapter 4. A shot makes the neighbors dive.
  whirligigs: { whirligigs: { count: 38, top: 175 } },
  // 5 water striders. Where their rings cross, the water shoots up.
  striders: { striders: { count: 5, top: 330 } },
  // 4 damselflies (the user, 2026-12-14: 6 were too many). They step aside from a stone, but only twice. Two of them draw
  // a wheel and dart through the field.
  damselflies: { damselflies: { count: 4, top: 360 } },
  // 36 mayflies in 6 columns. The first hit takes only their skin.
  mayflies: { mayflies: { count: 36, top: 370 } },
  // 26 woodlice: a triangle of 15 balls rolls in, then two lines walk in from the sides. The base enemy of chapter 5.
  woodlice: { woodlice: { count: 26, top: 350 } },
  // 12 cockroaches. In the light of a lamp, they panic.
  cockroaches: { cockroaches: { count: 12 } },
  // 5 cellar spiders. A hit makes one whirl: the stones fly off, then it is dizzy.
  cellarspiders: { cellarSpiders: { count: 5, top: 320 } },
  // 3 millipedes of 20 segments: slow walls that catch the stones.
  millipedes: { millipedes: { count: 3, length: 20, top: 325 } },
  // 30 meal moths in 6 flocks around the lamps. A flare draws them into its light.
  mealmoths: { mealmoths: { count: 30, top: 230 } },
  // 10 silverfish in 3 shoals, on the joints of the floor.
  silverfish: { silverfish: { count: 10 } },
  // 16 fungus gnats. They rise in columns out of the soil at the bottom edge, and dive from their places at the top.
  fungusgnats: { fungusgnats: { count: 16, top: 330 } },
  // 9 potato beetles: three teams that play volleyball with a tomato.
  potatobeetles: { potatobeetles: { count: 9, top: 350 } },
  // 6 froghoppers. Each leap leaves a ball of foam that stops the stones.
  froghoppers: { froghoppers: { count: 6, top: 320 } },
  // 8 mealybugs in 2 rows of 4, each one with the ant that carries it. The wax takes the first hits.
  mealybugs: {
    mealybugs: {
      ...FIRST_ANTS,
      columns: 4,
      rows: 2,
      spacingX: 210,
      spacingY: 130,
      // A little high: its wide room (the bug and its ant) makes the wheels large.
      top: 340,
      swayDistance: 150,
      swaySeconds: 8,
      entrySeconds: 2.6,
      entryGapSeconds: 0.3,
    },
  },
  // 4 owl butterflies on wide loops. Closed, they take half the damage; open, they shoot, and they take double.
  owlbutterflies: { owlbutterflies: { count: 4, top: 250 } },
  // 8 crab spiders on petals that drift down, between empty petals. They leap at Seven on a thread.
  crabspiders: { crabspiders: { count: 8, top: 330 } },
  // 6 robber flies at the edges. Their aim line goes to the place where Seven will be.
  robberflies: { robberflies: { count: 6, top: 330 } },
  // 5 cicadas on stalks. They sing one after the other: rings with one gap.
  cicadas: { cicadas: { count: 5, top: 350 } },
  // 40 locusts in one river. It crosses the field in wide curves, and comes back until it is shot.
  locusts: { locusts: { count: 40 } },
  // 5 click beetles. Two of them dive at the same time: the others lie on their backs, or wait at the top.
  clickbeetles: { clickbeetles: { count: 5, top: 320 } },
  // 48 springtails in 2 crowds. One flip scares the next ones: a crowd is a bowl of popcorn.
  springtails: { springtails: { count: 48 } },
  // 5 cave crickets on the side walls. Their feelers sweep the field: where a tip finds Seven, one leaps.
  cavecrickets: { cavecrickets: { count: 5, top: 345 } },
  // 6 trapdoor spiders under their lids. Trip threads lie around each lid.
  trapdoors: { trapdoors: { count: 6, top: 350 } },
  // 5 whip spiders on slabs. Their legs feel for Seven, and their whips sweep wide arcs.
  whipspiders: { whipspiders: { count: 5, top: 385 } },
  // 6 spitting spiders on 3 ropes. Their sticky ribbons stay in the air.
  spitters: { spitters: { count: 6, top: 415 } },
  // 2 balls of 19 ivy bees. Hits peel the bees off: they shoot and come back.
  ivybees: { ivybees: { count: 38 } },
  // 12 crane flies. A hit takes a leg, not a life, and the legs twitch on the floor.
  craneflies: { craneflies: { count: 12, top: 300 } },
  // 12 red admirals. They reel in loops, hiccup and bump into each other.
  admirals: { admirals: { count: 12 } },
  // 12 acorn weevils. Each third one comes on an acorn: a stone makes it roll.
  acornweevils: { acornweevils: { count: 12 } },
  // 13 winter moths with wings and 5 females without wings. The males leave stars of ice in the air.
  wintermoths: { wintermoths: { count: 13, females: 5 } },
  // 30 ants, 2 squads of mosquitoes over the block, 8 caterpillars, 2 earwigs under the block, one beetle
  // under the block (it catches the stones for the ants, as a shield), and 2 bombardiers high over the squads.
  // One bombardier alone would float in the middle, right over Seven at the start: he shot it before its
  // first shot.
  all: {
    ants: { ...FIRST_ANTS, rows: 3, top: 280 },
    mosquitoes: { squads: 2, top: 395 },
    caterpillars: { count: 8 },
    earwigs: { count: 2, top: 20 },
    beetles: { count: 1, top: 0 },
    bombardiers: { count: 2, top: 425 },
  },
};

/**
 * The bosses that the player can fight on the setup screen, in the tab "Bosses". A boss fight is one wave with the boss
 * alone. The campaign has the same bosses at the end of its chapters (CAMPAIGN.md).
 */
export const BOSS_CHOICES = [
  "bigcaterpillar",
  "seedcracker",
  "giantcutter",
  "bulletant",
  "antqueen",
  "centipede",
  "harvestman",
  "stagbeetle",
  "flylord",
  "waspqueen",
  "caddis",
  "dragonfly",
  "giantmosquito",
  "deathwatch",
  "roachking",
  "ironwoodlouse",
  "walkingleaf",
  "mantis",
  "atlasmoth",
  "blackbiker",
  "diva",
  "greenknight",
  "watchman",
  "count",
  "greatweaver",
  "thornking",
  "fogcrow",
  "drillmaster",
] as const;

export type BossChoice = (typeof BOSS_CHOICES)[number];

/**
 * The bosses at the end of a chapter: each one has 5 phases (`ChapterBossInfo`). The other bosses are mini bosses
 * with 3 phases. A new boss of a chapter goes into this list, and its state has `BossParts<PhaseNumber>`.
 */
export const CHAPTER_BOSSES = [
  "antqueen",
  "stagbeetle",
  "waspqueen",
  "giantmosquito",
  "ironwoodlouse",
  "mantis",
  "greenknight",
  "greatweaver",
  "thornking",
] as const satisfies BossChoice[];
export type ChapterBoss = (typeof CHAPTER_BOSSES)[number];

/** The kinds of enemies of each boss: the setup shows them at its sides. */
export const BOSS_KINDS: Record<BossChoice, EnemyKindName[]> = {
  bigcaterpillar: ["bigcaterpillar"],
  seedcracker: ["seedcracker"],
  giantcutter: ["giantcutter"],
  bulletant: ["bulletant"],
  antqueen: ["antqueen"],
  centipede: ["centipede"],
  harvestman: ["harvestman"],
  stagbeetle: ["stagbeetle"],
  flylord: ["flylord"],
  waspqueen: ["waspqueen"],
  caddis: ["caddis"],
  dragonfly: ["dragonfly"],
  giantmosquito: ["giantmosquito"],
  deathwatch: ["deathwatch"],
  ironwoodlouse: ["ironwoodlouse"],
  roachking: ["roachking"],
  walkingleaf: ["walkingleaf"],
  mantis: ["mantis"],
  atlasmoth: ["atlasmoth"],
  blackbiker: ["blackbiker"],
  diva: ["diva", "divachoir"],
  greenknight: ["greenknight"],
  watchman: ["watchman"],
  count: ["count", "countmoth", "countbat"],
  greatweaver: ["greatweaver"],
  thornking: ["thornking"],
  fogcrow: ["fogcrow"],
  drillmaster: ["drillmaster"],
};

/** The wave of each boss fight. */
export const BOSS_WAVES: Record<BossChoice, Wave> = {
  // The small caterpillars come only when the boss calls them: their groups have none at the start.
  bigcaterpillar: {
    bigCaterpillar: { top: 170 },
    caterpillars: { count: 0 },
    peacocks: { count: 0 },
  },
  // The big seeds come only when it tosses them.
  seedcracker: { seedCracker: { top: 210 }, bigSeeds: { count: 0 } },
  // The prototypes of two mini bosses (the user decides later where they go in the campaign).
  // Her leaf blades come only when she throws them.
  giantcutter: { giantCutter: { top: 230 }, leafBlades: { count: 0 } },
  bulletant: { bulletAnt: { top: 200 } },
  // Her soldiers come only when she commands them.
  antqueen: { antQueen: { top: 180 }, soldiers: { count: 0 }, bearers: { count: 4 } },
  // Its body comes with its head.
  centipede: { centipede: { top: 165 }, centipedeSegments: { count: CENTIPEDE.body.most } },
  // Its feet come with its body.
  harvestman: { harvestman: { top: 205 }, harvestmanFeet: { count: 8 } },
  // His pieces of bark come only when he throws them, and his guests (`guests` in `STAG_BEETLE`) while he walks.
  stagbeetle: {
    stagBeetle: { top: 210 },
    stagBranches: { count: 0 },
  },
  // His courtiers and his pupae come only when he calls them.
  flylord: { flylord: { top: 205 }, courtiers: { count: 0 }, pupae: { count: 0 } },
  // Her walls of paper come only when she builds them, and her guard only when she calls it.
  waspqueen: { waspQueen: { top: 205 }, paperWalls: { count: 0 }, waspGuards: { count: 0 } },
  // The columns of its house come with it. Its things and its nets come only in the fight.
  caddis: {
    caddis: { top: 190 },
    caddisParts: { count: CADDIS.house.columns },
    caddisThings: { count: 0 },
    caddisNets: { count: 0 },
  },
  dragonfly: { dragonfly: { top: 205 } },
  // Her rafts, her larvae and the young mosquitoes come only when she lays them, and her doubles only in her mirror.
  giantmosquito: {
    giantMosquito: { top: 205 },
    mosquitoDoubles: { count: 0 },
    eggRafts: { count: 0 },
    wrigglers: { count: 0 },
    hatchlings: { count: 0 },
  },
  // Its barrel comes with it. The hands, the cork and the pendulum come only in the fight.
  deathwatch: { deathwatch: { top: 185 }, deathwatchParts: { count: 1 } },
  // Its young come only out of the well, and its plates and shells only in the fight.
  ironwoodlouse: {
    ironWoodlouse: { top: 185 },
    ironParts: { count: 0 },
    woodlice: { count: 0, top: 70 },
  },
  // His court comes only when he calls it. He brings the big lamp of his hall: its switch is part of the fight.
  roachking: {
    roachKing: { top: 165 },
    roachKingHead: { count: 1 },
    cockroaches: { count: 0 },
    lamps: ROACH_LIGHT,
  },
  // The leaves of her entrance lie around her. More leaves come when she hides, her eggs when she drops them.
  walkingleaf: {
    walkingLeaf: { top: 200 },
    fallenLeaves: { count: WALKING_LEAF.entrance.leaves },
    leafNymphs: { count: 0 },
  },
  // Her egg cases and her nymphs come only in the fight. She brings the stems of the crown.
  mantis: {
    mantis: { top: MANTIS.entrance.floorY },
    oothecas: { count: 0 },
    mantisNymphs: { count: 0 },
  },
  // It brings the two grow lamps of the palm house: a lamp that flares draws it in.
  atlasmoth: { atlasMoth: { top: 190 }, lamps: ATLAS_LAMPS },
  // The post of the old fence comes with the ground, its gang only when it calls it.
  blackbiker: {
    blackBiker: { top: 215 },
    bikerPosts: { count: 1 },
    bikerBees: { count: 0 },
  },
  diva: { diva: { bud: 1 }, divaChoir: { count: 0 } },
  // His squires come only when he calls them, and his shield only in phase 4.
  greenknight: {
    greenKnight: { top: 205 },
    knightSquires: { count: 0 },
    knightShields: { count: 0 },
  },
  // The crystals of his hall come with the ground.
  watchman: { watchman: { top: 225 }, watchCrystals: { count: 3 } },
  // His cries wake the moths, and he calls the small bats.
  count: { theCount: { top: 195 }, countMoths: { count: 0 }, countBats: { count: 0 } },
  // Her nets, her cocoons and her young come only in the fight.
  greatweaver: {
    greatWeaver: { hub: 90 },
    weaverNets: { count: 0 },
    weaverCocoons: { count: 0 },
    weaverlings: { count: 0 },
  },
  // He sleeps under his heap of leaves.
  thornking: { thornKing: { top: 215 } },
  // The bottle cap of her entrance comes with the ground.
  fogcrow: { fogCrow: { top: 430 }, crowThings: { count: 1 } },
  // His grubs come only when he wakes them, and his logs only when he throws them.
  drillmaster: {
    drillmaster: { top: 215 },
    drillGrubs: { count: 0 },
    drillLogs: { count: 0 },
  },
};

/** What the shared parts of a boss know of each boss (see `BossInfo`). A boss of a chapter has all 5 phases. */
export const BOSS_INFO: {
  [K in BossChoice]: K extends ChapterBoss ? ChapterBossInfo : BossInfo;
} = {
  bigcaterpillar: BIG_CATERPILLAR,
  seedcracker: SEED_CRACKER,
  giantcutter: GIANT_CUTTER,
  bulletant: BULLET_ANT,
  antqueen: ANT_QUEEN,
  centipede: CENTIPEDE,
  harvestman: HARVESTMAN,
  stagbeetle: STAG_BEETLE,
  flylord: FLYLORD,
  waspqueen: WASP_QUEEN,
  caddis: CADDIS,
  dragonfly: DRAGONFLY,
  giantmosquito: GIANT_MOSQUITO,
  deathwatch: DEATHWATCH,
  ironwoodlouse: IRON_WOODLOUSE,
  roachking: ROACH_KING,
  walkingleaf: WALKING_LEAF,
  mantis: MANTIS,
  atlasmoth: ATLAS_MOTH,
  blackbiker: BLACK_BIKER,
  diva: DIVA,
  greenknight: GREEN_KNIGHT,
  watchman: WATCHMAN,
  count: THE_COUNT,
  greatweaver: GREAT_WEAVER,
  thornking: THORN_KING,
  fogcrow: FOG_CROW,
  drillmaster: DRILLMASTER,
};
