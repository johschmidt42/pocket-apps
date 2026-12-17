import { isOneOf } from "@pocket-apps/core/one-of";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useId, useRef, useState } from "react";
import {
  FREE_TALISMANS,
  MOST_FREE_TALISMANS,
  TALISMANS,
  type Talisman,
} from "../content/talismans.ts";
import { MENU_ITEM, MENU_LABEL } from "./choice-style.ts";
import { DARK_WOOD } from "./wood-style.ts";
import { TALISMAN_ICONS } from "./talisman-icons.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/**
 * The talismans of the free play on the setup screen (the user, 2026-12-17: to test them): a row of their icons. A click
 * puts one on or takes it off, up to `MOST_FREE_TALISMANS`. The label shows how many are on. The talisman under the mouse
 * or the keyboard shows its tip under the row: a board with its picture, its name and what it does (the user,
 * 2026-12-17: the tooltip of the browser looked poor).
 */
export function TalismanChoice({
  worn,
  onToggle,
}: {
  worn: readonly Talisman[];
  onToggle: (talisman: Talisman) => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  const labelId = useId();
  const [pointed, setPointed] = useState<Talisman | null>(null);
  const [focused, setFocused] = useState<Talisman | null>(null);
  /** True between a press of the mouse or a finger and the focus that it gives: only the keyboard focus shows a tip. */
  const pressed = useRef(false);
  const shown = pointed ?? focused;
  return (
    <div className="flex flex-col gap-[0.35cqw]">
      <p id={labelId} className={MENU_LABEL}>
        {texts.talismanChoice(worn.length, MOST_FREE_TALISMANS)}
      </p>
      <div className="relative">
        <ToggleGroup
          type="multiple"
          aria-labelledby={labelId}
          className="grid w-full grid-cols-12 gap-[0.35cqw]"
          value={[...worn]}
          onValueChange={(next) => {
            // The item of the click: the one that came, or the one that went.
            const clicked =
              next.find((name) => !worn.some((one) => one === name)) ??
              worn.find((one) => !next.includes(one));
            if (clicked === undefined || !isOneOf(TALISMANS, clicked)) return;
            play("uiChoice");
            onToggle(clicked);
          }}
        >
          {FREE_TALISMANS.map((talisman) => (
            <ToggleGroupItem
              key={talisman}
              value={talisman}
              aria-describedby={`${labelId}-${talisman}`}
              onPointerEnter={() => {
                setPointed(talisman);
              }}
              onPointerLeave={() => {
                setPointed(null);
              }}
              onPointerDown={() => {
                pressed.current = true;
              }}
              onFocus={() => {
                if (!pressed.current) setFocused(talisman);
                pressed.current = false;
              }}
              onBlur={() => {
                setFocused(null);
              }}
              className={cn(MENU_ITEM, "min-w-0 px-[0.2cqw] py-[0.15cqw]")}
            >
              {/* Only a picture: the name of the talisman is its text. */}
              <svg
                viewBox="0 0 40 40"
                role="presentation"
                aria-hidden="true"
                className="size-[2.4cqw] max-w-full"
              >
                {TALISMAN_ICONS[talisman]}
              </svg>
              <span className="sr-only">{texts.itemNames[talisman]}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {/* What each talisman does, for a screen reader: the description of its item. */}
        {FREE_TALISMANS.map((talisman) => (
          <span key={talisman} id={`${labelId}-${talisman}`} hidden>
            {texts.itemTexts[talisman]}
          </span>
        ))}
        {shown !== null && <TalismanTip talisman={shown} />}
      </div>
    </div>
  );
}

/**
 * Where the tip of each item is: under the first items at the left edge of the row, under the last ones at the right
 * edge, else in the middle under its item. The tip stays inside the menu panel. The point is under the middle of the item
 * (12 items in a row).
 */
const TIP_PLACES = [
  { board: "left-0", point: "left-[4.17%]" },
  { board: "left-0", point: "left-[12.5%]" },
  { board: "left-0", point: "left-[20.83%]" },
  { board: "left-0", point: "left-[29.17%]" },
  { board: "left-[37.5%] -translate-x-1/2", point: "left-[37.5%]" },
  { board: "left-[45.83%] -translate-x-1/2", point: "left-[45.83%]" },
  { board: "left-[54.17%] -translate-x-1/2", point: "left-[54.17%]" },
  { board: "left-[62.5%] -translate-x-1/2", point: "left-[62.5%]" },
  { board: "right-0", point: "left-[70.83%]" },
  { board: "right-0", point: "left-[79.17%]" },
  { board: "right-0", point: "left-[87.5%]" },
  { board: "right-0", point: "left-[95.83%]" },
] as const;

/** The tip of a talisman: a board under the row with its picture, its name and what it does. Only for the eyes. */
function TalismanTip({ talisman }: { talisman: Talisman }) {
  const texts = useTexts();
  const place = TIP_PLACES[FREE_TALISMANS.indexOf(talisman)] ?? TIP_PLACES[0];
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-full z-20">
      {/* The point of the board shows the item. */}
      <span
        className={cn(
          "absolute top-[0.25cqw] size-[1.1cqw] -translate-x-1/2 rotate-45 border-t-[0.15cqw] border-l-[0.15cqw] border-[#ffc933] bg-[#3a2212]",
          place.point,
        )}
      />
      <div
        key={talisman}
        className={cn(
          DARK_WOOD,
          "absolute top-[0.8cqw] flex w-[26cqw] animate-in items-center gap-[0.9cqw] rounded-[0.7cqw] border-[0.15cqw] border-[#ffc933] px-[0.9cqw] py-[0.7cqw] duration-150 zoom-in-95 fade-in",
          place.board,
        )}
      >
        <span className="grid size-[3.4cqw] shrink-0 place-items-center rounded-full border-[0.18cqw] border-[#ffc933] bg-[#f8ecd0] shadow-[0_0_0.8cqw_#ffc933]">
          <svg viewBox="0 0 40 40" className="size-[2.6cqw]">
            {TALISMAN_ICONS[talisman]}
          </svg>
        </span>
        <span className="flex min-w-0 flex-col gap-[0.35cqw]">
          <span className="text-[1.35cqw] leading-none font-bold text-[#ffd83a] italic">
            {texts.itemNames[talisman]}
          </span>
          <span className="text-[1.05cqw] leading-snug text-[#f4f7ee]">
            {texts.itemTexts[talisman]}
          </span>
        </span>
      </div>
    </div>
  );
}
