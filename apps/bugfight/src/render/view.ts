import { harvesterGroundOf } from "../sim/harvester.ts";
import { hazardOf } from "../sim/hazards.ts";
import type { SevenColor } from "../content/seven-colors.ts";
import type { SevenLook } from "../content/seven-looks.ts";
import { supportsWebGL2 } from "@pocket-apps/core/webgl";
import { Group, type Object3D } from "three";
import { ANT_QUEEN, type EnemyKindName } from "../content/enemies.ts";
import type { SceneForm, SceneName } from "../content/scenes.ts";
import type { SimEvent } from "../sim/events.ts";
import type { AntQueen, Enemy, GameState } from "../sim/state.ts";
import { isBoss } from "../sim/boss.ts";
import { createBackground, paceToward, SCENE_SCALE, type Background } from "./background.ts";
import { createBlastView } from "./blast-view.ts";
import { createDebugOverlay } from "./debug-overlay.ts";
import { createDropsView } from "./drops-view.ts";
import { createArmoryView, type Armory } from "./armory-view.ts";
import { createWorkbenchView, type Workbench } from "./workbench-view.ts";
import { createBeamView } from "./beam-view.ts";
import { createFluffView } from "./fluff-view.ts";
import { createFruitfliesView } from "./fruitflies-view.ts";
import { createWhirligigsView } from "./whirligigs-view.ts";
import { createCrawlersView } from "./crawlers-view.ts";
import { createStridersView } from "./striders-view.ts";
import { createDamselflyMarksView } from "./damselfly-marks-view.ts";
import { createMayfliesView } from "./mayflies-view.ts";
import { createCellarSpidersView } from "./cellarspiders-view.ts";
import { createMillipedesView } from "./millipedes-view.ts";
import { createMealmothsView } from "./mealmoths-view.ts";
import { createSilverfishView } from "./silverfish-view.ts";
import { createPestsView } from "./pests-view.ts";
import { createTomatoesView } from "./tomatoes-view.ts";
import { createHangingCocoonsView } from "./hanging-cocoons-view.ts";
import { createHuntersView } from "./hunters-view.ts";
import { createHoppersView } from "./hoppers-view.ts";
import { createCaveJumpersView } from "./cave-jumpers-view.ts";
import { createIvyGuestsView } from "./ivy-guests-view.ts";
import { createHusksView } from "./husks-view.ts";
import { createAutumnFliersView } from "./autumn-fliers-view.ts";
import { createBurnsView } from "./burns-view.ts";
import { createSightView } from "./sight-view.ts";
import { createCocoonsView } from "./cocoons-view.ts";
import { createEffects } from "./effects.ts";
import { createEnemiesView } from "./enemies-view.ts";
import { createRemainsView } from "./remains-view.ts";
import { createGalleryView, type GalleryShot } from "./gallery-view.ts";
import { createGasView } from "./gas-view.ts";
import { createLights } from "./lights.ts";
import { createShopView } from "./shop-view.ts";
import { createInstanceUploads } from "./instance-uploads.ts";
import { createFigureBatch } from "./figure-batch.ts";
import { arrivalLeft } from "../sim/arrival.ts";
import { departPace } from "./shop-tree.ts";
import { secondsSinceLeft } from "../sim/lesson.ts";
import type { FieldView } from "../content/field-view.ts";
import { FIELD, SIDE_MIDDLE, TICK_SECONDS } from "../sim/field.ts";
import { createTreeView, OPEN_SKY } from "./tree-view.ts";
import { createCourtView } from "./court-view.ts";
import { createPassageView } from "./passage-view.ts";
import { createWeatherView } from "./weather-view.ts";
import { entranceOf } from "../sim/bigcaterpillar.ts";
import { antQueenAlarm } from "../sim/antqueen.ts";
import { weatherOf } from "../sim/weather.ts";
import { createPlayerView } from "./player-view.ts";
import { createLootView } from "./loot-view.ts";
import { createFinaleView } from "./finale-view.ts";
import { createTriggerView } from "./trigger-view.ts";
import { createRefillsView } from "./refills-view.ts";
import { createPodsView } from "./pods-view.ts";
import { createCorkFoamView } from "./cork-foam-view.ts";
import { createSilkLinksView } from "./silk-links-view.ts";
import { createCompanionView } from "./companion-view.ts";
import { createDollView } from "./doll-view.ts";
import { createEndBlastsView } from "./end-blasts-view.ts";
import { createVortexView } from "./vortex-view.ts";
import { spinOf } from "../sim/spring-spin.ts";
import { createResinView } from "./resin-view.ts";
import { isTalismanOn } from "../sim/talisman-signs.ts";
import { createTalismansView } from "./talismans-view.ts";
import { createSeedsView } from "./seeds-view.ts";
import { createShowcaseView } from "./showcase-view.ts";
import { createCatchSigns } from "./catch-signs.ts";
import { createSpecialBurstsView } from "./special-bursts-view.ts";
import { createSpecialsView } from "./specials-view.ts";
import { createStage, type PictureOptions, type Stage } from "./stage.ts";
import { createCentipedeMarksView } from "./centipede-marks-view.ts";
import { createCaddisView } from "./caddis-view.ts";
import { createDeathwatchView } from "./deathwatch-view.ts";
import { createHarvestmanLegsView } from "./harvestman-legs-view.ts";
import { createHarvestmanMarksView } from "./harvestman-marks-view.ts";
import { createStagMarksView } from "./stag-marks-view.ts";
import { createIronMarksView } from "./iron-marks-view.ts";
import { createGreenKnightMarksView } from "./greenknight-marks-view.ts";
import { createGreatWeaverMarksView } from "./greatweaver-marks-view.ts";
import { createGreatWeaverWebView } from "./greatweaver-web-view.ts";
import { createThornKingMarksView } from "./thornking-marks-view.ts";
import { createMantisMarksView } from "./mantis-marks-view.ts";
import { createCreamCakeView } from "./cream-cake-view.ts";
import { createDragonflyMarksView } from "./dragonfly-marks-view.ts";
import { createAtlasMothMarksView } from "./atlasmoth-marks-view.ts";
import { createBikerMarksView } from "./blackbiker-marks-view.ts";
import { createWatchmanMarksView } from "./watchman-marks-view.ts";
import { createFogCrowMarksView } from "./fogcrow-marks-view.ts";
import { createDivaMarksView } from "./diva-marks-view.ts";
import { createCountMarksView } from "./count-marks-view.ts";
import { createDrillMarksView } from "./drillmaster-marks-view.ts";
import { createFlylordMarksView } from "./flylord-marks-view.ts";
import { createRoachKingFeelersView } from "./roachking-feelers-view.ts";
import { createRoachKingHallView } from "./roachking-hall-view.ts";
import { createRoachKingThingsView } from "./roachking-things-view.ts";
import { createWaspQueenMarksView } from "./waspqueen-marks-view.ts";
import { createMosquitoMarksView } from "./mosquito-marks-view.ts";
import { createMosquitoMirrorView } from "./mosquito-mirror-view.ts";
import { createCombFloorView } from "./comb-floor-view.ts";
import { createStinkView } from "./stink-view.ts";
import { createThreadsView } from "./threads-view.ts";
import { createBladesView } from "./blades-view.ts";
import { createLeavesView } from "./leaves-view.ts";
import { createFallsView } from "./falls-view.ts";
import { createShellsView } from "./shells-view.ts";
import { createLeapMarkView } from "./leap-mark-view.ts";
import { createBossMarksView } from "./boss-marks-view.ts";
import { createWalkingLeafMarksView } from "./walkingleaf-marks-view.ts";
import { createSapStumpView } from "./sap-stump-view.ts";
import { createLeafPileView } from "./leaf-pile-view.ts";
import { createBurrowView } from "./burrow-view.ts";
import { createFloodView } from "./flood-view.ts";
import { createEggsView } from "./eggs-view.ts";
import { createRollersView } from "./rollers-view.ts";
import { createBottlesView } from "./bottles-view.ts";
import { TABLE } from "./bottle-shapes.ts";
import { createPearlView } from "./pearl-view.ts";
import { createCoalView } from "./coal-view.ts";
import { createPopcornView } from "./popcorn-view.ts";
import { createDarkView } from "./dark-view.ts";
import { createWaterView } from "./water-view.ts";
import { createDriftLeavesView } from "./drift-leaves-view.ts";
import { createAmbushView } from "./ambush-view.ts";
import { createFrogView } from "./frog-view.ts";
import { createStormView } from "./storm-view.ts";
import { createMousetrapsView } from "./mousetraps-view.ts";
import { trapFloorOf } from "../sim/trap-chain.ts";
import { createCandlesView } from "./candles-view.ts";
import { createFlytrapsView } from "./flytraps-view.ts";
import { createSeedheadsView } from "./seedheads-view.ts";
import { createSpinnersView } from "./spinners-view.ts";
import { createPinwheelView } from "./pinwheel-view.ts";
import { createGreenhouseHazardsView } from "./greenhouse-hazards-view.ts";
import { createChestnutsView } from "./chestnuts-view.ts";
import { createKiteView } from "./kite-view.ts";
import { createFrostView } from "./frost-view.ts";
import { createHarvesterView } from "./harvester-view.ts";
import { createBalesView } from "./bales-view.ts";
import { createCaveHazardsView } from "./cave-hazards-view.ts";
import { caveGroundOf } from "../sim/cave-hazards.ts";
import { createSwatterView } from "./swatter-view.ts";
import { createWindView } from "./wind-view.ts";
import { createSeedPileView } from "./seed-pile-view.ts";
import { createLanternsView } from "./lanterns-view.ts";
import { createLessonView } from "./lesson-view.ts";
import { createWebView } from "./web-view.ts";

