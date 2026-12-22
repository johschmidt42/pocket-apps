/**
 * The screen that the game shows. The sim runs only in "playing".
 * - "title": the name of the game, "Campaign", "Free Play" and "Settings".
 * - "campaign": the map of the campaign: the levels that the player won, the next level, and the button that starts
 *   a level.
 * - "setup": the choice of the next game of the free play (the location and the enemies), and the button that starts
 *   it.
 * - "specials", "talismans", "parts": the choices of the free play, from the setup: the special weapon, the talismans,
 *   and the way and the step of each part of the "Kernspucker".
 * - "settings": the settings in tabs: the game, the sound, the picture, the extras (the ways to the figures, the
 *   overview, the music page and the sound lab) and the save game.
 * - "figures": the figures of the game in 3D.
 * - "catalog": the overview of all upgrades, special weapons and talismans.
 * - "sounds": the sound lab: the candidates of the sounds of the game.
 * - "music": the music page: each piece of music of the game, and where it plays.
 * - "benchmark": the choice of the fights that measure this device (`self-test.ts`), from the tab of the picture.
 * - "gear": the gear of Seven, from the map or from a workshop: he changes the ways, the special weapons and the talismans that he owns.
 *   From a game or its pause, the player only looks at it.
 * - "workshop": the workshop of the mechanic, after Seven flew to her shop: the player buys upgrades.
 */
export type Screen =
  | "title"
  | "campaign"
  | "setup"
  | "specials"
  | "talismans"
  | "parts"
  | "settings"
  | "figures"
  | "catalog"
  | "sounds"
  | "music"
  | "benchmark"
  | "playing"
  | "gear"
  | "workshop"
  | "paused"
  | "won"
  | "lost";

/**
 * The screens that cover the whole field with a painted picture of their own: the title, the map and the settings. Behind them, the
 * game moves its 3D scene on, but it does not draw it: a picture that nobody sees cost about 345 draw calls per frame,
 * time of the graphics chip, and the battery of a tablet (measured 2026-12-18). A screen that shows the 3D scene through
 * a part of it must not be in this list. The map covers the field only with a painted picture (`PARTS_WITHOUT_PICTURE`).
 */
export const COVERING_SCREENS: readonly Screen[] = ["title", "campaign", "settings"];

/**
 * What can change the screen.
 * - "campaign", "setup", "settings": the three buttons of the title.
 * - "map": back to the map of the campaign, from the pause, after a level, or out of the workshop.
 * - "shop": Seven is at the shop of the mechanic: the workshop opens.
 * - "leave": out of the workshop, the journey goes on (the setting "One flight"): the game runs again.
 * - "figures", "catalog", "sounds", "music", "benchmark": the buttons of the settings that open the figures, the
 *   overview, the sound lab, the music page and the benchmark.
 * - "specials", "talismans", "parts": the buttons of the setup that open the special weapon, the talismans and the parts
 *   of the "Kernspucker" in the free play.
 * - "gear": the button of the map, of a workshop and of the pause that opens the gear of Seven, or the button View of a
 *   gamepad in a game. "bench": back from it to the workshop. "halt": back to the pause. "fly": back to the game.
 * - "back": one step back in the menus: to the title, from the figures, the overview, the sound lab, the music page or
 *   the benchmark to the settings, or from the gear to the map.
 * - "start": the button of the setup or of the map. "again": the button after a game. Both start a new game.
 * - "pause", "resume": the Esc key and the button of the pause.
 * - "quit": back to the title, from the pause or after a game.
 * - "win", "lose": the game is over.
 */
export type FlowEvent =
  | "campaign"
  | "map"
  | "setup"
  | "specials"
  | "talismans"
  | "parts"
  | "settings"
  | "figures"
  | "catalog"
  | "sounds"
  | "music"
  | "benchmark"
  | "back"
  | "start"
  | "pause"
  | "resume"
  | "quit"
  | "win"
  | "lose"
  | "again"
  | "shop"
  | "leave"
  | "gear"
  | "bench"
  | "halt"
  | "fly";

/** The next screen after an event. An event that does not fit the screen changes nothing. */
export function nextScreen(screen: Screen, event: FlowEvent): Screen {
  const over = screen === "won" || screen === "lost";
  switch (event) {
    case "campaign":
      return screen === "title" ? "campaign" : screen;
    case "map":
      return screen === "paused" || screen === "workshop" || over ? "campaign" : screen;
    case "shop":
      return screen === "playing" ? "workshop" : screen;
    case "leave":
      return screen === "workshop" ? "playing" : screen;
    case "setup":
      // After a game of the free play, the setup comes back with its settings (the user, 2026-12-17). The pause of
      // the free play goes there too (the user, 2026-12-21): the game ends.
      return screen === "title" || screen === "paused" || over ? "setup" : screen;
    case "specials":
    case "talismans":
    case "parts":
      return screen === "setup" ? event : screen;
    case "settings":
      return screen === "title" ? "settings" : screen;
    case "figures":
      return screen === "settings" ? "figures" : screen;
    case "catalog":
      return screen === "settings" ? "catalog" : screen;
    case "sounds":
      return screen === "settings" ? "sounds" : screen;
    case "music":
      return screen === "settings" ? "music" : screen;
    case "benchmark":
      return screen === "settings" ? "benchmark" : screen;
    case "gear":
      return screen === "campaign" ||
        screen === "workshop" ||
        screen === "playing" ||
        screen === "paused"
        ? "gear"
        : screen;
    case "bench":
      return screen === "gear" ? "workshop" : screen;
    case "halt":
      return screen === "gear" ? "paused" : screen;
    case "fly":
      return screen === "gear" ? "playing" : screen;
    case "back":
      if (screen === "gear") return "campaign";
      if (screen === "specials" || screen === "talismans" || screen === "parts") return "setup";
      if (
        screen === "figures" ||
        screen === "catalog" ||
        screen === "sounds" ||
        screen === "music" ||
        screen === "benchmark"
      ) {
        return "settings";
      }
      return screen === "setup" || screen === "settings" || screen === "campaign"
        ? "title"
        : screen;
    case "start":
      return screen === "setup" || screen === "campaign" ? "playing" : screen;
    case "pause":
      return screen === "playing" ? "paused" : screen;
    case "resume":
      return screen === "paused" ? "playing" : screen;
    case "quit":
      return screen === "paused" || over ? "title" : screen;
    case "win":
      return screen === "playing" ? "won" : screen;
    case "lose":
      return screen === "playing" ? "lost" : screen;
    case "again":
      return over ? "playing" : screen;
  }
}
