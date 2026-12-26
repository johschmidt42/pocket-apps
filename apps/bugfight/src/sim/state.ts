import type { FieldView } from "../content/field-view.ts";
import type { BossHeart, DropKind } from "../content/drops.ts";
import type { EnemyKindName } from "../content/enemies.ts";
import { PLAYER } from "../content/tuning.ts";
import { NO_UPGRADES } from "../content/upgrades.ts";
import { FIRST_WAVE, type Wave } from "../content/waves.ts";
import {
  DANDELION,
  DEFAULT_PRIMARY,
  DEFAULT_SPECIAL,
  type MagazineSpec,
  SEED_SHOOTER,
  SPECIAL,
} from "../content/weapons.ts";
import type { Course } from "./bottle-course.ts";
import type { Chandelier, TrapFloor } from "./cellar-hazards-state.ts";
import type { Feeding, Flytrap } from "./state-flytraps.ts";
import type { HeadSeed, Seedhead } from "./state-seedheads.ts";
import type { FreedFirefly, FreedLarva, HangingCocoon } from "./state-hanging-cocoons.ts";
import type { Spitter, SpitterAttack, WhipSpider, WhipSpiderAttack } from "./state-spinners.ts";
import type { Chestnut, Husk } from "./state-husks.ts";
import type { CraneFly, IvyBee, IvyBeeAttack, ShedLeg } from "./state-ivy-guests.ts";
import type { Pinwheel } from "./state-pinwheel.ts";
import type { Chestnuts } from "./state-chestnuts.ts";
import type { Kite } from "./state-kite.ts";
import type { Frost } from "./state-frost.ts";
import type { Harvester } from "./state-harvester.ts";
import type { EchoLake, GlowCurtains, Organ } from "./state-cave-hazards.ts";
import type { BaleStorm } from "./bales-state.ts";
import type { MiddayHeat, PestControl } from "./greenhouse-hazards-state.ts";
import { createEnemies } from "./enemies.ts";
import type { Countdown, Point, RowAttack } from "./enemy-helpers.ts";
import { firstAttacks } from "./enemy-kinds.ts";
import { fieldOf, SIDE_ENTRY, type Field } from "./field.ts";
import { sideWave } from "./side-view.ts";
import type { AntQueen, Bearer, Soldier } from "./state-boss-antqueen.ts";
import type { BigCaterpillar } from "./state-boss-bigcaterpillar.ts";
import type { BulletAnt } from "./state-boss-bulletant.ts";
import type { Caddis, CaddisNet, CaddisPart, CaddisThing } from "./state-boss-caddis.ts";
import type { Centipede, CentipedeSegment } from "./state-boss-centipede.ts";
import type { Deathwatch, DeathwatchPart } from "./state-boss-deathwatch.ts";
import type { Dragonfly } from "./state-boss-dragonfly.ts";
import type { AtlasMoth } from "./state-boss-atlasmoth.ts";
import type { BikerBee, BikerPost, BlackBiker } from "./state-boss-blackbiker.ts";
import type { WatchCrystal, Watchman } from "./state-boss-watchman.ts";
import type { CrowThing, FogCrow } from "./state-boss-fogcrow.ts";
import type { Diva, DivaChoir } from "./state-boss-diva.ts";
import type { Count, CountBat, CountMoth } from "./state-boss-count.ts";
import type { DrillGrub, DrillLog, Drillmaster } from "./state-boss-drillmaster.ts";
import type { Courtier, Flylord, Pupa } from "./state-boss-flylord.ts";
import type { GiantCutter, LeafBlade } from "./state-boss-giantcutter.ts";
import type {
  EggRaft,
  GiantMosquito,
  Hatchling,
  MosquitoDouble,
  Wriggler,
} from "./state-boss-giantmosquito.ts";
import type { Harvestman, HarvestmanFoot } from "./state-boss-harvestman.ts";
import type { IronPart, IronWoodlouse } from "./state-boss-ironwoodlouse.ts";
import type { GreenKnight, KnightShield, KnightSquire } from "./state-boss-greenknight.ts";
import type { GreatWeaver, WeaverCocoon, Weaverling, WeaverNet } from "./state-boss-greatweaver.ts";
import type { Mantis, MantisNymph, Ootheca } from "./state-boss-mantis.ts";
import type { ThornKing } from "./state-boss-thornking.ts";
import type { RoachKing, RoachKingHead } from "./state-boss-roachking.ts";
import type { BigSeed, SeedCracker } from "./state-boss-seedcracker.ts";
import type { StagBeetle, StagBranch } from "./state-boss-stagbeetle.ts";
import type { PaperWall, WaspGuard, WaspQueen } from "./state-boss-waspqueen.ts";
import type { FallenLeaf, LeafNymph, WalkingLeaf } from "./state-boss-walkingleaf.ts";
import type {
  CellarSpider,
  CoalBurst,
  Cockroach,
  Cricket,
  FossilSlab,
  FossilWake,
  Hawkmoth,
  Lump,
  Mealmoth,
  Millipede,
  MillipedeBody,
  MothDust,
  MothFlock,
  Shoal,
  SilkLoop,
  SilkRope,
  Silverfish,
  Woodlouse,
} from "./state-cellar.ts";
import type { Chain, Side } from "./state-enemy-base.ts";
import type {
  Foam,
  Froghopper,
  Fungusgnat,
  GnatColumn,
  JuiceStain,
  PotatoBeetle,
  PotatoTeam,
  Tomato,
} from "./state-pests.ts";
import type { Herder, Mealybug, OwlButterfly } from "./state-greenhouse-swarms.ts";
import type {
  Cicada,
  CicadaAttack,
  CrabSpider,
  CrabSpiderAttack,
  RobberFly,
  RobberFlyAttack,
} from "./state-hunters.ts";
import type { ClickBeetle, Locust, LocustAttack } from "./state-hoppers.ts";
import type {
  CaveCricket,
  CaveCricketAttack,
  Springtail,
  SpringtailAttack,
  TrapdoorSpider,
} from "./state-cave-jumpers.ts";
import type {
  AcornWeevil,
  Admiral,
  DropReel,
  WinterMoth,
  WinterMothAttack,
  WinterMothFemale,
} from "./state-autumn-fliers.ts";
import type { Egg, Puffball, RollBall, Roller, Thief } from "./state-forest.ts";
import type { LessonState } from "./state-lesson.ts";
import type { Aphid, Clod, Drone, Honeypot, Princess, Raft, Raindrop } from "./state-nest.ts";
import type {
  Bottle,
  Chaser,
  EggBurst,
  Eggcluster,
  FlySwarm,
  Fruitfly,
  Greenbottle,
  Housefly,
  Kernel,
  LazyFly,
  Muffin,
  PopBurst,
  SwatNow,
} from "./state-picnic.ts";
import type {
  Beam,
  Burn,
  Cocoon,
  CorkFoam,
  Doll,
  LinkedHit,
  Vortex,
  SpringSpin,
  Fluff,
  Magazine,
  Player,
  Pod,
  Puff,
  Seed,
  Sighted,
  SpecialBurst,
  SpecialShot,
  Sticky,
  Stiff,
  StoneHits,
} from "./state-player.ts";
import type {
  Cattail,
  Cleg,
  Damselfly,
  DanceMidge,
  Divingbeetle,
  DriftLeaf,
  Frog,
  Mayfly,
  MayflySkin,
  Midge,
  MidgeCloud,
  Pearl,
  PearlGift,
  PondTile,
  Spout,
  StormBolt,
  Strider,
  StriderRing,
  WaterNut,
  Waterscorpion,
  Whirl,
  Whirligig,
} from "./state-pond.ts";
import type {
  Anopheles,
  Ant,
  Argiope,
  ArmyAnt,
  Beetle,
  Bombardier,
  Carpenter,
  Caterpillar,
  Chafer,
  Cloud,
  CuckooWasp,
  Earwig,
  Eggsac,
  FallingLeaf,
  FireAnt,
  Firefly,
  Glowworm,
  Guard,
  Harlequin,
  HarlequinLead,
  Hornet,
  Hoverfly,
  Kamikaze,
  Leafcutter,
  Mortar,
  Mosquito,
  Mother,
  Nest,
  Peacock,
  Processionary,
  Shell,
  Spiderling,
  StinkBomb,
  Stinkbug,
  Trapjaw,
  Wasp,
  Weaver,
  Web,
  WoodAnt,
} from "./state-wave-kinds.ts";

