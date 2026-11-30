/**
 * The screen that the game shows. The sim runs only in "playing".
 * - "title": the name of the game, "Start" and "Settings".
 * - "setup": the choice of the next game (the location and the enemies), and the button that starts it.
 * - "settings": the language and the way to the figures.
 * - "figures": the figures of the game in 3D.
 */
export type Screen =
  "title" | "setup" | "settings" | "figures" | "playing" | "paused" | "won" | "lost";

/**
 * What can change the screen.
 * - "setup", "settings": the two buttons of the title.
 * - "figures": the button of the settings that opens the figures.
 * - "back": one step back in the menus: to the title, or from the figures to the settings.
 * - "start": the button of the setup. "again": the button after a game. Both start a new game.
 * - "pause", "resume": the Esc key and the button of the pause.
 * - "quit": back to the title, from the pause or after a game.
 * - "win", "lose": the game is over.
 */
export type FlowEvent =
  | "setup"
  | "settings"
  | "figures"
  | "back"
  | "start"
  | "pause"
  | "resume"
  | "quit"
  | "win"
  | "lose"
  | "again";

/** The next screen after an event. An event that does not fit the screen changes nothing. */
export function nextScreen(screen: Screen, event: FlowEvent): Screen {
  const over = screen === "won" || screen === "lost";
  switch (event) {
    case "setup":
      return screen === "title" ? "setup" : screen;
    case "settings":
      return screen === "title" ? "settings" : screen;
    case "figures":
      return screen === "settings" ? "figures" : screen;
    case "back":
      if (screen === "figures") return "settings";
      return screen === "setup" || screen === "settings" ? "title" : screen;
    case "start":
      return screen === "setup" ? "playing" : screen;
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
