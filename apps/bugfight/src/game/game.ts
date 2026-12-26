import { withPlaceThings } from "../content/place-things.ts";
import { firstPageOf, SHOP_PAGES, shopLayoutOf, type ShopPage } from "../render/bench-places.ts";
import { createFramePacer, type FrameLimit } from "../content/frame-limits.ts";
import { DEFAULT_GRAPHICS, pixelsOf, type GraphicsSettings } from "../content/graphics.ts";
import {
  DEFAULT_DIFFICULTY,
  dropsOf,
  hasAllSpots,
  priceIn,
  startSpots,
  type Difficulty,
} from "../content/difficulties.ts";
import { DEFAULT_SEVEN_COLOR, PAINT_PRICE, type SevenColor } from "../content/seven-colors.ts";
import { DEFAULT_SEVEN_LOOK, type SevenLook } from "../content/seven-looks.ts";
import { DEFAULT_BARREL_AIM, swivelLimitOf, type BarrelAim } from "../content/barrel-aims.ts";
import type { CampaignFlow, CampaignProgress, SavedSetup } from "../schema.ts";
import {
  CAMPAIGN_LEVELS,
  type Bonuses,
  bonusesOf,
  CAMPAIGN_WEAPONS,
  type CampaignLevel,
  canPlay,
  canSkipTutorial,
  chapterOf,
  dropFactorIn,
  formOf,
  type Hazard,
  HAZARDS,
  heartOf,
  isClosed,
  bubblesOf,
  lessonOf,
  LEVEL_IDS,
  type LevelId,
  NEW_PROGRESS,
  newPollen,
  nextLevel,
  onlyPrimaryIn,
  openLevels,
  type PartId,
  partOf,
  PARTS_WITHOUT_PICTURE,
  pollenInGame,
  pouchPollen,
  progressAfterSkip,
  progressAfterWin,
  progressBefore,
  progressOfAll,
  withAllOwned,
  shownLevel,
  stayingIn,
  thistlePollen,
  viewOfHazard,
  viewOfLevel,
  waveOfHazard,
  wavesOfLevel,
  workshopsUpTo,
} from "../content/campaign.ts";
import {
  createSelfTest,
  type Fight,
  type SelfTest,
  type SelfTestInfo,
  TEST_SEED,
} from "./self-test.ts";
import { sevenFigure } from "../models/seven-looks.ts";
import {
  DEFAULT_SCENE,
  SCENE_FORMS,
  SCENES,
  type SceneForm,
  type SceneName,
} from "../content/scenes.ts";
import { levelOf, MOST_FIRE_POWER } from "../content/tuning.ts";
import {
  patternsOn,
  BOSS_CHOICES,
  BOSS_KINDS,
  ENEMY_CHOICES,
  KINDS_OF,
  CRAWLER_PATTERNS,
  withCrawlers,
  withPattern,
  type PatternParts,
  type Wave,
} from "../content/waves.ts";
import {
  canFight,
  FACTORS,
  rollRound,
  roundOf,
  wavesOfFight,
  type Round,
} from "../content/rounds.ts";
import type { BossChoice, CrawlerMoves, EnemyChoice } from "../content/waves.ts";
import { COCKROACH_ENTRIES, WOODLOUSE_ENTRIES } from "../content/crawlers.ts";
import { BLOCK_ENTRIES, BLOCK_FORMATIONS, BLOCK_MOTIONS } from "../content/enemies.ts";
import {
  DEFAULT_PRIMARY,
  DEFAULT_SPECIAL,
  isMagazineWeapon,
  PRIMARY_WEAPONS,
  SEED_BARRELS,
  SEED_COATS,
  SEED_TOPS,
  SEED_TRIGGERS,
  SEED_CORES,
  SEED_DRUMS,
  SPECIAL,
  SPECIAL_HIT_STOP_SECONDS,
  SPECIAL_WEAPONS,
  WEAPONS,
  type MagazineWeapon,
  type SeedBarrel,
  type SeedCoat,
  type SeedCore,
  type SeedDrum,
  type SeedTop,
  type SeedTrigger,
  type PrimaryWeapon,
  type SpecialWeapon,
  type WeaponName,
} from "../content/weapons.ts";
import type { PictureOptions } from "../render/stage.ts";
import type { View } from "../render/view.ts";
import type { FriendPick } from "../render/friend-choice.ts";
import type { Workbench } from "../render/workbench-view.ts";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { bossBar, type BossBar } from "../sim/boss-bar.ts";
import { isBossKind } from "../sim/boss.ts";
import { createBot } from "../sim/bot.ts";
import type { SoundFrame } from "../audio/game-sounds.ts";
import type { MusicPiece } from "../content/music.ts";
import { burstTypeOf, isSpecialBurst, type SimEvent } from "../sim/events.ts";
import { TICK_SECONDS, TICKS_PER_SECOND, toScreen } from "../sim/field.ts";
import type { FieldView } from "../content/field-view.ts";
import { NO_INPUT, turnedInput } from "../sim/input.ts";
import { canPlaySide } from "../sim/side-view.ts";
import { showsSideSign } from "../sim/side-entry.ts";
import { random } from "../sim/random.ts";
import {
  departed,
  leaveShop,
  lessonHint,
  secondsSinceLeft,
  startLesson,
  type LessonHint,
} from "../sim/lesson.ts";
import { boostSeconds, heartWaits, littleHeartSinks } from "../sim/drops.ts";
import { roundProgress, waveBanner, type WaveBanner } from "../sim/round.ts";
import { refillCharges } from "../sim/specials.ts";
import { equip, fullCharges, magazineOfPlayer, wearTalismans } from "../sim/upgrades.ts";
import { isTalismanOn, talismanOf } from "../sim/talisman-signs.ts";
import {
  NO_FREE_UPGRADES,
  NO_UPGRADES,
  withFreeUpgrade,
  type FreeUpgrade,
  type FreeUpgrades,
} from "../content/upgrades.ts";
import {
  FORK_WAYS,
  gearWithStep,
  gearWithWay,
  NO_FREE_GEAR,
  withWay,
  WAY_STEPS,
  type FreeGear,
  type SeedPart,
} from "../content/forks.ts";
import { gearInLevel, gearOf, progressAfterPick, type GearItem } from "../content/gear.ts";
import { gain } from "../content/slots.ts";
import {
  TALISMAN,
  TALISMANS,
  thistleToughness,
  toggleFreeTalisman,
  type Talisman,
} from "../content/talismans.ts";
import {
  dealTalismans,
  offersIn,
  isOpenIn,
  openChoiceIn,
  openForkIn,
  shopOf,
  progressAfterBuy,
  progressAfterWorkshop,
  withFreeWay,
  type Shop,
  type WorkbenchItem,
} from "../content/workshop.ts";
import { companionOf, openGiftsIn } from "../content/gifts.ts";
import { createState, fullMagazine, type GameState, type Player } from "../sim/state.ts";
import { isOneOf } from "@pocket-apps/core/one-of";
import { step } from "../sim/step.ts";
import { createControls, type Device, type PointerMode } from "./controls.ts";
import type { Rumble } from "./gamepad.ts";
import { COVERING_SCREENS, nextScreen, type FlowEvent, type Screen } from "./flow.ts";
import {
  chooseFigure,
  chooseMotion,
  createGallery,
  figureOf,
  frontView,
  turnBy,
  type Gallery,
  type GallerySpeed,
} from "./gallery.ts";
import { createLoop } from "./loop.ts";
import { createPlayLog } from "./play-log.ts";

/** Numbers for the debug panel. */
export type Stats = {
  picturesPerSecond: number;
  /**
   * The mean time of the JavaScript for one picture in milliseconds: the game, the views and the orders to the GPU. If it
   * is near the time of a picture (16.7 ms at 60 pictures per second), the CPU is the limit. If it is much less and the
   * game still has fewer pictures, the GPU is the limit.
   */
  pictureMilliseconds: number;
  /** The factor of the pixels that the picture draws now: 1 is the full resolution (`render/resolution.ts`). */
  pixelFactor: number;
  tick: number;
  x: number;
  y: number;
  pointer: PointerMode;
  /** The numbers of objects in the sim. */
  puffs: number;
  enemies: number;
  drops: number;
};

/**
 * The gauge of the weapon that Seven carries, for the cockpit. The cockpit has one look for each kind:
 * - "tank": the pressure of the tank in percent, from 0 to 100.
 * - "heat": the heat of the lens in percent, from 0 to 100.
 * - "magazine": the rounds that are left. `weapon` chooses the look: the drum or the dandelion clock.
 *
 * `locked` is true while the weapon is locked: after an empty tank or magazine, or a full lens.
 */
export type HudGauge =
  | { kind: "tank"; percent: number; locked: boolean }
  | { kind: "heat"; percent: number; locked: boolean }
  | { kind: "magazine"; weapon: MagazineWeapon; rounds: number; full: number; locked: boolean };

/** The gauge of the weapon that Seven carries. */
function hudGaugeOf(player: Player): HudGauge {
  const { weapon, gauges } = player;
  if (isMagazineWeapon(weapon)) {
    const { rounds, locked } = gauges[weapon];
    const full = magazineOfPlayer(weapon, player).rounds;
    return { kind: "magazine", weapon, rounds, full, locked };
  }
  const gauge = gauges[weapon];
  switch (gauge.kind) {
    case "tank":
      return { kind: "tank", percent: Math.round(gauge.pressure * 100), locked: gauge.locked };
    case "heat":
      return { kind: "heat", percent: Math.round(gauge.heat * 100), locked: gauge.locked };
  }
}

/** What the displays of the game show. */
export type Hud = {
  /** The gauge of the weapon that Seven carries. */
  gauge: HudGauge;
  /** The spots that Seven has left. */
  spots: number;
  /** The level of the fire power. */
  level: number;
  /** The weapon that Seven carries: his primary weapon or the gas. */
  weapon: WeaponName;
  /** The grains of pollen that Seven collected in this game (in a journey: in all its levels). */
  score: number;
  /** The number at the top left: in the campaign all pollen of Seven, in the free play the pollen of this game. */
  pollen: number;
  /** The special weapon: on the right mouse button. */
  special: SpecialWeapon;
  /** True if Seven has only his primary weapon: the cockpit shows no special weapon. */
  onlyPrimary: boolean;
  /** The charges of the special weapon that are left, and the most that it can have. */
  charges: number;
  fullCharges: number;
  /** The other special weapons that Seven carries: the mouse wheel or the key E takes the next one. */
  spareSpecials: readonly SpecialWeapon[];
  /** The number of presses with no charge left in this game. The cockpit shakes the charges at each one. */
  emptyPresses: number;
  /**
   * The wave of the round: its number and the number of all waves. In a round of more waves, `banner` is true in the
   * pause before a wave and at its start: then the field shows the number of the wave in big words.
   */
  wave: WaveBanner;
  /** The boss in the field: its bar, its name card and its rays. Null without a boss. */
  boss: BossBar | null;
  /**
   * The progress to the end of a level of the campaign with waves, from 0 to 1: the bar at the top. The waves are
   * only inside the game: the player sees the way to the goal (the user's wish). Null in the free play and in a boss
   * fight (the boss has its bar).
   */
  progress: number | null;
  /** The hint of the step of a lesson of the tutorial now (see `sim/lesson.ts`). Null without a lesson. */
  lesson: LessonHint | null;
  /** The number of the checkpoint of the journey whose sign the field shows now, or null. */
  checkpoint: number | null;
  /** True at the start of a level from the side: the field shows the sign that it goes to the right. */
  toRight: boolean;
  /** The part that is left of the shield of dew and of the rush of sugar (drops), from 0 (none) to 1. */
  boosts: { shield: number; rush: number };
  /** The signs of the talismans that Seven wears in this game, in the order of the list. */
  talismans: readonly TalismanSign[];
};

/**
 * The sign of a talisman in the cockpit (`sim/talisman-signs.ts`).
 * - `lit`: the times that it worked in this game. A new number pops the sign.
 * - `fresh`: true for a short real time after it worked. Then the sign shows the name of the talisman.
 * - `on`: true while it works all the time, for example the horn with few spots. The sign glows.
 */
