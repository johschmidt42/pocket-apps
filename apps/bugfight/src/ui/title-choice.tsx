import { isOneOf } from "@pocket-apps/core/one-of";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useId } from "react";
import { ACTION_FONT } from "./action-font.ts";
import { CHOICE_ITEM } from "./choice-style.ts";

/**
 * One choice on the title screen, for example of the enemies or of the scene: a small label over a row of items.
 * Exactly one item is on.
 */
export function TitleChoice<Choice extends string>({
  label,
  choices,
  names,
  value,
  onChange,
}: {
  label: string;
  choices: readonly Choice[];
  /** The name of each item on the screen. */
  names: Record<Choice, string>;
  value: Choice;
  onChange: (value: Choice) => void;
}) {
  const labelId = useId();
  return (
    <div className={cn(ACTION_FONT, "flex flex-col items-center gap-[0.6cqw] tracking-wider")}>
      <p id={labelId} className="text-[1.1cqw] tracking-[0.3em] text-[#b9c4b0]">
        {label}
      </p>
      <ToggleGroup
        type="single"
        spacing={0}
        aria-labelledby={labelId}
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
            className={cn(
              CHOICE_ITEM,
              // The padding needs the variant of the group: else the fixed padding of the group wins.
              // Without a fixed padding and a smallest width, the row shrinks with the field.
              "min-w-0 border-[0.15cqw] py-[0.5cqw] text-[1.5cqw] group-data-[spacing=0]/toggle-group:px-[0.8cqw] first:rounded-l-[0.8cqw] last:rounded-r-[0.8cqw]",
            )}
          >
            {names[choice]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