// The state of the game. The types of the parts are in `sim/state-*.ts`: one file for Seven, one for the fields of all
// enemies, one for the enemies of the free play, one for each chapter, and one for each boss. This file gives all of
// them, so that each module imports the state from here. A new boss gets its own file (`state-boss-<kind>.ts`).
// The hazards of a level have their own state files (`*-hazards-state.ts`, `bales-state.ts`): only their modules need them.
export type * from "./state-player.ts";
export type * from "./state-enemy-base.ts";
export type * from "./state-lesson.ts";
export type * from "./state-nest.ts";
export type * from "./state-forest.ts";
export type * from "./state-picnic.ts";
export type * from "./state-pond.ts";
export type * from "./state-cellar.ts";
export type * from "./state-flytraps.ts";
export type * from "./state-seedheads.ts";
export type * from "./state-hanging-cocoons.ts";
export type * from "./state-spinners.ts";
export type * from "./state-husks.ts";
export type * from "./state-ivy-guests.ts";
export type * from "./state-pinwheel.ts";
export type * from "./state-cave-hazards.ts";
export type * from "./state-chestnuts.ts";
export type * from "./state-kite.ts";
export type * from "./state-frost.ts";
export type * from "./state-pests.ts";
export type * from "./state-hunters.ts";
export type * from "./state-hoppers.ts";
export type * from "./state-cave-jumpers.ts";
export type * from "./state-autumn-fliers.ts";
export type * from "./state-harvester.ts";
export type * from "./state-boss-seedcracker.ts";
export type * from "./state-boss-giantcutter.ts";
export type * from "./state-boss-bulletant.ts";
export type * from "./state-boss-waspqueen.ts";
export type * from "./state-boss-giantmosquito.ts";
export type * from "./state-boss-stagbeetle.ts";
export type * from "./state-boss-ironwoodlouse.ts";
export type * from "./state-boss-mantis.ts";
export type * from "./state-boss-greenknight.ts";
export type * from "./state-boss-greatweaver.ts";
export type * from "./state-boss-thornking.ts";
export type * from "./state-boss-centipede.ts";
export type * from "./state-boss-flylord.ts";
export type * from "./state-boss-roachking.ts";
export type * from "./state-boss-dragonfly.ts";
export type * from "./state-boss-atlasmoth.ts";
export type * from "./state-boss-count.ts";
export type * from "./state-boss-blackbiker.ts";
export type * from "./state-boss-watchman.ts";
export type * from "./state-boss-fogcrow.ts";
export type * from "./state-boss-diva.ts";
export type * from "./state-boss-drillmaster.ts";
export type * from "./state-boss-caddis.ts";
export type * from "./state-boss-deathwatch.ts";
export type * from "./state-boss-harvestman.ts";
export type * from "./state-boss-antqueen.ts";
export type * from "./state-boss-bigcaterpillar.ts";
export type * from "./state-boss-walkingleaf.ts";
export type * from "./state-wave-kinds.ts";
export type * from "./state-greenhouse-swarms.ts";

/** A full magazine. */
export function fullMagazine(spec: MagazineSpec): Magazine {
  return { kind: "magazine", rounds: spec.rounds, locked: false, waitTicks: 0, idleTicks: 0 };
}

