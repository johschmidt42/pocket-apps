import { isOneOf } from "@pocket-apps/core/one-of";
import { BOTTLES } from "../content/bottles.ts";
import type { PartId } from "../content/campaign.ts";
import type { EnemyKindName } from "../content/enemies.ts";
import {
  DEFAULT_CANDIDATES,
  SOUND_NAMES,
  soundOf,
  type Candidate,
  type SoundName,
} from "../content/sounds.ts";
import { BOSS_MUSIC, fightMusic, MAP_MUSIC, MUSIC, type MusicPiece } from "../content/music.ts";
import type { SceneName } from "../content/scenes.ts";
import type { Screen } from "../game/flow.ts";
import { isBoss, isDesperate } from "../sim/boss.ts";
import { rushSpeed } from "../sim/bottles.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICKS_PER_SECOND, toScreen } from "../sim/field.ts";
import { FEW_SPOTS } from "../content/tuning.ts";
import type { GameState, IronWoodlouse, Player } from "../sim/state.ts";
import { isDragonflyOpen, isHatching, isLarva } from "../sim/dragonfly-body.ts";
import { isStagOpen } from "../sim/stagbeetle.ts";
import { isDeathwatchFlying } from "../sim/deathwatch.ts";
import { weatherOf } from "../sim/weather.ts";
import { rumbleOf } from "../sim/cavein.ts";
import { BOSS_RAGES, BOSS_ROARS, HIDES, soundFor } from "./event-sounds.ts";
import { powered, powerOf, thumpOf, warmed } from "./power.ts";
import type { SoundPlayer } from "./player.ts";
import type { Sound } from "./sound.ts";
import { createWatcher } from "./watch.ts";

/** The shortest time between two plays of the same sound in the game, in seconds, if it is not `DEFAULT_INTERVAL`. */
const INTERVALS: Partial<Record<SoundName, number>> = {
  hit: 0.09,
  hitShell: 0.09,
  hitSquish: 0.09,
  hitSpider: 0.09,
  hitPaper: 0.09,
  armorHit: 0.09,
  fluffHit: 0.08,
  leafHit: 0.08,
  webHit: 0.08,
  webMended: 0.1,
  blast: 0.1,
  glowwormCall: 0.15,
  waspHatched: 0.15,
  bossHit: 0.12,
  guardHit: 0.09,
  enemySpit: 0.12,
  enemyDive: 0.2,
  reloadTick: 0.15,
  sevenGag: 1.5,
  acidDrip: 0.25,
  mosquitoWarn: 0.3,
  mosquitoDive: 0.2,
  waspHunt: 0.3,
  hornetHunt: 0.3,
  beetleWarn: 0.3,
  spiderLower: 0.3,
  webSpin: 0.5,
  fireantAlarm: 0.4,
  uiChoice: 0.05,
  heartbeat: 1,
  lootDrop: 0.15,
  // Each caterpillar of a chain enters on its own: one sound for the chain.
  processionMarch: 4,
  // Many leafcutter ants cut leaves: not more than a snip in 0.4 s.
  leafCut: 0.4,
};

/**
 * The shortest time between two plays of a sound, in seconds. The gas and the beam hurt an enemy in each tick:
 * without this interval, the hits would rattle. Many deaths or pollen at the same moment give one sound.
 */
const DEFAULT_INTERVAL = 0.06;

/** What the sounds need of one picture of the game. */
export type SoundFrame = {
  events: readonly SimEvent[];
  /** The state of the game in the picture. The sounds only read it. */
  state: GameState;
  screen: Screen;
  /** The place of the game: its sound lasts under the music. */
  scene: SceneName;
  /** The variation of the music of the fight (`FIGHT_VARIATIONS`): 0 is the piece of the place itself. */
  variation: number;
  /** The own music of the level in the fight (`music` in `content/campaign.ts`). Without it, the music of the place plays. */
  own?: MusicPiece | null;
  /** The part of the campaign that the map shows: the map and its gear play its music (`MAP_MUSIC`). */
  part: PartId;
  /** The piece that the music page plays (`MusicScreen`). */
  piece: MusicPiece;
  /** True in the picture in which a dead boss bursts: its big blast, about 2 s after its death (`BOSS_DEATH`). */
  bossBlast: boolean;
  /** True in the first picture of the map after a won level that opened a new level. */
  levelUnlocked: boolean;
  /** True in the last picture of a game, when the page takes it away: all lasting sounds and the music stop. */
  ended: boolean;
};

