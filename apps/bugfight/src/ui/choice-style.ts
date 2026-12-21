import { cn } from "@pocket-apps/ui/lib/utils";
import { ACTION_FONT } from "./action-font.ts";
import { DARK_WOOD, NAILS } from "./wood-style.ts";

/**
 * The look of one item of a choice in the menus of the game, for example "Ants" or "Pond", and of the button for the
 * full screen: slanted dark items with an orange border. The item that is on has the colors of the main button of
 * the game. Each use adds its own size, border width and round corners.
 * The colors are fixed, as the colors of the picture are.
 */
// The selected state has the layer of `GOLD_WOOD`: change both together.
export const CHOICE_ITEM = cn(
  DARK_WOOD,
  "h-auto -skew-x-6 text-[#f4f7ee] italic hover:text-[#ffd83a] hover:brightness-125 data-[state=on]:[background-image:linear-gradient(180deg,#ffe45c,#ff9a1f),url(/src/ui/wood/plank.webp)] data-[state=on]:text-[#1a0508] data-[state=on]:[background-blend-mode:overlay,normal]",
);

/** The panel of a menu (the setup, the settings, the gallery): a board of dark wood with a nail in each corner. */
export const MENU_PANEL = cn(
  DARK_WOOD,
  NAILS,
  "flex flex-col gap-[1.1cqw] rounded-[1.2cqw] border-[0.22cqw] p-[1.6cqw] text-[#f4f7ee]",
);

/**
 * The content of a menu panel that can scroll. The panel itself does not scroll: its board of wood stays in place.
 * The content covers the whole board (the negative margin is the padding of the panel) and keeps the same gaps.
 */
export const MENU_SCROLL =
  "-m-[1.6cqw] flex min-h-0 flex-1 flex-col gap-[1.1cqw] overflow-y-auto p-[1.6cqw] [scrollbar-width:none]";

/** The small label over a group of buttons in a menu panel. It has no extra line height: the gap under it is the room. */
export const MENU_LABEL = cn(
  ACTION_FONT,
  // A warm cream: the color of light wood, readable on the dark boards.
  "text-[1cqw] leading-none tracking-[0.3em] text-[#e6d2ad]",
);

/**
 * The heading of a part of a menu panel with several groups of buttons (the setup: the location, the gear and the
 * enemies; the user, 2026-12-21: the setup had no clear order). Larger than `MENU_LABEL` and orange: the labels of
 * its groups stay small and cream.
 */
export const SECTION_LABEL = cn(
  ACTION_FONT,
  "text-[1.3cqw] leading-none tracking-[0.2em] text-[#ffb02e] [text-shadow:0_0.1cqw_0_#1a0508]",
);

/** One item of a choice or one small button in a menu panel. */
export const MENU_ITEM = cn(
  CHOICE_ITEM,
  "rounded-[0.6cqw] border-[0.12cqw] px-[0.8cqw] py-[0.35cqw] text-[1.25cqw]",
);

/** A short text that explains a setting, next to it or under it (the settings): cream, and large enough to read. */
export const SETTING_INFO = "text-[1.3cqw] leading-snug text-[#e6d2ad]";
