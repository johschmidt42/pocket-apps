import { useEffect, type RefObject } from "react";
import type { Game, GameInfo } from "../game/game.ts";
import {
  firstPad,
  inUse,
  menuDirection,
  pressedSince,
  readPad,
  type Direction,
} from "../game/gamepad.ts";
import { nextBox } from "./next-box.ts";

/** The things of a menu that a gamepad can choose. */
const CHOOSABLE =
  "button:not([disabled]), [role='button'], [role='slider'], a[href], select, input";

/**
 * What the focus of the gamepad does not reach: an area for the mouse and the keyboard only, and a button that has its own
 * button on the gamepad (`data-pad-key`: Back, the arrows of the map; the user, 2026-12-22).
 */
const NO_PAD = "[data-no-pad], [data-pad-key]";

/** A held direction moves the focus again after this time, and then after each `REPEAT_MILLISECONDS`. */
const FIRST_REPEAT_MILLISECONDS = 420;
const REPEAT_MILLISECONDS = 150;

/** The parts of the game that the menu of the gamepad needs. */
export type MenuGame = { info: () => Pick<GameInfo, "screen" | "device"> } & Pick<
  Game,
  "resume" | "gamepadUsed"
>;

/**
 * Lets the player use the menus with a gamepad. The cross or the left stick moves the focus to the next button in its
 * direction. A presses the button with the focus; with no focus, it presses the main button of the screen, or else
 * gives the focus to the first button. While the player uses the gamepad, the main button of a new screen gets the focus
 * at once (the end of a level: Continue), so that the player sees what A does. Start does the same as the Enter key. B does the same as the Esc key (one step
 * back), and in the pause it goes on. LB and RB open the tab before or after the open one (the settings, the setup:
 * the user, 2026-12-21), and on the map the part before or after. View opens the gear and closes it (the user, 2026-12-22). With the focus on the open tab, left and right do it too. Left and right move a slider with the focus (the volume), not the focus. In a
 * running game, the controls take the gamepad (`controls.ts`), and this does nothing.
 *
 * While the player uses the gamepad, the field has the attribute `data-pad`: the field hides the pointer of the mouse
 * (the user's wish, 2026-12-21, for the full screen). A move of the mouse or of the touchpad shows it again.
 */
export function useGamepadMenu(game: MenuGame | null, field: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    if (game === null) return;
    let frame = 0;
    // A button that is held when the menu starts is no press.
    let before = readPad(firstPad());
    let held: Direction | null = null;
    let repeatAt = 0;
    let wasPlaying = false;
    /** LB or RB opened a page whose tab the gamepad does not reach: the next step gives the focus to a thing on it. */
    let turned = false;
    // A move of the mouse shows the pointer again. The browser also sends a move without a distance when the page
    // under a still pointer changes: that one does not count.
    const onPointerMove = (event: PointerEvent) => {
      if (event.movementX !== 0 || event.movementY !== 0) delete field.current?.dataset.pad;
    };
    window.addEventListener("pointermove", onPointerMove);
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
      if (inUse(pad)) {
        game.gamepadUsed();
        root.dataset.pad = "";
      }
      if (turned) focusPage(root);
      turned = false;
      if (game.info().device === "gamepad" && focusedIn(root) === null) focusMain(root);
      if (pressed.has("a")) pressFocused(root);
      if (pressed.has("lb") && !pressPadKey(root, "lb")) turned = switchTab(root, -1);
      if (pressed.has("rb") && !pressPadKey(root, "rb")) turned = switchTab(root, 1);
      if (pressed.has("view")) {
        if (game.info().screen === "gear") sendKey("Escape");
        else root.querySelector<HTMLElement>("[data-gear] button")?.click();
      }
      if (pressed.has("start")) sendKey("Enter");
      if (pressed.has("b")) {
        if (game.info().screen === "paused") game.resume();
        else sendKey("Escape");
      }
      const direction = menuDirection(pad);
      if (direction !== held) {
        held = direction;
        repeatAt = now + FIRST_REPEAT_MILLISECONDS;
        if (direction !== null) move(root, direction);
      } else if (direction !== null && now >= repeatAt) {
        repeatAt = now + REPEAT_MILLISECONDS;
        move(root, direction);
      }
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [game, field]);
}

/**
 * Opens the tab before (-1) or after (1) the open one, in the first row of tabs that the player can see. After the last
 * tab comes the first. The tab gets the focus: a tab opens when it gets the focus (`radix-ui`), and the next direction
 * goes from there into its content. True if the gamepad does not reach the tabs (the workshop; the user, 2026-12-23): then the focus
 * has to go on to the page.
 */