/**
 * True for each kind of enemy that flies with wings that buzz. False for the kinds that walk, swim, hang or roll, for the ones
 * with silent wings, and for the things. A new kind needs its line here, else the typecheck fails.
 */
const WINGS: Record<EnemyKindName, boolean> = {
  ant: true,
  carpenter: true,
  fireant: true,
  leafcutter: true,
  woodant: true,
  armyant: true,
  kamikaze: true,
  hoverfly: true,
  trapjaw: true,
  mosquito: true,
  anopheles: true,
  firefly: true,
  glowworm: false,
  caterpillar: false,
  peacock: false,
  processionary: false,
  earwig: true,
  beetle: true,
  chafer: true,
  guard: true,
  bombardier: true,
  mortar: true,
  stinkbug: true,
  nest: false,
  wasp: true,
  hornet: true,
  harlequinlead: true,
  harlequin: true,
  cuckoowasp: true,
  housefly: true,
  fruitfly: true,
  greenbottle: true,
  eggcluster: false,
  divingbeetle: false,
  waterscorpion: false,
  whirligig: false,
  strider: false,
  damselfly: true,
  mayfly: true,
  woodlouse: false,
  cockroach: false,
  cellarspider: false,
  millipede: false,
  mealmoth: true,
  silverfish: false,
  fungusgnat: true,
  potatobeetle: true,
  froghopper: true,
  weaver: false,
  argiope: false,
  mother: false,
  eggsac: false,
  spiderling: false,
  bigcaterpillar: false,
  antqueen: false,
  soldier: true,
  bearer: true,
  aphid: false,
  raindrop: false,
  clod: false,
  drone: true,
  princess: true,
  honeypot: true,
  raft: false,
  puffball: false,
  thief: false,
  roller: false,
  rollball: false,
  bottle: false,
  chaser: true,
  lazyfly: true,
  kernel: false,
  lump: false,
  pearl: false,
  pondtile: false,
  dancemidge: true,
  midge: true,
  waternut: false,
  cattail: false,
  cleg: true,
  cricket: false,
  hawkmoth: true,
  seedcracker: true,
  bigseed: false,
  giantcutter: true,
  leafblade: false,
  bulletant: true,
  stagbeetle: false,
  ironwoodlouse: false,
  ironpart: false,
  stagbranch: false,
  centipede: false,
  centipedesegment: false,
  harvestman: false,
  harvestmanfoot: false,
  flylord: true,
  courtier: true,
  pupa: false,
  roachking: false,
  roachkinghead: false,
  caddis: false,
  caddispart: false,
  caddisthing: false,
  caddisnet: false,
  deathwatch: false,
  deathwatchpart: false,
  waspqueen: true,
  paperwall: false,
  waspguard: true,
  dragonfly: true,
  giantmosquito: true,
  mosquitodouble: true,
  eggraft: false,
  wriggler: false,
  hatchling: true,
  walkingleaf: true,
  fallenleaf: false,
  leafnymph: false,
  mealybug: false,
  herder: true,
  owlbutterfly: true,
  crabspider: false,
  robberfly: true,
  cicada: true,
  mantis: false,
  ootheca: false,
  mantisnymph: false,
  atlasmoth: true,
  locust: true,
  clickbeetle: true,
  springtail: false,
  cavecricket: false,
  trapdoor: false,
  ivybee: true,
  cranefly: true,
  admiral: true,
  acornweevil: true,
  wintermoth: true,
  wintermothfemale: false,
  blackbiker: true,
  bikerpost: false,
  bikerbee: true,
  diva: true,
  divachoir: false,
  greenknight: false,
  knightsquire: false,
  knightshield: false,
  watchman: false,
  watchcrystal: false,
  whipspider: false,
  spitter: false,
  count: true,
  countmoth: true,
  countbat: true,
  greatweaver: false,
  weavernet: false,
  weavercocoon: false,
  weaverling: false,
  thornking: false,
  fogcrow: true,
  crowthing: false,
  drillmaster: true,
  drillgrub: false,
  drilllog: false,
};