export type TalismanSign = { talisman: Talisman; lit: number; fresh: boolean; on: boolean };

/**
 * The mode of the game: the campaign (its levels one after the other, see CAMPAIGN.md), or the free play (the player
 * builds each game on the setup screen).
 */
export type Mode = "campaign" | "free";

/**
 * The pollen of a won level of the campaign: what Seven collected, all pollen of the level (its fixed sum), its bonuses,
 * and the new grains that he keeps: a level gives its pollen only one time (`newPollen()`).
 */
export type LevelResult = Bonuses & {
  pollen: number;
  all: number;
  gained: number;
  /** The grains that the pollen pouch (a talisman) added to the new grains (`pouchPollen()`). */
  pouch: number;
  /** The grains that the thistle head (a talisman) added to the new grains (`thistlePollen()`). */
  thistle: number;
  /** The part of the campaign that the player cleared in one journey (`?flow=journey`), or null after one level. */
  part: PartId | null;
};

/** What the user interface shows. The object is new after each change. */
export type GameInfo = {
  screen: Screen;
  mode: Mode;
  /** The device that the player used last in the game: the hints of a lesson show its buttons. */
  device: Device;
  /** The progress in the campaign: the levels that the player won, and the pollen that Seven has. */
  progress: CampaignProgress;
  /** The open page of a workshop with tabs: the picture shows its things too. */
  benchPage: ShopPage;
  /** True after Seven took a way in the fork of this workshop. */
  wayTaken: boolean;
  /** True while the gear is open from a game or its pause: the player only looks at it. */
  gearLocked: boolean;
  /** The level of the campaign that the map shows and that "Start" plays. Null after the last level. */
  level: CampaignLevel | null;
  /**
   * True while the game asks if the player wants to play a won level again, on the map or after the win (`start()`,
   * `again()`): he starts it with the spots that he has.
   */
  replayAsked: boolean;
  /** The pollen of the last won level of the campaign. Null before the end of a level. */
  result: LevelResult | null;
  debug: boolean;
  /**
   * True with `?fps` or the setting "Show FPS": the field shows the pictures per second (`stats.picturesPerSecond`) at
   * the top right.
   */
  fps: boolean;
  /** The self-test: its running step and its lines. Null without it. */
  selfTest: SelfTestInfo | null;
  hitAreas: boolean;
  /** Debug: nothing can hurt Seven. */
  immortal: boolean;
  timeFactor: number;
  /** The round of the next game: its waves and its settings. The player builds it on the setup screen. */
  round: Round;
  /** The wave of the round that the setup shows, from 0. */
  shownWave: number;
  /** The scene behind the fight (the location). The player chooses it on the setup screen. */
  scene: SceneName;
  /** The color of Seven. The player chooses it in the settings. */
  sevenColor: SevenColor;
  /** The primary weapon of the next game. The player chooses it on the setup screen. */
  primary: PrimaryWeapon;
  /** The special weapon of the next game. The player chooses it on the setup screen. */
  special: SpecialWeapon;
  /** The step of the special weapon in the free play: 0 for its plain strength, up to `SPECIAL.featureStep`. */
  specialStep: number;
  /** The fire power at the start of a game of the free play (1 to `MOST_FIRE_POWER`), on the setup screen. */
  firePower: number;
  /** The talismans of Seven in the free play (up to `MOST_FREE_TALISMANS`), on the setup screen. */
  talismans: Talisman[];
  /** The parts of the "Kernspucker" in the free play: the way and the step of each part, on the parts screen. */
  freeGear: FreeGear;
  /** The steps of the magazine and of the charges in the free play, on the setup screen. */
  freeUpgrades: FreeUpgrades;
  /** The gallery of the figures: the figure, its motion and the speed. */
  gallery: Gallery;
  /** The piece that the music page plays. */
  piece: MusicPiece;
  hud: Hud;
  stats: Stats;
};

/** The running game: the sim, the picture, the controls and the loop. */
export type Game = {
  subscribe: (listener: () => void) => () => void;
  info: () => GameInfo;
  /** The buttons of the title: the map of the campaign, the setup of the next game, and the settings. */
  openCampaign: () => void;
  openSetup: () => void;
  /** The map: chooses a level that the player can play (a won level, or the next level). */
  chooseLevel: (id: string) => void;
  /** The map: all levels of the tutorial count as won, and the map shows the first level of chapter 1. */
  skipTutorial: () => void;
  /** The settings: the campaign starts again from its first level, without pollen, upgrades and ways. */
  resetCampaign: () => void;
  /** Back to the map of the campaign: from the pause, or after a level. */
  toMap: () => void;
  /** The workshop: Seven gets a thing of the workbench, for its price or for free (`offersIn()`), if he can. */
  buy: (item: WorkbenchItem) => void;
  /**
   * The map, a workshop, a game of the campaign and its pause: opens the gear of Seven (`content/gear.ts`). `back()` goes
   * back to where he came from. In a game, the fight stands still, and the player only looks at the gear.
   */
  openGear: () => void;
  /** The gear and a workshop: Seven uses this thing that he owns from the next level on. Not in a game (`gearLocked`). */
  wear: (item: GearItem) => void;
  /** A workshop: the mechanic paints Seven in this color for `PAINT_PRICE` pollen. */
  paint: (color: SevenColor) => void;
  /** The workshop: back to the map. The workshop counts as won. At a fork, only after the player took a way. */
  leaveWorkshop: () => void;
  /** The workshop and the gear: the thing on the workbench under the pointer (or with the focus), or null. It grows and glows. */
  hoverWorkbench: (item: WorkbenchItem | null) => void;
  /** The choice of a companion: the one that the player picked, or that flies to Seven now. `buy()` gives it to him. */
  pickFriend: (pick: FriendPick) => void;
  /** The workshop: opens one of its pages. */
  openBenchPage: (page: ShopPage) => void;
  openSettings: () => void;
  /** One step back in the menus: to the title, from the figures, the overview or the sound lab to the settings, or from the gear to the map or the workshop. */
  back: () => void;
  /**
   * Starts the game from the setup or the map. Start, again and resume ask for the pointer lock. Call them in a click.
   * A level that the player won before: the first call only asks (`replayAsked`), the second one starts it. A round of
   * the free play with no enemy does not start (`canFight()`).
   */
  start: () => void;
  /** Starts a new game after a game that is over. After a won level of the campaign, the first call only asks. */
  again: () => void;
  /** The player does not want to play the won level again: the question goes away. */
  cancelReplay: () => void;
  resume: () => void;
  /** The player used the gamepad in a menu: the hints and the line of the controls name its buttons. */
  gamepadUsed: () => void;
  /** Ends the game and shows the title. */
  quit: () => void;
  /**
   * Sets the round of the next game. Only on the setup screen. `shown` is the number of the wave (from 0) whose
   * enemies the setup shows at its sides. A round with no enemy is allowed: `start()` then does nothing.
   */
  setRound: (round: Round, shown: number) => void;
  /** Chooses the scene. Only on the setup screen. The background changes at once. */
  setScene: (scene: SceneName) => void;
  /** Chooses the primary weapon. Only on the setup screen. */
  setPrimary: (primary: PrimaryWeapon) => void;
  /**
   * Sets the flow of the campaign (a setting of the save game), on any screen: "journey" makes a part of the campaign
   * one flight. The address option `?flow=journey` makes it a journey too.
   */
  setFlow: (flow: CampaignFlow) => void;
  /** Sets the limit of the frame rate (a setting of the save game), on any screen. */
  setFrameLimit: (limit: FrameLimit) => void;
  /** Sets the look of Seven (a setting of the save game), on any screen. */
  setSevenLook: (look: SevenLook) => void;
  /** The aim of the barrels from the settings: straight, or swivel. It works at once, also in a running game. */
  setBarrelAim: (aim: BarrelAim) => void;
  /** The difficulty of the campaign: it counts from the next level that starts. */
  setDifficulty: (difficulty: Difficulty) => void;
  /**
   * Sets the settings of the graphics (a setting of the save game), on any screen: the picture changes at once. The
   * test options of the address (`?pixels`, `?bloom=0`, `?fps`) come before the settings.
   */
  setGraphics: (graphics: GraphicsSettings) => void;
  /** Chooses the special weapon. Only on the setup screen. */
  setSpecial: (special: SpecialWeapon) => void;
  /** Gives the special weapon of the free play this many steps of its power. Only on its screen. */
  setSpecialStep: (step: number) => void;
  /** Chooses the fire power at the start of a game of the free play. Only on the setup screen. */
  setFirePower: (level: number) => void;
  /**
   * Gives the magazine or the charges in the free play this many steps of the workshop (`withFreeUpgrade()`). Only on
   * the setup screen.
   */
  setFreeUpgrade: (name: FreeUpgrade, steps: number) => void;
  /** Puts a talisman of the free play on, or takes it off (`toggleFreeTalisman()`). Only on the setup screen. */
  toggleTalisman: (talisman: Talisman) => void;
  /** Opens the special weapons of the free play, from the setup. */
  openSpecials: () => void;
  /** Opens the talismans of the free play, from the setup. */
  openTalismans: () => void;
  /** Opens the parts of the "Kernspucker" in the free play, from the setup. */
  openParts: () => void;
  /** Gives a part of the "Kernspucker" in the free play this way. Only on the parts screen. */
  setFreeWay: (part: SeedPart, way: string) => void;
  /** Gives a part of the "Kernspucker" in the free play this step (1 to 3). Only on the parts screen. */
  setFreeStep: (part: SeedPart, step: number) => void;
  /** Opens the gallery of the figures. Only in the settings. `back()` goes back to the settings. */
  openFigures: () => void;
  /** Opens the overview of all upgrades. Only in the settings. `back()` goes back to the settings. */
  openCatalog: () => void;
  /** Opens the sound lab. Only in the settings. `back()` goes back to the settings. */
  openSounds: () => void;
  /** Opens the music page with the music of the menu. Only in the settings. `back()` goes back to the settings. */
  openMusic: () => void;
  /** Plays a piece of music. Only on the music page. */
  playPiece: (piece: MusicPiece) => void;
  /** The gallery: shows another figure, plays another motion, sets the speed of the motions. */
  chooseFigure: (name: string) => void;
  chooseMotion: (name: string) => void;
  setGallerySpeed: (speed: GallerySpeed) => void;
  /** The gallery: turns the figure by a move of the mouse, in pixels, or back to the front view. */
  turnFigure: (dx: number, dy: number) => void;
  frontView: () => void;
  /** Opens the choice of the fights of the self-test, from the settings (the tab of the picture). */
  openBenchmark: () => void;
  /**
   * Starts the self-test (`self-test.ts`) with these fights, from their choice. It plays its own fights: nothing of them
   * goes into the save game, and after it, the game has its setup again.
   */
  startSelfTest: (levels: readonly LevelId[]) => void;
  /** Closes the table of the self-test. While the test still plays, it stops it. */
  closeSelfTest: () => void;
  toggleDebug: () => void;
  setHitAreas: (visible: boolean) => void;
  setTimeFactor: (factor: number) => void;
  /** Debug: sets the level of the fire power. */
  setLevel: (level: number) => void;
  /** Debug: nothing can hurt Seven. */
  setImmortal: (immortal: boolean) => void;
  /** Debug: gives Seven all charges of the special weapon again. */
  refillCharges: () => void;
  /** The log of the play (`?log`): all its lines. Null without the option. */
  playLog: () => string | null;
  /** Makes one tick with no input. Only in the pause. */
  singleTick: () => void;
  dispose: () => void;
};

