import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Minus, Plus } from "lucide-react";
import { useId } from "react";
import { MENU_ITEM, MENU_LABEL } from "./choice-style.ts";
import { useUiSound } from "./ui-sound.ts";

/**
 * A stepper of the setup for a number of steps: minus, one stripe for each step (as the fire power in the cockpit),
 * plus. The fire power, the magazine and the charges of the free play use it (the user, 2026-12-07 and 2026-12-21).
 * The value shows next to the label, for example "28 shots".
 */
export function StripeStepper({
  label,
  shown,
  described,
  less,
  more,
  level,
  least,
  most,
  onChange,
}: {
  label: string;
  /** The value next to the label, for example "Level 3" or "28 shots". */
  shown: string;
  /** The value for a screen reader, for example "Firepower: level 3 of 7". */
  described: string;
  /** The names of the two buttons, for example "Less firepower". */
  less: string;
  more: string;
  /** The step that is on, from `least` to `most`. The stripes up to it are on. */
  level: number;
  least: number;
  most: number;
  onChange: (level: number) => void;
}) {
  const play = useUiSound();
  const labelId = useId();
  const step = (next: number) => {
    play("uiChoice");
    onChange(next);
  };
  const stripes = Array.from({ length: most }, (_, index) => index + 1);
  return (
    <div role="group" aria-labelledby={labelId} className="flex min-w-0 flex-col gap-[0.35cqw]">
      <div className="flex items-center gap-[0.8cqw]">
        <p id={labelId} className={MENU_LABEL}>
          {label}
        </p>
        {/* Only for the eyes: a screen reader reads the label of the stripes. */}
        <span aria-hidden="true" className="text-[1.15cqw] leading-none text-[#ffd83a] italic">
          {shown}
        </span>
      </div>
      <div className="flex items-center gap-[0.4cqw]">
        <Button
          aria-label={less}
          disabled={level <= least}
          onClick={() => {
            step(level - 1);
          }}
          className={cn(MENU_ITEM, "px-[0.5cqw] py-[0.5cqw]")}
        >
          <Minus aria-hidden="true" className="size-[1.3cqw]" />
        </Button>
        <svg
          viewBox={`0 0 ${String(stripes.length * 10 + 6)} 30`}
          role="img"
          aria-label={described}
          className="h-[2.2cqw]"
        >
          {stripes.map((stripe) => {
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
          aria-label={more}
          disabled={level >= most}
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