/** True if the enemy flies with wings: then the player hears it in the swarm. */
export function hasWings(kind: EnemyKindName): boolean {
  return WINGS[kind];
}

/**
 * Which candidate of each sound plays, and if each play varies a little. The sound lab and the debug panel set it.
 * A sound without an entry plays candidate A.
 */
export type SoundSettings = {
  candidates: Partial<Record<SoundName, Candidate>>;
  varied: boolean;
};

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  candidates: DEFAULT_CANDIDATES,
  varied: true,
};

/** The settings with another candidate of one sound. */
export function withCandidate(
  settings: SoundSettings,
  name: SoundName,
  candidate: Candidate,
): SoundSettings {
  return { ...settings, candidates: { ...settings.candidates, [name]: candidate } };
}

/** The candidate of a sound in the settings. */
export function candidateIn(settings: SoundSettings, name: SoundName): Candidate {
  return settings.candidates[name] ?? "a";
}

/** Plays the chosen candidate of a sound once, with the variation of the settings, at `pan` (see `panOf`). */
export function playChosen(
  player: SoundPlayer,
  settings: SoundSettings,
  name: SoundName,
  pan?: number,
): void {
  const sound = soundOf(name, candidateIn(settings, name));
  player.play(sound, { times: 1, varied: settings.varied, ...(pan !== undefined && { pan }) });
}

/** How far a sound goes to the side at the edge of the field: not all the way, so that it stays natural. */
const PAN_WIDTH = 0.7;

/** The place of a sound from the left (-1) to the right (1), from the place of its event in the field. */
export function panOf(x: number): number {
  return Math.min(Math.max(x / (FIELD.width / 2), -1), 1) * PAN_WIDTH;
}

/** The place of an event on the screen from the left to the right, or null if it has none. */
function xOf(event: SimEvent, state: GameState): number | null {
  const { field } = state;
  if ("x" in event) {
    // An event with no height of its own (a gust, for example) sounds from the middle in a level from the side.
    if (field.view === "side" && !("y" in event)) return null;
    return toScreen(field, { x: event.x, y: "y" in event ? event.y : 0 }).x;
  }
  if ("id" in event) {
    const enemy = state.enemies.find(({ id }) => id === event.id);
    return enemy === undefined ? null : toScreen(field, enemy).x;
  }
  if (
    event.type === "seed-shot" ||
    event.type === "power-shot" ||
    event.type === "trigger-drawn" ||
    event.type === "drawn-shot" ||
    event.type === "fluff-blown"
  )
    return toScreen(field, state.player).x;
  return null;
}

/** The shots that sound deeper and louder at a higher fire power, with a bass under them (see `power.ts`). */
const POWERED: ReadonlySet<SoundName> = new Set(["spit", "fluff"]);

/** Plays a shot at the fire power of the level: the shot itself, and the bass under it. A warm gun sounds higher. */
function playShot(
  player: SoundPlayer,
  settings: SoundSettings,
  name: SoundName,
  { level, trigger, triggerPull }: Pick<Player, "level" | "trigger" | "triggerPull">,
  pan?: number,
): void {
  const power = powerOf(level);
  const options = { times: 1, varied: settings.varied, ...(pan !== undefined && { pan }) };
  const shot = powered(soundOf(name, candidateIn(settings, name)), power);
  player.play(warmed(shot, trigger === "rapid" ? triggerPull : 0), options);
  if (power > 0) {
    player.play(
      thumpOf(soundOf("powerThump", candidateIn(settings, "powerThump")), power),
      options,
    );
  }
}

