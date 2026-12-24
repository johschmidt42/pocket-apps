import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import type { ReactNode } from "react";
import { freeWayOf, SEED_PARTS, type FreeGear, type SeedPart } from "../content/forks.ts";
import { MOST_FREE_TALISMANS, type Talisman } from "../content/talismans.ts";
import type { SpecialWeapon } from "../content/weapons.ts";
import { MENU_ITEM, MENU_LABEL } from "./choice-style.ts";
import { TALISMAN_ICONS } from "./talisman-icons.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";
import { BASE_ICONS, WAY_ICONS } from "./way-icons.tsx";
import { SPECIAL_ICONS } from "./weapon-icons.tsx";

/** A small icon in a button of the gear. */
function icon(shapes: ReactNode, key: string, size = "size-[2.3cqw]"): ReactNode {
  return (
    <svg
      key={key}
      viewBox="0 0 40 40"
      role="presentation"
      aria-hidden="true"
      className={cn(size, "shrink-0")}
    >
      {shapes}
    </svg>
  );
}

/** The icon of the way of a part: its plain way, or the way of its fork. */
function partIcon(gear: FreeGear, part: SeedPart): ReactNode {
  const way = freeWayOf(gear, part);
  return way === null ? BASE_ICONS[part] : WAY_ICONS[way];
}

/**
 * The gear of the free play on the setup screen (the user, 2026-12-21): three big buttons, for the special weapon, the
 * talismans and the parts of the "Kernspucker". Each one shows what is on now, and opens its own screen. The setup
 * gives them their heading.
 */
export function LoadoutButtons({
  special,
  talismans,
  gear,
  onSpecials,
  onTalismans,
  onParts,
}: {
  special: SpecialWeapon;
  talismans: readonly Talisman[];
  gear: FreeGear;
  onSpecials: () => void;
  onTalismans: () => void;
  onParts: () => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  const button = (label: string, name: string, content: ReactNode, onClick: () => void) => (
    <Button
      variant="ghost"
      aria-label={`${label}: ${name}`}
      onClick={() => {
        play("uiClick");
        onClick();
      }}
      className={cn(MENU_ITEM, "min-w-0 flex-col items-start gap-[0.3cqw] py-[0.35cqw] not-italic")}
    >
      {/* Letters closer together: without the font Impact (Linux, Android), the label is wider than the button. */}
      <span className={cn(MENU_LABEL, "tracking-[0.1em]")}>{label}</span>
      {/* Six icons of the parts fit into one third of the panel. */}
      <span className="flex min-w-0 items-center gap-[0.3cqw] text-[1.2cqw] italic">{content}</span>
    </Button>
  );
  const partName = (of: FreeGear, part: SeedPart): string => {
    const way = freeWayOf(of, part);
    return way === null ? texts.freeBaseNames[part] : texts.freeWayNames[way];
  };
  const talismanNames = talismans.map((talisman) => texts.itemNames[talisman]).join(", ");
  return (
    <div className="grid grid-cols-3 gap-[0.8cqw]">
      {button(
        texts.special,
        texts.specialNames[special],
        <>
          {icon(SPECIAL_ICONS[special], special)}
          <span className="truncate">{texts.specialNames[special]}</span>
        </>,
        onSpecials,
      )}
      {button(
        texts.talismanChoice(talismans.length, MOST_FREE_TALISMANS),
        talismans.length === 0 ? texts.noTalisman : talismanNames,
        talismans.length === 0 ? (
          <span className="flex h-[2.3cqw] items-center">{texts.noTalisman}</span>
        ) : (
          talismans.map((talisman) => icon(TALISMAN_ICONS[talisman], talisman))
        ),
        onTalismans,
      )}
      {button(
        texts.freeParts,
        SEED_PARTS.map((part) => partName(gear, part)).join(", "),
        SEED_PARTS.map((part) => icon(partIcon(gear, part), part, "size-[1.9cqw]")),
        onParts,
      )}
    </div>
  );
}
