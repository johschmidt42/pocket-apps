import { cn } from "@pocket-apps/ui/lib/utils";
import type { ReactNode } from "react";
import { DARK_WOOD } from "./wood-style.ts";
import { PercentText } from "./percent-text.tsx";

/**
 * The point of the board under the middle of each item, for a row of 2, 3, 4, 5, 6, 8 or 12 items (the columns of
 * `MenuChoice`), or of 15 (the talismans). The gaps of the grid are small: the point is a little off at most.
 */
const POINTS = {
  2: ["left-1/4", "left-3/4"],
  3: ["left-[16.67%]", "left-1/2", "left-[83.33%]"],
  4: ["left-[12.5%]", "left-[37.5%]", "left-[62.5%]", "left-[87.5%]"],
  5: ["left-[10%]", "left-[30%]", "left-1/2", "left-[70%]", "left-[90%]"],
  6: ["left-[8.33%]", "left-1/4", "left-[41.67%]", "left-[58.33%]", "left-3/4", "left-[91.67%]"],
  8: [
    "left-[6.25%]",
    "left-[18.75%]",
    "left-[31.25%]",
    "left-[43.75%]",
    "left-[56.25%]",
    "left-[68.75%]",
    "left-[81.25%]",
    "left-[93.75%]",
  ],
  12: [
    "left-[4.17%]",
    "left-[12.5%]",
    "left-[20.83%]",
    "left-[29.17%]",
    "left-[37.5%]",
    "left-[45.83%]",
    "left-[54.17%]",
    "left-[62.5%]",
    "left-[70.83%]",
    "left-[79.17%]",
    "left-[87.5%]",
    "left-[95.83%]",
  ],
  15: [
    "left-[3.33%]",
    "left-[10%]",
    "left-[16.67%]",
    "left-[23.33%]",
    "left-[30%]",
    "left-[36.67%]",
    "left-[43.33%]",
    "left-[50%]",
    "left-[56.67%]",
    "left-[63.33%]",
    "left-[70%]",
    "left-[76.67%]",
    "left-[83.33%]",
    "left-[90%]",
    "left-[96.67%]",
  ],
} as const;

/**
 * In a row of 15 (the talismans), the board of an item in the middle third is under its item. The board must stay inside
 * the menu panel.
 */
const MIDDLE_BOARDS = [
  "left-[36.67%] -translate-x-1/2",
  "left-[43.33%] -translate-x-1/2",
  "left-1/2 -translate-x-1/2",
  "left-[56.67%] -translate-x-1/2",
  "left-[63.33%] -translate-x-1/2",
] as const;

/**
 * Where the board is, from the row of the items:
 * - `side`: under the row, or over it (a row at the bottom of the panel).
 * - `align`: the board starts at the left edge of the row, ends at its right edge, or (only in a row of 15) follows the
 *   item: at the left edge under the first five, under its item for the middle five, at the right edge under the last five.
 *   The menu panel cuts what sticks out of it: choose the side of the panel.
 */
export type TipPlace = { side: "below" | "above"; align: "left" | "right" | "item" };

/**
 * The tip of an item in a menu: a board of dark wood next to the row, with the picture of the item, its name and what it
 * does (the user, 2026-12-17: the tooltip of the browser looked poor). Put it in an element with `relative` around the
 * row and its label: the board over the row is then over the label too. It is only for the eyes: give the text to a screen reader as the description of the item.
 */
export function ItemTip({
  icon,
  name,
  text,
  index,
  columns,
  place,
  socket,
}: {
  /** The shapes of the picture of the item, in a box of 40 by 40 units. Without a picture, the board has no circle. */
  icon?: ReactNode;
  name: string;
  text: string;
  /** The place of the item in its row, from 0. */
  index: number;
  columns: keyof typeof POINTS;
  place: TipPlace;
  /** The circle of the picture: light for the talismans (as on the belt), dark for the pictures of the menu items. */
  socket: "light" | "dark";
}) {
  const points: readonly string[] = POINTS[columns];
  const below = place.side === "below";
  const board =
    place.align === "left"
      ? "left-0"
      : place.align === "right"
        ? "right-0"
        : index < 5
          ? "left-0"
          : (MIDDLE_BOARDS[index - 5] ?? "right-0");
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-x-0 z-20",
        below ? "top-full" : "bottom-full",
      )}
    >
      {/* The point of the board shows the item. */}
      <span
        className={cn(
          "absolute size-[1.1cqw] -translate-x-1/2 rotate-45 border-[#ffc933] bg-[#3a2212]",
          below
            ? "top-[0.25cqw] border-t-[0.15cqw] border-l-[0.15cqw]"
            : "bottom-[0.25cqw] border-r-[0.15cqw] border-b-[0.15cqw]",
          points[index],
        )}
      />
      <div
        key={name}
        className={cn(
          DARK_WOOD,
          "absolute flex w-[26cqw] animate-in items-center gap-[0.9cqw] rounded-[0.7cqw] border-[0.15cqw] border-[#ffc933] px-[0.9cqw] py-[0.7cqw] duration-150 zoom-in-95 fade-in",
          below ? "top-[0.8cqw]" : "bottom-[0.8cqw]",
          board,
        )}
      >
        {icon !== undefined && (
          <span
            className={cn(
              "grid size-[3.4cqw] shrink-0 place-items-center rounded-full border-[0.18cqw] border-[#ffc933] shadow-[0_0_0.8cqw_#ffc933]",
              socket === "light" ? "bg-[#f8ecd0]" : "bg-[#24140a]",
            )}
          >
            <svg viewBox="0 0 40 40" className="size-[2.6cqw]">
              {icon}
            </svg>
          </span>
        )}
        <span className="flex min-w-0 flex-col gap-[0.35cqw]">
          <span className="text-[1.35cqw] leading-none font-bold text-[#ffd83a] italic">
            {name}
          </span>
          <span className="text-[1.05cqw] leading-snug text-[#f4f7ee]">
            <PercentText text={text} />
          </span>
        </span>
      </div>
    </div>
  );
}