/**
 * The lasting sounds of the enemies: each group of kinds has its own sound, louder with more enemies of the group, up
 * to its full volume at `full` enemies. The swarm is all other enemies with wings: the ants, the fireflies.
 */
const GROUPS = {
  mosquitoBuzz: { kinds: ["mosquito", "anopheles", "housefly"], full: 8 },
  waspBuzz: { kinds: ["wasp", "hornet"], full: 6 },
  beetleDrone: {
    kinds: ["beetle", "chafer", "bombardier", "mortar", "stinkbug", "greenbottle"],
    full: 6,
  },
  spiderCrawl: { kinds: ["weaver", "argiope", "mother"], full: 4 },
  spiderlingPatter: { kinds: ["spiderling"], full: 10 },
} satisfies Record<string, { kinds: readonly EnemyKindName[]; full: number }>;

/** The kinds of enemies in a group. The swarm has the other enemies with wings. */
const GROUPED: ReadonlySet<EnemyKindName> = new Set(
  Object.values(GROUPS).flatMap((group) => group.kinds),
);

/** The music dips for `seconds` under each of these sounds. */
function duckOf(sounds: SoundName[], seconds: number): Partial<Record<SoundName, number>> {
  return Object.fromEntries(sounds.map((sound) => [sound, seconds]));
}

/** The big sounds under which the music dips, and the time of the dip in seconds. */
const DUCKS: Partial<Record<SoundName, number>> = {
  ...duckOf(Object.values(BOSS_ROARS), 1.8),
  ...duckOf(Object.values(BOSS_RAGES), 1.5),
  blast: 1.2,
  bossIntro: 1.5,
  cutterDeath: 2,
  bulletDeath: 2,
  stagDeath: 2,
  centipedeDeath: 2,
  dragonflyDeath: 2,
  caddisDeath: 2,
  giantMosquitoDeath: 2,
  bossDied: 2.5,
  carriersDown: 1.5,
  sevenDied: 2,
  waveCleared: 2.5,
};

/** The number of enemies of the swarm at which its wings have their full volume. */
const FULL_SWARM = 15;

/** The number of balls of the ball rollers at which they roll with the full volume. */
const FULL_ROLL = 5;
/** This many millipedes walk at full volume. */
const FULL_MILLIPEDES = 3;

/** The states in which the Iron Woodlouse rolls over the floor. */
const IRON_ROLLS: ReadonlySet<IronWoodlouse["state"]> = new Set(["rolling", "homing", "wheeling"]);