export type Enemy =
  | Ant
  | Carpenter
  | FireAnt
  | Leafcutter
  | WoodAnt
  | ArmyAnt
  | Kamikaze
  | Hoverfly
  | Trapjaw
  | Mosquito
  | Anopheles
  | Firefly
  | Glowworm
  | Caterpillar
  | Peacock
  | Processionary
  | Earwig
  | Beetle
  | Chafer
  | Guard
  | Bombardier
  | Mortar
  | Stinkbug
  | Nest
  | Wasp
  | Hornet
  | HarlequinLead
  | Harlequin
  | CuckooWasp
  | Housefly
  | Fruitfly
  | Greenbottle
  | Eggcluster
  | Divingbeetle
  | Waterscorpion
  | Whirligig
  | Strider
  | Damselfly
  | Mayfly
  | Woodlouse
  | Cockroach
  | CellarSpider
  | Millipede
  | Mealmoth
  | Silverfish
  | Fungusgnat
  | PotatoBeetle
  | Froghopper
  | Weaver
  | Argiope
  | Mother
  | Eggsac
  | Spiderling
  | BigCaterpillar
  | AntQueen
  | Soldier
  | Bearer
  | Aphid
  | Raindrop
  | Clod
  | Drone
  | Princess
  | Honeypot
  | Raft
  | Puffball
  | Thief
  | Roller
  | RollBall
  | Bottle
  | Chaser
  | LazyFly
  | Kernel
  | Lump
  | Pearl
  | PondTile
  | DanceMidge
  | Midge
  | WaterNut
  | Cattail
  | Cleg
  | Cricket
  | Hawkmoth
  | SeedCracker
  | BigSeed
  | GiantCutter
  | LeafBlade
  | BulletAnt
  | StagBeetle
  | StagBranch
  | IronWoodlouse
  | IronPart
  | Mantis
  | Ootheca
  | MantisNymph
  | GreenKnight
  | KnightSquire
  | KnightShield
  | GreatWeaver
  | WeaverNet
  | WeaverCocoon
  | Weaverling
  | ThornKing
  | Centipede
  | CentipedeSegment
  | Harvestman
  | HarvestmanFoot
  | Flylord
  | RoachKing
  | RoachKingHead
  | Dragonfly
  | AtlasMoth
  | BlackBiker
  | BikerPost
  | BikerBee
  | Watchman
  | WatchCrystal
  | FogCrow
  | CrowThing
  | Diva
  | DivaChoir
  | Count
  | CountMoth
  | CountBat
  | Drillmaster
  | DrillGrub
  | DrillLog
  | Courtier
  | Pupa
  | Caddis
  | CaddisPart
  | CaddisThing
  | CaddisNet
  | Deathwatch
  | DeathwatchPart
  | WaspQueen
  | PaperWall
  | WaspGuard
  | GiantMosquito
  | MosquitoDouble
  | EggRaft
  | Wriggler
  | Hatchling
  | WalkingLeaf
  | FallenLeaf
  | LeafNymph
  | Mealybug
  | Herder
  | OwlButterfly
  | CrabSpider
  | WhipSpider
  | Spitter
  | RobberFly
  | Cicada
  | Locust
  | ClickBeetle
  | Springtail
  | CaveCricket
  | TrapdoorSpider
  | IvyBee
  | CraneFly
  | Admiral
  | AcornWeevil
  | WinterMoth
  | WinterMothFemale;

/**
 * The next attack of each kind of enemy that attacks in turns. Each one counts down `ticks` to the next attack. The file
 * of the kind makes the first value (see `firstAttacks()` in `enemy-kinds.ts`) and starts the attacks.
 */