/** What the picture needs for one update, in addition to the state of the sim. */
export type Moment = {
  /** The game time since the last update, in seconds. It moves the cosmetic things. */
  seconds: number;
  /** How far the time is between the last tick (0) and the next one (1). */
  alpha: number;
  /** What happened in the ticks since the last update. */
  events: SimEvent[];
  /** Show the hit areas and the limits of the field. */
  hitAreas: boolean;
  /** The title screen shows the enemies of the next game: these kinds. Without it, the picture shows none. */
  showcase?: EnemyKindName[];
  /** The setup screen shows these weapons, big and turning, in place of Seven. */
  armory?: Armory;
  /** The gallery of the figures shows this figure, big, in place of Seven. Without it, the picture shows the game. */
  gallery?: GalleryShot;
  /** The workshop shows its workbench over the whole picture (`workbench-view.ts`). Without it, none. */
  workbench?: Workbench;
  /**
   * The time of the workbench, in seconds, when the game behind it stands still (the gear in a game). Without it, `seconds`.
   */
  benchSeconds?: number;
};

/** The picture of the game. It reads the state of the sim and never changes it. */
export type View = {
  /** The element that shows the field. The controls measure the mouse on it. */
  canvas: HTMLCanvasElement;
  /** Takes the state of the sim and moves the cosmetic things. */
  update: (state: GameState, moment: Moment) => void;
  /** Draws one picture of what the last `update` gave. */
  draw: () => void;
  /** Forgets the last game. Call it when a new game starts. */
  reset: () => void;
  /**
   * Paints the background of this scene (in this form, for a level of a chapter) in place of the one before, and
   * changes the lights of the figures to the lights of this scene. It frees the old background.
   */
  setScene: (scene: SceneName, form?: SceneForm | null) => void;
  /**
   * The same as `setScene`, but softly, in the flight of a journey: the floor gets dark, the new picture comes, and the
   * floor gets light again (`passage-view.ts`). When the picture is the same, this happens only with `toBoss`: the floor
   * moves to the arena of the boss while it is dark. With `turned`, the camera turns too (a level from the side comes or
   * ends): then the floor is dark at once.
   */
  passTo: (scene: SceneName, form?: SceneForm | null, toBoss?: boolean, turned?: boolean) => void;
  /** Gives Seven another color of his back. */
  setSevenColor: (color: SevenColor) => void;
  /** Gives Seven another look (a setting): new or classic. */
  setSevenLook: (look: SevenLook) => void;
  /**
   * Shows only the background of the scene from now on: no figure, no shot and no effect. For pictures of a location
   * (the address option `?hide_ui=true`).
   */
  hideFigures: () => void;
  /** The settings of the graphics while the game runs: see `Stage.setPicture`. */
  setPicture: Stage["setPicture"];
  /** The factor of the pixels that the picture draws now (`Stage.pixelFactor`). */
  pixelFactor: () => number;
  dispose: () => void;
};

/** The seed of the cosmetic random numbers. A fixed seed gives the same picture of a scene each time. */
const COSMETIC_SEED = 7;

/**
 * True for a boss in its fight: not while it waits behind the map of the campaign (a new game, before its first tick).
 * The queen of the ants can wait longer in her hall, while her court comes: her fight has started then.
 */
function isPresent(state: GameState, boss: Enemy): boolean {
  return boss.state !== "waiting" || state.tick > 0;
}

/**
 * True while a boss fight is in its arena: from the start of a boss fight until the boss is gone. The flight stops
 * there: the player stands in the place of the boss.
 */
function inArena(state: GameState): boolean {
  // The shop of the mechanic in a workshop is such a place too, once the game runs (not behind the map).
  if (state.tick > 0 && state.lesson?.shop !== null && state.lesson?.shop !== undefined)
    return true;
  return state.enemies.some((enemy) => isBoss(enemy) && isPresent(state, enemy));
}

/**
 * The way of the ground into the place of a shop or of a boss that is still to come, in field units (`arrival.ts`):
 * the things of the place lie on the ground and come with it. 0 after the arrival, and in a new try after a death: the
 * player saw the place already, and it is there at once.
 */
function arrivalOf(state: GameState): number {
  return state.round.again ? 0 : arrivalLeft(state.tick * TICK_SECONDS);
}

/**
 * True in the fight with the big caterpillar, from the start of its entrance: its arena is under an old tree
 * (`tree-view.ts`). The waiting caterpillar of a new game behind the map of the campaign brings no tree: the flight
 * stops only in the arena, and the tree would slide through the picture.
 */
function underTree(state: GameState): boolean {
  return state.enemies.some(
    (enemy) => enemy.kind === "bigcaterpillar" && enemy.state !== "waiting",
  );
}

/** Paints the background of a scene, in a form or with none. */
function backgroundOf(scene: SceneName, form: SceneForm | null = null): Background {
  const background = createBackground(scene, COSMETIC_SEED, form);
  background.object.scale.setScalar(SCENE_SCALE);
  return background;
}

/**
 * One part of the picture: its object in the scene, its update, and how it forgets a game and frees its memory. Each
 * view of the render folder is one layer.
 */
type Layer = {
  object: Object3D;
  update: (state: GameState, moment: Moment) => void;
  /** Forgets the last game. `null` for a layer that keeps nothing of a game. */
  reset: (() => void) | null;
  dispose: () => void;
};

/**
 * The order in which the layers go into the scene, after the lights. Keep it: the transparent things draw in this
 * order. A new layer gets its name here, its entry in `createView` and its place in `UPDATE_ORDER`. The compiler
 * shows each missing part.
 */
const SCENE_ORDER = [
  "gallery",
  "armory",
  "workbench",
  "background",
  "deathwatchFloor",
  "dark",
  "court",
  "tree",
  "passage",
  "gas",
  "stink",
  "webs",
  "threads",
  "blades",
  "lesson",
  "shop",
  "sapStump",
  "creamCake",
  "roachKingHall",
  "combFloor",
  "seedPile",
  "leafPile",
  "burrow",
  "flood",
  "wind",
  "eggs",
  "rollers",
  "bottles",
  "swatter",
  "frog",
  "storm",
  "mousetraps",
  "candles",
  "flytraps",
  "seedheads",
  "hangingCocoons",
  "husks",
  "pinwheel",
  "popcorn",
  "coal",
  "greenhouse",
  "harvester",
  "frost",
  "kite",
  "chestnuts",
  "bales",
  "caveHazards",
  "pearl",
  "water",
  "driftLeaves",
  "ambush",
  "whirligigWater",
  "striderWater",
  "damselflyMarks",
  "mayflyWater",
  "remains",
  "crawlerFloor",
  "cellarSpiderFloor",
  "silverfishFloor",
  "pests",
  "hunters",
  "spinners",
  "hoppers",
  "caveJumpers",
  "ivyGuests",
  "autumnFliers",
  "resin",
  "leapMark",
  "bossMarks",
  "stagMarks",
  "ironMarks",
  "mantisMarks",
  "greenKnightMarks",
  "greatWeaverWeb",
  "greatWeaverMarks",
  "thornKingMarks",
  "waspQueenMarks",
  "mosquitoMirror",
  "mosquitoMarks",
  "centipedeMarks",
  "harvestmanMarks",
  "flylordMarks",
  "roachKingThings",
  "roachKingFeelers",
  "dragonflyMarks",
  "walkingLeafMarks",
  "atlasMothMarks",
  "bikerMarks",
  "watchmanMarks",
  "fogCrowMarks",
  "divaMarks",
  "countMarks",
  "drillMarks",
  "millipedes",
  "enemies",
  "fruitflies",
  "whirligigs",
  "silverfish",
  "mealmothDust",
  "harvestmanLegs",
  "caddis",
  "deathwatch",
  "leaves",
  "falls",
  "lanterns",
  "lamps",
  "silkLinks",
  "cocoons",
  "burns",
  "sight",
  "showcase",
  "bough",
  "blasts",
  "specialBursts",
  "jets",
  "carriedEggs",
  "swatterOver",
  "frogOver",
  "stormOver",
  "mousetrapsOver",
  "candlesOver",
  "flytrapsOver",
  "seedheadsOver",
  "hangingCocoonsOver",
  "husksOver",
  "pinwheelOver",
  "popcornOver",
  "coalOver",
  "greenhouseOver",
  "tomatoes",
  "caveHazardsOver",
  "harvesterOver",
  "frostOver",
  "kiteOver",
  "chestnutsOver",
  "pearlOver",
  "striderSpouts",
  "mayflies",
  "crawlers",
  "cellarSpiderSilk",
  "mealmoths",
  "shells",
  "drops",
  "corkFoam",
  "pods",
  "doll",
  "companion",
  "airVortex",
  "endBlasts",
  "seeds",
  "refills",
  "finale",
  "trigger",
  "talismans",
  "specials",
  "loot",
  "beam",
  "fluffs",
  "effects",
  "player",
  "weather",
  "catchSigns",
  "crownLight",
  "debug",
] as const;

type LayerName = (typeof SCENE_ORDER)[number];

/** An order of all layers. The type is `never` when a layer is missing: then the compiler shows the order. */
type AllLayers<T extends readonly LayerName[]> = [Exclude<LayerName, T[number]>] extends [never]
  ? T
  : never;

/** Returns the order. The compiler refuses an order that does not have all layers. */
function allLayers<const T extends readonly LayerName[]>(order: T & AllLayers<T>): T {
  return order;
}

/** The layers in the places of the screen, not of the field: they cover it, or they have a text. */
const ON_SCREEN = ["dark", "passage", "weather", "catchSigns"] as const satisfies LayerName[];

