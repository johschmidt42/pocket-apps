import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useId, useState, type ReactNode } from "react";
import { MENU_ITEM, MENU_LABEL } from "./choice-style.ts";
import { useUiSound } from "./ui-sound.ts";
import { DARK_WOOD } from "./wood-style.ts";
import { PercentText } from "./percent-text.tsx";

/** The columns of the grid: 3 for the special weapons, 5 for the talismans. */
const COLUMNS = { 3: "grid-cols-3", 5: "grid-cols-5" } as const;

/**
 * A large choice in its own screen of the free play (the user, 2026-12-21: the setup must be easier to use): a grid of
 * big items, each with its picture over its name. Under the grid, a board tells what the item under the mouse or the
 * keyboard does; else the item that is on, or `hint`. One item (`chosen` has one) or several (`multiple`).
 */
export function PickBoard<Item extends string>({
  label,
  items,
  names,
  icons,
  texts,
  chosen,
  multiple = false,
  columns,
  hint = "",
  onPick,
}: {
  label: string;
  items: readonly Item[];
  names: Record<Item, string>;
  /** The picture of each item: the shapes of an `<svg viewBox="0 0 40 40">`. */
  icons: Record<Item, ReactNode>;
  /** What each item does. */
  texts: Record<Item, string>;
  chosen: readonly Item[];
  multiple?: boolean;
  columns: keyof typeof COLUMNS;
  /** Optional. The text of the board when no item is under the mouse and none is on. */
  hint?: string;
  /** A click on an item: the one to put on, or (with `multiple`) to take off. */
  onPick: (item: Item) => void;
}) {
  const play = useUiSound();
  const labelId = useId();
  const [pointed, setPointed] = useState<Item | null>(null);
  const [focused, setFocused] = useState<Item | null>(null);
  const shown = pointed ?? focused ?? chosen.at(-1) ?? null;
  const buttons = items.map((item) => (
    <ToggleGroupItem
      key={item}
      value={item}
      aria-describedby={`${labelId}-${item}`}
      onPointerEnter={() => {
        setPointed(item);
      }}
      onPointerLeave={() => {
        setPointed(null);
      }}
      onFocus={() => {
        setFocused(item);
      }}
      onBlur={() => {
        setFocused(null);
      }}
      className={cn(
        MENU_ITEM,
        "min-w-0 flex-col gap-[0.3cqw] py-[0.5cqw] text-[1.15cqw] leading-[1.1]",
      )}
    >
      <svg viewBox="0 0 40 40" role="presentation" aria-hidden="true" className="size-[3.6cqw]">
        {icons[item]}
      </svg>
      {names[item]}
    </ToggleGroupItem>
  ));
  const grid = cn("grid w-full gap-[0.6cqw]", COLUMNS[columns]);
  return (
    <div className="flex flex-col gap-[0.6cqw]">
      <p id={labelId} className={MENU_LABEL}>
        {label}
      </p>
      {multiple ? (
        <ToggleGroup
          type="multiple"
          aria-labelledby={labelId}
          className={grid}
          value={[...chosen]}
          onValueChange={(next) => {
            // The item of the click: the one that came, or the one that went.
            const clicked =
              items.find((item) => next.includes(item) && !chosen.includes(item)) ??
              chosen.find((item) => !next.includes(item));
            if (clicked === undefined) return;
            play("uiChoice");
            onPick(clicked);
          }}
        >
          {buttons}
        </ToggleGroup>
      ) : (
        <ToggleGroup
          type="single"
          aria-labelledby={labelId}
          className={grid}
          value={chosen[0] ?? ""}
          onValueChange={(next) => {
            const clicked = items.find((item) => item === next);
            if (clicked === undefined) return;
            play("uiChoice");
            onPick(clicked);
          }}
        >
          {buttons}
        </ToggleGroup>
      )}
      {/* What each item does, for a screen reader: the description of its item. */}
      {items.map((item) => (
        <span key={item} id={`${labelId}-${item}`} hidden>
          {texts[item]}
        </span>
      ))}
      {/* Only for the eyes: a screen reader reads the description of each item. All texts lie in the same cell, and
          only the shown one is visible: thus the board is as tall as its longest text, and the screen does not move
          when the mouse goes from item to item (the user, 2026-12-21). */}
      <div
        aria-hidden="true"
        className={cn(
          DARK_WOOD,
          "grid min-h-[6cqw] rounded-[0.8cqw] border-[0.12cqw] border-[#ffb02e]/60 px-[1cqw] py-[0.6cqw]",
        )}
      >
        <p
          className={cn(
            "col-start-1 row-start-1 self-center text-[1.15cqw] text-[#e6d2ad]",
            shown !== null && "invisible",
          )}
        >
          {hint}
        </p>
        {items.map((item) => (
          <div
            key={item}
            className={cn(
              "col-start-1 row-start-1 flex items-center gap-[1cqw]",
              shown !== item && "invisible",
            )}
          >
            <svg viewBox="0 0 40 40" role="presentation" className="size-[4cqw] shrink-0">
              {icons[item]}
            </svg>
            <div className="flex flex-col gap-[0.2cqw]">
              <p className="text-[1.35cqw] font-bold text-[#ffd83a] italic">{names[item]}</p>
              <p className="text-[1.1cqw] leading-snug text-[#f4f7ee]">
                <PercentText text={texts[item]} />
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