export type Attacks = {
  /** After `ticks`, the squad `squad` attacks (or the next squad that can). */
  mosquito: { ticks: number; squad: number };
  /** The same for the squads of malaria mosquitoes. */
  anopheles: { ticks: number; squad: number };
  /** After `ticks`, an earwig at the edge `side` attacks (or one at the other edge). */
  earwig: { ticks: number; side: Side };
  /** After `ticks`, the beetle at `slot` attacks (or the next one that can). */
  beetle: RowAttack;
  /** After `ticks`, the bombardier at `slot` shoots (or the next one that can). */
  bombardier: RowAttack;
  /** The same for the mortar beetles. */
  mortar: RowAttack;
  /** After `ticks`, the next female of the fireflies calls (the one at `slot`, or the next one that can). */
  glowworm: RowAttack;
  /** After `ticks`, the next rose chafer over Seven drops. */
  chafer: Countdown;
  /** After `ticks`, the next guard ant curls up into a ball. */
  guard: Countdown;
  /** After `ticks`, the next wood ant aims and sprays its fan. */
  woodant: Countdown;
  /** After `ticks`, the next kamikaze ant swells and dives. */
  kamikaze: Countdown;
  /** After `ticks`, the next hover fly darts over Seven. */
  hoverfly: Countdown;
  /** After `ticks`, the next trap-jaw ant opens its jaws and jumps. */
  trapjaw: Countdown;
  /** After `ticks`, a stink bug lobs the next stink bomb. */
  stinkbug: Countdown;
  /** After `ticks`, the wasp that rested longest in the swarm buzzes. */
  wasp: Countdown;
  /** After `ticks`, the hornet that patrolled longest buzzes. */
  hornet: Countdown;
  /** After `ticks`, the leader of a squad sends the next pair, or the next one of a squad without a leader attacks. */
  harlequin: Countdown;
  /** After `ticks`, the next cuckoo wasp aims and shoots its fan. */
  cuckoowasp: Countdown;
  /** After `ticks`, the next house fly dashes at Seven. */
  housefly: Countdown;
  /** The clouds of fruit flies. */
  fruitfly: { swarms: FlySwarm[] };
  /** The carpet of the line of greenbottles: the columns of the run `run` start from this x. */
  greenbottle: { run: number; anchorX: number };
  /** After `ticks`, the next diving beetle comes up under Seven. `hiddenTicks`: since the last one was in reach. */
  divingbeetle: { ticks: number; hiddenTicks: number };
  /**
   * The water scorpions: no one strikes for `ticks`, the next dead leaf drifts in after `leafTicks`, the leaves on the
   * water, and the number of the leaves so far.
   */
  waterscorpion: { ticks: number; leafTicks: number; leaves: DriftLeaf[]; count: number };
  /** The whirls, the ticks until the next one throws, and the number of the throws so far. */
  whirligig: { ticks: number; throws: number; whirls: Whirl[] };
  /** The ticks until the next concert of the water striders, the number of the concerts, the rings and the spouts now. */
  strider: {
    ticks: number;
    concerts: number;
    rings: StriderRing[];
    spouts: Spout[];
    /** The place of Seven in the last tick, and his way in a tick. */
    seven: { x: number; y: number; paceX: number; paceY: number };
  };
  /** After `ticks`, the next two damselflies fly into a wheel. */
  damselfly: Countdown;
  /**
   * The mayflies: after `ticks`, the next ones fall, or the ball of light sends its next ring. The skins that sink. `ball`: the
   * middle of the ball of light, once the last ones gather.
   */
  mayfly: { ticks: number; skins: MayflySkin[]; ball: Point | null; turned: number };
  /**
   * The woodlice: after `ticks`, the next ones roll at Seven. The clashes of the chain that runs now, and the ticks
   * until it ends.
   */
  woodlouse: { ticks: number; chain: number; chainTicks: number };
  /** After `ticks`, the next cockroaches rush at Seven. */
  cockroach: Countdown;
  /**
   * The cellar spiders: the ticks until the next lasso and until the next rope, the number of the throws, the loops of silk
   * and the rope now, and the place of Seven in the last tick with his way in a tick.
   */
  cellarspider: {
    ticks: number;
    ropeTicks: number;
    throws: number;
    loops: SilkLoop[];
    rope: SilkRope | null;
    seven: { x: number; y: number; paceX: number; paceY: number };
  };
  /** The whole millipedes: each one moves its segments. */
  millipede: { bodies: MillipedeBody[] };
  /** After `ticks`, the next flock of meal moths attacks. The flocks, the dust behind their lines, and its next id. */
  mealmoth: { ticks: number; flocks: MothFlock[]; dust: MothDust[]; nextDust: number };
  /** After `ticks`, the next shoal of silverfish rushes. `drift`: how far the ground went down. */
  silverfish: { ticks: number; drift: number; shoals: Shoal[] };
  /** The fungus gnats: the ticks to the next column, dive and spit, and the columns in their warning. */
  fungusgnat: {
    columnTicks: number;
    diveTicks: number;
    spitTicks: number;
    columns: GnatColumn[];
    nextColumn: number;
  };
  /** The teams of the potato beetles, their tomatoes, the ticks to the next smash, and the stains of the juice. */
  potatobeetle: {
    teams: PotatoTeam[];
    tomatoes: Tomato[];
    stains: JuiceStain[];
    nextTomato: number;
    smashTicks: number;
  };
  /** The balls of foam of the froghoppers, the next id of one, and the ticks to the next pounce. */
  froghopper: { foams: Foam[]; nextFoam: number; pounceTicks: number };
  /** After `ticks`, the next weaver can bite. */
  weaver: Countdown;
  /** After `ticks`, the next wasp spider can bite. */
  argiope: Countdown;
  /** After `ticks`, the next lightning of a shower of rain flashes. */
  raindrop: Countdown;
  /**
   * The nuptial flight: the number of the next swarm in its list, the ticks that the hint of a perfect swarm still
   * shows, and the place of a perfect swarm whose bonus comes in the next tick (or `null`).
   */
  drone: { next: number; perfectTicks: number; perfect: Point | null };
  /** The honey chamber: the number of the next pass of honeypot ants in its list. */
  honeypot: { next: number };
  /** The flood: the number of the next raft in its list. */
  raft: { next: number };
  /** The puffballs: the number of the next big one in its list, and those that burst: their pieces fly out next. */
  puffball: { next: number; bursts: Puffball[] };
  /** The egg thieves: the number of the next thief in its list, the eggs, and the ticks until the next saved egg opens. */
  thief: { next: number; openTicks: number; eggs: Egg[] };
  /**
   * The ball rollers: the number of the next ball in its list, whether the finale came, the number of the beetles that
   * still come, the beetles that balls ran over one after the other and the ticks until this chain ends, and the ticks in
   * which the words of a strike still show.
   */
  roller: {
    next: number;
    pinsCame: boolean;
    toCome: number;
    chain: number;
    chainTicks: number;
    strikeTicks: number;
  };
  /**
   * The bottle run: its course (null until its first tick), the numbers of the next thing, the next grains and the next
   * troop in it, the way that the run went and its speed now, the ticks since it stands at the finish, and the ticks until
   * the next wasp buzzes.
   */
  bottle: {
    course: Course | null;
    nextThing: number;
    nextGrain: number;
    nextTroop: number;
    travelled: number;
    speed: number;
    /** True after the one sure drop on the way came. */
    helped: boolean;
    stoodTicks: number;
    dashTicks: number;
  };
  /**
   * The fly swatter: the numbers of the next group of flies and of the next stroke in their lists, the strokes over the
   * field, the flies that still come, and the ticks since the last stroke broke the swatter (null before).
   */
  lazyfly: {
    nextFlies: number;
    nextSwat: number;
    swats: SwatNow[];
    /** A stroke hit Seven: the next one leaves him alone and goes to the flies. */
    spare: boolean;
    toCome: number;
    brokenTicks: number | null;
  };
  /**
   * The popcorn: the number of the next kernel in its list, the bursts now, the number of the chains so far, the ticks in
   * which the words of a big chain still show, the ticks since the last kernel is gone, and the muffins from the left.
   */
  kernel: {
    next: number;
    bursts: PopBurst[];
    chains: number;
    wordTicks: number;
    endTicks: number;
    muffins: Muffin[];
  };
  /**
   * The coal chute: the number of the load now and its ticks, the number of its next lump, the ticks of the rest after it
   * (null while it runs), the lumps that rolled past Seven, the lumps that broke in the last tick, the bursts, the free
   * slabs, the creatures that are awake, the pollen of the bursts so far, the ticks in which the words "clean floor" show,
   * and the ticks since the last lump is gone.
   */
  lump: {
    load: number;
    loadTicks: number;
    next: number;
    restTicks: number | null;
    escaped: number;
    broken: Lump[];
    bursts: CoalBurst[];
    slabs: FossilSlab[];
    wakes: FossilWake[];
    bombed: number;
    cleanTicks: number;
    endTicks: number;
  };
  /** The water pearl: the picture now, and what the gifts do. */
  pearl: {
    /** The number of the picture in the list of the group. -1 before the first tick. */
    picture: number;
    /**
     * - "coming": the current brings the plants. - "playing". - "cleared": no plant is left. - "leaving": the time is over,
     * the current takes the rest away. - "ending": after the last picture.
     */
    phase: "coming" | "playing" | "cleared" | "leaving" | "ending";
    phaseTicks: number;
    /** The number of the next group of midges of this picture. */
    nextMidges: number;
    /** The plants that the pearls broke since the last touch of Seven. */
    row: number;
    gifts: PearlGift[];
    trayTicks: number;
    steelTicks: number;
    net: boolean;
    /** True in the tick in which the last pearl burst: it costs Seven a spot. */
    burst: boolean;
    /** The pictures in which no plant was left. */
    cleared: number;
    /** The place of Seven one tick before: the pearl also bounces off him when he moves far in one tick. */
    sevenX: number;
    sevenY: number;
  };
  /**
   * The frog: the numbers of the next visit, swarm, caltrop and bait in their lists, the frogs, the swarms, the place of
   * Seven in the last tick with the length of his last move, and his softened speed.
   */
  midge: {
    nextVisit: number;
    nextSwarm: number;
    nextNut: number;
    nextBait: number;
    frogs: Frog[];
    swarms: MidgeCloud[];
    seven: { x: number; y: number; way: number } | null;
    speedX: number;
    speedY: number;
  };
  /**
   * The thunderstorm: the numbers of the next things in their lists, the lightnings now, and the ticks since the last one
   * of the finale hit (null before).
   */
  cattail: {
    nextPlants: number;
    nextStrike: number;
    nextClegs: number;
    nextGust: number;
    bolts: StormBolt[];
    finaleTicks: number | null;
  };
  /** The mousetraps on the floor, and the candles on their wheel. */
  cricket: TrapFloor;
  hawkmoth: Chandelier;
  /** Two hazard levels of the greenhouse with no kind of their own: the pest control, and the midday heat. */
  sprayer: PestControl;
  sun: MiddayHeat;
  /** The combine harvester of the sunflower field, a hazard level with no kind of its own. */
  harvester: Harvester;
  /** The bales of straw of the hazard level of chapter 7: no kind of their own too. */
  bales: BaleStorm;
  /** The dripstone organ of the cave, a hazard level of chapter 8 with no kind of its own. */
  organ: Organ;
  /** The curtains of glue of the cave: no kind of their own too. */
  glowCurtain: GlowCurtains;
  /** The dark lake of the cave: no kind of its own too. */
  echoLake: EchoLake;
  /** After `ticks`, the next mealybug flicks a drop of honeydew. */
  mealybug: Countdown;
  /** After `ticks`, the next owl butterfly flutters and opens its wings. */
  owlbutterfly: Countdown;
  /** Three hunters of the sunflower field: the petals and the leaps, the aim of the robber flies, and the concert. */
  crabspider: CrabSpiderAttack;
  robberfly: RobberFlyAttack;
  cicada: CicadaAttack;
  /** Two spiders of the cave: the next strike of the whips, and the ropes and the sticky ribbons of the spitters. */
  whipspider: WhipSpiderAttack;
  spitter: SpitterAttack;
  /** The flocks of the locusts, the stones in their rivers, and the next landing. */
  locust: LocustAttack;
  /** After `ticks`, the next click beetle turns to Seven and dives. */
  clickbeetle: Countdown;
  /** Three guests of the cave: the crowds of the springtails, the next leap of a cave cricket, the next lid that opens. */
  springtail: SpringtailAttack;
  cavecricket: CaveCricketAttack;
  trapdoor: Countdown;
  /** Two guests of the autumn garden: the next ivy bees that leave a ball, the next crane fly that shakes its feet. */
  ivybee: IvyBeeAttack;
  cranefly: Countdown;
  /** Three guests of the autumn garden: the next hiccup, the next hole of a weevil, the stars of the winter moths. */
  admiral: Countdown;
  acornweevil: Countdown;
  wintermoth: WinterMothAttack;
};

