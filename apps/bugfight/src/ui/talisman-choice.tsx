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
import { ItemTip } from "./item-tip.tsx";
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
    // The label is in the line of the icons: the setup must fit without a scrollbar in a low window. A narrow field
    // (less than 720 pixels, a phone) has no room for the row: the free play there has no talismans.
    <div className="flex items-center gap-[0.8cqw] @max-[720px]:hidden">
      <p id={labelId} className={cn(MENU_LABEL, "w-[8.5cqw] shrink-0")}>
        {texts.talismanChoice(worn.length, MOST_FREE_TALISMANS)}
      </p>
      <div className="relative min-w-0 flex-1">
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
              className={cn(MENU_ITEM, "min-w-0 px-[0.2cqw] py-[0.05cqw]")}
            >
              {/* Only a picture: the name of the talisman is its text. */}
              <svg
                viewBox="0 0 40 40"
                role="presentation"
                aria-hidden="true"
                className="size-[2cqw] max-w-full"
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
        {shown !== null && (
          <ItemTip
            icon={TALISMAN_ICONS[shown]}
            name={texts.itemNames[shown]}
            text={texts.itemTexts[shown]}
            index={FREE_TALISMANS.indexOf(shown)}
            columns={12}
            place={{ side: "below", align: "item" }}
            socket="light"
          />
        )}
      </div>
    </div>
  );
}