function switchTab(root: HTMLElement, step: -1 | 1): boolean {
  const list = [...root.querySelectorAll<HTMLElement>("[role='tablist']")].find((element) => {
    const box = element.getBoundingClientRect();
    return box.width > 0 && box.height > 0;
  });
  if (list === undefined) return false;
  const tabs = [...list.querySelectorAll<HTMLElement>("[role='tab']:not([disabled])")];
  const open = tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
  tabs[(open + step + tabs.length) % tabs.length]?.focus({ focusVisible: true });
  return list.closest(NO_PAD) !== null;
}

/** Gives the focus to the first thing on the open page of the tabs. A page without a thing leaves it to the main button. */
function focusPage(root: HTMLElement): void {
  const page = root.querySelector<HTMLElement>("[role='tabpanel'][data-state='active']");
  if (page !== null) choosables(page)[0]?.focus({ focusVisible: true });
}

/** Presses the button of the screen that belongs to this button of the gamepad. False if the screen has none. */
function pressPadKey(root: HTMLElement, key: "lb" | "rb"): boolean {
  const button = root.querySelector<HTMLElement>(`[data-pad-key="${key}"]:not([disabled])`);
  button?.click();
  return button !== null;
}

/** The keys of the keyboard that move a slider, for each direction to the side. */
const SLIDER_KEYS: Partial<Record<Direction, string>> = { left: "ArrowLeft", right: "ArrowRight" };

/** A direction of the gamepad: to the side, it moves a slider with the focus. Else it moves the focus. */
function move(root: HTMLElement, direction: Direction): void {
  const focused = focusedIn(root);
  const key = SLIDER_KEYS[direction];
  if (focused?.getAttribute("role") === "slider" && key !== undefined) {
    // The slider answers the arrow keys, as with the keyboard.
    focused.dispatchEvent(new KeyboardEvent("keydown", { key, code: key, bubbles: true }));
    return;
  }
  moveFocus(root, direction);
}

/** The key event of a key on the keyboard: the menus answer the Enter key and the Esc key (`overlay.tsx`). */
function sendKey(key: "Enter" | "Escape"): void {
  window.dispatchEvent(new KeyboardEvent("keydown", { key, code: key }));
}

/**
 * The choosable things of the menu that the player can see now. An area with `data-no-pad` is only for the mouse and the
 * keyboard: the buttons in the corner (the user, 2026-12-22).
 */
function choosables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(CHOOSABLE)].filter((element) => {
    const box = element.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && element.closest(NO_PAD) === null;
  });
}

/** The thing with the focus, if it is in the menu and the gamepad can choose it. */
function focusedIn(root: HTMLElement): HTMLElement | null {
  const focused = document.activeElement;
  return focused instanceof HTMLElement &&
    focused !== root &&
    root.contains(focused) &&
    focused.closest(NO_PAD) === null
    ? focused
    : null;
}

/** Gives the focus to the main button of the screen, if it has one and the player can see it. */
function focusMain(root: HTMLElement): void {
  const main = root.querySelector<HTMLElement>("[data-main]:not([disabled])");
  const box = main?.getBoundingClientRect();
  if (main === null || box === undefined || box.width === 0 || box.height === 0) return;
  main.focus({ focusVisible: true });
}

/** Presses the thing with the focus. With no focus, presses the main button, or gives the focus to the first thing. */
function pressFocused(root: HTMLElement): void {
  const focused = focusedIn(root);
  if (focused !== null) {
    focused.click();
    return;
  }
  const all = choosables(root);
  const main = all.find((element) => element.dataset.main !== undefined);
  if (main === undefined) all[0]?.focus({ focusVisible: true });
  else main.click();
}

/**
 * True if the focus can go from one thing to the other one. A tab opens as soon as it has the focus. Thus the way up from the
 * things of a page goes only to its own tab: the tab over a thing would open another page by mistake. From a tab, left and
 * right go to the tabs beside it (the user, 2026-12-22).
 */
function canMove(from: HTMLElement, to: HTMLElement, direction: Direction): boolean {
  const toTab = to.getAttribute("role") === "tab";
  const alongTabs =
    from.getAttribute("role") === "tab" && (direction === "left" || direction === "right");
  return alongTabs ? toTab : !toTab || to.getAttribute("aria-selected") === "true";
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
  const others = all.filter(
    (element) => element !== focused && canMove(focused, element, direction),
  );
  const index = nextBox(
    focused.getBoundingClientRect(),
    others.map((element) => element.getBoundingClientRect()),
    direction,
  );
  others[index]?.focus({ focusVisible: true });
}