/** A burst of a caterpillar in this tick. */
export type Blast = { x: number; y: number };

/** The looks of a drop that is not a shot of an enemy. */
export type DropLook =
  | "water"
  | "honey"
  | "grain"
  | "leaf"
  | "sap"
  | "spine"
  | "shard"
  | "cream"
  | "jet"
  | "petal"
  | "needle"
  | "midge"
  | "gravel"
  | "splinter"
  | "wine"
  | "rust"
  | "cheese"
  | "nut"
  | "dryleaf"
  | "scale"
  | "plug"
  | "knightseed"
  | "knightsound"
  | "weaverpearl"
  | "thornspine"
  | "thornleaf"
  | "thornapple"
  | "crowfeather"
  | "crowblade";

/**
 * One drop that an enemy spat. It flies in a straight line: a drop of an ant falls straight down, a drop of a
 * bombardier beetle flies at Seven.
 */
export type Drop = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The speed in field units per second. A negative `speedY` falls. */
  speedX: number;
  speedY: number;
  radius: number;
  /**
   * Optional. The look of a drop that is not a shot: "water" for a small raindrop of a shower (`sim/rain.ts`), "honey"
   * for a drop of honey of a honeypot ant (`sim/honey.ts`), "grain" for a grain of the rain of the seed cracker
   * (`sim/seedcracker.ts`), "leaf" for a piece of leaf of the giant leafcutter (`sim/giantcutter.ts`), "sap"
   * for a drop of sap of the stag beetle (`sim/stagbeetle.ts`), "spine" for a spine of the legs of the giant centipede
   * (`sim/centipede.ts`), "shard" for a shining splinter of a cuckoo wasp (`sim/cuckoowasps.ts`). Without it, the view draws the pink shot of an enemy.
   * (`sim/centipede.ts`), "cream" for a drop of cream of the Lord of the Flies (`sim/flylord.ts`), "jet" for a drop of
   * pond water of the Emperor Dragonfly, "petal" for a petal of a water lily in its wind (`sim/dragonfly-hunt.ts`), and
   * "gravel" for a grain of gravel of the Master Builder (`sim/caddis.ts`), "rust" for a needle of rust of the Iron
   * Woodlouse (`sim/ironwoodlouse.ts`), "splinter" for a splinter of oak and "wine" for a drop of wine of the Deathwatch
   * (`sim/deathwatch.ts`), "dryleaf" for a sharp dry leaf of the Walking Leaf (`sim/walkingleaf.ts`), "scale" for a cloud
   * of wing scales of the Atlas Moth (`sim/atlasmoth-attacks.ts`), "plug" for a plug of wood out of a hole of the Black
   * Biker (`sim/blackbiker-attacks.ts`), "crowfeather" and "crowblade" for a small and a large feather of the Fog Crow
   * (`sim/fogcrow-attacks.ts`). Without it, the view draws the pink shot of an enemy.
   */
  look?: DropLook;
  /**
   * Optional. A drop on a curve (the honeydew of a mealybug): it turns by `rate` radians in a second (more than 0: to the
   * left) for `ticks` more ticks. Then it flies straight on.
   */
  bend?: { rate: number; ticks: number };
  /** Optional. A drop of a red admiral: it reels, its way swings from side to side (`reelDrop()` in `sim/admirals.ts`). */
  reel?: DropReel;
  /** Optional. A drop at the tip of a star of ice: after so many ticks, two side branches grow out of it (`sim/ice-stars.ts`). */
  branch?: number;
  /** Optional. A bait that a mousetrap threw ("cheese" or "nut"; `mousetraps-view.ts` draws it). So often a jar throws it back. */
  bounces?: number;
};

