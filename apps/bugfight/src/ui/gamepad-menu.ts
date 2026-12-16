import { useEffect, type RefObject } from "react";
import type { GameInfo } from "../game/game.ts";
import {
  firstPad,
  IDLE_PAD,
  menuDirection,
  nextBox,
  pressedSince,
  readPad,
  type Direction,
} from "../game/gamepad.ts";

/** The things of a menu that a gamepad can choose. */
const CHOOSABLE = "button:not([disabled]), [role='button'], a[href], select, input";

/** A held direction moves the focus again after this time, and then after each `REPEAT_MILLISECONDS`. */
const FIRST_REPEAT_MILLISECONDS = 420;
const REPEAT_MILLISECONDS = 150;

/**
 * Lets the player use the menus with a gamepad. The cross or the left stick moves the focus to the next button in its
 * direction. A presses the button with the focus; with no focus, it does what the Enter key does (the main button of
 * the screen). Start does the same as the Enter key, and B the same as the Esc key (one step back). In a running game,
 * the controls take the gamepad (`controls.ts`), and this does nothing.
 */
export function useGamepadMenu(
  game: { info: () => Pick<GameInfo, "screen"> } | null,
  field: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    if (game === null) return;
    let frame = 0;
    let before = IDLE_PAD;
    let held: Direction | null = null;
    let repeatAt = 0;
    let wasPlaying = false;
    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      const pad = readPad(firstPad());
      const pressed = pressedSince(pad, before);
      before = pad;
      const root = field.current;
      const playing = game.info().screen === "playing";
      // The press that ended the game (Start: pause) is not also a press in the menu (Start: go on).
      const justStopped = wasPlaying;
      wasPlaying = playing;
      if (root === null || playing || justStopped) {
        held = null;
        return;
      }
      if (pressed.has("a")) pressFocused(root);
      if (pressed.has("start")) sendKey("Enter");
      if (pressed.has("b")) sendKey("Escape");
      const direction = menuDirection(pad);
      if (direction !== held) {
        held = direction;
        repeatAt = now + FIRST_REPEAT_MILLISECONDS;
        if (direction !== null) moveFocus(root, direction);
      } else if (direction !== null && now >= repeatAt) {
        repeatAt = now + REPEAT_MILLISECONDS;
        moveFocus(root, direction);
      }
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [game, field]);
}

/** The key event of a key on the keyboard: the menus answer the Enter key and the Esc key (`overlay.tsx`). */
function sendKey(key: "Enter" | "Escape"): void {
  window.dispatchEvent(new KeyboardEvent("keydown", { key, code: key }));
}

/** The choosable things of the menu that the player can see now. */
function choosables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(CHOOSABLE)].filter((element) => {
    const box = element.getBoundingClientRect();
    return box.width > 0 && box.height > 0;
  });
}

/** The thing with the focus, if it is in the menu. */
function focusedIn(root: HTMLElement): HTMLElement | null {
  const focused = document.activeElement;
  return focused instanceof HTMLElement && focused !== root && root.contains(focused)
    ? focused
    : null;
}

function pressFocused(root: HTMLElement): void {
  const focused = focusedIn(root);
  if (focused === null) sendKey("Enter");
  else focused.click();
}

/**
 * Moves the focus to the next thing in the direction. With no focus, the first press gives the focus to the main button
 * of the screen, or else to the first thing.
 */
function moveFocus(root: HTMLElement, direction: Direction): void {
  const all = choosables(root);
  const focused = focusedIn(root);
  if (focused === null) {
    const main = all.find((element) => element.dataset.main !== undefined) ?? all[0];
    main?.focus({ focusVisible: true });
    return;
  }
  const others = all.filter((element) => element !== focused);
  const index = nextBox(
    focused.getBoundingClientRect(),
    others.map((element) => element.getBoundingClientRect()),
    direction,
  );
  others[index]?.focus({ focusVisible: true });
}
