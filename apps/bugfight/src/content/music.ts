import type { PartId } from "./campaign.ts";
import type { SceneName } from "./scenes.ts";
import type { SoundName } from "./sounds.ts";
import type { BossChoice } from "./waves.ts";

/** The music of the fight at each place: each place has its own piece. A boss has the music of the boss. */
export const FIGHT_MUSIC = {
  garden: "musicFight",
  pond: "musicPond",
  sunflowers: "musicSunflowers",
  autumn: "musicAutumn",
  greenhouse: "musicGreenhouse",
  cellar: "musicCellar",
  antnest: "musicAntnest",
  picnic: "musicPicnic",
  forest: "musicForest",
  cave: "musicCave",
  night: "musicNight",
} as const satisfies Record<SceneName, SoundName>;

/**
 * The variations of the music of a place, in their order: each workshop of a chapter and the levels after it get the next one
 * (the user's wishes, 2026-12-13 and 2026-12-23). The last one stays for all later levels.
 */
export const FIGHT_VARIATIONS = {
  antnest: ["musicAntnestDeep", "musicAntnestHollow"],
  forest: ["musicForestDeep", "musicForestBreeze"],
  picnic: ["musicPicnicDusk", "musicPicnicWasps"],
  pond: ["musicPondStorm", "musicPondNight"],
  cellar: ["musicCellarCoal", "musicCellarVault"],
  greenhouse: ["musicGreenhouseWarm", "musicGreenhousePalm"],
  sunflowers: ["musicSunflowersNoon", "musicSunflowersDusk"],
  cave: ["musicCaveSilk", "musicCaveLake"],
  autumn: ["musicAutumnFog", "musicAutumnFrost"],
} as const satisfies Partial<Record<SceneName, readonly SoundName[]>>;

/** All pieces of the fight at a place: its own piece first, then its variations. */
export function piecesOf(scene: SceneName): readonly MusicPiece[] {
  const variations: Partial<Record<SceneName, readonly MusicPiece[]>> = FIGHT_VARIATIONS;
  return [FIGHT_MUSIC[scene], ...(variations[scene] ?? [])];
}

/** The piece of the fight at a place, in this variation. */
export function fightMusic(scene: SceneName, variation: number): MusicPiece {
  const pieces = piecesOf(scene);
  return pieces[Math.min(variation, pieces.length - 1)] ?? FIGHT_MUSIC[scene];
}

/** The music of the fight with each boss (the user's wish, 2026-12-12: each boss has its own battle music). */
export const BOSS_MUSIC = {
  bigcaterpillar: "musicBoss",
  bulletant: "musicBossBullet",
  seedcracker: "musicBossSeed",
  antqueen: "musicBossQueen",
  giantcutter: "musicBossCutter",
  centipede: "musicBossCentipede",
  harvestman: "musicBossHarvestman",
  roachking: "musicBossRoach",
  caddis: "musicBossCaddis",
  deathwatch: "musicBossDeathwatch",
  stagbeetle: "musicBossStag",
  flylord: "musicBossFly",
  waspqueen: "musicBossWasp",
  dragonfly: "musicBossDragonfly",
  giantmosquito: "musicBossMosquito",
  ironwoodlouse: "musicBossWoodlouse",
  // Chapter 6 takes pieces of the library again (the user, 2026-12-21: few credits for music; CAMPAIGN.md, chapter 6):
  // the old piece of the giant centipede, the alarm of the ant nest, and the western title (a duel).
  walkingleaf: "musicBossLeaf",
  mantis: "musicBossMantis",
  atlasmoth: "musicBossAtlas",
  blackbiker: "musicBossBiker",
  diva: "musicBossDiva",
  // An old take of the stag beetle for now: his own piece is a wish.
  greenknight: "musicBossKnight",
  // The bosses of chapters 8 and 9 have the second takes of other bosses (no new music, the user, 2026-12-23).
  watchman: "musicBossWatchman",
  count: "musicBossCount",
  greatweaver: "musicBossWeaver",
  thornking: "musicBossThorn",
  fogcrow: "musicBossCrow",
  drillmaster: "musicBossDrill",
} as const satisfies Record<BossChoice, SoundName>;

/**
 * The music of the map of each part of the campaign: its gear screen plays it too (the user's wish,
 * 2026-12-17: each chapter has its own map music). A workshop plays the music of the levels after it.
 */
export const MAP_MUSIC = {
  tutorial: "musicMap",
  chapter1: "musicMapAntnest",
  chapter2: "musicMapForest",
  chapter3: "musicMapPicnic",
  chapter4: "musicMapPond",
  chapter5: "musicMapCellar",
  chapter6: "musicMapGreenhouse",
  chapter7: "musicMapSunflowers",
  chapter8: "musicMapCave",
  chapter9: "musicMapAutumn",
} as const satisfies Record<PartId, SoundName>;

/** The music of the menus, and of a shower of rain in a fight. */
export const MENU_MUSIC = ["musicMenu", "musicRain"] as const;

/** The music outside of the fight: the menus, the maps, and a shower of rain in a fight. */
export const OTHER_MUSIC = [...MENU_MUSIC, ...Object.values(MAP_MUSIC)] as const;
export type OtherPiece = (typeof OTHER_MUSIC)[number];

/** All pieces of music of the game. */
export const MUSIC = [
  ...OTHER_MUSIC,
  ...Object.values(FIGHT_MUSIC),
  ...Object.values(FIGHT_VARIATIONS).flat(),
  ...Object.values(BOSS_MUSIC),
] as const;

/** One piece of music of the game. */
export type MusicPiece = (typeof MUSIC)[number];