/** The place and the motion of a piece of loot. */
type LootMotion = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The speed in field units per second. */
  speedX: number;
  speedY: number;
  radius: number;
};

/** A grain of pollen or a clump of grains. It falls, hops at the bottom edge, lies still and goes away. */
export type Pollen = LootMotion & {
  kind: "pollen";
  /** The number of grains, from 1 to 4. Each grain is one point of the score. */
  grains: number;
  /** The number of contacts with the bottom edge. */
  bounces: number;
  /** 0 while the clump moves. Then the ticks since it lies still. */
  restTicks: number;
  /** True for pollen that Seven earned already: it flies to him from any distance (`sendPollen()`). */
  homing?: boolean;
  /** True for the pollen of a dead boss: it does not go away. After `LOOT.bossRestSeconds` it flies to Seven. */
  stays?: boolean;
  /** True for pollen that lies on the ground and moves with it at `speedY` (the bottle run): it does not fall. */
  lies?: boolean;
};

/** A drop in its bubble (`content/drops.ts`). It sinks and sways around `homeX`. */
export type DropLoot = LootMotion & {
  kind: "drop";
  drop: DropKind;
  homeX: number;
  /** The ticks since the drop came. */
  age: number;
};

/** Something that a dead enemy dropped and that Seven collects: pollen or a drop. */
export type Loot = Pollen | DropLoot;

/**
 * What a dead boss still drops at this place, in `ticks` (`dropShower()`): its clumps of pollen when it bursts, and a
 * moment later its heart (`BOSS_HEARTS`).
 */
export type Shower = { x: number; y: number; clumps: number | BossHeart; ticks: number };

/** The full state of the game. `step()` changes it in place. */
/** A lamp of the cellar (`lamps.ts`). */
export type Lamp = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** Its height in the arena of a boss. */
  homeY: number;
  /** The ticks that are left of its flare, and of its rest after it. */
  flareTicks: number;
  restTicks: number;
  /**
   * The ball at the cord of a lamp with a switch (`SWITCHED`), or null. Only for such a lamp: how bright it is now, from 0 to
   * 1. The ball swings for `swingTicks` more.
   */
  ball: Point | null;
  shine: number;
  swingTicks: number;
  /** Optional. The light of a candle on the wheel (`candles.ts`): a part of the usual radius. No stone makes it flare. */
  glow?: number;
};

