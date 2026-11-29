import type { Language } from "@pocket-apps/core/language";
import { createContext, useContext } from "react";

/** The numbers of stones in one shot that have a name. */
export type ShotStones = 2 | 3 | 4;

/** True if a shot with this number of stones has a name. */
export function isShotStones(stones: number): stones is ShotStones {
  return stones === 2 || stones === 3 || stones === 4;
}

/** The names of a shot with 2, 3 and 4 stones. */
const SHOTS_ENGLISH: Record<ShotStones, string> = {
  2: "Double shot",
  3: "Triple shot",
  4: "Quad shot",
};

const SHOTS_GERMAN: Record<ShotStones, string> = {
  2: "Doppelschuss",
  3: "Dreifachschuss",
  4: "Vierfachschuss",
};

/** All texts of the game in English. English is the default language of the game. */
const ENGLISH = {
  // The title and the menus.
  tagline: "Seven spots. Zero mercy.",
  start: "Start",
  enemies: "Enemies",
  enemyAnts: "Ants",
  enemyMosquitoes: "Mosquitoes",
  enemyCaterpillars: "Caterpillars",
  enemyEarwigs: "Earwigs",
  enemyBeetles: "Rhino Beetles",
  enemyBombardiers: "Bombardiers",
  enemyAll: "All",
  scene: "Scene",
  sceneGarden: "Garden",
  scenePond: "Pond",
  controls: "Mouse: fly · Left click: fire · Wheel, 1 or 2: switch weapon · Esc: pause",
  pause: "Paused",
  resume: "Resume",
  mainMenu: "Main menu",
  won: "Victory",
  lost: "Game Over",
  lostLine: "Seven spots. All gone.",
  again: "Play again",
  pollenCollected: (score: number) => `Pollen collected: ${String(score)}`,
  language: "Language",
  fullscreen: "Fullscreen",
  exitFullscreen: "Exit fullscreen",
  noWebGlTitle: "The game needs WebGL 2",
  noWebGlText:
    "Your browser can't render the game. Open this page in an up-to-date Chrome or Edge.",

  // The cockpit.
  lives: (spots: number, all: number) => `Lives: ${String(spots)} of ${String(all)} spots`,
  seedsLeft: (seeds: number, all: number) => `Seeds: ${String(seeds)} of ${String(all)}`,
  tankPressure: "Tank pressure",
  gaugeGas: "GAS",
  gaugeEmpty: "EMPTY",
  tankEmpty: "Tank empty",
  reloading: "Reloading",
  weaponSeeds: "Seeds",
  weaponGas: "Gas",
  level: "Level",
  firePower: (level: number, all: number) => `Firepower: level ${String(level)} of ${String(all)}`,
  score: (score: number) => `Pollen: ${String(score)}`,

  // The words for a new level.
  shots: SHOTS_ENGLISH,
  moreSeeds: "More seeds",
  strongerSeeds: "Stronger seeds",
  gasStreams: (count: number) => `${String(count)} gas streams`,

  // The debug panel.
  debugFramesPerSecond: "Frames per second",
  debugPuffs: "Gas clouds",
  debugEnemies: "Enemies",
  debugDrops: "Drops",
  debugPointer: "Mouse pointer",
  debugLocked: "locked",
  debugFree: "free",
  debugHitAreas: "Show hitboxes",
  debugImmortal: "God mode",
  debugTime: "Time",
  debugFirePower: "Firepower",
  debugOneTick: "Step one tick",
  debugPauseFirst: "For the buttons: pause with Esc first.",
};

/** The texts of the game. Each language has all of them. */
export type Texts = typeof ENGLISH;

const GERMAN: Texts = {
  tagline: "Sieben Punkte. Null Gnade.",
  start: "Start",
  enemies: "Gegner",
  enemyAnts: "Ameisen",
  enemyMosquitoes: "Mücken",
  enemyCaterpillars: "Raupen",
  enemyEarwigs: "Ohrwürmer",
  enemyBeetles: "Nashornkäfer",
  enemyBombardiers: "Bombardierkäfer",
  enemyAll: "Alle",
  scene: "Szene",
  sceneGarden: "Garten",
  scenePond: "Teich",
  controls: "Maus: fliegen · Linke Taste: Waffe · Mausrad, 1 oder 2: Waffe wechseln · Esc: Pause",
  pause: "Pause",
  resume: "Weiter",
  mainMenu: "Hauptmenü",
  won: "Gewonnen",
  lost: "Verloren",
  lostLine: "Sieben Punkte. Alle weg.",
  again: "Nochmal",
  pollenCollected: (score) => `Pollen gesammelt: ${String(score)}`,
  language: "Sprache",
  fullscreen: "Vollbild",
  exitFullscreen: "Vollbild beenden",
  noWebGlTitle: "Das Spiel braucht WebGL 2",
  noWebGlText:
    "Dein Browser kann das Bild des Spiels nicht zeichnen. Öffne die Seite in einem aktuellen Chrome oder Edge.",

  lives: (spots, all) => `Leben: ${String(spots)} von ${String(all)} Punkten`,
  seedsLeft: (seeds, all) => `Kerne: ${String(seeds)} von ${String(all)}`,
  tankPressure: "Druck im Tank",
  gaugeGas: "GAS",
  gaugeEmpty: "LEER",
  tankEmpty: "Tank leer",
  reloading: "Lädt nach",
  weaponSeeds: "Kerne",
  weaponGas: "Gas",
  level: "Stufe",
  firePower: (level, all) => `Feuerkraft: Stufe ${String(level)} von ${String(all)}`,
  score: (score) => `Pollen: ${String(score)}`,

  shots: SHOTS_GERMAN,
  moreSeeds: "Mehr Kerne",
  strongerSeeds: "Stärkere Kerne",
  gasStreams: (count) => `${String(count)} Gasstrahlen`,

  debugFramesPerSecond: "Bilder pro Sekunde",
  debugPuffs: "Gaswolken",
  debugEnemies: "Gegner",
  debugDrops: "Tropfen",
  debugPointer: "Mauszeiger",
  debugLocked: "gefangen",
  debugFree: "frei",
  debugHitAreas: "Trefferzonen zeigen",
  debugImmortal: "Unverwundbar",
  debugTime: "Zeit",
  debugFirePower: "Feuerkraft",
  debugOneTick: "Ein Tick weiter",
  debugPauseFirst: "Für die Knöpfe: zuerst mit Esc pausieren.",
};

/** The default language of the game. */
export const DEFAULT_LANGUAGE: Language = "en";

export const TEXTS: Record<Language, Texts> = { en: ENGLISH, de: GERMAN };

/** The name of each language in the language itself, for the language switch. */
export const LANGUAGE_NAMES: Record<Language, string> = { en: "English", de: "Deutsch" };

/** The texts of the language that the player picked. A component alone, as in a unit test, gets the default language. */
export const TextsContext = createContext<Texts>(TEXTS[DEFAULT_LANGUAGE]);

export function useTexts(): Texts {
  return useContext(TextsContext);
}
