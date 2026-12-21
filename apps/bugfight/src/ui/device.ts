import { createContext, useContext } from "react";
import type { Device } from "../game/controls.ts";

/**
 * The device that the player uses now: the mouse and the keys, or a gamepad. The overlay gives it. The menus show the
 * buttons of the gamepad (B for back, LB and RB for the tabs) only while the player uses a gamepad (the user,
 * 2026-12-21). Without it, as in a unit test, the mouse.
 */
export const DeviceContext = createContext<Device>("mouse");

/** True while the player uses a gamepad. */
export function useGamepad(): boolean {
  return useContext(DeviceContext) === "gamepad";
}