export type GameState = {
  /** The number of ticks since the start of the game. */
  tick: number;
  /** The edges of the field: they are others in a level from the side. */
  field: Field;
  /** The place of the generator of random numbers. See `random.ts`. */
  seed: number;
  /**
   * A second generator of random numbers, only for the loot: what a dead enemy drops and how its pollen jumps. Thus a
   * change of the loot does not change the fights (the enemies and the bot use `seed`).
   */
  lootDice: { seed: number };
  wave: Wave;
  /** The lamps of the cellar, from the lowest to the highest one. Empty in all other places (`lamps.ts`). */
  lamps: Lamp[];
  /** The Venus flytraps of the greenhouse. Empty in all other places (`flytraps.ts`). */
  flytraps: Flytrap[];
  /** The level "Feeding Time", or null in all other levels (`feeding.ts`). */
  feeding: Feeding | null;
  /** The ripe heads of the sunflower field, and the seeds that they threw. Empty in all other places (`seedheads.ts`). */
  seedheads: Seedhead[];
  headSeeds: HeadSeed[];
  /** The cocoons of the cave, and what came out of them. Empty in all other places (`hanging-cocoons.ts`). */
  hangingCocoons: HangingCocoon[];
  freedFireflies: FreedFirefly[];
  freedLarvae: FreedLarva[];
  /** The chestnut husks of the autumn garden, their chestnuts in the field, and how many of them flew so far (`husks.ts`). */
  husks: Husk[];
  huskNuts: Chestnut[];
  nutsThrown: number;
  /** The legs that the crane flies threw off (`craneflies.ts`). */
  shedLegs: ShedLeg[];
  /** The level "The Pinwheel", or null in all other levels (`pinwheel.ts`). */
  pinwheel: Pinwheel | null;
  /** The level "Chestnut Rain", or null in all other levels (`chestnuts.ts`). */
  chestnuts: Chestnuts | null;
  /** The level "The Kite", or null in all other levels (`kite.ts`). */
  kite: Kite | null;
  /** The level "The First Frost", or null in all other levels (`frost.ts`). */
  frost: Frost | null;
  player: Player;
  puffs: Puff[];
  seeds: Seed[];
  /** The seeds of the "Pusteblume" in the air. */
  fluffs: Fluff[];
  /** The beam of the "Brennglas". `null` while it does not burn. */
  beam: Beam | null;
  enemies: Enemy[];
  drops: Drop[];
  loot: Loot[];
  /** The pollen of the dead bosses that did not burst yet. */
  showers: Shower[];
  /** The grains of pollen that Seven collected. */
  score: number;
  /**
   * The grains of pollen that the enemies dropped in this game. The end of a level of the campaign shows the part
   * that Seven collected.
   */
  dropped: number;
  /** The lesson of a level of the tutorial (`sim/lesson.ts`): its steps, before its waves. Null without a lesson. */
  lesson: LessonState | null;
  /** The number of dead enemies since the last drop, without the charges. */
  sinceDrop: number;
  /** The number of dead enemies since the last charge, while Seven lacked one. */
  sinceCharge: number;
  /** The enemies that the bursts of chestnut rockets killed in this game. The lesson asks for a hit. */
  rocketKills: number;
  /** The drops that Seven caught in this game. The lesson asks for a catch. */
  caughtDrops: number;
  /** The next attack of each kind of enemy that attacks in turns. */
  attacks: Attacks;
  stinkBombs: StinkBomb[];
  clouds: Cloud[];
  /** The webs of the orb weavers. */
  webs: Web[];
  /** The chains of processionary caterpillars. A chain comes when its head starts. */
  chains: Chain[];
  /** The falling leaves of the leafcutter ants. */
  leaves: FallingLeaf[];
  /** The hot bubbles of the mortar beetles in their flight. */
  shells: Shell[];
  /** The id of the next enemy that comes during the game: a wasp out of its nest. */
  nextId: number;
  /** The bursts of caterpillars in this tick. `step()` empties the list at the start of each tick. */
  blasts: Blast[];
  /** The bursts of the egg clusters that Seven shot in the air. */
  eggBursts: EggBurst[];
  /** The chestnut rockets, the silk bombs, the snowberries and the big pods in their flight. */
  specials: SpecialShot[];
  /** The ripe pods of the touch-me-not that hang in the field. */
  pods: Pod[];
  /** The clouds of foam of the champagne cork. */
  corkFoams: CorkFoam[];
  /** The hits of this tick on enemies in linked cocoons. `shareLinkedHits()` empties the list. */
  linkedHits: LinkedHit[];
  /** The bark doll that stands in the field, or null. */
  doll: Doll | null;
  /** PROTOTYPE: the wave of the watering can, or null. */
  /** PROTOTYPE: the spin of the whirl spring, or null (`sim/spring-spin.ts`). */
  springSpin: SpringSpin | null;
  /** PROTOTYPE: the air vortices in the field. */
  vortices: Vortex[];
  /** The bursts of the special shots in this tick. `step()` empties the list at the start of each tick. */
  specialBursts: SpecialBurst[];
  /** The wrapped enemies. */
  cocoons: Cocoon[];
  /** The burning enemies (chili stones). */
  burns: Burn[];
  /** The sticky enemies (resin stones). */
  sticky: Sticky[];
  /** The enemies whose resin got hard (the last step of the resin). One stays in the list until it dies: it is stiff only once. */
  stiff: Stiff[];
  /** The enemies with the marks of the sight. */
  sighted: Sighted[];
  /** The stones in each enemy, only with the refill drum. */
  stoneHits: StoneHits[];
  /** `null` while the game runs. */
  /** The round: the waves after this one, and the settings. */
  round: RoundState;
  over: "won" | "lost" | null;
};

/** A round of waves, one after the other. */
export type RoundState = {
  /** The waves that come after this one, in their order. */
  next: Wave[];
  /** The number of this wave from 1, and the number of all waves of the round. */
  number: number;
  count: number;
  /** The number of the enemies of this wave at its start. */
  startCount: number;
  /** A hit takes `1 / toughness` of its damage from an enemy: the enemies have `toughness` times their hit points. */
  toughness: number;
  /**
   * The same factor for some kinds of enemies, on top: the kinds that the player knows are tougher in a later chapter of
   * the campaign (`tougher` in `content/campaign.ts`). Empty in the free play.
   */
  tougher: Partial<Record<EnemyKindName, number>>;
  /** The chance of pollen is `pollen` times as high. */
  pollen: number;
  /**
   * The grains of pollen that a level of the campaign has in all: its enemies share them (`pollen-budget.ts`). Null in the
   * free play: pollen falls by chance.
   */
  budget: number | null;
  /** The chance of a drop is `drops` times as high. 0: no drops. */
  drops: number;
  /**
   * Enemies of these kinds do not hold the next wave: it comes when only they are left, and they stay in the field
   * (the user's wish for the caterpillars in the Toolbox). The last wave waits for all enemies.
   */
  staying: EnemyKindName[];
  /** The ticks of the pause before the next wave. 0 while a wave runs. */
  breakTicks: number;
  /** True in a new try of the same game after a death ("Play again"): a boss enters fast. */
  again: boolean;
  /** True in the campaign: the workshop sells spots, so a spot drop is very rare, but not with few spots (`DROPS.rareSpot`, `DROPS.fewSpots`). */
  rareSpots: boolean;
  /** The heart that the boss of a level of the campaign drops when it bursts (`BOSS_HEARTS`). Null without one. */
  heart: BossHeart | null;
  /** The tick at which this wave started. */
  startTick: number;
  /** The clock of the blocks that march, in ticks: it runs faster with fewer members (`tickMarch()`). */
  marchTicks: number;
};

