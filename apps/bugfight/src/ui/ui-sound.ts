import { createContext, useContext } from "react";
import type { SoundName } from "../content/sounds.ts";

/**
 * The sounds of the menus: a click, a choice, back, the start of a game, and the sounds of the screens after a level.
 * The game stage gives a function that plays the chosen candidate of a sound. Without it, as in a unit test, the menus
 * are silent.
 */
export const UiSoundContext = createContext<(name: SoundName) => void>(() => undefined);

/** The function that plays a sound of the menus. */
export function useUiSound(): (name: SoundName) => void {
  return useContext(UiSoundContext);
}
