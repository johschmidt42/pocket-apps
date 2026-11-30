import { cn } from "@pocket-apps/ui/lib/utils";
import { ACTION_FONT } from "./action-font.ts";

/**
 * The look of one item of a choice in the menus of the game, for example "Ants" or "Pond", and of the button for the
 * full screen: slanted dark items with an orange border. The item that is on has the colors of the main button of
 * the game. Each use adds its own size, border width and round corners.
 * The colors are fixed, as the colors of the picture are.
 */
export const CHOICE_ITEM =
  "h-auto -skew-x-6 border-[#ff9a1f] bg-[rgb(8_14_10/0.62)] text-[#f4f7ee] italic hover:bg-[rgb(8_14_10/0.8)] hover:text-[#ffd83a] data-[state=on]:bg-[linear-gradient(180deg,#ffe45c,#ff9a1f)] data-[state=on]:text-[#1a0508]";

/** The panel of a menu (the setup, the settings, the gallery): dark glass with an orange border. */
export const MENU_PANEL =
  "flex flex-col gap-[1.1cqw] rounded-[1.2cqw] border-[0.15cqw] border-[#ff9a1f] bg-[rgb(8_14_10/0.8)] p-[1.6cqw] text-[#f4f7ee]";

/** The small label over a group of buttons in a menu panel. It has no extra line height: the gap under it is the room. */
export const MENU_LABEL = cn(
  ACTION_FONT,
  "text-[1cqw] leading-none tracking-[0.3em] text-[#b9c4b0]",
);

/** One item of a choice or one small button in a menu panel. */
export const MENU_ITEM = cn(
  CHOICE_ITEM,
  "rounded-[0.6cqw] border-[0.12cqw] px-[0.8cqw] py-[0.35cqw] text-[1.25cqw]",
);