/**
 * The order of the updates, the resets and the disposals. It is not the order of the scene: the gallery and the
 * armory come after Seven, and the effects come near the end, because they shake the camera. The debug overlay is
 * the last.
 */
const UPDATE_ORDER = allLayers([
  "background",
  "passage",
  "deathwatchFloor",
  "dark",
  "lamps",
  "court",
  "gas",
  "stink",
  "webs",
  "threads",
  "blades",
  "lesson",
  "shop",
  "sapStump",
  "creamCake",
  "roachKingHall",
  "combFloor",
  "seedPile",
  "leafPile",
  "burrow",
  "flood",
  "wind",
  "eggs",
  "rollers",
  "bottles",
  "swatter",
  "frog",
  "storm",
  "mousetraps",
  "candles",
  "flytraps",
  "seedheads",
  "hangingCocoons",
  "husks",
  "pinwheel",
  "popcorn",
  "coal",
  "greenhouse",
  "harvester",
  "frost",
  "kite",
  "chestnuts",
  "bales",
  "caveHazards",
  "pearl",
  "water",
  "driftLeaves",
  "ambush",
  "whirligigWater",
  "striderWater",
  "damselflyMarks",
  "mayflyWater",
  "crawlerFloor",
  "cellarSpiderFloor",
  "silverfishFloor",
  "pests",
  "hunters",
  "spinners",
  "hoppers",
  "caveJumpers",
  "ivyGuests",
  "autumnFliers",
  "resin",
  "leapMark",
  "bossMarks",
  "stagMarks",
  "ironMarks",
  "mantisMarks",
  "greenKnightMarks",
  "greatWeaverWeb",
  "greatWeaverMarks",
  "thornKingMarks",
  "waspQueenMarks",
  "mosquitoMirror",
  "mosquitoMarks",
  "centipedeMarks",
  "harvestmanMarks",
  "flylordMarks",
  "roachKingThings",
  "roachKingFeelers",
  "dragonflyMarks",
  "walkingLeafMarks",
  "atlasMothMarks",
  "bikerMarks",
  "watchmanMarks",
  "fogCrowMarks",
  "divaMarks",
  "countMarks",
  "drillMarks",
  "millipedes",
  "enemies",
  "remains",
  "fruitflies",
  "whirligigs",
  "silverfish",
  "mealmothDust",
  "harvestmanLegs",
  "caddis",
  "deathwatch",
  "leaves",
  "falls",
  "lanterns",
  "showcase",
  "silkLinks",
  "cocoons",
  "burns",
  "sight",
  "blasts",
  "specialBursts",
  "specials",
  "jets",
  "carriedEggs",
  "swatterOver",
  "frogOver",
  "stormOver",
  "mousetrapsOver",
  "candlesOver",
  "flytrapsOver",
  "seedheadsOver",
  "hangingCocoonsOver",
  "husksOver",
  "pinwheelOver",
  "popcornOver",
  "coalOver",
  "greenhouseOver",
  "tomatoes",
  "caveHazardsOver",
  "harvesterOver",
  "frostOver",
  "kiteOver",
  "chestnutsOver",
  "pearlOver",
  "striderSpouts",
  "mayflies",
  "crawlers",
  "cellarSpiderSilk",
  "mealmoths",
  "shells",
  "drops",
  "corkFoam",
  "pods",
  "doll",
  "companion",
  "airVortex",
  "endBlasts",
  "seeds",
  "refills",
  "finale",
  "trigger",
  "talismans",
  "beam",
  "fluffs",
  "loot",
  "player",
  "gallery",
  "armory",
  "workbench",
  "effects",
  "weather",
  "catchSigns",
  "tree",
  "bough",
  "crownLight",
  "debug",
]);