/** Options for tests and for the developer. The address of the page can set them, see `readOptions()`. */
export type GameOptions = {
  /** Open the debug panel at the start. */
  debug?: boolean;
  /** Show the hit areas at the start. */
  hitAreas?: boolean;
  /** Write a log of the play to the console (`play-log.ts`). The menus have a button that copies it. */
  log?: boolean;
  /** Show the pictures per second at the top right of the field. */
  fps?: boolean;
  /**
   * The factor of the pixels of the picture, from 0.25 to 1 (`?pixels=0.5`: half the pixels in each direction). The
   * picture keeps it. A test: if the game gets much faster with fewer pixels, the graphics chip is the limit.
   */
  pixels?: number;
  /** `?bloom=0`: no glow effect. A test: how much does the glow cost on the graphics chip? */
  bloom?: boolean;
  /**
   * `?ground=apart`: the painted layers of the ground draw one after the other, not joined (`render/joined-layers.ts`).
   * A test: is the picture the same, and how much faster are the joined layers?
   */
  ground?: "apart";
  /**
   * `?effects=0`: no short sounds (shots, hits, deaths). The music and the lasting sounds stay. A test: how much do the
   * sounds cost on a device? Each sound makes some audio nodes.
   */
  effects?: boolean;
  /**
   * `?hide=seeds,effects,shake`: the picture does not show these layers, `shake` keeps the camera still, and `all` draws
   * no picture. A test:
   * which part of the picture costs the time on a device? See `PictureOptions.hide`.
   */
  hide?: string[];
  /** `?selftest`: the self-test (`self-test.ts`) starts with the page, and not with its button in the settings. */
  selfTest?: boolean;
  /** The level of the fire power at the start. */
  level?: number;
  /**
   * The weapon at the start. A primary weapon ("lens" or "seeds") is also the choice of the setup screen. With
   * "spray", each game of the free play starts with the gas, and the primary weapon is the "Kernspucker". The
   * campaign has no gas: its games start with the primary weapon.
   */
  weapon?: WeaponName;
  /** The number of spots at the start of each game. */
  spots?: number;
  /** The bot plays in place of the player. */
  bot?: boolean;
  /**
   * The number of rows of ants, from 1 to the rows of the full wave. A small wave is much less
   * work for a computer with no graphics card. The browser tests use it.
   */
  rows?: number;
  /** The enemies at the start. */
  enemies?: EnemyChoice;
  /** A boss fight at the start, in place of the enemies. */
  boss?: BossChoice;
  /** A hazard of the campaign in each game of the free play, in place of its round (`?hazard=popcorn`): for tests. */
  hazard?: Exclude<Hazard, "rain">;
  /**
   * The free play goes to the right ("The level from the side" in `DESIGN.md`), if all its enemies can fly there
   * (`canPlaySide()`). For tests.
   */
  view?: FieldView;
  /**
   * The campaign starts at this level: all levels before it count as won. "all": all levels are won. For tests of a
   * later level.
   */
  campaign?: LevelId | "all";
  /** The pollen of Seven in the campaign at the start, for tests of the workshop. */
  pollen?: number;
  /**
   * The journey (`?flow=journey`; the user's idea of 2026-12-07, a setting since 53.0: `setFlow`): a part of the
   * campaign is one flight. A won level is a checkpoint: the next level starts at once, with no screen and no map,
   * and the picture goes on.
   */
  journey?: boolean;
  /** The scene at the start. */
  scene?: SceneName;
  /**
   * The form of the scene at the start of the free play (`?form=hollow`), for example for a boss on its own floor. Only
   * the ant nest and the forest have forms.
   */
  form?: SceneForm;
  /** The special weapon at the start: the chestnut rocket or the silk bomb. */
  special?: SpecialWeapon;
  /** The kind of the stones of the "Kernspucker" (a prototype of the upgrades): plain, piercing or splitting. */
  core?: SeedCore;
  /** The way in of the runners on the floor (the woodlice, the cockroaches). */
  crawlers?: CrawlerMoves;
  /** The coating of the stones, on top of their kind: none, chili or resin. */
  coat?: SeedCoat;
  /**
   * The base of the random numbers: each game starts its random numbers at this number plus its number in the session.
   * Without it, each session has its own random base: the same level plays different after a reload (the user saw the
   * same drop at the same enemy after each reload, 2026-12-10). The tests give 0.
   */
  seed?: number;
  /** The barrel of the "Kernspucker" (a prototype of the upgrades): single, double or long. */
  barrel?: SeedBarrel;
  /** The drum of the "Kernspucker" (a prototype of the upgrades): plain, big or fast. */
  drum?: SeedDrum;
  /** The attachment on the barrel: none, a fan or a sight. */
  top?: SeedTop;
  /** The trigger: plain, rapid or drawn. */
  trigger?: SeedTrigger;
  /** The step of all these ways, from 1 to `WAY_STEPS`. */
  steps?: number;
  /** Seven owns all that the workshops sell, on its last step (`withAllOwned()`). Only with `campaign`. */
  allOwned?: boolean;
  /** The talismans that Seven owns and wears in the campaign, in this order. */
  talismans?: Talisman[];
  /** The pattern of the block in each game, in place of the pattern of the order (`BLOCK_PATTERNS`). */
  pattern?: PatternParts;
  /**
   * Show only the location (`?hide_ui=true`): no screens, menus and cockpit on top, and no figures, shots or effects in
   * the picture. For screenshots of a location.
   */
  hideUi?: boolean;
};

/** The debug panel gets new numbers after this time. */
const STATS_SECONDS = 0.25;
/** While no game runs, the scene moves on. A long gap between two pictures counts only as this time. */
const LONGEST_FRAME_SECONDS = 0.1;
/**
 * The game stands still for this real time after a hit of Seven. The moment gets weight. The hold after the burst of a
 * special weapon is in `SPECIAL_HIT_STOP_SECONDS` in `content/weapons.ts`.
 */
const HIT_STOP_SECONDS = { hit: 0.08, died: 0.16, endBlast: 0.06 };
/** A gamepad shakes a little when Seven loses a spot, and longer when he loses the last one. */
const RUMBLE = {
  hit: { strength: 0.45, milliseconds: 140 },
  died: { strength: 0.9, milliseconds: 420 },
} satisfies Record<string, Rumble>;
/**
 * After the last enemy, the game runs in slow motion: for `holdSeconds` of real time with `factor`,
 * then it returns to the normal speed in `returnSeconds`.
 */
const SLOW_MOTION = { holdSeconds: 0.9, returnSeconds: 0.9, factor: 0.12 };
/** After the end of a game, the sim runs on for this time. Thus the player sees the last motion of Seven. */
const END_SECONDS = { won: 1.7, lost: 1.5 };
/**
 * After a win, the game also waits for the pollen in the field: Seven collects it, or it goes away by itself. It waits
 * at most this time (the user, 2026-12-12: more time to collect all pollen after a won level).
 */
const COLLECT_SECONDS = 6;
/**
 * After a boss, it waits until Seven has all pollen: what he does not fetch flies to him (`LOOT.bossRestSeconds`). This time
 * is only the limit for the case that something holds a clump back.
 */
const COLLECT_BOSS_SECONDS = 20;

/** After Seven took the heart of a boss, the game runs on for this time: the player sees his spots come back. */
const HEART_SECONDS = 1.6;

/** True while a dead boss still holds the end of a won game: until it bursts, and while its heart is in the field. */
function bossHoldsEnd(state: GameState): boolean {
  return state.showers.length > 0 || heartWaits(state) || littleHeartSinks(state);
}

/**
 * True while a won game still waits for its loot: for the pollen in the field (`COLLECT_SECONDS`), and after the heart of
 * a boss. `freeSeconds` is the time since the win, or (`boss`) since a dead boss does not hold the end any more.
 */
function waitsForLoot(state: GameState, freeSeconds: number, boss: boolean): boolean {
  if (state.over !== "won") return false;
  if (bossHoldsEnd(state) || (state.round.heart !== null && freeSeconds < HEART_SECONDS))
    return true;
  const most = boss ? COLLECT_BOSS_SECONDS : COLLECT_SECONDS;
  return freeSeconds < most && state.loot.some((piece) => piece.kind === "pollen");
}

/** The sums of the pollen at the start of a journey through a part of the campaign. */
const NO_JOURNEY: Omit<LevelResult, "part"> = {
  pollen: 0,
  all: 0,
  noDamage: 0,
  allPollen: 0,
  gained: 0,
  pouch: 0,
  thistle: 0,
};
/** The log of the play notes a picture that came later than this after the one before. */
const LATE_PICTURE_SECONDS = 0.25;
/** Seven is at the shop of the mechanic: the workshop opens after this time. */
const WORKSHOP_OPEN_SECONDS = 0.5;
/** A level of the journey is won: the next one starts after this time (a checkpoint), with no slow motion. */
const CHECKPOINT_SECONDS = 0.6;
/** The sign "Checkpoint" at the bottom right shows for this real time. */
const CHECKPOINT_SIGN_SECONDS = 2;
/** The sign of a talisman shows its name for this real time after it worked. */
const TALISMAN_NAME_SECONDS = 1.5;

/** The part that is left of the shield and of the rush, rounded: the displays change only in steps of 2 %. */
function boostsOf(player: Player): Hud["boosts"] {
  const part = (ticks: number, seconds: number) =>
    Math.round((ticks / (seconds * TICKS_PER_SECOND)) * 50) / 50;
  return {
    shield: part(player.shieldTicks, boostSeconds(player, "shield")),
    rush: part(player.rushTicks, boostSeconds(player, "rush")),
  };
}

/** The number of an option of the address. An option that is missing, empty or no number gives `undefined`. */
function numberOf(query: URLSearchParams, name: string): number | undefined {
  const text = query.get(name);
  if (text === null || text.trim() === "") return undefined;
  const value = Number(text);
  return Number.isFinite(value) ? value : undefined;
}

/**
 * Reads the options from the address:
 * - `?debug`, `?hit`, `?bot`, `?level=5`, `?weapon=spray`, `?spots=1`, `?rows=1`, `?pollen=60`, `?flow=journey`.
 * - `?enemies=mosquitoes`, `?boss=bigcaterpillar` (or another name in `BOSS_CHOICES`).
 * - `?hazard=popcorn` (or another name in `HAZARDS`, not the rain): the free play plays this hazard of the campaign.
 * - `?view=side`: the free play goes to the right, if its enemies can (`SIDE_KINDS`).
 * - `?scene=pond` (or another name in `SCENES`), `?form=hollow` (or another name in `SCENE_FORMS`).
 * - `?campaign=mini-boss` (or another id in `LEVEL_IDS`), `?campaign=all`: all levels are won.
 * - `?log`: a log of the play. `?fps` (or `?fps=true`): the pictures per second at the top right. `?pixels=0.5`: the
 *   picture has a fixed part of its pixels. `?bloom=0` (or `?bloom=false`): no glow effect. `?effects=0` (or
 *   `?effects=false`): no short sounds. `?hide=seeds,effects,shake`: the picture does not show these layers. `?ground=apart`:
 *   the painted layers of the ground draw one after the other. These seven are the only options with which the game still saves
 *   (`savesWith()`).
 * - `?selftest`: the game measures itself on this device and shows a table, as with the button in the settings.
 * - `?formation=ring` (`BLOCK_FORMATIONS`), `?entry=loop` (`BLOCK_ENTRIES`), `?motion=orbit` (`BLOCK_MOTIONS`),
 *   `?flights=2`. A flyby and the lanes ignore `?entry`.
 * - `?crawl=rack` (`WOODLOUSE_ENTRIES` or `COCKROACH_ENTRIES`): the way in of the runners on the floor.
 * - `?special=silk` (or `rocket`, `berries`, `balsam`, `cork`), `?core=pierce` (or `split`), `?coat=chili` (or `resin`: the
 *   coating on top of the stones; the old `?core=chili` gives plain stones with it), `?barrel=double` (or `long`),
 *   `?drum=big` (or `fast`, `refill`, `finale`), `?top=fan` (or `sight`: the attachment), `?trigger=rapid` (or `drawn`), `?steps=2` (the step of the
 *   ways and of the special weapon).
 * - `?owned=all`: with `?campaign=`, Seven owns all that the workshops sell, on its last step.
 * - `?talisman=amber` (or another name in `TALISMANS`), or a list: `?talisman=pouch,clover,jelly`. Seven wears them in the
 *   campaign.
 */
