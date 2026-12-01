import { isOneOf } from "@pocket-apps/core/one-of";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useId, type ReactNode } from "react";
import { MENU_ITEM, MENU_LABEL } from "./choice-style.ts";

/**
 * The grid of the items. A long list gets more rows, not a wider panel. With 2, 3, 4, 5 or 6 columns, all items have
 * the same width. With "4-fit", each item is as wide as its name, plus an equal part of the room that is left: four
 * names of different lengths fit in one row.
 */
const COLUMNS = {
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5",
  6: "grid-cols-6",
  "4-fit": "grid-cols-[repeat(4,auto)]",
} as const;

/**
 * One choice in a menu panel, for example of the location, of the enemies or of the language: a small label over a
 * grid of items. Exactly one item is on.
 */
export function MenuChoice<Choice extends string>({
  label,
  labelIcon,
  choices,
  names,
  namesInOwnLanguage = false,
  icons,
  iconsAbove = false,
  smallNames = false,
  compact = false,
  columns,
  value,
  onChange,
}: {
  label: string;
  /** A small picture after the label, for example the mouse button that uses the choice. */
  labelIcon?: ReactNode;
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
  /** With the icons over the names: true for an even smaller name, for a row with more narrow items. */
  smallNames?: boolean;
  /**
   * With the icons over the names: true for a smaller icon and less room around it, for a grid with many rows (the
   * enemies). Thus the panel still fits without a scrollbar.
   */
  compact?: boolean;
  columns: keyof typeof COLUMNS;
  value: Choice;
  onChange: (value: Choice) => void;
}) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-[0.35cqw]">
      <p id={labelId} className={cn(MENU_LABEL, "flex items-center gap-[0.5cqw]")}>
        {label}
        {labelIcon}
      </p>
      <ToggleGroup
        type="single"
        aria-labelledby={labelId}
        className={cn(
          "grid w-full",
          iconsAbove ? "gap-[0.4cqw]" : "gap-[0.5cqw]",
          COLUMNS[columns],
        )}
        value={value}
        onValueChange={(next) => {
          // A click on the item that is already on gives no value. The choice stays.
          if (isOneOf(choices, next)) onChange(next);
        }}
      >
        {choices.map((choice) => (
          <ToggleGroupItem
            key={choice}
            value={choice}
            lang={namesInOwnLanguage ? choice : undefined}
            className={cn(
              MENU_ITEM,
              "min-w-0",
              iconsAbove
                ? cn("flex-col gap-[0.1cqw] px-[0.2cqw]", compact ? "py-[0.1cqw]" : "py-[0.2cqw]")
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
                  iconsAbove
                    ? compact
                      ? "size-[2.15cqw]"
                      : "size-[2.8cqw]"
                    : "-my-[0.2cqw] size-[2.2cqw]"
                }
              >
                {icons[choice]}
              </svg>
            )}
            {names[choice]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