/** The lasting sounds: the wings of Seven, the swarm, the groups of enemies, the gas and the beam of the Brennglas. */
const LASTING = [
  "sevenWings",
  "swarmWings",
  "mosquitoBuzz",
  "waspBuzz",
  "beetleDrone",
  "spiderCrawl",
  "spiderlingPatter",
  "gasLoop",
  "beamLoop",
  "rocketWhistle",
  "rainLoop",
  "musicMenu",
  "musicMap",
  "musicMapAntnest",
  "musicMapForest",
  "musicMapPicnic",
  "musicMapPond",
  "musicMapCellar",
  "musicMapGreenhouse",
  "musicMapSunflowers",
  "musicMapCave",
  "musicMapAutumn",
  "musicFight",
  "musicPond",
  "musicPondStorm",
  "musicPondNight",
  "musicSunflowers",
  "musicAutumn",
  "musicGreenhouse",
  "musicGreenhouseWarm",
  "musicGreenhousePalm",
  "musicSunflowersNoon",
  "musicSunflowersDusk",
  "musicCellar",
  "musicCellarCoal",
  "musicCellarVault",
  "musicAntnest",
  "musicAntnestDeep",
  "musicAntnestHollow",
  "musicPicnic",
  "musicPicnicDusk",
  "musicPicnicWasps",
  "musicForest",
  "musicForestDeep",
  "musicForestBreeze",
  "musicCave",
  "musicCaveSilk",
  "musicCaveLake",
  "musicAutumnFog",
  "musicAutumnFrost",
  "musicNight",
  "musicBoss",
  "musicBossBullet",
  "musicBossSeed",
  "musicBossQueen",
  "musicBossCutter",
  "musicBossCentipede",
  "musicBossStag",
  "musicBossFly",
  "musicBossHarvestman",
  "musicBossWasp",
  "musicBossCaddis",
  "musicBossDeathwatch",
  "musicBossRoach",
  "musicBossWoodlouse",
  "musicBossMantis",
  "musicBossKnight",
  "musicBossMosquito",
  "musicBossDragonfly",
  "musicBossLeaf",
  "musicBossWeaver",
  "musicBossThorn",
  "musicBossBiker",
  "musicBossWatchman",
  "musicBossAtlas",
  "musicBossCount",
  "musicBossDiva",
  "musicBossCrow",
  "musicBossDrill",
  "musicRain",
  "ambGarden",
  "ambPond",
  "ambSunflowers",
  "ambAutumn",
  "ambGreenhouse",
  "ambCellar",
  "ambAntnest",
  "ambPicnic",
  "ambForest",
  "ambCave",
  "ambNight",
  "ambRain",
  "ambCavein",
  "ambFlood",
  "dragonflyWings",
  "mothFlutter",
  "houseFlyBuzz",
  "bumblebeeBuzz",
  "gnatWhine",
  "stormWind",
  "whirlLoop",
  "stagDrone",
  "dragonflyWingLoop",
  "rollLoop",
  "centipedeTrail",
  "centipedeWalk",
  "centipedeGnaw",
  "millipedeCrawl",
  "ironRollLoop",
] as const;

/** The sound of each place: it lasts while the game runs there, under the music. */
const AMBIENCE: Record<SceneName, SoundName> = {
  garden: "ambGarden",
  pond: "ambPond",
  sunflowers: "ambSunflowers",
  autumn: "ambAutumn",
  greenhouse: "ambGreenhouse",
  cellar: "ambCellar",
  antnest: "ambAntnest",
  picnic: "ambPicnic",
  forest: "ambForest",
  cave: "ambCave",
  night: "ambNight",
};

/** The fliers of the scenery that have a sound: they fly over the ground of their place (see `render/fliers.ts`). */
const FLIERS: Partial<Record<SceneName, readonly SoundName[]>> = {
  garden: ["houseFlyBuzz"],
  pond: ["dragonflyWings"],
  sunflowers: ["bumblebeeBuzz"],
  greenhouse: ["bumblebeeBuzz"],
  cellar: ["houseFlyBuzz"],
  picnic: ["houseFlyBuzz"],
  forest: ["gnatWhine", "houseFlyBuzz"],
  night: ["mothFlutter"],
};

/** The level of the sound of the place in the pause: quieter, as the music. */
const PAUSED_AMBIENCE = 0.35;

/** In the last third of the phases of a boss, its music plays this many times as fast. */
const RAGE_PACE = 1.06;

/**
 * The music of each screen. "map": the music of the map of the part (`MAP_MUSIC`). "fight": the music of the place
 * (`FIGHT_MUSIC`), or of the boss while a boss is on the field. "piece": the piece that the player chose on the music
 * page.
 */