export function readOptions(search: string): GameOptions {
  const query = new URLSearchParams(search);
  const options: GameOptions = {
    debug: query.has("debug"),
    hitAreas: query.has("hit"),
    bot: query.has("bot"),
  };
  if (query.has("log")) options.log = true;
  if (query.has("selftest")) options.selfTest = true;
  if (query.has("fps") && query.get("fps") !== "false") options.fps = true;
  const pixels = numberOf(query, "pixels");
  if (pixels !== undefined) options.pixels = pixels;
  if (query.get("ground") === "apart") options.ground = "apart";
  const bloom = query.get("bloom");
  if (bloom === "0" || bloom === "false") options.bloom = false;
  const hide = query.get("hide");
  if (hide !== null && hide !== "") options.hide = hide.split(",");
  const effects = query.get("effects");
  if (effects === "0" || effects === "false") options.effects = false;
  const level = numberOf(query, "level");
  if (level !== undefined) options.level = level;
  const rows = numberOf(query, "rows");
  if (rows !== undefined) options.rows = rows;
  const spots = numberOf(query, "spots");
  if (spots !== undefined) options.spots = spots;
  const weapon = query.get("weapon");
  if (weapon !== null && isOneOf(WEAPONS, weapon)) options.weapon = weapon;
  const enemies = query.get("enemies");
  if (enemies !== null && isOneOf(ENEMY_CHOICES, enemies)) options.enemies = enemies;
  const boss = query.get("boss");
  if (boss !== null && isOneOf(BOSS_CHOICES, boss)) options.boss = boss;
  const hazard = query.get("hazard");
  if (hazard !== null && isOneOf(HAZARDS, hazard) && hazard !== "rain") options.hazard = hazard;
  if (query.get("view") === "side") options.view = "side";
  const campaign = query.get("campaign");
  if (campaign === "all" || (campaign !== null && isOneOf(LEVEL_IDS, campaign)))
    options.campaign = campaign;
  const pollen = numberOf(query, "pollen");
  if (pollen !== undefined) options.pollen = Math.max(Math.round(pollen), 0);
  const scene = query.get("scene");
  if (scene !== null && isOneOf(SCENES, scene)) options.scene = scene;
  const form = query.get("form");
  if (form !== null && isOneOf(SCENE_FORMS, form)) options.form = form;
  const crawl = query.get("crawl");
  if (crawl !== null) {
    options.crawlers = {
      ...(isOneOf(WOODLOUSE_ENTRIES, crawl) && { woodlice: crawl }),
      ...(isOneOf(COCKROACH_ENTRIES, crawl) && { cockroaches: crawl }),
    };
  }
  const special = query.get("special");
  if (special !== null && isOneOf(SPECIAL_WEAPONS, special)) options.special = special;
  const core = query.get("core");
  if (core !== null && isOneOf(SEED_CORES, core)) options.core = core;
  const coat = query.get("coat");
  if (coat !== null && isOneOf(SEED_COATS, coat)) options.coat = coat;
  // The chili and the resin were kinds of stones at first: the old address gives plain stones with this coating.
  if (core === "chili" || core === "resin") {
    options.core = "plain";
    options.coat ??= core;
  }
  const barrel = query.get("barrel");
  if (barrel !== null && isOneOf(SEED_BARRELS, barrel)) options.barrel = barrel;
  const drum = query.get("drum");
  if (drum !== null && isOneOf(SEED_DRUMS, drum)) options.drum = drum;
  const top = query.get("top");
  if (top !== null && isOneOf(SEED_TOPS, top)) options.top = top;
  const trigger = query.get("trigger");
  if (trigger !== null && isOneOf(SEED_TRIGGERS, trigger)) options.trigger = trigger;
  const steps = numberOf(query, "steps");
  if (steps !== undefined) options.steps = Math.min(Math.max(Math.round(steps), 1), WAY_STEPS);
  if (query.get("owned") === "all") options.allOwned = true;
  const talismans = [
    ...new Set((query.get("talisman") ?? "").split(",").filter((name) => isOneOf(TALISMANS, name))),
  ];
  if (talismans.length > 0) options.talismans = talismans;
  const pattern: PatternParts = {};
  const formation = query.get("formation");
  if (formation !== null && isOneOf(BLOCK_FORMATIONS, formation)) pattern.formation = formation;
  const entry = query.get("entry");
  if (entry !== null && isOneOf(BLOCK_ENTRIES, entry)) pattern.entry = entry;
  const motion = query.get("motion");
  if (motion !== null && isOneOf(BLOCK_MOTIONS, motion)) pattern.motion = motion;
  const flights = numberOf(query, "flights");
  if (flights !== undefined) pattern.flights = flights;
  if (Object.keys(pattern).length > 0) options.pattern = pattern;
  if (query.get("hide_ui") === "true") options.hideUi = true;
  if (query.get("flow") === "journey") options.journey = true;
  return options;
}

/** The options of the address with which the game still saves. */
const SAVING_OPTIONS = new Set(["log", "fps", "pixels", "bloom", "effects", "hide", "ground"]);

/** The test options of the picture (`?pixels`, `?bloom`) in the options of the address. */
function pictureOf(options: GameOptions): PictureOptions {
  return {
    ...(options.pixels !== undefined && { pixels: options.pixels }),
    ...(options.bloom !== undefined && { bloom: options.bloom }),
    ...(options.hide !== undefined && { hide: options.hide }),
    ...(options.ground !== undefined && { ground: options.ground }),
  };
}

/**
 * True if a game with this address saves: the address has no options, or only `?log`, `?fps`, `?pixels`, `?bloom`,
 * `?effects`, `?hide` and `?ground`. They only show what happens, or change only the sharpness or the glow of the picture, or the sounds. The other options are for tests and the developer: `?scene=` or a game of the bot must not change the save game.
 */
export function savesWith(search: string): boolean {
  return [...new URLSearchParams(search).keys()].every((name) => SAVING_OPTIONS.has(name));
}

/** The round at the start: the options of the address first, else the saved round. */
function startRound(options: GameOptions, saved: SavedSetup | undefined): Round {
  const round =
    options.enemies !== undefined ? roundOf(options.enemies) : (saved?.round ?? roundOf("ants"));
  return options.boss === undefined ? round : { ...round, fight: "boss", boss: options.boss };
}

/** A wave with the option `rows`: it makes the block of ants smaller. */
function withRows(wave: Wave, rows: number | undefined): Wave {
  const block = wave.ants;
  if (rows === undefined || block === undefined) return wave;
  return { ...wave, ants: { ...block, rows: Math.min(Math.max(Math.round(rows), 1), block.rows) } };
}

/**
 * Starts the picture loop. `createView` makes the picture in `container` with the background of a scene.
 * Tests give a fake.
 */
