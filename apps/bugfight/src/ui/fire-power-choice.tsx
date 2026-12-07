import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Minus, Plus } from "lucide-react";
import { useId } from "react";
import { MOST_FIRE_POWER } from "../content/tuning.ts";
import { MENU_ITEM, MENU_LABEL } from "./choice-style.ts";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/** The levels of the choice, one stripe each. */
const LEVELS = Array.from({ length: MOST_FIRE_POWER }, (_, index) => index + 1);

/**
 * The fire power at the start of a game of the free play, on the setup screen (the user's choice, 2026-12-07: the
 * weapon capsules are gone). A stepper: minus, the stripes of the levels as in the cockpit, plus. It is narrow: the
 * row of the settings of the round has little room.
 */
export function FirePowerChoice({
  level,
  onChange,
}: {
  level: number;
  onChange: (level: number) => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  const labelId = useId();
  const step = (next: number) => {
    play("uiChoice");
    onChange(next);
  };
  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-[0.35cqw]">
      <p id={labelId} className={MENU_LABEL}>
        {texts.firePowerChoice}
      </p>
      <div className="flex items-center gap-[0.4cqw]">
        <Button
          aria-label={texts.firePowerLess}
          disabled={level <= 1}
          onClick={() => {
            step(level - 1);
          }}
          className={cn(MENU_ITEM, "px-[0.5cqw] py-[0.5cqw]")}
        >
          <Minus aria-hidden="true" className="size-[1.3cqw]" />
        </Button>
        <svg
          viewBox={`0 0 ${String(LEVELS.length * 10 + 6)} 30`}
          role="img"
          aria-label={texts.firePower(level, MOST_FIRE_POWER)}
          className="h-[2.2cqw]"
        >
          {LEVELS.map((stripe) => {
            const left = (stripe - 1) * 10;
            return (
              <polygon
                key={stripe}
                points={`${String(left + 6)},0 ${String(left + 14)},0 ${String(left + 8)},30 ${String(left)},30`}
                fill={stripe <= level ? "#ffb52e" : "#27322b"}
                stroke="#1a0d10"
                strokeWidth="1.5"
              />
            );
          })}
        </svg>
        <Button
          aria-label={texts.firePowerMore}
          disabled={level >= MOST_FIRE_POWER}
          onClick={() => {
            step(level + 1);
          }}
          className={cn(MENU_ITEM, "px-[0.5cqw] py-[0.5cqw]")}
        >
          <Plus aria-hidden="true" className="size-[1.3cqw]" />
        </Button>
      </div>
    </div>
  );
}