const MUSIC_OF: Record<Screen, "musicMenu" | "map" | "fight" | "piece" | null> = {
  title: "musicMenu",
  setup: "musicMenu",
  specials: "musicMenu",
  talismans: "musicMenu",
  parts: "musicMenu",
  settings: "musicMenu",
  figures: "musicMenu",
  catalog: "musicMenu",
  benchmark: "musicMenu",
  music: "piece",
  // No music in the sound lab: it would play under the sounds that the player compares.
  sounds: null,
  campaign: "map",
  playing: "fight",
  // The music of the levels after it, as on the flight to it (the user, 2026-12-23; before, the music of the map).
  workshop: "fight",
  gear: "map",
  paused: "fight",
  won: null,
  lost: null,
};

/** What the music needs of a picture. */
type MusicFrame = Pick<
  SoundFrame,
  "state" | "screen" | "scene" | "variation" | "own" | "part" | "piece"
>;

/** The level of the music in the pause: quieter, but on. */
const PAUSED_MUSIC = 0.35;

/** The time in which the music follows a new level, in seconds: a soft crossfade from one piece to the next. */
const MUSIC_FADE = 0.8;

/**
 * The music of a picture, and its level. The game over ends the music: the victory or the defeat plays. In a
 * workshop, the flight to it is over, but its music goes on. `null`: no music.
 */
function musicOf({
  state,
  screen,
  scene,
  variation,
  own,
  part,
  piece: chosen,
}: MusicFrame): [SoundName, number] | null {
  const piece = MUSIC_OF[screen];
  if (piece === null || (piece === "fight" && screen !== "workshop" && state.over !== null))
    return null;
  const level = screen === "paused" ? PAUSED_MUSIC : 1;
  if (piece === "piece") return [chosen, level];
  if (piece === "map") return [MAP_MUSIC[part], level];
  if (piece !== "fight") return [piece, level];
  // A shower of rain has its own calm music.
  if (state.wave.rain !== undefined) return ["musicRain", level];
  // (A crumbling roof keeps the music of the fight.)
  const boss = state.enemies.find(isBoss);
  if (boss === undefined) return [own ?? fightMusic(scene, variation), level];
  return [BOSS_MUSIC[boss.kind], level];
}

/** True for a giant leafcutter in her whirl: her ring of leaves turns. */
function isWhirling(enemy: GameState["enemies"][number]): boolean {
  return enemy.kind === "giantcutter" && (enemy.state === "spinning" || enemy.state === "whirling");
}

/** True for a stag beetle or a Deathwatch in the flight: the wings drone deep. */
function isDroning(enemy: GameState["enemies"][number]): boolean {
  if (enemy.kind === "deathwatch") return isDeathwatchFlying(enemy);
  return enemy.kind === "stagbeetle" && isStagOpen(enemy) && enemy.state !== "stuck";
}

/** True for the Emperor Dragonfly in the air: no larva, no fresh dragonfly on its skin, and no rest on a lily pad. */
function isBuzzing(enemy: GameState["enemies"][number]): boolean {
  if (enemy.kind !== "dragonfly" || isHatching(enemy)) return false;
  return !isLarva(enemy) && !isDragonflyOpen(enemy);
}

/** The giant centipede is as loud as this speed (in field units per second) allows: at `full`, all its feet patter. */
const FOOTSTEPS = { still: 40, full: 520 };

/** The level of the feet of a giant centipede on the leaves: 0 while it stands or is under them. */
function footstepsOf(boss: Extract<GameState["enemies"][number], { kind: "centipede" }>): number {
  if (isBurrowing(boss)) return 0;
  const speed = Math.hypot(boss.x - boss.prevX, boss.y - boss.prevY) * TICKS_PER_SECOND;
  if (speed < FOOTSTEPS.still) return 0;
  return 0.35 + 0.65 * Math.min(speed / FOOTSTEPS.full, 1);
}

/** True for a giant centipede under the leaves: the player hears where it is. */
function isBurrowing(enemy: GameState["enemies"][number]): boolean {
  return enemy.kind === "centipede" && (enemy.state === "hunting" || enemy.state === "lurking");
}

/** True for a bottle that rolls over the table. */
function isRolling(enemy: GameState["enemies"][number]): boolean {
  return enemy.kind === "bottle" && enemy.state === "rolling";
}

