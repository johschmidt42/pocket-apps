import { isOneOf } from "@pocket-apps/core/one-of";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useId, useRef, useState, type ReactNode } from "react";
import { MENU_ITEM, MENU_LABEL, SECTION_LABEL } from "./choice-style.ts";
import { ItemTip, type TipPlace } from "./item-tip.tsx";
import { useUiSound } from "./ui-sound.ts";

/**
 * The grid of the items. A long list gets more rows, not a wider panel. With 2, 3, 4, 5, 6, 8 or 12 columns, all items
 * have the same width. 6 and 12 columns are for a row of icons only (the special weapons, the location).
 */
const COLUMNS = {
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5",
  6: "grid-cols-6",
  8: "grid-cols-8",
  12: "grid-cols-12",
} as const;

/**
 * One choice in a menu panel, for example of the location, of the enemies or of the language: a small label over a
 * grid of items. Exactly one item is on.
 */
export function MenuChoice<Choice extends string>({
  label,
  labelIcon,
  section = false,
  choices,
  names,
  namesInOwnLanguage = false,
  icons,
  iconsAbove = false,
  smallNames = false,
  iconsOnly = false,
  nameNextToLabel = true,
  tips,
  columns,
  value,
  onChange,
}: {
  label: string;
  /** A small picture after the label, for example the mouse button that uses the choice. */
  labelIcon?: ReactNode;
  /** True if the choice is a part of its panel of its own: its label is a heading (`SECTION_LABEL`), as the location. */
  section?: boolean;
  choices: readonly Choice[];
  /** The name of each item on the screen. */
  names: Record<Choice, string>;
  /** True if each choice is a language code and its name is in that language, for example "Deutsch". */
  namesInOwnLanguage?: boolean;
  /**
   * A small picture of each item, drawn in a box of 40 by 40 units: the shapes of an `<svg viewBox="0 0 40 40">`. It
   * is only a picture: the name stays the name of the item for a screen reader.
   */
  icons?: Record<Choice, ReactNode>;
  /**
   * True to show each icon over its name, with a smaller name: for a grid with narrow items, for example the enemies.
   * Else the icon is in the line, left of the name.
   */
  iconsAbove?: boolean;
  /**
   * True for a smaller name, for a row with more narrow items. With the icons over the names, the name is even smaller.
   * With the icon in the line, the icon, the name, the room around them and the gap between the items are smaller,
   * the rows are low (two rows of them are only a little higher than one row of normal items), and a narrow field
   * (less than 600 pixels) shows only the icons. With `iconsOnly`, the icons are smaller: a row of icons that must not
   * make the panel higher (the location).
   */
  smallNames?: boolean;
  /**
   * True to show only the icons, in a dense grid: for a long list (the enemies). The name of the item that is on shows
   * in the line of the label, and the name of the item under the mouse or under the keyboard while it is there. A
   * screen reader reads the name of each item.
   */
  iconsOnly?: boolean;
  /**
   * With `iconsOnly`: false to show no name in the line of the label, for a narrow choice (the settings of the round).
   * Then each item shows its name as a tooltip under the mouse.
   */
  nameNextToLabel?: boolean;
  /**
   * Optional. What each item does: a board next to the row (`ItemTip`) shows it for the item under the mouse or under
   * the keyboard, with its picture and its name. A screen reader reads it as the description of the item. With tips, an
   * item shows no tooltip. `names`: the names on the boards, if the ones of the items are too short there ("3").
   */
  tips?: { texts: Record<Choice, string>; names?: Record<Choice, string>; place: TipPlace };
  columns: keyof typeof COLUMNS;
  value: Choice;
  onChange: (value: Choice) => void;
}) {
  const play = useUiSound();
  const labelId = useId();
  /** The item under the mouse, and the item with the focus of the keyboard: a name shows in the line of the label. */
  const [pointed, setPointed] = useState<Choice | null>(null);
  const [focused, setFocused] = useState<Choice | null>(null);
  /** The item with the focus of the keyboard: a press of the mouse or a finger gives the focus too, but no tip. */
  const [tipFocused, setTipFocused] = useState<Choice | null>(null);
  const pressed = useRef(false);
  const tipped = tips === undefined ? null : (pointed ?? tipFocused);
  return (
    // The board of a tip is over the label too, or under the row.
    <div className="relative flex flex-col gap-[0.35cqw]">
      <div className="flex items-center gap-[0.8cqw]">
        {section ? (
          <h3 id={labelId} className={SECTION_LABEL}>
            {label}
          </h3>
        ) : (
          <p id={labelId} className={cn(MENU_LABEL, "flex items-center gap-[0.5cqw]")}>
            {label}
            {labelIcon}
          </p>
        )}
        {iconsOnly && nameNextToLabel && (
          // Only for the eyes: a screen reader reads the name of each item.
          <span aria-hidden="true" className="text-[1.15cqw] leading-none text-[#ffd83a] italic">
            {names[pointed ?? focused ?? value]}
          </span>
        )}
      </div>
      <div>
        <ToggleGroup
          type="single"
          aria-labelledby={labelId}
          className={cn(
            "grid w-full",
            iconsAbove ? "gap-[0.4cqw]" : smallNames ? "gap-[0.35cqw]" : "gap-[0.5cqw]",
            COLUMNS[columns],
          )}
          value={value}
          onValueChange={(next) => {
            // A click on the item that is already on gives no value. The choice stays.
            if (!isOneOf(choices, next)) return;
            play("uiChoice");
            onChange(next);
          }}
        >
          {choices.map((choice) => (
            <ToggleGroupItem
              key={choice}
              value={choice}
              lang={namesInOwnLanguage ? choice : undefined}
              title={
                iconsOnly && !nameNextToLabel && tips === undefined ? names[choice] : undefined
              }
              aria-describedby={tips === undefined ? undefined : `${labelId}-${choice}`}
              onPointerDown={() => {
                pressed.current = true;
              }}
              onPointerEnter={() => {
                setPointed(choice);
              }}
              onPointerLeave={() => {
                setPointed(null);
              }}
              onFocus={() => {
                setFocused(choice);
                if (!pressed.current) setTipFocused(choice);
                pressed.current = false;
              }}
              onBlur={() => {
                setFocused(null);
                setTipFocused(null);
              }}
              className={cn(
                MENU_ITEM,
                "min-w-0",
                iconsOnly
                  ? "px-[0.2cqw] py-[0.15cqw]"
                  : iconsAbove
                    ? // The room is under the name: its letters with a tail ("p" in "Kernspucker") touched the edge. The
                      // item keeps its height: the setup must fit without a scrollbar.
                      "flex-col gap-[0.1cqw] px-[0.2cqw] pt-0 pb-[0.4cqw]"
                    : smallNames
                      ? "gap-[0.3cqw] px-[0.5cqw] py-[0.15cqw] text-[1.1cqw] leading-[1.2]"
                      : "gap-[0.45cqw] py-[0.45cqw] text-[1.35cqw]",
                iconsAbove && (smallNames ? "text-[0.95cqw]" : "text-[1.05cqw]"),
                // After the size of the text: a later size removes the line height.
                iconsAbove && "leading-[1.1]",
              )}
            >
              {icons && (
                // Only a picture: the name of the item is its text.
                <svg
                  viewBox="0 0 40 40"
                  role="presentation"
                  aria-hidden="true"
                  className={
                    // A row of icons with narrow items (the settings of the round next to the fire power): the icon
                    // gets smaller with its item, and never sticks out of it.
                    iconsOnly
                      ? smallNames
                        ? "size-[2.4cqw] max-w-full"
                        : "size-[3cqw] max-w-full"
                      : iconsAbove
                        ? "size-[2.8cqw]"
                        : smallNames
                          ? "-my-[0.2cqw] size-[1.8cqw]"
                          : "-my-[0.2cqw] size-[2.2cqw]"
                  }
                >
                  {icons[choice]}
                </svg>
              )}
              {iconsOnly ? (
                <span className="sr-only">{names[choice]}</span>
              ) : smallNames && !iconsAbove ? (
                // In a narrow field, the browser makes a name at least 6 pixels high, but the items get smaller: a long
                // name ("Sonnenblumen") no longer fits. There, the items show only their icons. The text is too small
                // to read in such a field anyway.
                <span className="@max-[600px]:sr-only">{names[choice]}</span>
              ) : (
                names[choice]
              )}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {tips !== undefined &&
          choices.map((choice) => (
            <span key={choice} id={`${labelId}-${choice}`} hidden>
              {tips.texts[choice]}
            </span>
          ))}
        {tips !== undefined && tipped !== null && (
          <ItemTip
            icon={icons?.[tipped]}
            name={(tips.names ?? names)[tipped]}
            text={tips.texts[tipped]}
            index={choices.indexOf(tipped)}
            columns={columns}
            place={tips.place}
            socket="dark"
          />
        )}
      </div>
    </div>
  );
}
