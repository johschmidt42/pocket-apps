import { isOneOf } from "@pocket-apps/core/one-of";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useId, useState } from "react";
import {
  FREE_TALISMANS,
  MOST_FREE_TALISMANS,
  TALISMANS,
  type Talisman,
} from "../content/talismans.ts";
import { MENU_ITEM, MENU_LABEL } from "./choice-style.ts";
import { TALISMAN_ICONS } from "./talisman-icons.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/**
 * The talismans of the free play on the setup screen (the user, 2026-12-17: to test them): a row of their icons. A click
 * puts one on or takes it off, up to `MOST_FREE_TALISMANS`. The line of the label shows how many are on, and the name of
 * the one under the mouse or the keyboard. What it does is the tooltip of its item: the line is too short for it.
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
  const shown = pointed ?? focused;
  return (
    <div className="flex flex-col gap-[0.35cqw]">
      <div className="flex min-w-0 items-center gap-[0.8cqw]">
        <p id={labelId} className={cn(MENU_LABEL, "shrink-0")}>
          {texts.talismanChoice(worn.length, MOST_FREE_TALISMANS)}
        </p>
        {/* Only for the eyes: a screen reader reads the name of each item, and its title. */}
        <span
          aria-hidden="true"
          className="overflow-hidden text-[1.05cqw] leading-none text-ellipsis whitespace-nowrap text-[#ffd83a] italic"
        >
          {shown === null ? "" : texts.itemNames[shown]}
        </span>
      </div>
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
            title={texts.itemTexts[talisman]}
            onPointerEnter={() => {
              setPointed(talisman);
            }}
            onPointerLeave={() => {
              setPointed(null);
            }}
            onFocus={() => {
              setFocused(talisman);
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
    </div>
  );
}