export function createGame(
  container: HTMLElement,
  options: GameOptions,
  createView: (container: HTMLElement, scene: SceneName, picture?: PictureOptions) => View,
  saved?: SavedSetup,
  savedProgress: CampaignProgress = NEW_PROGRESS,
  /** Gets each picture of the game for the sounds: its events, its state and its screen. */
  onFrame?: (frame: SoundFrame) => void,
): Game {
  let scene = options.scene ?? saved?.scene ?? DEFAULT_SCENE;
  let sevenColor: SevenColor = saved?.sevenColor ?? DEFAULT_SEVEN_COLOR;
  const view = createView(container, scene, pictureOf(options));
  // The picture starts with the default color of Seven: a color of the save game goes to it too.
  if (sevenColor !== DEFAULT_SEVEN_COLOR) view.setSevenColor(sevenColor);
  if (options.form !== undefined) view.setScene(scene, options.form);
  if (options.hideUi === true) view.hideFigures();
  /** Each game has another seed. Thus the ants spit at other moments. */
  let games = 1;
  const seedBase = options.seed ?? Math.floor(Math.random() * 1_000_000_000);
  /** The dice for the talismans of the workshops. */
  const shelfDice = { seed: seedBase };
  let round: Round = startRound(options, saved);
  /** The wave of the round whose enemies the setup shows. */
  let shownWave = 0;
  /** The waves of the round with the dice of this game rolled: the setup shows the enemies of a random wave too. */
  let rolled: EnemyChoice[][] = [];
  // The free play has only the "Kernspucker" for now (the user, 2026-12-21): the setup shows no other primary weapon,
  // and an old choice of the save game does not count. `?weapon=lens` (or `dandelion`) still gives another one.
  let primary: PrimaryWeapon =
    options.weapon !== undefined && isOneOf(PRIMARY_WEAPONS, options.weapon)
      ? options.weapon
      : DEFAULT_PRIMARY;
  let specialStep = options.steps ?? saved?.specialStep ?? 0;
  let special: SpecialWeapon = options.special ?? saved?.special ?? DEFAULT_SPECIAL;
  // The weapon capsules are gone: in the free play, the player chooses the fire power (the user's choice, 2026-12-07).
  let firePower = saved?.firePower ?? 1;
  let freeTalismans: Talisman[] = saved?.talismans ?? [];
  let freeGear: FreeGear = saved?.gear ?? NO_FREE_GEAR;
  let freeUpgrades: FreeUpgrades = saved?.upgrades ?? NO_FREE_UPGRADES;
  let mode: Mode = "free";
  let progress = savedProgress;
  if (options.campaign === "all") progress = progressOfAll();
  else if (options.campaign !== undefined) progress = progressBefore(options.campaign);
  if (options.campaign !== undefined && options.allOwned === true)
    progress = withAllOwned(progress);
  // A test start of a level of the campaign with "?core=", "?coat=", "?barrel=", "?drum=", "?top=" or "?trigger=": the player
  // took this way at its fork.
  const { core, coat, barrel, drum, top, trigger } = options;
  for (const way of [core, coat, barrel, drum, top, trigger]) {
    if (options.campaign !== undefined && way !== undefined && isOneOf(FORK_WAYS, way)) {
      const { steps = 1 } = options;
      progress = {
        ...progress,
        forks: withWay(progress.forks, way),
        // As if he took this way at the fork: the other way of the fork is not his.
        ways: { ...withFreeWay(progress.ways, way), [way]: steps },
      };
    }
  }
  // The same for the special weapon and a talisman: he owns it and carries it.
  if (options.campaign !== undefined && options.special !== undefined) {
    progress = {
      ...progress,
      specials: gain(progress.specials, options.special),
      powers: { ...progress.powers, [options.special]: options.steps ?? 0 },
    };
  }
  if (options.campaign !== undefined && options.talismans !== undefined) {
    // He has a place for each of them.
    const places = Math.max(progress.talismans.places, options.talismans.length);
    progress = {
      ...progress,
      talismans: options.talismans.reduce(gain, { ...progress.talismans, places }),
    };
  }
  if (options.pollen !== undefined) progress = { ...progress, pollen: options.pollen };
  /** The level of the campaign that the map shows: at first the next level. */
  let level: CampaignLevel | null = nextLevel(progress);
  let result: LevelResult | null = null;
  /** The log of the play, only with `?log`. */
  const log =
    options.log === true
      ? createPlayLog((line) => {
          console.log(`[bugfight] ${line}`);
        })
      : null;
  /** Notes a new game in the log: its level and what Seven has. */
  const logStart = () => {
    if (!inWorkshop())
      log?.started(mode === "campaign" ? level : null, progress, state, difficulty);
  };
  /** Notes in the log that the player leaves a game from the pause: it has no win and no loss. */
  const logLeft = () => {
    if (screen === "paused" && state.over === null && !inWorkshop())
      log?.ended(state, null, progress);
  };
  /** The thing on the workbench of the workshop under the pointer, or null. */
  let workbenchHover: WorkbenchItem | null = null;
  /** The companion that the player picked at the mentor, or null. */
  let friendPick: FriendPick | null = null;
  /** The open page of the workshop. Each workshop opens with the first one. */
  let benchPage: ShopPage = SHOP_PAGES[0];
  /** True after Seven took his way in the fork of this workshop, until the next workshop opens. */
  let wayTaken = false;
  /** The screen that opened the gear: `back()` goes back to it. */
  let gearFrom: Screen = "campaign";
  /** True while the player looks at the gear in a game: it stands still, as in the pause. */
  const gearLocked = () => screen === "gear" && (gearFrom === "playing" || gearFrom === "paused");
  /** The last thing that the player bought or put on: it flies over the workbench. */
  let taken: { item: WorkbenchItem; number: number } | null = null;
  const take = (item: WorkbenchItem) => {
    taken = { item, number: (taken?.number ?? 0) + 1 };
  };
  /** True after Seven lost a spot in this game: a level of the campaign gives no bonus then. */
  let hurt = false;
  /** The highest progress of this game (`roundProgress()`): new enemies in a wave do not move the bar back. */
  let bestProgress = 0;
  /** The weapons of a game: the choices of the setup and the gas, or the weapons of the campaign. */
  const weaponsOfGame = () => (mode === "campaign" ? CAMPAIGN_WEAPONS : { primary, gas: true });
  /** The gear of Seven in the level of the campaign. */
  const gearOfLevel = () => gearInLevel(level, progress);
  /** Each game starts with the primary weapon, or with the gas of the option. */
  const startWeapon = (): WeaponName =>
    options.weapon === "spray" ? "spray" : weaponsOfGame().primary;
  /** The waves of a game: the waves of the level of the campaign, or the round of the setup with its dice rolled. */
  const wavesOfGame = (): Wave[] => {
    if (mode === "campaign" && level !== null) return wavesOfLevel(level);
    if (options.hazard !== undefined) return [waveOfHazard(options.hazard)];
    // The dice of the random waves: each game rolls them again, with its own seed.
    const dice = { seed: games * 7919 };
    rolled = rollRound(round, () => random(dice));
    return wavesOfFight(round, rolled);
  };
  /** The view of a game with these waves: from the front, or from the side. */
  const viewOfGame = (waves: Wave[]): FieldView => {
    if (mode === "campaign") return level === null ? "front" : viewOfLevel(level);
    if (options.hazard !== undefined) return viewOfHazard(options.hazard);
    return options.view === "side" && waves.every(canPlaySide) ? "side" : "front";
  };
  /** The step of the self-test that the game plays now. */
  let testedStep: Fight | null = null;
  /** The aim of the barrels from the settings. `stateOfGame()` reads it: thus it comes first. */
  let barrelAim: BarrelAim = DEFAULT_BARREL_AIM;
  let difficulty: Difficulty = DEFAULT_DIFFICULTY;
  /**
   * The state of a new game.
   * - In the free play, the blocks get the next pattern in each game and in each wave. Thus each wave looks new.
   * - A level of the campaign has the normal toughness, pollen and drops. Up to the level that teaches the drops, no
   *   drops come by chance.
   * - `again`: a new try after a death ("Play again"). Then a boss enters fast.
   */
  const stateOfGame = (again = false) => {
    // A level of the campaign names the moves of its waves itself (`moves` in `content/campaign.ts`). The pattern of
    // the address goes on top, also in the campaign.
    const patterns = patternsOn(scene);
    // The free play in a form of the cellar (`?form=`) has its lamps too, a form of the greenhouse its flytraps, and a form
    // of the sunflower field its ripe heads, a form of the cave its cocoons, and one of the autumn garden its chestnut husks. A level has them already.
    const bossOfPlay = mode !== "campaign" && round.fight === "boss";
    const inPlace = wavesOfGame().map((wave, index) =>
      withCrawlers(
        withPlaceThings(wave, scene, options.form, {
          boss: bossOfPlay,
          plain: !bossOfPlay && options.hazard === undefined,
        }),
        {
          ...(mode === "campaign"
            ? {}
            : CRAWLER_PATTERNS[(games - 1 + index) % CRAWLER_PATTERNS.length]),
          ...options.crawlers,
        },
      ),
    );
    const patterned = inPlace.map((wave, index) =>
      withPattern(withRows(wave, options.rows), {
        ...(mode === "campaign" ? {} : patterns[(games - 1 + index) % patterns.length]),
        ...options.pattern,
      }),
    );
    // A lesson starts with its steps in an empty field: its waves come after them.
    const lesson = mode === "campaign" && level !== null ? lessonOf(level, progress.gifts) : null;
    const [first = {}, ...next] = lesson === null ? patterned : [{}, ...patterned];
    const rules =
      mode === "campaign"
        ? {
            // The thistle head (a talisman) makes the enemies tougher. Its pollen come after the level.
            toughness:
              thistleToughness(gearOfLevel().talismans.worn) *
              (level === null ? 1 : (partOf(level).toughness ?? 1)),
            tougher: level === null ? {} : (partOf(level).tougher ?? {}),
            pollen: 1,
            budget: level?.pollen ?? null,
            drops: level === null ? 0 : dropFactorIn(level) * dropsOf(difficulty),
            staying: level === null ? [] : stayingIn(level),
            rareSpots: true,
            heart: level === null ? null : heartOf(level),
          }
        : {
            toughness:
              FACTORS.toughness[round.settings.toughness] * thistleToughness(freeTalismans),
            // The free play keeps no pollen: there, the thistle head gives its pollen in the field.
            pollen:
              FACTORS.pollen[round.settings.pollen] *
              (freeTalismans.includes("thistle") ? 1 + TALISMAN.thistle.pollen : 1),
          };
    // The self-test plays the same fights each time, on each device.
    const seed = testedStep === null ? seedBase + games : TEST_SEED;
    const created = createState(seed, first, {
      next,
      again,
      view: viewOfGame([first, ...next]),
      ...rules,
    });
    const weapons = weaponsOfGame();
    created.player.primary = weapons.primary;
    created.player.weapon = startWeapon();
    created.player.special = special;
    // The free play has the talismans of the setup. In the campaign, `equip()` puts his own ones on him.
    if (mode !== "campaign") wearTalismans(created.player, freeTalismans);
    // The free play has the steps of the magazine and of the charges of the setup; the self-test has none. In the
    // campaign, `equip()` gives him the upgrades that he bought.
    if (mode !== "campaign" && testedStep === null) {
      created.player.upgrades = { ...NO_UPGRADES, ...freeUpgrades };
      // The step counts for each special weapon: the player can change to another one.
      created.player.powers = Object.fromEntries(
        SPECIAL_WEAPONS.map((weapon) => [weapon, specialStep]),
      );
      created.player.charges = fullCharges(created.player);
    }
    // In the campaign, the ways of the forks that the player took (`content/forks.ts`); in the free play, the parts of
    // the setup; the self-test has none. The address options go on top.
    const gear = testedStep === null ? freeGear : NO_FREE_GEAR;
    const forks = mode === "campaign" ? progress.forks : gear.forks;
    const steps = mode === "campaign" ? NO_FREE_GEAR.steps : gear.steps;
    created.player.core = options.core ?? forks.core;
    created.player.coat = options.coat ?? forks.coat;
    created.player.barrel = options.barrel ?? forks.barrel;
    created.player.drum = options.drum ?? forks.drum;
    created.player.top = options.top ?? forks.top;
    created.player.trigger = options.trigger ?? forks.trigger;
    created.player.coreStep = options.steps ?? steps.core;
    created.player.coatStep = options.steps ?? steps.coat;
    created.player.barrelStep = options.steps ?? steps.barrel;
    created.player.drumStep = options.steps ?? steps.drum;
    created.player.topStep = options.steps ?? steps.top;
    created.player.triggerStep = options.steps ?? steps.trigger;
    created.player.swivelLimit = swivelLimitOf(barrelAim);
    created.player.gauges.seeds = fullMagazine(magazineOfPlayer("seeds", created.player));
    created.player.onlyPrimary = mode === "campaign" && level !== null && onlyPrimaryIn(level);
    created.player.hasGas = weapons.gas && !created.player.onlyPrimary;
    if (lesson !== null) startLesson(created, lesson, level === null ? [] : bubblesOf(level));
    // Without the gas, the gas of the address option does not count either.
    if (!created.player.hasGas) created.player.weapon = weapons.primary;
    return created;
  };
  const state = stateOfGame();
  /** Each game starts with this level of the fire power: the option of the address, or the choice of the free play. */
  const startLevel = () => levelOf(options.level ?? (mode === "free" ? firePower : 1));
  state.player.level = startLevel();
  if (options.spots !== undefined) state.player.spots = options.spots;
  let bot = createBot({ rockets: true });
  /** The self-test: while it plays and while its table shows. Else null. */
  let selfTest: SelfTest | null = null;
  /** True when something stopped the self-test, for example another window. */
  let testStops = false;
  const loop = createLoop(TICK_SECONDS);
  const listeners = new Set<() => void>();

  let screen: Screen = "title";
  let gallery = createGallery();
  let piece: MusicPiece = "musicMenu";
  let debug = options.debug ?? false;
  let hitAreas = options.hitAreas ?? false;
  let picturesPerSecond = 0;
  let pictureMilliseconds = 0;
  let graphics: GraphicsSettings = DEFAULT_GRAPHICS;
  /** The counter of the frames shows with the test option `?fps` or with the setting. */
  const showsFps = () => options.fps === true || graphics.showFps;
  /** The game time since the game is over. */
  let endSeconds = 0;
  /** The part of `endSeconds` that a dead boss held (`bossHoldsEnd()`). 0 without a boss. */
  let heldSeconds = 0;
  /** The time factor of the debug panel. */
  let debugFactor = 1;
  /** The real seconds of slow motion that are left. */
  let slowSeconds = 0;
  /** The game time until the blast of a dying boss (`BOSS_DEATH`), or null. */
  let blastIn: number | null = null;
  /**
   * True while the game holds back the event "wave-cleared" of a boss that dies: the cheer of Seven and the fanfare
   * come only with the blast (the user's wish).
   */
  let heldCleared = false;
  /** The real time until the victory after the blast of a boss, or null. */
  let victoryIn: number | null = null;
  /** True after a won level opened a new level, until the map shows it. */
  let unlockPending = false;
  let replayAsked = false;
  /** The game time after the win at which the game ends: later after the death of a boss. Null before the win. */
  let wonEnd: number | null = null;
  /** The picture shows the newest tick until the next game starts to run. */
  let alpha = 1;
  /** The presses of the special weapon with no charge left, in this game. */
  let emptyPresses = 0;
  /** The times that each talisman worked in this game, and the real time that its sign still shows its name. */
  const talismanLit = new Map<Talisman, number>();
  const talismanNamed = new Map<Talisman, number>();
  /** The journey: the pollen of its levels before this one (see `LevelResult`). */
  let journey = NO_JOURNEY;
  /** The flow of the campaign from the settings. */
  let flow: CampaignFlow = "levels";
  /** The limit of the frame rate from the settings. */
  let frameLimit: FrameLimit = "60";
  /** The look of Seven from the settings. */
  let sevenLook: SevenLook = DEFAULT_SEVEN_LOOK;
  /** The checkpoints of the journey so far, and the real time that the sign of the last one still shows. */
  let checkpoint = 0;
  let checkpointSeconds = 0;

  const controls = createControls(
    view.canvas,
    () => {
      // The self-test has no pause: its times would be wrong. It stops in the next picture: the Esc key also calls
      // `back()`, and that must find the test, not the page behind it.
      if (selfTest !== null) testStops = true;
      else if (change("pause")) controls.release();
    },
    openGear,
  );

  function openGear(): void {
    if (screen === "playing" || screen === "paused") {
      // Only the campaign has a gear. The self-test never stops.
      if (mode !== "campaign" || selfTest !== null) return;
      // He owns only his first special weapon: there is nothing to look at.
      if (gearOf(gearOfLevel()).length <= 1) return;
    }
    // The player takes the gift, or one of the two things of a choice, first.
    if (level?.kind === "workshop" && screen === "workshop" && isOpenIn(level, progress)) return;
    const from = screen;
    if (nextScreen(screen, "gear") === screen) return;
    gearFrom = from;
    workbenchHover = null;
    change("gear");
    if (gearLocked()) controls.release();
  }

  /**
   * The number at the top left. In the campaign, all pollen of Seven (the user, 2026-12-12), and it grows while he
   * collects. A lost game keeps nothing. In the free play, the pollen of this game.
   */
  const shownPollen = (): number => {
    if (mode !== "campaign" || level === null) return state.score;
    return state.over === "lost" ? progress.pollen : pollenInGame(progress, level, state.score);
  };
  const readHud = (): Hud => ({
    gauge: hudGaugeOf(state.player),
    spots: state.player.spots,
    level: state.player.level,
    weapon: state.player.weapon,
    // The journey counts all its pollen.
    score: journey.pollen + state.score,
    pollen: shownPollen(),
    special: state.player.special,
    onlyPrimary: state.player.onlyPrimary,
    charges: state.player.charges,
    fullCharges: fullCharges(state.player),
    spareSpecials: state.player.spareSpecials,
    emptyPresses,
    wave: waveBanner(state),
    boss: bossBar(state),
    progress:
      mode === "campaign" && level?.kind !== "boss" && level?.kind !== "workshop"
        ? bestProgress
        : null,
    lesson: mode === "campaign" ? lessonHint(state) : null,
    checkpoint: checkpointSeconds > 0 ? checkpoint : null,
    toRight: showsSideSign(state),
    boosts: boostsOf(state.player),
    talismans: state.player.talismans.map((talisman) => ({
      talisman,
      lit: talismanLit.get(talisman) ?? 0,
      fresh: (talismanNamed.get(talisman) ?? 0) > 0,
      on: isTalismanOn(state, talisman),
    })),
  });
  const readInfo = (): GameInfo => ({
    screen,
    mode,
    device: controls.device(),
    progress,
    benchPage,
    wayTaken,
    gearLocked: gearLocked(),
    level,
    replayAsked,
    result,
    debug,
    fps: showsFps(),
    selfTest: selfTest?.info() ?? null,
    hitAreas,
    immortal: state.player.immortal,
    timeFactor: debugFactor,
    round,
    shownWave,
    scene,
    sevenColor,
    primary,
    special,
    firePower,
    talismans: freeTalismans,
    freeGear,
    freeUpgrades,
    specialStep,
    gallery,
    piece,
    hud: readHud(),
    stats: {
      picturesPerSecond,
      pictureMilliseconds,
      pixelFactor: view.pixelFactor(),
      tick: state.tick,
      x: state.player.x,
      y: state.player.y,
      pointer: controls.pointer(),
      puffs: state.puffs.length,
      enemies: state.enemies.length,
      drops: state.drops.length,
    },
  });
  let info = readInfo();
  const publish = () => {
    info = readInfo();
    container.dataset.screen = screen;
    for (const listener of listeners) listener();
  };
  /** Tells the user interface when a display has a new value. */
  const publishHud = () => {
    // The displays are a few numbers. The text of the two objects says if one of them changed.
    // The device changes the hints of the lessons too.
    if (controls.device() !== info.device || JSON.stringify(readHud()) !== JSON.stringify(info.hud))
      publish();
  };
  /** A change in the gallery. Only on the screen of the figures. */
  const changeGallery = (next: Gallery) => {
    if (screen !== "figures") return;
    gallery = next;
    publish();
  };
  /** Returns true if the event changed the screen. */
  function change(event: FlowEvent): boolean {
    const next = nextScreen(screen, event);
    if (next === screen) return false;
    screen = next;
    replayAsked = false;
    publish();
    return true;
  }
  /**
   * Asks before the player plays a won level again. Returns true if the game waits for the answer: the same call again
   * is the yes.
   */
  const askForReplay = (): boolean => {
    if (mode !== "campaign" || level === null || replayAsked) return false;
    // The question is about the spots that he can lose.
    if (hasAllSpots(difficulty)) return false;
    if (!progress.cleared.includes(level.id)) return false;
    replayAsked = true;
    publish();
    return true;
  };
  const cancelReplay = () => {
    if (!replayAsked) return;
    replayAsked = false;
    publish();
  };
  /** Puts the sim and the picture back to the start. The option "no damage" stays. `again`: see `stateOfGame()`. */
  const newGame = (again = false) => {
    const { immortal } = state.player;
    games += 1;
    Object.assign(state, stateOfGame(again));
    // In the campaign, Seven keeps his spots from level to level: a level starts with the spots of the save game, but
    // with at least the ones of the difficulty (also after a death).
    if (mode === "campaign") state.player.spots = startSpots(difficulty, progress.spots);
    if (options.spots !== undefined) state.player.spots = options.spots;
    state.player.level = startLevel();
    // A game of the campaign has the gear that the player bought in the workshops.
    if (mode === "campaign") equip(state, gearOfLevel());
    state.player.immortal = immortal;
    view.reset();
    resetRun();
    alpha = 1;
  };
  /** The values of one game: its hurt, its progress, its result and its end. */
  const resetRun = () => {
    hurt = false;
    bestProgress = 0;
    result = null;
    emptyPresses = 0;
    talismanLit.clear();
    talismanNamed.clear();
    endSeconds = 0;
    heldSeconds = 0;
    slowSeconds = 0;
    blastIn = null;
    heldCleared = false;
    victoryIn = null;
    wonEnd = null;
  };
  /** True when a part of the campaign is one flight: by the setting or by the address. */
  const journeyOn = () => flow === "journey" || options.journey === true;
  /**
   * The level after this one in a journey through its part, or null: then a won level ends as before. The journey goes
   * past a closed level (`isClosed()`).
   */
  const journeyNext = (): CampaignLevel | null => {
    if (!journeyOn() || mode !== "campaign" || level === null) return null;
    const { id } = level;
    const { levels } = partOf(level);
    const after = levels.slice(levels.findIndex((one) => one.id === id) + 1);
    return after.find((one) => !isClosed(one, progress)) ?? null;
  };
  /**
   * A checkpoint of the journey: the next level starts at once. The progress is saved as after each won level, the
   * picture goes on, and Seven keeps his place, his spots, his shield and his rush. His weapons are full again.
   */
  const continueJourney = () => {
    const next = journeyNext();
    if (next === null) return;
    const { x, y, spots, immortal, shieldTicks, rushTicks } = state.player;
    const { view: viewBefore } = state.field;
    // After a workshop, there is no result: the sums stay.
    if (result !== null) journey = result;
    level = next;
    games += 1;
    // In chapter 1, each level has its own part of the nest: Seven flies through a dark passage to it.
    view.passTo(
      partOf(next).scene,
      formOf(next),
      next.kind === "boss",
      viewOfLevel(next) !== viewBefore,
    );
    Object.assign(state, stateOfGame());
    state.player.level = startLevel();
    // Each level starts with at least the spots of the difficulty, also a level of the journey.
    Object.assign(state.player, {
      // A level from another side starts at its own place: his old one can be out of the field.
      ...(state.field.view === viewBefore && { x, y }),
      spots: startSpots(difficulty, spots),
      immortal,
      shieldTicks,
      rushTicks,
    });
    // After his place is set: the firefly starts beside him.
    equip(state, gearOfLevel());
    resetRun();
    checkpoint += 1;
    checkpointSeconds = CHECKPOINT_SIGN_SECONDS;
    logStart();
    publish();
  };
  /** The level of the campaign that the map shows, or undefined outside the campaign. */
  const campaignLevel = () => (mode === "campaign" ? shownLevel(level) : undefined);
  /** The scene that the picture shows: in the campaign the scene of the part of the level, else the chosen scene. */
  const shownScene = () => {
    const shown = campaignLevel();
    return shown === undefined ? scene : partOf(shown).scene;
  };
  /** The variation of the music of the fight: the next one from each workshop of a chapter on. */
  const musicVariation = () => {
    const shown = campaignLevel();
    return shown === undefined ? 0 : workshopsUpTo(shown);
  };
  /** The own music of the level, or null: then the music of its part plays. */
  const ownMusic = () => {
    const shown = campaignLevel();
    return shown?.kind === "waves" ? (shown.music ?? null) : null;
  };
  /** The part of the campaign that the map shows: its map music plays. Outside the campaign, the tutorial. */
  const shownPart = () => {
    const shown = campaignLevel();
    return shown === undefined ? "tutorial" : partOf(shown).id;
  };
  /** The map shows a level of the campaign: the scene of its part behind it, and a new game of it. */
  const showLevel = () => {
    journey = NO_JOURNEY;
    const shown = shownLevel(level);
    if (shown !== undefined) view.setScene(partOf(shown).scene, formOf(shown));
    newGame();
  };
  /** True in the level of a workshop of the campaign. */
  const inWorkshop = () => mode === "campaign" && level?.kind === "workshop";
  /** A won level of the campaign: its pollen and its bonus, and the new progress. */
  const recordWin = () => {
    if (mode !== "campaign" || level === null) return;
    // At the end of a journey, the jar shows the pollen of all its levels.
    const bonuses = bonusesOf(level, state.score, hurt);
    const gained = newPollen(progress, level, state.score, hurt);
    const pouch = pouchPollen(progress, gained);
    const thistle = thistlePollen(progress, gained);
    result = {
      pollen: journey.pollen + state.score,
      all: journey.all + level.pollen,
      noDamage: journey.noDamage + bonuses.noDamage,
      allPollen: journey.allPollen + bonuses.allPollen,
      gained: journey.gained + gained,
      pouch: journey.pouch + pouch,
      thistle: journey.thistle + thistle,
      part: journeyOn() && journeyNext() === null ? partOf(level).id : null,
    };
    winLevel(level, state.score, hurt, state.player.spots);
    // The log has one line for each level, also in a journey.
    log?.ended(state, { ...bonuses, gained, pouch, thistle }, progress);
  };

  /** The level counts as won, with its pollen. A new level opens on the map: the sound plays when the map shows it. */
  const winLevel = (
    won: CampaignLevel,
    pollen: number,
    damaged: boolean,
    spots = progress.spots,
  ) => {
    const before = nextLevel(progress);
    progress = progressAfterWin(progress, won, pollen, damaged, spots, difficulty);
    const next = nextLevel(progress);
    if (next !== null && next !== before) unlockPending = true;
  };
  /** The enemies that the setup shows at its sides: the enemies of the shown wave, or the boss. */
  const showcaseOf = () =>
    round.fight === "boss"
      ? BOSS_KINDS[round.boss]
      : (rolled[shownWave] ?? []).flatMap((choice) => KINDS_OF[choice]);
  /** The "Kernspucker" on Seven on the workbench: with the ways that he uses, and the strength of the start of a level. */
  const benchWeapon = (): Workbench["weapon"] => ({
    barrel: progress.forks.barrel,
    top: progress.forks.top,
    trigger: progress.forks.trigger,
    level: 1 + progress.upgrades.strength,
  });
  /** The things on the bench of a workshop: first its gifts or the two things of its choice, then all offers. */
  const benchOf = (shop: Shop): Pick<Workbench, "layout" | "items"> => {
    const gifts = openGiftsIn(shop, progress);
    if (gifts !== null) return { layout: gifts.length > 1 ? "choice" : "gift", items: gifts };
    const choice = openChoiceIn(shop, progress);
    if (choice !== null) return { layout: "choice", items: choice };
    const items = offersIn(shop, progress, difficulty).map(({ item }) => item);
    return { layout: shopLayoutOf(items, benchPage), items };
  };
  const update = (seconds: number, events: SimEvent[], benchSeconds = seconds) => {
    // The setup screen shows the enemies and the primary weapon that the player chose. The gallery shows one figure
    // big.
    const showcase = screen === "setup" ? showcaseOf() : [];
    const shot =
      screen === "figures"
        ? {
            // Seven shows in the color that the player chose.
            figure:
              figureOf(gallery).name === "seven"
                ? sevenFigure(sevenLook, sevenColor)
                : figureOf(gallery),
            motion: gallery.motion,
            speed: gallery.speed,
            turnX: gallery.turnX,
            turnY: gallery.turnY,
          }
        : undefined;
    view.update(state, {
      seconds,
      alpha,
      events,
      hitAreas,
      showcase,
      ...(screen === "setup" ? { armory: { primary, special } } : {}),
      ...(shot === undefined ? {} : { gallery: shot }),
      benchSeconds,
      ...(screen === "gear"
        ? {
            workbench: {
              layout: "gear" as const,
              items: gearOf(gearLocked() ? gearOfLevel() : progress).map(({ item }) => item),
              taken,
              // In a game, he has the spots of this moment.
              spots: gearLocked() ? state.player.spots : startSpots(difficulty, progress.spots),
              hover: workbenchHover,
              friend: null,
              helper: null,
              seven: sevenColor,
              look: sevenLook,
              cap: progress.talismans.worn.includes("acorn"),
              companion: companionOf(progress.gifts),
              talismans: progress.talismans.worn,
              weapon: benchWeapon(),
            },
          }
        : {}),
      ...(screen === "workshop" && level?.kind === "workshop"
        ? {
            workbench: {
              ...benchOf(shopOf(level, progress)),
              taken,
              spots: startSpots(difficulty, progress.spots),
              hover: workbenchHover,
              friend: friendPick,
              // The mechanic is in the garden and in the forest; in the ant nest her sister, an ant-mimic spider.
              // With a gift, the mentor stands there first.
              helper:
                openGiftsIn(level, progress) !== null
                  ? "scarab"
                  : level.shop.stand === "mound" || level.shop.stand === "brood"
                    ? "antspider"
                    : "spider",
              seven: sevenColor,
              look: sevenLook,
              cap: progress.talismans.worn.includes("acorn"),
              companion: companionOf(progress.gifts),
              talismans: progress.talismans.worn,
              weapon: benchWeapon(),
            },
          }
        : {}),
    });
  };

  /** The picture as the settings and the options of the address want it. */
  const applyPicture = () => {
    view.setPicture({
      pixels: options.pixels ?? pixelsOf(graphics.resolution),
      glow: options.bloom !== false && graphics.glow,
    });
  };
  /** Puts back what the self-test changed. Null when no test plays. */
  let endTest: (() => void) | null = null;
  /**
   * Starts the next step of the self-test: its level from the start, up to its moment. Seven has the gear of a player who
   * won all levels before it. After the last step, the table shows.
   */
  const startTestStep = (next: Fight | null) => {
    testedStep = next;
    if (next === null) {
      endTest?.();
      publish();
      return;
    }
    progress = progressBefore(next.level);
    level = CAMPAIGN_LEVELS.find((entry) => entry.level.id === next.level)?.level ?? null;
    bot = createBot({ rockets: true });
    showLevel();
    state.player.immortal = true;
    for (let tick = 0; tick < next.seconds * TICKS_PER_SECOND; tick++) step(state, bot(state));
    // Each fight starts with all pixels: "Auto" does not keep what it found in the fight before.
    view.setPicture({ pixels: 1, glow: graphics.glow });
    applyPicture();
    screen = "playing";
    publish();
  };
  /**
   * Starts the self-test. Its fights are the same on each device: it does not take the setup or the
   * progress of the player. But it takes the settings of the picture: the frame rate, the resolution and the glow.
   */
  const startTest = (levels?: readonly LevelId[]) => {
    const before = { mode, level, progress, journey, games, screen };
    const { immortal } = state.player;
    endTest = () => {
      endTest = null;
      testedStep = null;
      ({ mode, level, progress } = before);
      state.player.immortal = immortal;
      applyPicture();
      // The title hides the scene, but the other menus show it.
      if (mode === "campaign") showLevel();
      else {
        view.setScene(scene, options.form);
        newGame();
      }
      ({ journey, games, screen } = before);
    };
    mode = "campaign";
    selfTest = createSelfTest(
      { limit: frameLimit, resolution: graphics.resolution, glow: graphics.glow },
      levels,
    );
    testStops = false;
    startTestStep(selfTest.info().step);
  };
  /** Closes the table. A test that still plays stops: for example with the Esc key. */
  const closeTest = () => {
    endTest?.();
    selfTest = null;
    publish();
  };
  /** Gives a picture to the self-test. At the end of a step, it starts the next one. */
  const measureStep = (now: number, worked: number) => {
    if (selfTest === null || testedStep === null || !selfTest.picture(now, worked)) return;
    selfTest.end(view.pixelFactor());
    startTestStep(selfTest.info().step);
  };

  let handle = 0;
  const drawsNow = createFramePacer();
  let last = performance.now();
  let statSeconds = 0;
  let statPictures = 0;
  /** The time of the JavaScript of the pictures since the last stats, in milliseconds. */
  let statWork = 0;
  let testsAtStart = options.selfTest === true;
  const picture = (now: number) => {
    // With a limit of the frame rate, this frame of the screen can have no picture. The time goes on to the next one.
    if (!drawsNow(now, frameLimit)) {
      handle = requestAnimationFrame(picture);
      return;
    }
    const real = Math.max(now - last, 0) / 1000;
    last = now;
    const workStart = performance.now();
    if (testStops && selfTest !== null) closeTest();
    if (testsAtStart) startTest();
    testsAtStart = false;
    let seconds = 0;
    // True in the picture of the big blast of a dead boss: the sounds play its explosion then.
    let bossBlast = false;
    // True once, in the first picture of the map after a win that opened a new level.
    const levelUnlocked = unlockPending && screen === "campaign";
    if (levelUnlocked) unlockPending = false;
    const events: SimEvent[] = [];
    if (screen === "playing") {
      checkpointSeconds = Math.max(checkpointSeconds - real, 0);
      // The slow motion holds its factor first. Then it goes back to the normal speed.
      slowSeconds = Math.max(slowSeconds - real, 0);
      const slow = Math.min(slowSeconds / SLOW_MOTION.returnSeconds, 1);
      loop.setTimeFactor(debugFactor * (1 - (1 - SLOW_MOTION.factor) * slow * slow));
      const frame = loop.advance(real);
      for (let tick = 0; tick < frame.ticks; tick++) {
        // The player steers on the screen. In a level from the side, right on the screen is up in the field.
        const place = toScreen(state.field, state.player);
        const input = turnedInput(state.field, controls.read(place.x, place.y));
        // In the self-test, the bot plays on while it measures: shots, hits and bursts are a large part of the work.
        const botPlays = options.bot === true || testedStep !== null;
        events.push(...step(state, botPlays ? bot(state) : input));
      }
      bestProgress = Math.max(bestProgress, roundProgress(state));
      log?.happened(events, state);
      if (real > LATE_PICTURE_SECONDS) log?.stalled(real, state);
      for (const [talisman, left] of talismanNamed) talismanNamed.set(talisman, left - real);
      for (const event of events) {
        const worked = talismanOf(event);
        if (worked !== null) {
          talismanLit.set(worked, (talismanLit.get(worked) ?? 0) + 1);
          talismanNamed.set(worked, TALISMAN_NAME_SECONDS);
        }
        if (event.type === "player-hit" && event.taught !== true) hurt = true;
        if (event.type === "player-hit") {
          loop.hitStop(HIT_STOP_SECONDS.hit);
          controls.rumble(RUMBLE.hit);
        }
        if (event.type === "player-died") {
          loop.hitStop(HIT_STOP_SECONDS.died);
          controls.rumble(RUMBLE.died);
        }
        for (const kind of SPECIAL_WEAPONS) {
          // The burst of a special weapon can hold the game too.
          const hitStopSeconds = SPECIAL_HIT_STOP_SECONDS[kind];
          if (isSpecialBurst(event) && event.small === true) continue;
          if (event.type === burstTypeOf(kind) && hitStopSeconds !== null)
            loop.hitStop(hitStopSeconds);
        }
        if (event.type === "vortex-imploded" || event.type === "doll-broken") {
          loop.hitStop(HIT_STOP_SECONDS.endBlast);
        }
        if (event.type === "special-empty") emptyPresses += 1;
        // The death of a boss: the game holds, and the slow motion waits for its blast.
        if (event.type === "enemy-died" && isBossKind(event.kind)) {
          loop.hitStop(BOSS_DEATH.hitStopSeconds);
          blastIn = BOSS_DEATH.blastSeconds;
        }
        if (event.type === "wave-cleared") {
          // At the shop of the mechanic, the workshop opens soon: no slow motion. A checkpoint of the journey too.
          if (inWorkshop()) wonEnd = WORKSHOP_OPEN_SECONDS;
          else if (journeyNext() !== null) wonEnd = CHECKPOINT_SECONDS;
          // After the death of a boss, the game ends only after its blast.
          else if (blastIn === null) {
            slowSeconds = SLOW_MOTION.holdSeconds + SLOW_MOTION.returnSeconds;
            wonEnd = END_SECONDS.won;
          } else wonEnd = blastIn + BOSS_DEATH.afterBlastSeconds;
        }
      }
      // Seven at the shop is no victory: no cheer, no fanfare. A checkpoint of the journey has its own sound.
      if (inWorkshop() || journeyNext() !== null) {
        events.splice(0, events.length, ...events.filter((event) => event.type !== "wave-cleared"));
      }
      // The win after a boss: its cheer and its fanfare wait for the blast.
      if (blastIn !== null && events.some((event) => event.type === "wave-cleared")) {
        heldCleared = true;
        events.splice(0, events.length, ...events.filter((event) => event.type !== "wave-cleared"));
      }
      seconds = frame.seconds;
      alpha = frame.alpha;
      publishHud();
    } else if (controls.device() !== info.device) {
      // In a menu too: the menus show the buttons of the gamepad only while the player uses it.
      publish();
    }
    if (screen === "playing") {
      if (victoryIn !== null) {
        victoryIn -= real;
        if (victoryIn <= 0) {
          victoryIn = null;
          events.push({ type: "wave-cleared" });
        }
      }
      if (blastIn !== null) {
        blastIn -= seconds;
        if (blastIn <= 0) {
          bossBlast = true;
          blastIn = null;
          // First the blast, then the victory: it comes a moment later, in real time (the slow motion runs).
          if (heldCleared) victoryIn = BOSS_DEATH.victorySeconds;
          heldCleared = false;
          // Seven can die while the boss dies, by its helpers: then the loss has no slow motion.
          if (state.over !== "lost")
            slowSeconds = SLOW_MOTION.holdSeconds + SLOW_MOTION.returnSeconds;
        }
      }
      // The bot can win a fight of the self-test: that is no win of the player.
      if (state.over !== null && testedStep === null) {
        endSeconds += seconds;
        if (bossHoldsEnd(state)) heldSeconds = endSeconds;
        const endAt = state.over === "won" ? (wonEnd ?? END_SECONDS.won) : END_SECONDS.lost;
        if (
          endSeconds >= endAt &&
          !waitsForLoot(state, endSeconds - heldSeconds, heldSeconds > 0)
        ) {
          // The victory comes at the latest with the end: a fast time of the game must not lose it.
          if (victoryIn !== null) events.push({ type: "wave-cleared" });
          victoryIn = null;
          if (state.over === "won" && inWorkshop()) {
            // In the journey, Seven leaves the shop after the workshop: the next level comes when the tree is gone.
            if (secondsSinceLeft(state) === null) {
              if (level?.kind === "workshop" && progress.shelf === null) {
                const shelf = dealTalismans(
                  progress,
                  level.stock.talismans,
                  () => random(shelfDice),
                  chapterOf(level),
                );
                progress = { ...progress, shelf };
              }
              if (level?.kind === "workshop")
                benchPage = firstPageOf(offersIn(shopOf(level, progress), progress, difficulty));
              wayTaken = false;
              change("shop");
              controls.release();
            } else if (departed(state)) continueJourney();
          } else if (state.over === "won" && journeyNext() !== null) {
            recordWin();
            continueJourney();
          } else {
            if (state.over === "won") recordWin();
            // A level that Seven won is in the log already.
            if (state.over === "lost" || mode === "free") log?.ended(state, null, progress);
            change(state.over === "won" ? "win" : "lose");
            controls.release();
          }
        }
      }
    } else if (screen !== "paused" && !gearLocked()) {
      seconds = Math.min(real, LONGEST_FRAME_SECONDS);
    }
    // The self-test is quiet: it goes through many places, and each one has its own music.
    if (testedStep === null)
      onFrame?.({
        events,
        state,
        // The gear in a game sounds as the pause: the music of the fight goes on, softly.
        screen: gearLocked() ? "paused" : screen,
        scene: shownScene(),
        variation: musicVariation(),
        own: ownMusic(),
        part: shownPart(),
        piece,
        bossBlast,
        levelUnlocked,
        ended: false,
      });
    // The workbench moves also while the game behind it stands still.
    update(seconds, events, gearLocked() ? Math.min(real, LONGEST_FRAME_SECONDS) : seconds);
    // Without the screens on top (`?hide_ui=true`), the scene shows on each screen.
    // A part with no painted map shows the scene too: else the last picture of another screen stays behind its map.
    const covered =
      COVERING_SCREENS.includes(screen) &&
      !(screen === "campaign" && PARTS_WITHOUT_PICTURE.includes(shownPart()));
    if (options.hideUi === true || !covered) view.draw();

    statSeconds += real;
    statPictures += 1;
    const worked = performance.now() - workStart;
    statWork += worked;
    measureStep(now, worked);
    if (statSeconds >= STATS_SECONDS) {
      picturesPerSecond = Math.round(statPictures / statSeconds);
      pictureMilliseconds = statWork / statPictures;
      statSeconds = 0;
      statPictures = 0;
      statWork = 0;
      if (debug || showsFps()) publish();
    }
    handle = requestAnimationFrame(picture);
  };

  container.dataset.screen = screen;
  handle = requestAnimationFrame(picture);

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    info: () => info,
    openCampaign() {
      if (nextScreen(screen, "campaign") === screen) return;
      mode = "campaign";
      level = nextLevel(progress) ?? level;
      showLevel();
      change("campaign");
    },
    openSetup() {
      if (nextScreen(screen, "setup") === screen) return;
      // The pause of the campaign goes to the map, not to the setup.
      if (screen === "paused" && mode === "campaign") return;
      if (screen === "paused") {
        // The game of the pause ends: the setup shows the next one.
        logLeft();
        newGame();
      }
      // After the campaign, the game of the free play comes back: its scene, its weapons and its round.
      if (mode === "campaign") {
        mode = "free";
        view.setScene(scene);
        newGame();
      } else if (screen === "won" || screen === "lost") {
        // The setup shows the next game, not the end of the last one.
        newGame();
      }
      change("setup");
    },
    chooseLevel(id) {
      if (screen !== "campaign") return;
      const chosen = openLevels(progress).find((open) => open.id === id);
      if (chosen === undefined || chosen === level || !canPlay(chosen, progress)) return;
      level = chosen;
      replayAsked = false;
      showLevel();
      publish();
    },
    skipTutorial() {
      if (screen !== "campaign" || !canSkipTutorial(progress)) return;
      progress = progressAfterSkip(progress);
      unlockPending = true;
      level = nextLevel(progress) ?? level;
      replayAsked = false;
      showLevel();
      publish();
    },
    resetCampaign() {
      if (screen !== "settings") return;
      progress = NEW_PROGRESS;
      unlockPending = false;
      journey = NO_JOURNEY;
      level = nextLevel(progress);
      publish();
    },
    buy(item) {
      if (screen !== "workshop" || level?.kind !== "workshop") return;
      const shop = shopOf(level, progress);
      const next = progressAfterBuy(shop, progress, item, difficulty);
      if (next === progress) return;
      log?.bought(item, progress, next);
      // The bench has the things for sale only after the gift or the choice: only then the first page with something to buy is clear.
      if (isOpenIn(shop, progress)) benchPage = firstPageOf(offersIn(shop, next, difficulty));
      if (openForkIn(shop, progress) !== null) wayTaken = true;
      // The mentor leaves with his gift given: in the journey, the mechanic looks after Seven when he flies on.
      if (openGiftsIn(shop, progress) !== null && state.lesson?.shop)
        state.lesson.shop.mentor = false;
      progress = next;
      friendPick = null;
      take(item);
      // Seven flies on with his new spot (in the journey, the next level comes after the workshop).
      state.player.spots = startSpots(difficulty, progress.spots);
      publish();
    },
    openGear,
    wear(item) {
      if ((screen !== "gear" && screen !== "workshop") || gearLocked()) return;
      const next = progressAfterPick(progress, item);
      if (next === progress) return;
      log?.wore(item, next);
      progress = next;
      // The thing jumps on the bench when Seven takes it, not when he takes it off.
      if (gearOf(next).some((one) => one.item === item && one.worn)) take(item);
      // The level of the map starts with the new gear. In a workshop, the next level comes later.
      if (screen === "gear" && gearFrom === "campaign") newGame();
      publish();
    },
    paint(color) {
      if (screen !== "workshop" || level?.kind !== "workshop") return;
      if (isOpenIn(level, progress)) return;
      const price = priceIn(difficulty, PAINT_PRICE);
      if (color === sevenColor || progress.pollen < price) return;
      const next = { ...progress, pollen: progress.pollen - price };
      log?.bought(`paint ${color}`, progress, next);
      progress = next;
      sevenColor = color;
      view.setSevenColor(sevenColor);
      publish();
    },
    pickFriend(pick) {
      friendPick = screen === "workshop" ? pick : null;
    },
    hoverWorkbench(item) {
      workbenchHover = screen === "workshop" || screen === "gear" ? item : null;
    },
    openBenchPage(page) {
      if (screen !== "workshop") return;
      benchPage = page;
      workbenchHover = null;
      friendPick = null;
      publish();
    },
    leaveWorkshop() {
      if (screen !== "workshop" || level?.kind !== "workshop" || isOpenIn(level, progress)) return;
      workbenchHover = null;
      friendPick = null;
      // He saw the talismans of this workshop. The next workshop deals its own ones.
      progress = progressAfterWorkshop(progress);
      // The workshop counts as won: the next level opens on the map.
      winLevel(level, 0, false);
      // In the journey, the flight goes on: Seven leaves the shop, and the next level comes after it.
      if (journeyNext() !== null) {
        leaveShop(state);
        if (change("leave")) controls.lock();
        return;
      }
      level = nextLevel(progress) ?? level;
      showLevel();
      change("map");
    },
    toMap() {
      if (nextScreen(screen, "map") === screen) return;
      logLeft();
      // After the last level, its boss is closed: the map shows no chosen level.
      const stays = level !== null && canPlay(level, progress) ? level : null;
      level = nextLevel(progress) ?? stays;
      showLevel();
      change("map");
    },
    openSettings() {
      change("settings");
    },
    back() {
      workbenchHover = null;
      friendPick = null;
      if (selfTest !== null) {
        closeTest();
        return;
      }
      // First back from the question.
      if (replayAsked) cancelReplay();
      else if (screen !== "gear") change("back");
      else if (gearFrom === "workshop") change("bench");
      else if (gearFrom === "paused") change("halt");
      else if (gearFrom === "playing") {
        change("fly");
        controls.lock();
      } else change("back");
    },
    cancelReplay,
    start() {
      // The free play starts no round without enemies (`canFight()`).
      if (screen === "setup" && options.hazard === undefined && !canFight(round)) return;
      if (screen === "campaign" && (level === null || !canPlay(level, progress))) return;
      if (screen === "campaign" && askForReplay()) return;
      if (!change("start")) return;
      controls.lock();
      logStart();
    },
    again() {
      if (nextScreen(screen, "again") === screen) return;
      // A boss comes only one time.
      if (screen === "won" && mode === "campaign" && level !== null && isClosed(level, progress))
        return;
      // After a lost level, he tries it again at once: the screen says with how many spots.
      if (screen === "won" && askForReplay()) return;
      logLeft();
      // After a win, the journey is over and its pollen is saved: the replay counts only its own level.
      if (state.over === "won") journey = NO_JOURNEY;
      newGame(true);
      change("again");
      controls.lock();
      logStart();
    },
    resume() {
      if (change("resume")) controls.lock();
    },
    gamepadUsed() {
      if (controls.device() === "gamepad") return;
      controls.padUsed();
      publish();
    },
    quit() {
      if (nextScreen(screen, "quit") === screen) return;
      logLeft();
      journey = NO_JOURNEY;
      newGame();
      change("quit");
    },
    setRound(next, shown) {
      if (screen !== "setup") return;
      shownWave = shown;
      if (next !== round) {
        round = next;
        newGame();
      }
      publish();
    },
    setPrimary(next) {
      if (screen !== "setup" || next === primary) return;
      primary = next;
      state.player.primary = primary;
      state.player.weapon = startWeapon();
      publish();
    },
    setSpecial(next) {
      if ((screen !== "setup" && screen !== "specials") || next === special) return;
      special = next;
      state.player.special = special;
      publish();
    },
    setSpecialStep(next) {
      if (screen !== "specials") return;
      specialStep = Math.min(Math.max(Math.round(next), 0), SPECIAL.featureStep);
      // The setup shows the next game: it gets the step.
      newGame();
      publish();
    },
    setFirePower(next) {
      const level = Math.min(Math.max(Math.round(next), 1), MOST_FIRE_POWER);
      if (screen !== "setup" || level === firePower) return;
      firePower = level;
      state.player.level = startLevel();
      publish();
    },
    setFreeUpgrade(name, steps) {
      const next = withFreeUpgrade(freeUpgrades, name, steps);
      if (screen !== "setup" || next[name] === freeUpgrades[name]) return;
      freeUpgrades = next;
      // The setup shows the next game: it gets the magazine and the charges.
      newGame();
      publish();
    },
    toggleTalisman(talisman) {
      if (screen !== "setup" && screen !== "talismans") return;
      freeTalismans = toggleFreeTalisman(freeTalismans, talisman);
      // The setup shows the next game: it gets the talismans.
      newGame();
      publish();
    },
    setFlow(next) {
      flow = next;
    },
    setFrameLimit(next) {
      frameLimit = next;
    },
    setGraphics(next) {
      graphics = next;
      // The self-test sets the picture itself.
      if (testedStep !== null) return;
      applyPicture();
      publish();
    },
    setBarrelAim(next) {
      barrelAim = next;
      state.player.swivelLimit = swivelLimitOf(next);
    },
    setDifficulty(next) {
      difficulty = next;
    },
    setSevenLook(next) {
      if (next === sevenLook) return;
      sevenLook = next;
      view.setSevenLook(next);
    },
    setScene(next) {
      if (screen !== "setup" || next === scene) return;
      scene = next;
      view.setScene(scene);
      publish();
    },
    openFigures() {
      change("figures");
    },
    openCatalog() {
      change("catalog");
    },
    openSounds() {
      change("sounds");
    },
    openSpecials() {
      change("specials");
    },
    openTalismans() {
      change("talismans");
    },
    openParts() {
      change("parts");
    },
    setFreeWay(part, way) {
      if (screen !== "parts") return;
      freeGear = gearWithWay(freeGear, part, way);
      // The setup shows the next game: it gets the parts.
      newGame();
      publish();
    },
    setFreeStep(part, step) {
      if (screen !== "parts") return;
      freeGear = gearWithStep(freeGear, part, step);
      newGame();
      publish();
    },
    openBenchmark() {
      change("benchmark");
    },
    openMusic() {
      if (screen !== "settings") return;
      piece = "musicMenu";
      change("music");
    },
    playPiece(next) {
      if (screen !== "music") return;
      piece = next;
      publish();
    },
    chooseFigure(name) {
      changeGallery(chooseFigure(gallery, name));
    },
    chooseMotion(name) {
      changeGallery(chooseMotion(gallery, name));
    },
    setGallerySpeed(speed) {
      changeGallery({ ...gallery, speed });
    },
    turnFigure(dx, dy) {
      // The turn changes no display: the picture reads it at the next frame.
      if (screen === "figures") gallery = turnBy(gallery, dx, dy);
    },
    frontView() {
      changeGallery(frontView(gallery));
    },
    startSelfTest(levels) {
      if (screen === "benchmark" && selfTest === null && levels.length > 0) startTest(levels);
    },
    closeSelfTest() {
      if (selfTest !== null) closeTest();
    },
    toggleDebug() {
      debug = !debug;
      publish();
    },
    setHitAreas(visible) {
      hitAreas = visible;
      publish();
    },
    setTimeFactor(factor) {
      debugFactor = Math.max(factor, 0);
      publish();
    },
    setLevel(level) {
      state.player.level = levelOf(level);
      publish();
    },
    setImmortal(immortal) {
      state.player.immortal = immortal;
      publish();
    },
    refillCharges() {
      refillCharges(state);
      publish();
    },
    playLog: () => log?.text() ?? null,
    singleTick() {
      if (screen !== "paused") return;
      alpha = 1;
      update(TICK_SECONDS, step(state, NO_INPUT));
      view.draw();
      publish();
    },
    dispose() {
      cancelAnimationFrame(handle);
      // The lasting sounds end with the game, also the music.
      onFrame?.({
        events: [],
        state,
        screen,
        scene: shownScene(),
        variation: musicVariation(),
        own: ownMusic(),
        part: shownPart(),
        piece,
        bossBlast: false,
        levelUnlocked: false,
        ended: true,
      });
      listeners.clear();
      controls.dispose();
      view.dispose();
      delete container.dataset.screen;
    },
  };
}