function createView(container: HTMLElement, scene: SceneName, picture?: PictureOptions): View {
  const stage = createStage(container, picture);
  // The test option `?hide=`: the layers that the view does not draw, a camera that does not shake, and with `all` no
  // picture at all: the game runs, but the graphics chip gets no work.
  const asked = picture?.hide ?? [];
  const hidden = SCENE_ORDER.filter((name) => asked.includes(name));
  const still = asked.includes("shake");
  const blank = asked.includes("all");
  const apart = picture?.ground === "apart";

  let shown = scene;
  let shownForm: SceneForm | null = null;
  let background = backgroundOf(scene);
  /** The pace of the flight, from 0 to 1: the flight stops in the arena of a boss. */
  let pace = 1;
  /**
   * From the arrival at a place until Seven leaves it: the way of the ground that was still to come in the last picture
   * (0 after the arrival). Null outside such a place.
   */
  let arrived: number | null = null;
  /** True until the first picture of a new game with a tick, and until the one after the dark of a passage. */
  let fresh = true;
  /** The way of the ground since the end of the last boss fight: the things of the arena lie on it and go with it. */
  let left = 0;
  const lights = createLights(background.lights);
  const weather = createWeatherView();
  const tree = createTreeView();
  const court = createCourtView();
  const passage = createPassageView();
  const effects = createEffects(COSMETIC_SEED + 1);
  const gas = createGasView();
  const beam = createBeamView();
  const fluffs = createFluffView();
  const fruitflies = createFruitfliesView();
  const whirligigs = createWhirligigsView();
  const crawlers = createCrawlersView();
  const striders = createStridersView();
  const damselflyMarks = createDamselflyMarksView();
  const mayflies = createMayfliesView();
  const cellarSpiders = createCellarSpidersView();
  const millipedes = createMillipedesView();
  const mealmoths = createMealmothsView();
  const silverfish = createSilverfishView();
  const pests = createPestsView();
  const tomatoes = createTomatoesView();
  const hunters = createHuntersView();
  const spinners = createSpinnersView();
  const hoppers = createHoppersView();
  const caveJumpers = createCaveJumpersView();
  const ivyGuests = createIvyGuestsView();
  const husks = createHusksView();
  const autumnFliers = createAutumnFliersView();
  const stink = createStinkView();
  const webs = createWebView();
  const threads = createThreadsView();
  const blades = createBladesView();
  const remains = createRemainsView(COSMETIC_SEED + 2);
  const enemies = createEnemiesView(remains, COSMETIC_SEED + 3);
  const lanterns = createLanternsView();
  const lesson = createLessonView();
  const shop = createShopView(stage.prepare);
  const leaves = createLeavesView();
  const falls = createFallsView();
  const shells = createShellsView();
  const leapMark = createLeapMarkView();
  const bossMarks = createBossMarksView();
  const stagMarks = createStagMarksView();
  const ironMarks = createIronMarksView();
  const mantisMarks = createMantisMarksView();
  const greenKnightMarks = createGreenKnightMarksView();
  const greatWeaverWeb = createGreatWeaverWebView();
  const greatWeaverMarks = createGreatWeaverMarksView();
  const thornKingMarks = createThornKingMarksView();
  const waspQueenMarks = createWaspQueenMarksView();
  const mosquitoMirror = createMosquitoMirrorView();
  const mosquitoMarks = createMosquitoMarksView();
  const centipedeMarks = createCentipedeMarksView();
  const harvestmanMarks = createHarvestmanMarksView();
  const harvestmanLegs = createHarvestmanLegsView();
  const caddis = createCaddisView();
  const deathwatch = createDeathwatchView();
  const leafPile = createLeafPileView();
  const sapStump = createSapStumpView();
  const creamCake = createCreamCakeView();
  const flylordMarks = createFlylordMarksView();
  const roachKingHall = createRoachKingHallView();
  const roachKingThings = createRoachKingThingsView();
  const roachKingFeelers = createRoachKingFeelersView();
  const dragonflyMarks = createDragonflyMarksView();
  const walkingLeafMarks = createWalkingLeafMarksView();
  const atlasMothMarks = createAtlasMothMarksView();
  const bikerMarks = createBikerMarksView();
  const watchmanMarks = createWatchmanMarksView();
  const fogCrowMarks = createFogCrowMarksView();
  const divaMarks = createDivaMarksView();
  const countMarks = createCountMarksView();
  const drillMarks = createDrillMarksView();
  const combFloor = createCombFloorView();
  const burrow = createBurrowView();
  const seedPile = createSeedPileView();
  const flood = createFloodView();
  const wind = createWindView();
  const eggs = createEggsView();
  const rollers = createRollersView();
  const bottles = createBottlesView();
  const swatter = createSwatterView();
  const frog = createFrogView();
  const storm = createStormView();
  const mousetraps = createMousetrapsView();
  const candles = createCandlesView();
  const flytraps = createFlytrapsView();
  const seedheads = createSeedheadsView();
  const hangingCocoons = createHangingCocoonsView();
  const pinwheel = createPinwheelView();
  const popcorn = createPopcornView();
  const coal = createCoalView();
  const greenhouse = createGreenhouseHazardsView();
  const harvester = createHarvesterView();
  const frost = createFrostView();
  const kite = createKiteView();
  const chestnuts = createChestnutsView();
  const bales = createBalesView();
  const caveHazards = createCaveHazardsView();
  const pearl = createPearlView();
  const dark = createDarkView();
  const water = createWaterView();
  const driftLeaves = createDriftLeavesView();
  const ambush = createAmbushView();
  const drops = createDropsView();
  const seeds = createSeedsView();
  const refills = createRefillsView();
  const finale = createFinaleView();
  const trigger = createTriggerView();
  const talismans = createTalismansView();
  const loot = createLootView();
  const player = createPlayerView();
  const debug = createDebugOverlay();
  const showcase = createShowcaseView();
  const catchSigns = createCatchSigns();
  const blasts = createBlastView();
  const specials = createSpecialsView();
  const specialBursts = createSpecialBurstsView();
  const silkLinks = createSilkLinksView();
  const cocoons = createCocoonsView();
  const burns = createBurnsView();
  const sight = createSightView();
  const corkFoam = createCorkFoamView();
  const pods = createPodsView();
  const doll = createDollView();
  const companion = createCompanionView();
  const airVortex = createVortexView();
  const endBlasts = createEndBlastsView();
  const resin = createResinView();
  const gallery = createGalleryView();
  const armory = createArmoryView();
  const workbench = createWorkbenchView();
  // In the gallery and on the setup screen, a big figure takes the place of Seven. The holder hides Seven: the
  // picture of Seven keeps its own visibility for his blink and his death.
  const playerHolder = new Group();
  playerHolder.add(player.object);

  /** True if the floor is the stump of the old oak: the arena of the stag beetle. */
  const onStump = () => shown === "forest" && shownForm === "sapstump";

  /** True if the floor is the hall of combs: the arena of the wasp queen. */
  const onComb = () => shown === "picnic" && shownForm === "comb";

  /**
   * The view of the picture now. A screen that shows its own things in place of the game (the setup, the gallery, the
   * workbench) looks from the front, also over a level from the side.
   */
  const viewOf = (state: GameState, moment: Moment): FieldView =>
    moment.gallery === undefined &&
    moment.armory === undefined &&
    moment.workbench === undefined &&
    (moment.showcase ?? []).length === 0
      ? state.field.view
      : "front";
  let view: FieldView = "front";
  /** Turns the picture for a level from the side: the camera, the floor, the light and all that covers the screen. */
  const turnTo = (next: FieldView) => {
    background.setView(next);
    if (next === view) return;
    view = next;
    const side = view === "side";
    stage.setView(view);
    for (const object of [lights.object, ...ON_SCREEN.map((name) => layers[name].object)])
      object.rotation.z = side ? Math.PI / 2 : 0;
    for (const name of ON_SCREEN) layers[name].object.position.y = side ? SIDE_MIDDLE : 0;
  };

  const layers: Record<LayerName, Layer> = {
    background: {
      // `setScene` replaces the background. Thus the layer always reads the background of now.
      get object() {
        return background.object;
      },
      update: (state, moment) => {
        // Into the place of a shop or of a boss, the ground goes the way of the arrival (`arrival.ts`): in each picture
        // just as far as the things of the place, which come with it. While the game pauses, it does not move. In the
        // journey, Seven leaves the shop: the flight follows the departure from it.
        const shopScene = state.tick > 0 && (state.lesson?.shop ?? null) !== null;
        const since = secondsSinceLeft(state);
        // After the arrival, the ground stands still in the place: it does not creep on.
        const here = inArena(state);
        const ahead = here ? arrivalOf(state) : 0;
        const arriving = here && (ahead > 0 || arrived !== null);
        // A new fight with a boss: its arena lies on the large thing of the floor (the cake, the grill). In the flight of a
        // journey, the floor jumps in the dark of the passage.
        if (fresh && here && !shopScene && ahead > 0) background.aim(ahead);
        if (state.tick > 0) fresh = false;
        if (shopScene && since !== null) pace = departPace(since, background.groundSpeed);
        else if (arriving) {
          const way = arrived === null ? 0 : arrived - ahead;
          pace = moment.seconds > 0 ? way / (background.groundSpeed * moment.seconds) : 0;
        } else {
          // The leaves with the eggs of the ladybugs do not move, the balls of the ball rollers roll on the ground, and
          // the food and the muffins of the picnic lie on its blanket: the ground stands still there. In the bottle run,
          // the table goes exactly as far as the things on it (below).
          const stands = here || hazardOf(state)?.stands === true;
          pace = paceToward(pace, stands ? 0 : 1, moment.seconds);
        }
        arrived = arriving ? ahead : null;
        left = here ? 0 : left + pace * background.groundSpeed * moment.seconds;
        // The floor of the mousetraps runs too, as far as the traps on it. The harvester drives over its ground.
        const run =
          trapFloorOf(state) ??
          harvesterGroundOf(state) ??
          caveGroundOf(state) ??
          state.attacks.bottle;
        const way = run.travelled + run.speed * TICK_SECONDS * (moment.alpha - 1);
        const table = run === state.attacks.bottle ? TABLE : 1;
        background.update(moment.seconds, pace, { way: way * table, speed: run.speed * table });
      },
      reset: () => {
        pace = 1;
        arrived = null;
        left = 0;
        fresh = true;
      },
      dispose: () => {
        background.dispose();
      },
    },
    // The dark of the cellar. It moves its lamps too.
    dark: {
      object: dark.object,
      update: (state, moment) => {
        dark.update(state, moment.alpha, moment.seconds);
      },
      reset: null,
      dispose: dark.dispose,
    },
    lamps: {
      object: dark.lamps,
      update: () => {
        // Nothing: see the dark.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the dark.
      },
    },
    gas: {
      object: gas.object,
      update: (state, moment) => {
        gas.update(state.puffs, moment.alpha, moment.seconds);
      },
      reset: null,
      dispose: gas.dispose,
    },
    stink: {
      object: stink.object,
      update: (state, moment) => {
        stink.update(state, moment.alpha, moment.seconds);
      },
      reset: null,
      dispose: stink.dispose,
    },
    webs: {
      object: webs.object,
      update: (state, moment) => {
        webs.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: webs.reset,
      dispose: webs.dispose,
    },
    threads: {
      object: threads.object,
      update: (state) => {
        threads.update(state);
      },
      reset: null,
      dispose: threads.dispose,
    },
    enemies: {
      object: enemies.object,
      update: (state, moment) => {
        enemies.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: enemies.reset,
      dispose: enemies.dispose,
    },
    // The legs and the wings that hits tore off, and the stains of the dead enemies: they lie on the ground and go with it.
    remains: {
      object: remains.object,
      update: (state, moment) => {
        remains.update(
          moment.events,
          background.groundSpeed * pace * moment.seconds,
          moment.seconds,
          state.field,
        );
      },
      reset: remains.reset,
      dispose: remains.dispose,
    },
    fruitflies: {
      object: fruitflies.object,
      update: (state, moment) => {
        fruitflies.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: fruitflies.reset,
      dispose: fruitflies.dispose,
    },
    // The whirligig beetles. It moves their wakes and marks on the water too.
    whirligigs: {
      object: whirligigs.object,
      update: (state, moment) => {
        whirligigs.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: whirligigs.reset,
      dispose: whirligigs.dispose,
    },
    whirligigWater: {
      object: whirligigs.water,
      update: () => {
        // Nothing: see the whirligig beetles.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the whirligig beetles.
      },
    },
    // The wheel, the darts and the afterimages of the damselflies.
    damselflyMarks: {
      object: damselflyMarks.object,
      update: (state, moment) => {
        damselflyMarks.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: damselflyMarks.reset,
      dispose: damselflyMarks.dispose,
    },
    // The mayflies with their skins. It moves their marks on the water too.
    mayflies: {
      object: mayflies.object,
      update: (state, moment) => {
        mayflies.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: mayflies.reset,
      dispose: mayflies.dispose,
    },
    mayflyWater: {
      object: mayflies.water,
      update: () => {
        // Nothing: see the mayflies.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the mayflies.
      },
    },
    // The numbers of the chains of the woodlice, and the heads of the cockroaches. It moves their shades on the floor too.
    crawlers: {
      object: crawlers.over,
      update: (state, moment) => {
        crawlers.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: crawlers.reset,
      dispose: crawlers.dispose,
    },
    crawlerFloor: {
      object: crawlers.floor,
      update: () => {
        // Nothing: see the crawlers.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the crawlers.
      },
    },
    // The silk of the cellar spiders. It moves their webs on the floor too.
    cellarSpiderSilk: {
      object: cellarSpiders.object,
      update: (state, moment) => {
        cellarSpiders.update(state, moment.alpha, moment.seconds);
      },
      reset: cellarSpiders.reset,
      dispose: cellarSpiders.dispose,
    },
    cellarSpiderFloor: {
      object: cellarSpiders.floor,
      update: () => {
        // Nothing: see the silk of the cellar spiders.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the silk of the cellar spiders.
      },
    },
    // The millipedes: their beads and their legs.
    millipedes: {
      object: millipedes.object,
      update: (state, moment) => {
        millipedes.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: millipedes.reset,
      dispose: millipedes.dispose,
    },
    // The meal moths. It moves their dust too.
    mealmoths: {
      object: mealmoths.object,
      update: (state, moment) => {
        mealmoths.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: mealmoths.reset,
      dispose: mealmoths.dispose,
    },
    mealmothDust: {
      object: mealmoths.dust,
      update: () => {
        // Nothing: see the meal moths.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the meal moths.
      },
    },
    // The silverfish. It moves the shimmer in the joints of the floor too.
    silverfish: {
      object: silverfish.object,
      update: (state, moment) => {
        silverfish.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: silverfish.reset,
      dispose: silverfish.dispose,
    },
    // The tomatoes of the potato beetles, over the enemies.
    tomatoes: {
      object: tomatoes.object,
      update: (state, moment) => {
        tomatoes.update(state, moment.alpha, moment.seconds);
      },
      reset: null,
      dispose: tomatoes.dispose,
    },
    // The shades, the soil, the pounces and the foam of the pests of the greenhouse, and the marks of the tomatoes.
    pests: {
      object: pests.object,
      update: (state, moment) => {
        pests.update(state, moment.alpha, moment.seconds);
      },
      reset: null,
      dispose: pests.dispose,
    },
    // The petals of the crab spiders, the aim lines of the robber flies, the stalks and the rings of the cicadas.
    hunters: {
      object: hunters.object,
      update: (state, moment) => {
        hunters.update(state, moment.alpha, moment.seconds);
      },
      reset: null,
      dispose: hunters.dispose,
    },
    // The slabs, the long legs and the whips of the whip spiders, the ropes and the sticky ribbons of the spitting spiders.
    spinners: {
      object: spinners.object,
      update: (state, moment) => {
        spinners.update(state, moment.alpha, moment.seconds);
      },
      reset: spinners.reset,
      dispose: spinners.dispose,
    },
    // The shades of the locusts and the click beetles, the shade before a river, the lanes of the dives and the rings of the clicks.
    hoppers: {
      object: hoppers.object,
      update: (state, moment) => {
        hoppers.update(state, moment.alpha, moment.seconds);
      },
      reset: null,
      dispose: hoppers.dispose,
    },
    // The lids and the threads of the trapdoor spiders, the feelers and the arcs of the cave crickets, the shades of all three.
    caveJumpers: {
      object: caveJumpers.object,
      update: (state, moment) => {
        caveJumpers.update(state, moment.alpha, moment.seconds);
      },
      reset: null,
      dispose: caveJumpers.dispose,
    },
    // The dark middle of the balls of ivy bees, the legs of the crane flies on the floor, the shades of both kinds.
    ivyGuests: {
      object: ivyGuests.object,
      update: (state, moment) => {
        ivyGuests.update(state, moment.alpha, moment.seconds);
      },
      reset: null,
      dispose: ivyGuests.dispose,
    },
    // The stars of ice of the winter moths, the rings of the acorn weevils, and the shades of the guests of the autumn garden.
    autumnFliers: {
      object: autumnFliers.object,
      update: (state, moment) => {
        autumnFliers.update(state, moment.alpha, moment.seconds);
      },
      reset: null,
      dispose: autumnFliers.dispose,
    },
    silverfishFloor: {
      object: silverfish.floor,
      update: () => {
        // Nothing: see the silverfish.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the silverfish.
      },
    },
    // The rings, the foam and the marks of the water striders. It moves their spouts too.
    striderWater: {
      object: striders.water,
      update: (state, moment) => {
        striders.update(state, moment.alpha, moment.seconds);
      },
      reset: null,
      dispose: striders.dispose,
    },
    striderSpouts: {
      object: striders.over,
      update: () => {
        // Nothing: see the water of the striders.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the water of the striders.
      },
    },
    showcase: {
      object: showcase.object,
      update: (_, moment) => {
        showcase.update(moment.showcase ?? [], moment.seconds);
      },
      reset: null,
      dispose: showcase.dispose,
    },
    silkLinks: {
      object: silkLinks.object,
      update: (state, moment) => {
        silkLinks.update(state, moment.events, moment.alpha, moment.seconds);
      },
      reset: silkLinks.reset,
      dispose: silkLinks.dispose,
    },
    cocoons: {
      object: cocoons.object,
      update: (state, moment) => {
        cocoons.update(state, moment.alpha, moment.seconds);
      },
      reset: null,
      dispose: cocoons.dispose,
    },
    burns: {
      object: burns.object,
      update: (state, moment) => {
        burns.update(state, moment.alpha, moment.seconds);
      },
      reset: null,
      dispose: burns.dispose,
    },
    sight: {
      object: sight.object,
      update: (state, moment) => {
        sight.update(state, moment.alpha, moment.seconds);
      },
      reset: null,
      dispose: sight.dispose,
    },
    blasts: {
      object: blasts.object,
      update: (_, moment) => {
        blasts.update(moment.events, moment.seconds);
      },
      reset: blasts.reset,
      dispose: blasts.dispose,
    },
    specialBursts: {
      object: specialBursts.object,
      update: (_, moment) => {
        specialBursts.update(moment.events, moment.seconds);
      },
      reset: specialBursts.reset,
      dispose: specialBursts.dispose,
    },
    specials: {
      object: specials.object,
      update: (state, moment) => {
        specials.update(state.specials, moment.alpha);
      },
      reset: null,
      dispose: specials.dispose,
    },
    blades: {
      object: blades.object,
      update: (state) => {
        blades.update(state);
      },
      reset: null,
      dispose: blades.dispose,
    },
    falls: {
      object: falls.object,
      update: (state) => {
        falls.update(state);
      },
      reset: null,
      dispose: falls.dispose,
    },
    leaves: {
      object: leaves.object,
      update: (state, moment) => {
        leaves.update(state.leaves, moment.alpha);
      },
      reset: null,
      dispose: leaves.dispose,
    },
    lesson: {
      object: lesson.object,
      update: (state, moment) => {
        lesson.update(state, moment.seconds);
      },
      reset: lesson.reset,
      dispose: lesson.dispose,
    },
    shop: {
      object: shop.object,
      update: (state, moment) => {
        shop.update(state, moment.seconds, background.haze);
      },
      reset: shop.reset,
      dispose: shop.dispose,
    },
    lanterns: {
      object: lanterns.object,
      update: (state, moment) => {
        lanterns.update(state, moment.alpha, moment.seconds);
      },
      reset: lanterns.reset,
      dispose: lanterns.dispose,
    },
    // The stump of the old oak: the arena of the stag beetle.
    sapStump: {
      object: sapStump.object,
      update: (state) => {
        sapStump.update(onStump(), arrivalOf(state) - left);
      },
      reset: null,
      dispose: sapStump.dispose,
    },
    // The cream cake of the Lord of the Flies: it comes with the ground, and he eats it up.
    creamCake: {
      object: creamCake.object,
      update: (state) => {
        creamCake.update(state, arrivalOf(state) - left);
      },
      reset: creamCake.reset,
      dispose: creamCake.dispose,
    },
    // The marks of the Lord of the Flies: his belly flop, his roll, his dash, and his blobs of cream.
    flylordMarks: {
      object: flylordMarks.object,
      update: (state) => {
        flylordMarks.update(state);
      },
      reset: null,
      dispose: flylordMarks.dispose,
    },
    // The boiler and the pipes of the Cockroach King, and his lamp with the ball at its cord.
    roachKingHall: {
      object: roachKingHall.object,
      update: (state, moment) => {
        roachKingHall.update(state, moment.seconds, arrivalOf(state) - left);
      },
      reset: roachKingHall.reset,
      dispose: roachKingHall.dispose,
    },
    // His bones, his potatoes, his steam and the marks of his ways.
    roachKingThings: {
      object: roachKingThings.object,
      update: (state, moment) => {
        roachKingThings.update(state, moment.seconds, arrivalOf(state) - left);
      },
      reset: roachKingThings.reset,
      dispose: roachKingThings.dispose,
    },
    // His two long antennas.
    roachKingFeelers: {
      object: roachKingFeelers.object,
      update: (state, moment) => {
        roachKingFeelers.update(state, moment.seconds);
      },
      reset: roachKingFeelers.reset,
      dispose: roachKingFeelers.dispose,
    },
    // The lily pads and the marks of the Emperor Dragonfly.
    dragonflyMarks: {
      object: dragonflyMarks.object,
      update: (state, moment) => {
        dragonflyMarks.update(state, arrivalOf(state) - left, moment.seconds);
      },
      reset: dragonflyMarks.reset,
      dispose: dragonflyMarks.dispose,
    },
    // The wind, the aims and the shadow of the Atlas Moth.
    atlasMothMarks: {
      object: atlasMothMarks.object,
      update: (state, moment) => {
        atlasMothMarks.update(state, moment.seconds);
      },
      reset: atlasMothMarks.reset,
      dispose: atlasMothMarks.dispose,
    },
    // The roads, the shadow, the dust and the skid marks of the Black Biker.
    bikerMarks: {
      object: bikerMarks.object,
      update: (state, moment) => {
        bikerMarks.update(state, moment.seconds);
      },
      reset: bikerMarks.reset,
      dispose: bikerMarks.dispose,
    },
    // The sounds that the Blind Watchman hears, his lanes and the rings of his echo.
    watchmanMarks: {
      object: watchmanMarks.object,
      update: watchmanMarks.update,
      reset: null,
      dispose: watchmanMarks.dispose,
    },
    // The shades, the marks, the flock and the loose feathers of the Fog Crow.
    fogCrowMarks: {
      object: fogCrowMarks.object,
      update: (state, moment) => {
        fogCrowMarks.update(state, moment.alpha, moment.seconds);
      },
      reset: fogCrowMarks.reset,
      dispose: fogCrowMarks.dispose,
    },
    // The blossoms of the Diva, her rings and her high note.
    divaMarks: {
      object: divaMarks.object,
      update: (state, moment) => {
        divaMarks.update(state, arrivalOf(state) - left, moment.seconds);
      },
      reset: divaMarks.reset,
      dispose: divaMarks.dispose,
    },
    // The bridge of stone and the pillars of the Count, his rings of sound, his shadow and the marks of his attacks.
    countMarks: {
      object: countMarks.object,
      update: (state, moment) => {
        countMarks.update(state, arrivalOf(state) - left, moment.seconds);
      },
      reset: countMarks.reset,
      dispose: countMarks.dispose,
    },
    // The deck of logs of the Drillmaster, his holes, his seams and the lanes of his trunks.
    drillMarks: {
      object: drillMarks.object,
      update: (state, moment) => {
        drillMarks.update(state, arrivalOf(state) - left, moment.seconds);
      },
      reset: drillMarks.reset,
      dispose: drillMarks.dispose,
    },
    // The floor of the hall of combs: the arena of the wasp queen.
    combFloor: {
      object: combFloor.object,
      update: (state) => {
        combFloor.update(onComb(), arrivalOf(state) - left);
      },
      reset: null,
      dispose: combFloor.dispose,
    },
    // The pile of grains of the seed cracker: it comes with the ground, and it sits on it in its entrance. The waiting
    // boss of a new game behind the map of the campaign brings no pile.
    seedPile: {
      object: seedPile.object,
      update: (state) => {
        const show = state.enemies.some(
          (enemy) => enemy.kind === "seedcracker" && enemy.state !== "waiting",
        );
        seedPile.update(show, show ? arrivalOf(state) : 0);
      },
      reset: null,
      dispose: seedPile.dispose,
    },
    // The pile of cut leaves of the giant leafcutter: as the pile of the seed cracker.
    leafPile: {
      object: leafPile.object,
      update: (state) => {
        const show = state.enemies.some(
          (enemy) => enemy.kind === "giantcutter" && enemy.state !== "waiting",
        );
        leafPile.update(show, show ? arrivalOf(state) : 0);
      },
      reset: null,
      dispose: leafPile.dispose,
    },
    // The burrow of the bullet ant: as the piles of the other mini bosses.
    burrow: {
      object: burrow.object,
      update: (state) => {
        const show = state.enemies.some(
          (enemy) => enemy.kind === "bulletant" && enemy.state !== "waiting",
        );
        burrow.update(show, show ? arrivalOf(state) : 0);
      },
      reset: null,
      dispose: burrow.dispose,
    },
    // The eggs of the ladybugs and their leaves. It moves the carried eggs too.
    eggs: {
      object: eggs.floor,
      update: (state, moment) => {
        eggs.update(state, moment.alpha, moment.seconds);
      },
      reset: null,
      dispose: eggs.dispose,
    },
    // The things of the bottle run.
    bottles: {
      object: bottles.object,
      update: (state, moment) => {
        bottles.update(state, moment, background.haze);
      },
      reset: bottles.reset,
      dispose: bottles.dispose,
    },
    // The shades and the tracks of the balls that the ball rollers roll.
    rollers: {
      object: rollers.object,
      update: (state, moment) => {
        rollers.update(state, moment.alpha, moment.seconds);
      },
      reset: rollers.reset,
      dispose: rollers.dispose,
    },
    // The frog of the pond on its lily pads, and its gaze. It moves its tongue too.
    frog: {
      object: frog.floor,
      update: (state, moment) => {
        frog.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: frog.reset,
      dispose: frog.dispose,
    },
    frogOver: {
      object: frog.over,
      update: () => {
        // Nothing: see the frog.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the frog.
      },
    },
    // The glowing cattails of the thunderstorm. It moves the lightning, the fluff and the rain too.
    storm: {
      object: storm.floor,
      update: (state, moment) => {
        storm.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: storm.reset,
      dispose: storm.dispose,
    },
    stormOver: {
      object: storm.over,
      update: () => {
        // Nothing: see the storm.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the storm.
      },
    },
    // The mousetraps on the floor of the pantry. It moves the flying baits too.
    mousetraps: {
      object: mousetraps.floor,
      update: (state, moment) => {
        mousetraps.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: mousetraps.reset,
      dispose: mousetraps.dispose,
    },
    mousetrapsOver: {
      object: mousetraps.over,
      update: () => {
        // Nothing: see the mousetraps.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the mousetraps.
      },
    },
    // The Venus flytraps of the greenhouse, and the sign of "Feeding Time".
    flytraps: {
      object: flytraps.floor,
      update: (state, moment) => {
        flytraps.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: flytraps.reset,
      dispose: flytraps.dispose,
    },
    flytrapsOver: {
      object: flytraps.over,
      update: () => {
        // Nothing: see the flytraps.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the flytraps.
      },
    },
    // The cocoons that hang in the cave, and the fireflies that fly out of them.
    hangingCocoons: {
      object: hangingCocoons.floor,
      update: (state, moment) => {
        hangingCocoons.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: hangingCocoons.reset,
      dispose: hangingCocoons.dispose,
    },
    hangingCocoonsOver: {
      object: hangingCocoons.over,
      update: () => {
        // Nothing: see the entry before.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the entry before.
      },
    },
    // The ripe heads of the sunflower field, and their seeds in the air.
    seedheads: {
      object: seedheads.floor,
      update: (state, moment) => {
        seedheads.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: seedheads.reset,
      dispose: seedheads.dispose,
    },
    seedheadsOver: {
      object: seedheads.over,
      update: () => {
        // Nothing: see the entry before.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the entry before.
      },
    },
    // The chestnut husks of the autumn garden, and their chestnuts.
    husks: {
      object: husks.floor,
      update: (state, moment) => {
        husks.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: husks.reset,
      dispose: husks.dispose,
    },
    husksOver: {
      object: husks.over,
      update: () => {
        // Nothing: see the entry before.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the entry before.
      },
    },
    // The toy pinwheel, its air and its sign.
    pinwheel: {
      object: pinwheel.floor,
      update: (state, moment) => {
        pinwheel.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: pinwheel.reset,
      dispose: pinwheel.dispose,
    },
    pinwheelOver: {
      object: pinwheel.over,
      update: () => {
        // Nothing: see the entry before.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the entry before.
      },
    },
    // The wheel with the candles, the drafts and the eyes in the dark. It moves the flames and the drops too.
    candles: {
      object: candles.floor,
      update: (state, moment) => {
        candles.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: candles.reset,
      dispose: candles.dispose,
    },
    candlesOver: {
      object: candles.over,
      update: () => {
        // Nothing: see the candles.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the candles.
      },
    },
    // The food of the lazy flies, and the marks of the fly swatter. It moves the swatter and its shadow too.
    swatter: {
      object: swatter.floor,
      update: (state, moment) => {
        swatter.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: swatter.reset,
      dispose: swatter.dispose,
    },
    swatterOver: {
      object: swatter.over,
      update: () => {
        // Nothing: see the swatter.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the swatter.
      },
    },
    // The pan, the muffins and the popcorn. It moves the bursts of the kernels too.
    popcorn: {
      object: popcorn.floor,
      update: (state, moment) => {
        popcorn.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: popcorn.reset,
      dispose: popcorn.dispose,
    },
    // The lumps of the coal chute with their dust. It moves the chutes, the bursts and the creatures too.
    coal: {
      object: coal.floor,
      update: (state, moment) => {
        coal.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: coal.reset,
      dispose: coal.dispose,
    },
    // The plants, the shade and the net of the water pearl. It moves the pearl and the gifts too.
    pearl: {
      object: pearl.floor,
      update: (state, moment) => {
        pearl.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: pearl.reset,
      dispose: pearl.dispose,
    },
    // The rings on the surface of the pond.
    water: {
      object: water.object,
      update: (_, moment) => {
        water.update(moment.seconds, moment.events);
      },
      reset: water.reset,
      dispose: water.dispose,
    },
    driftLeaves: {
      object: driftLeaves.object,
      update: (state, moment) => {
        driftLeaves.update(state.attacks.waterscorpion.leaves, moment.alpha);
      },
      reset: null,
      dispose: driftLeaves.dispose,
    },
    ambush: {
      object: ambush.object,
      update: (state, moment) => {
        ambush.update(state, moment.alpha, moment.seconds);
      },
      reset: ambush.reset,
      dispose: ambush.dispose,
    },
    popcornOver: {
      object: popcorn.over,
      update: () => {
        // Nothing: see the popcorn.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the popcorn.
      },
    },
    // The pest control and the midday heat. It moves the clouds, the cans and the drops on the roof too.
    greenhouse: {
      object: greenhouse.floor,
      update: (state, moment) => {
        greenhouse.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: greenhouse.reset,
      dispose: greenhouse.dispose,
    },
    // The bales of straw of the storm, and the dust in their lanes.
    bales: {
      object: bales.object,
      update: (state, moment) => {
        bales.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: bales.reset,
      dispose: bales.dispose,
    },
    // The dripstone organ, the glowing curtain and the echo of the cave.
    caveHazards: {
      object: caveHazards.floor,
      update: (state, moment) => {
        caveHazards.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: caveHazards.reset,
      dispose: caveHazards.dispose,
    },
    caveHazardsOver: {
      object: caveHazards.over,
      update: () => {
        // Nothing: see the hazards of the cave.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the hazards of the cave.
      },
    },
    greenhouseOver: {
      object: greenhouse.over,
      update: () => {
        // Nothing: see the greenhouse.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the greenhouse.
      },
    },
    // The harvester: its body and its reel, and over the enemies its dust, its smoke and the thrown heads.
    harvester: {
      object: harvester.floor,
      update: (state, moment) => {
        harvester.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: harvester.reset,
      dispose: harvester.dispose,
    },
    harvesterOver: {
      object: harvester.over,
      update: () => {
        // Nothing: see the harvester.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the harvester.
      },
    },
    // The nuts in the air and on the ground, their shades, the leaves of the gust and the sign.
    chestnuts: {
      object: chestnuts.floor,
      update: (state, moment) => {
        chestnuts.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: chestnuts.reset,
      dispose: chestnuts.dispose,
    },
    chestnutsOver: {
      object: chestnuts.over,
      update: () => {
        // Nothing: see the entry before.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the entry before.
      },
    },
    // The paper kite, its string, its tail with the bows, and the moths that eat them.
    kite: {
      object: kite.floor,
      update: (state, moment) => {
        kite.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: kite.reset,
      dispose: kite.dispose,
    },
    kiteOver: {
      object: kite.over,
      update: () => {
        // Nothing: see the entry before.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the entry before.
      },
    },
    // The ice, the frozen enemies, the shards and the warm things.
    frost: {
      object: frost.floor,
      update: (state, moment) => {
        frost.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: frost.reset,
      dispose: frost.dispose,
    },
    frostOver: {
      object: frost.over,
      update: () => {
        // Nothing: see the entry before.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the entry before.
      },
    },
    coalOver: {
      object: coal.over,
      update: () => {
        // Nothing: see the coal.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the coal.
      },
    },
    pearlOver: {
      object: pearl.over,
      update: () => {
        // Nothing: see the pearl.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the pearl.
      },
    },
    carriedEggs: {
      object: eggs.carried,
      update: () => {
        // Nothing: see the eggs.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the eggs.
      },
    },
    wind: {
      object: wind.object,
      update: (state, moment) => {
        wind.update(state, moment.seconds);
      },
      reset: null,
      dispose: wind.dispose,
    },
    // The water of the flood on the floor. It moves the jets too.
    flood: {
      object: flood.floor,
      update: (state, moment) => {
        flood.update(state, background.groundSpeed * pace * moment.seconds, moment.seconds);
      },
      reset: null,
      dispose: flood.dispose,
    },
    jets: {
      object: flood.jets,
      update: () => {
        // Nothing: see the flood.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the flood.
      },
    },
    // The mark of the leap of the seed cracker, on the floor under the enemies.
    leapMark: {
      object: leapMark.object,
      update: (state) => {
        leapMark.update(state);
      },
      reset: null,
      dispose: leapMark.dispose,
    },
    // The marks of the attacks of the prototypes of mini bosses: the mark of the throw and the whirl of the giant
    // leafcutter, the lane of the sprint of the bullet ant.
    bossMarks: {
      object: bossMarks.object,
      update: (state) => {
        bossMarks.update(state);
      },
      reset: null,
      dispose: bossMarks.dispose,
    },
    // The marks of the Walking Leaf: the shadow and the ring of her glide, and the shadows of her eggs in their flight.
    walkingLeafMarks: {
      object: walkingLeafMarks.object,
      update: (state) => {
        walkingLeafMarks.update(state);
      },
      reset: null,
      dispose: walkingLeafMarks.dispose,
    },
    // The marks of the attacks of the stag beetle, the waves of his stamps, and the flow of sap of his entrance.
    stagMarks: {
      object: stagMarks.object,
      update: (state, moment) => {
        stagMarks.update(state, moment.alpha, arrivalOf(state), onStump());
      },
      reset: null,
      dispose: stagMarks.dispose,
    },
    // The crates, the open well, the cracks, the shadow and the flames of the Iron Woodlouse.
    ironMarks: {
      object: ironMarks.object,
      update: (state, { events, seconds, alpha }) => {
        // After its death, the open well goes away with the ground.
        ironMarks.object.position.y = -left;
        ironMarks.update(state, events, seconds, alpha);
      },
      reset: ironMarks.reset,
      dispose: ironMarks.dispose,
    },
    // The stems, the lanes of the strikes and the shadow of the leaps of the praying mantis.
    mantisMarks: {
      object: mantisMarks.object,
      update: (state, { events, seconds, alpha }) => {
        mantisMarks.update(state, events, seconds, alpha, left);
      },
      reset: mantisMarks.reset,
      dispose: mantisMarks.dispose,
    },
    // The lanes, the shadow, the cracks, the lost plates, the seeds and the fences of the Green Knight.
    greenKnightMarks: {
      object: greenKnightMarks.object,
      update: (state, { events, seconds, alpha }) => {
        greenKnightMarks.object.position.y = -left;
        greenKnightMarks.update(state, events, seconds, alpha);
      },
      reset: greenKnightMarks.reset,
      dispose: greenKnightMarks.dispose,
    },
    // The web of the Great Weaver: it comes with the ground. After her death it tears.
    greatWeaverWeb: {
      object: greatWeaverWeb.object,
      update: (state, { events, seconds }) => {
        greatWeaverWeb.object.position.y = arrivalOf(state) - left;
        greatWeaverWeb.update(state, events, seconds);
      },
      reset: greatWeaverWeb.reset,
      dispose: greatWeaverWeb.dispose,
    },
    // The knots, the holes, the lane, the shadow and the pearls of the Great Weaver.
    greatWeaverMarks: {
      object: greatWeaverMarks.object,
      update: (state, { seconds, alpha }) => {
        greatWeaverMarks.object.position.y = arrivalOf(state) - left;
        greatWeaverMarks.update(state, seconds, alpha);
      },
      reset: null,
      dispose: greatWeaverMarks.dispose,
    },
    // The shadow, the lane, the husks, the rake and the shots of the Thorn King, and his sleep at the end.
    thornKingMarks: {
      object: thornKingMarks.object,
      update: (state, { events, seconds, alpha }) => {
        thornKingMarks.update(state, events, seconds, alpha);
      },
      reset: thornKingMarks.reset,
      dispose: thornKingMarks.dispose,
    },
    // The caps of the cells, the lane and the other marks of the attacks of the wasp queen.
    waspQueenMarks: {
      object: waspQueenMarks.object,
      update: (state) => {
        waspQueenMarks.update(state, arrivalOf(state), onComb() ? left : null);
      },
      reset: waspQueenMarks.reset,
      dispose: waspQueenMarks.dispose,
    },
    // The water under the giant mosquito: her mirror image, the moon, the mist and the leaves of the water lilies.
    mosquitoMirror: {
      object: mosquitoMirror.object,
      update: (state, { events, seconds }) => {
        mosquitoMirror.update(state, events, seconds, arrivalOf(state) - left);
      },
      reset: mosquitoMirror.reset,
      dispose: mosquitoMirror.dispose,
    },
    // The marks of her needle, her legs and her whine.
    mosquitoMarks: {
      object: mosquitoMarks.object,
      update: (state, { events, seconds }) => {
        mosquitoMarks.update(state, events, seconds);
      },
      reset: mosquitoMarks.reset,
      dispose: mosquitoMarks.dispose,
    },
    // The heap of leaves of the giant centipede, the footprints of its next way, its ring, its burst and its holes.
    centipedeMarks: {
      object: centipedeMarks.object,
      update: (state) => {
        centipedeMarks.update(state, arrivalOf(state));
        centipedeMarks.object.position.y = -left;
      },
      reset: centipedeMarks.reset,
      dispose: centipedeMarks.dispose,
    },
    // The places where the feet of the harvestman come down, the bands of its sweeps, and the rings around its feet.
    harvestmanMarks: {
      object: harvestmanMarks.object,
      update: harvestmanMarks.update,
      reset: null,
      dispose: harvestmanMarks.dispose,
    },
    // The long legs of the harvestman, with their shadows: its high knees pass over Seven.
    harvestmanLegs: {
      object: harvestmanLegs.object,
      update: (state, moment) => {
        harvestmanLegs.update(state, moment.alpha, moment.seconds, moment.events);
      },
      reset: harvestmanLegs.reset,
      dispose: harvestmanLegs.dispose,
    },
    // The house of the Master Builder, its soft body, its things, its nets and the marks of its attacks.
    caddis: {
      object: caddis.object,
      update: (state, moment) => {
        caddis.update(state, moment);
      },
      reset: caddis.reset,
      dispose: caddis.dispose,
    },
    // The clock of the Deathwatch on the floor, under the dark of the cellar. `deathwatch` updates it.
    deathwatchFloor: {
      object: deathwatch.floor,
      update: () => {
        // Nothing: see `deathwatch`.
      },
      reset: null,
      dispose: () => {
        // Nothing: see `deathwatch`.
      },
    },
    // Its barrel, the hands of its clock, its pendulum and the cuckoo at its end.
    deathwatch: {
      object: deathwatch.object,
      update: (state, moment) => {
        deathwatch.update(state, moment);
      },
      reset: deathwatch.reset,
      dispose: deathwatch.dispose,
    },
    shells: {
      object: shells.object,
      update: (state, moment) => {
        shells.update(state.shells, moment.alpha);
      },
      reset: null,
      dispose: shells.dispose,
    },
    drops: {
      object: drops.object,
      update: (state, moment) => {
        drops.update(state.drops, moment.alpha);
      },
      reset: null,
      dispose: drops.dispose,
    },
    doll: {
      object: doll.object,
      update: (state, moment) => {
        doll.update(state, moment.alpha);
      },
      reset: null,
      dispose: doll.dispose,
    },
    companion: {
      object: companion.object,
      update: (state, moment) => {
        companion.update(state, moment.events, moment.alpha, moment.seconds);
      },
      reset: companion.reset,
      dispose: companion.dispose,
    },
    airVortex: {
      object: airVortex.object,
      update: (state, moment) => {
        airVortex.update(state, moment.alpha);
      },
      reset: null,
      dispose: airVortex.dispose,
    },
    endBlasts: {
      object: endBlasts.object,
      update: (_, moment) => {
        endBlasts.update(moment.events, moment.seconds);
      },
      reset: endBlasts.reset,
      dispose: endBlasts.dispose,
    },
    corkFoam: {
      object: corkFoam.object,
      update: (state, moment) => {
        corkFoam.update(state, moment.alpha);
      },
      reset: null,
      dispose: corkFoam.dispose,
    },
    pods: {
      object: pods.object,
      update: (state, moment) => {
        pods.update(state, moment.events, moment.alpha, moment.seconds);
      },
      reset: pods.reset,
      dispose: pods.dispose,
    },
    resin: {
      object: resin.object,
      update: (state, moment) => {
        resin.update(state, moment.events, moment.alpha, moment.seconds);
      },
      reset: resin.reset,
      dispose: resin.dispose,
    },
    seeds: {
      object: seeds.object,
      update: (state, moment) => {
        seeds.update(state.seeds, moment.alpha);
      },
      reset: null,
      dispose: seeds.dispose,
    },
    refills: {
      object: refills.object,
      update: (state, moment) => {
        refills.update(state, moment.events, moment.seconds);
      },
      reset: refills.reset,
      dispose: refills.dispose,
    },
    finale: {
      object: finale.object,
      update: (state, moment) => {
        finale.update(state, moment.seconds);
      },
      reset: null,
      dispose: finale.dispose,
    },
    trigger: {
      object: trigger.object,
      update: (state, moment) => {
        trigger.update(state, moment.seconds);
      },
      reset: null,
      dispose: trigger.dispose,
    },
    talismans: {
      object: talismans.object,
      update: (state, moment) => {
        talismans.update(state, moment.events, moment.seconds);
      },
      reset: talismans.reset,
      dispose: talismans.dispose,
    },
    beam: {
      object: beam.object,
      update: (state, moment) => {
        beam.update(state.beam, state.player, moment.seconds);
      },
      reset: null,
      dispose: beam.dispose,
    },
    fluffs: {
      object: fluffs.object,
      update: (state, moment) => {
        fluffs.update(state.fluffs, moment.alpha, moment.seconds);
      },
      reset: null,
      dispose: fluffs.dispose,
    },
    loot: {
      object: loot.object,
      update: (state, moment) => {
        loot.update(
          state.loot,
          moment.alpha,
          moment.seconds,
          state.player.special,
          view === "side" ? Math.PI / 2 : 0,
        );
      },
      reset: null,
      dispose: loot.dispose,
    },
    catchSigns: {
      object: catchSigns.object,
      update: (state, moment) => {
        catchSigns.update(state.player, moment.seconds, moment.events, state.field);
      },
      reset: catchSigns.reset,
      dispose: catchSigns.dispose,
    },
    player: {
      object: playerHolder,
      update: (state, moment) => {
        player.update(
          state.player,
          moment.seconds,
          moment.events,
          spinOf(state, moment.alpha),
          (talisman) => isTalismanOn(state, talisman),
        );
        playerHolder.visible =
          moment.gallery === undefined &&
          moment.armory === undefined &&
          moment.workbench === undefined;
      },
      reset: player.reset,
      dispose: player.dispose,
    },
    gallery: {
      object: gallery.object,
      update: (_, moment) => {
        gallery.update(moment.gallery ?? null, moment.seconds);
      },
      reset: null,
      dispose: gallery.dispose,
    },
    workbench: {
      object: workbench.object,
      update: (_state, moment) => {
        workbench.update(moment.workbench ?? null, moment.benchSeconds ?? moment.seconds);
      },
      reset: null,
      dispose: workbench.dispose,
    },
    armory: {
      object: armory.object,
      update: (_, moment) => {
        armory.update(moment.armory ?? null, moment.seconds);
      },
      reset: null,
      dispose: armory.dispose,
    },
    effects: {
      object: effects.particles.object,
      update: (state, moment) => {
        effects.update(state, moment.events, moment.seconds);
        // The things on the workbench lie exactly under the buttons of the screen: the camera stands still there.
        const calm = still || moment.workbench !== undefined;
        const shake = calm ? { x: 0, y: 0 } : effects.shake();
        stage.setCameraOffset(shake.x, shake.y);
      },
      reset: effects.reset,
      dispose: effects.dispose,
    },
    passage: {
      object: passage.object,
      update: (_, moment) => {
        passage.update(moment.seconds);
      },
      // A new game shows its picture at once.
      reset: passage.finish,
      dispose: passage.dispose,
    },
    court: {
      object: court.object,
      update: (state, moment) => {
        const queen = state.enemies.find(
          (enemy): enemy is AntQueen => enemy.kind === "antqueen" && isPresent(state, enemy),
        );
        court.update({
          // Her hall is only in her own form of the nest: the other forms have walls at the sides.
          show: shown === "antnest" && shownForm === "anthill",
          // After her death, the ground flies on, and the hill goes with it.
          arrival: arrivalOf(state) - left,
          queen: queen === undefined ? null : { x: queen.x, y: queen.y },
          rise: queen?.rise ?? 1,
          drum: queen === undefined ? 0 : antQueenAlarm(state, queen).drum,
          frenzy: queen === undefined ? 0 : ANT_QUEEN.alarm.frenzy[queen.phase],
          seconds: moment.seconds,
        });
      },
      reset: court.reset,
      dispose: court.dispose,
    },
    tree: {
      object: tree.ground,
      update: (state, moment) => {
        tree.update({
          show: underTree(state),
          pace,
          groundSpeed: background.groundSpeed,
          flash: weather.flash(),
          light: weather.figureLight(),
          arrival: underTree(state) ? arrivalOf(state) : 0,
          fadeInSeconds: entranceOf(state).approach,
          seconds: moment.seconds,
        });
      },
      reset: tree.reset,
      dispose: tree.dispose,
    },
    // The bough and the light through the crown are parts of the tree: the tree moves them.
    crownLight: {
      object: tree.light,
      update: () => {
        // Nothing: see the tree.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the tree.
      },
    },
    bough: {
      object: tree.bough,
      update: () => {
        // Nothing: see the tree.
      },
      reset: null,
      dispose: () => {
        // Nothing: see the tree.
      },
    },
    weather: {
      object: weather.object,
      update: (state, moment) => {
        weather.update(
          weatherOf(state),
          moment.events,
          moment.seconds,
          underTree(state) ? OPEN_SKY : 1,
        );
        lights.dim(weather.figureLight());
      },
      reset: () => {
        weather.reset();
      },
      dispose: weather.dispose,
    },
    debug: {
      object: debug.object,
      update: (state, moment) => {
        debug.update(state, moment.hitAreas);
      },
      reset: null,
      dispose: debug.dispose,
    },
  };

  /** Paints the background of a scene in place of the one before, with its lights. */
  // The programs of all things in the scene now, also of those that show nothing yet (the seeds, the pollen and the
  // stains before the first one): else the frame that shows the first one compiles them, in the middle of the fight.
  const uploads = createInstanceUploads();
  const prepareAll = () => {
    stage.prepare(stage.scene);
    uploads.collect(stage.scene);
  };
  const paintScene = (next: SceneName, form: SceneForm | null) => {
    if (next === shown && form === shownForm) return;
    shown = next;
    shownForm = form;
    stage.scene.remove(background.object);
    background.dispose();
    background = backgroundOf(next, form);
    stage.scene.add(background.object);
    lights.set(background.lights);
    prepareAll();
  };

  stage.scene.add(lights.object);
  for (const name of SCENE_ORDER) stage.scene.add(layers[name].object);
  // The figures of the enemies and Seven go into a few batches: some draw calls for all of them (`figure-batch.ts`).
  // three.js calls this after it updated the matrices, and before it draws.
  // The canvas shows the whole field: its width in device pixels over the width of the field.
  const batch = createFigureBatch(
    [enemies.object, playerHolder],
    () => stage.canvas.width / FIELD.width,
    stage.multiDraw,
  );
  stage.scene.add(batch.object);
  stage.beforeDraw(() => {
    batch.sync();
    uploads.sync();
  });
  stage.drawFirst((renderer) => {
    if (mosquitoMirror.object.visible) mosquitoMirror.drawImage(renderer);
  });
  prepareAll();
  let figures = true;
  /** The layers that were in the picture before the workbench covered them. */
  let covered: Object3D[] = [];

  return {
    canvas: stage.canvas,
    update(state, moment) {
      for (const object of covered) object.visible = true;
      covered = [];
      turnTo(viewOf(state, moment));
      for (const name of UPDATE_ORDER) layers[name].update(state, moment);
      // The roots of the tree and the shade of the hill of a shop lie on the floor. The queen's shade is over the haze.
      background.setBetween({
        floor: apart || tree.ground.visible || shop.object.visible,
        haze: apart || court.object.visible,
      });
      // Some layers show or hide their object in each update: hide them after it.
      for (const name of hidden) layers[name].object.visible = false;
      // The workbench covers the picture. In a game (the gear), a fight stands still behind it: its moths, its signs and its
      // lightning would show over the bench.
      if (moment.workbench !== undefined) {
        covered = SCENE_ORDER.filter((name) => name !== "background" && name !== "workbench")
          .map((name) => layers[name].object)
          .filter((object) => object.visible);
        for (const object of covered) object.visible = false;
      }
      if (figures) return;
      for (const name of SCENE_ORDER) {
        if (name !== "background") layers[name].object.visible = false;
      }
    },
    draw() {
      if (!blank) stage.render();
    },
    setPicture: stage.setPicture,
    pixelFactor: stage.pixelFactor,
    reset() {
      for (const name of UPDATE_ORDER) layers[name].reset?.();
    },
    setSevenColor: player.setColor,
    setSevenLook: player.setLook,
    hideFigures() {
      figures = false;
    },
    setScene(next, form = null) {
      passage.cancel();
      paintScene(next, form);
    },
    passTo(next, form = null, toBoss = false, turned = false) {
      const same = next === shown && form === shownForm;
      if (same && !toBoss && !turned) return;
      passage.start(() => {
        if (!same) paintScene(next, form);
        fresh = true;
      }, turned);
    },
    dispose() {
      for (const name of UPDATE_ORDER) layers[name].dispose();
      batch.dispose();
      stage.dispose();
    },
  };
}

/** Makes the picture. Tests give a fake, because jsdom has no WebGL. */
export type ViewFactory = {
  /** False if the browser has no WebGL 2. Then the app shows a message. */
  supported: () => boolean;
  /**
   * Makes the picture in `container`, with the background of `scene`. `picture` has the test options of the picture
   * (`?pixels=0.5`, `?bloom=0`).
   */
  create: (container: HTMLElement, scene: SceneName, picture?: PictureOptions) => View;
};

export const webglViewFactory: ViewFactory = { supported: supportsWebGL2, create: createView };