/** The level of a group of `count` enemies: one enemy is already a third, else the player hears only many. */
function groupLevel(count: number, full: number): number {
  return count > 0 ? Math.min(0.3 + (0.7 * count) / full, 1) : 0;
}

/**
 * The level of each lasting sound in a picture, from 0 (silent) to 1; a sound without an entry is silent. The sounds of
 * the game last while the game runs, the music follows the screen, and the place sounds in the game and in the pause.
 */
function levelsOf(frame: MusicFrame): Map<SoundName, number> {
  const { state, screen, scene } = frame;
  const levels = new Map<SoundName, number>();
  const music = musicOf(frame);
  if (music !== null) levels.set(...music);
  // In a shower of rain and in the storm of a boss, the sound of the place and of its fliers fades with the clouds,
  // and the sound of the rain comes.
  const weather = weatherOf(state);
  const fliers = FLIERS[scene] ?? [];
  const setAmbience = (level: number) => {
    const clear = 1 - Math.min(weather.clouds, 1);
    levels.set(AMBIENCE[scene], level * clear);
    for (const flier of fliers) levels.set(flier, level * clear);
    // The wind of the storm of a boss blows with its drizzle. A shower of rain has no drizzle: no wind.
    levels.set("stormWind", level * weather.drizzle);
    levels.set("ambRain", level * weather.rain);
    // A crumbling roof rumbles softly over the sound of the place.
    levels.set("ambCavein", level * rumbleOf(state));
    // The water of the flood rushes through the tunnel.
    levels.set("ambFlood", state.wave.flood === undefined ? 0 : level);
  };
  if (screen === "paused") setAmbience(PAUSED_AMBIENCE);
  if (screen !== "playing" || state.over !== null) return levels;
  const count = (kinds: readonly EnemyKindName[]) =>
    state.enemies.filter((enemy) => isOneOf(kinds, enemy.kind)).length;
  const swarm = state.enemies.filter(
    (enemy) => hasWings(enemy.kind) && !GROUPED.has(enemy.kind),
  ).length;
  setAmbience(1);
  levels.set("sevenWings", 1);
  levels.set("swarmWings", groupLevel(swarm, FULL_SWARM));
  for (const [name, group] of Object.entries(GROUPS)) {
    if (isOneOf(LASTING, name)) levels.set(name, groupLevel(count(group.kinds), group.full));
  }
  if (state.player.gauges.spray.active) levels.set("gasLoop", 1);
  if (state.beam !== null) levels.set("beamLoop", 1);
  if (state.specials.some((shot) => shot.kind === "rocket")) levels.set("rocketWhistle", 1);
  // The whirl of the giant leafcutter lasts as long as her spin and her sweep.
  if (state.enemies.some(isWhirling)) levels.set("whirlLoop", 1);
  // The stag beetle drones as long as his wing covers are open.
  if (state.enemies.some(isDroning)) levels.set("stagDrone", 1);
  // The Emperor Dragonfly: four wings buzz as long as it stands in the air.
  if (state.enemies.some(isBuzzing)) levels.set("dragonflyWingLoop", 1);
  // The giant centipede scratches under the leaves as long as it hunts there.
  if (state.enemies.some(isBurrowing)) levels.set("centipedeTrail", 1);
  // Before, it gnaws in its heap. On the leaves, its many feet patter as fast as it runs.
  for (const boss of state.enemies) {
    if (boss.kind !== "centipede") continue;
    if (boss.state === "entering") levels.set("centipedeGnaw", 1);
    levels.set("centipedeWalk", footstepsOf(boss));
  }
  // The balls of the ball rollers roll over the leaves, the woodlice over the floor of the cellar.
  const rolling = state.enemies.filter(
    (enemy) => isRolling(enemy) || (enemy.kind === "woodlouse" && enemy.state === "rolling"),
  ).length;
  levels.set("rollLoop", groupLevel(count(["rollball"]) + rolling, FULL_ROLL));
  // The iron ball of the Iron Woodlouse.
  const iron = state.enemies.some(
    (enemy) => enemy.kind === "ironwoodlouse" && IRON_ROLLS.has(enemy.state),
  );
  if (iron) levels.set("ironRollLoop", 1);
  // The hundreds of feet of the millipedes, as long as one is on the floor.
  levels.set("millipedeCrawl", groupLevel(count(["millipede"]), FULL_MILLIPEDES));
  // In the bottle run, the wind rushes past Seven, as fast as he flies.
  const rush = rushSpeed(state) / BOTTLES.speed;
  if (rush > 0) levels.set("stormWind", 0.55 * rush);
  levels.set("rainLoop", weather.patter);
  return levels;
}

