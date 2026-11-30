import { isOneOf } from "@pocket-apps/core/one-of";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useId, type ReactNode } from "react";
import { MENU_ITEM, MENU_LABEL } from "./choice-style.ts";

/**
 * The grid of the items. A long list gets more rows, not a wider panel. With 2, 3 or 4 columns, all items have the
 * same width. With "4-fit", each item is as wide as its name, plus an equal part of the room that is left: four
 * names of different lengths fit in one row.
 */
const COLUMNS = {
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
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
  columns,
  wide,
  compact = false,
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
  columns: keyof typeof COLUMNS;
  /** An item that takes a whole row, for example "All" after the single kinds. */
  wide?: Choice;
  /** A smaller text and padding: for two choices that share one row of the panel. */
  compact?: boolean;
  value: Choice;
  onChange: (value: Choice) => void;
}) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-[0.5cqw]">
      <p id={labelId} className={cn(MENU_LABEL, "flex items-center gap-[0.5cqw]")}>
        {label}
        {labelIcon}
      </p>
      <ToggleGroup
        type="single"
        aria-labelledby={labelId}
        className={cn("grid w-full gap-[0.5cqw]", COLUMNS[columns])}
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
              "min-w-0 py-[0.45cqw] text-[1.35cqw]",
              compact && "px-[0.4cqw] text-[1.12cqw]",
              choice === wide && "col-span-full",
            )}
          >
            {names[choice]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