/** The radius of the hit area of Seven. It is much smaller than his picture, as usual in the genre. */
export const PLAYER_HIT_RADIUS = 15;

/** Seven keeps this distance from the edges, so that most of him stays in the picture. */
export const PLAYER_MARGIN = 28;

/** The rules of a round for `createState()`: the waves after the first one, and the factors of the settings. */
export type RoundRules = {
  next?: Wave[];
  toughness?: number;
  tougher?: Partial<Record<EnemyKindName, number>>;
  pollen?: number;
  budget?: number | null;
  drops?: number;
  staying?: EnemyKindName[];
  again?: boolean;
  rareSpots?: boolean;
  heart?: BossHeart | null;
  /** From where the player sees the fight. Without it, from the front. */
  view?: FieldView;
};

/**
 * The state at the start of a game: Seven is at the bottom center, and the enemies of the first wave wait out of the
 * field.
 */
export function createState(seed = 1, wave: Wave = FIRST_WAVE, rules: RoundRules = {}): GameState {
  const field = fieldOf(rules.view ?? "front");
  // In a level from the side, each wave is fitted into the narrow and deep field.
  const fit = (own: Wave) => (field.view === "side" ? sideWave(own) : own);
  const first = fit(wave);
  const enemies = createEnemies(first, 1, field);
  const next = (rules.next ?? []).map(fit);
  return {
    tick: 0,
    seed,
    field,
    lootDice: { seed: (seed ^ 0x9e3779b9) >>> 0 },
    wave: first,
    lamps: [],
    flytraps: [],
    feeding: null,
    seedheads: [],
    headSeeds: [],
    hangingCocoons: [],
    freedFireflies: [],
    freedLarvae: [],
    husks: [],
    huskNuts: [],
    nutsThrown: 0,
    shedLegs: [],
    pinwheel: null,
    chestnuts: null,
    kite: null,
    frost: null,
    player: {
      x: 0,
      y: field.view === "side" ? field.bottom - SIDE_ENTRY.out : field.bottom + 150,
      spots: PLAYER.spots,
      safeTicks: 0,
      immortal: false,
      level: 1,
      weapon: DEFAULT_PRIMARY,
      primary: DEFAULT_PRIMARY,
      gauges: {
        lens: { kind: "heat", heat: 0, locked: false, active: false },
        seeds: fullMagazine(SEED_SHOOTER.magazine),
        dandelion: fullMagazine(DANDELION.magazine),
        spray: { kind: "tank", pressure: 1, locked: false, active: false },
      },
      stink: 0,
      special: DEFAULT_SPECIAL,
      core: "plain",
      barrel: "single",
      coat: "none",
      coatStep: 1,
      coreStep: 1,
      barrelStep: 1,
      drum: "plain",
      drumStep: 1,
      top: "none",
      topStep: 1,
      trigger: "plain",
      triggerStep: 1,
      triggerPull: 0,
      swivelLimit: 0,
      swivel: 0,
      powerCount: 0,
      freshStones: 0,
      onlyPrimary: false,
      hasGas: true,
      upgrades: { ...NO_UPGRADES },
      powers: {},
      perched: false,
      heading: 0,
      charges: SPECIAL.charges,
      spareSpecials: [],
      specialTicks: 0,
      shieldTicks: 0,
      rushTicks: 0,
      talismans: [],
      ringMisses: 0,
      acorn: false,
      scarab: false,
      maple: null,
      companion: null,
      nettleStings: false,
      inAirbell: false,
    },
    puffs: [],
    seeds: [],
    fluffs: [],
    beam: null,
    enemies,
    drops: [],
    loot: [],
    showers: [],
    score: 0,
    dropped: 0,
    lesson: null,
    sinceDrop: 0,
    sinceCharge: 0,
    rocketKills: 0,
    caughtDrops: 0,
    attacks: firstAttacks(),
    stinkBombs: [],
    clouds: [],
    webs: [],
    chains: [],
    leaves: [],
    shells: [],
    nextId: enemies.length + 1,
    blasts: [],
    eggBursts: [],
    specials: [],
    pods: [],
    corkFoams: [],
    linkedHits: [],
    doll: null,
    springSpin: null,
    vortices: [],
    specialBursts: [],
    cocoons: [],
    burns: [],
    sticky: [],
    stiff: [],
    sighted: [],
    stoneHits: [],
    round: {
      next,
      number: 1,
      count: 1 + next.length,
      startCount: enemies.length,
      toughness: rules.toughness ?? 1,
      tougher: rules.tougher ?? {},
      pollen: rules.pollen ?? 1,
      budget: rules.budget ?? null,
      drops: rules.drops ?? 1,
      staying: rules.staying ?? [],
      again: rules.again ?? false,
      rareSpots: rules.rareSpots ?? false,
      heart: rules.heart ?? null,
      breakTicks: 0,
      startTick: 0,
      marchTicks: 0,
    },
    over: null,
  };
}