/**
 * Plays the sounds of one picture of the game: the sounds of its events and of the changes that the watcher finds
 * (see `watch.ts`). Each sound plays at most once in a picture, and not again before its interval. The lasting sounds
 * follow the game. `settings` gives the settings of the moment, `now` the time in seconds.
 */
export function createGameSounds(
  player: SoundPlayer,
  settings: () => SoundSettings,
  now: () => number,
): (frame: SoundFrame) => void {
  const lastPlay = new Map<SoundName, number>();
  /** The sound that each lasting sound played last: a new choice in the debug panel silences the old one. */
  const lastLasting = new Map<SoundName, Sound>();
  const watch = createWatcher();
  return (frame) => {
    const { events, state, screen, bossBlast, levelUnlocked, ended } = frame;
    const current = settings();
    const levels = ended ? new Map<SoundName, number>() : levelsOf(frame);
    for (const name of LASTING) {
      const sound = soundOf(name, candidateIn(current, name));
      const before = lastLasting.get(name);
      if (before !== undefined && before !== sound) player.sustain(before, 0);
      lastLasting.set(name, sound);
      player.sustain(sound, levels.get(name) ?? 0, isOneOf(MUSIC, name) ? MUSIC_FADE : undefined);
    }

    // In the last third of its phases, the music of the boss gets faster.
    const boss = state.enemies.find(isBoss);
    if (boss !== undefined) {
      const name = BOSS_MUSIC[boss.kind];
      player.setPace(soundOf(name, candidateIn(current, name)), isDesperate(boss) ? RAGE_PACE : 1);
    }

    // With few spots, the music is dull, as Seven's heart beats.
    const { spots } = state.player;
    player.muffle(
      !ended && screen === "playing" && state.over === null && spots > 0 && spots <= FEW_SPOTS,
    );
    const heard = watch(state, screen);
    const names = new Set([...events.map(soundFor), ...heard.map(({ name }) => name)]);
    /** The place of each sound in the picture: of its first event, else of the change that the watcher heard. */
    const places = new Map<SoundName, number>();
    const place = (name: SoundName, x: number | null) => {
      if (x !== null && !places.has(name)) places.set(name, x);
    };
    for (const event of events) place(soundFor(event), xOf(event, state));
    for (const { name, x } of heard) place(name, x);
    if (bossBlast) names.add("bossDied");
    if (levelUnlocked) names.add("levelUnlock");
    for (const name of SOUND_NAMES) {
      if (!names.has(name)) continue;
      for (const hidden of HIDES[name] ?? []) names.delete(hidden);
    }
    const time = now();
    for (const name of names) {
      const last = lastPlay.get(name);
      if (last !== undefined && time - last < (INTERVALS[name] ?? DEFAULT_INTERVAL)) continue;
      lastPlay.set(name, time);
      const dip = DUCKS[name];
      if (dip !== undefined) player.duck(dip);
      const x = places.get(name);
      const pan = x === undefined ? undefined : panOf(x);
      if (POWERED.has(name)) playShot(player, current, name, state.player, pan);
      else playChosen(player, current, name, pan);
    }
  };
}
