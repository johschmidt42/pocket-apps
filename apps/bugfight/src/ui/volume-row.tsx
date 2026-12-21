import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Slider } from "@pocket-apps/ui/slider";
import type { ReactNode } from "react";
import { CHOICE_ITEM, MENU_LABEL } from "./choice-style.ts";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/** The slider in the colors of the game: a dark groove, a range of fire and a large knob of light wood. */
const SLIDER_LOOK = cn(
  "h-[2.4cqw] flex-1 cursor-pointer",
  "[&_[data-slot=slider-track]]:h-[0.7cqw] [&_[data-slot=slider-track]]:border-[0.1cqw] [&_[data-slot=slider-track]]:border-[#1a0d06] [&_[data-slot=slider-track]]:bg-[#120804]/80",
  "[&_[data-slot=slider-range]]:bg-linear-to-r [&_[data-slot=slider-range]]:from-[#ffe45c] [&_[data-slot=slider-range]]:to-[#ff9a1f]",
  "[&_[data-slot=slider-thumb]]:size-[1.9cqw] [&_[data-slot=slider-thumb]]:border-[0.15cqw] [&_[data-slot=slider-thumb]]:border-[#1a0d06] [&_[data-slot=slider-thumb]]:bg-[#f6e7c1] [&_[data-slot=slider-thumb]]:ring-[#ffd83a]/60",
  // While the music or the sounds are off, the range is gray: the slider keeps the volume for the next time.
  "data-[off=true]:[&_[data-slot=slider-range]]:from-[#8a7a66] data-[off=true]:[&_[data-slot=slider-range]]:to-[#5e5144]",
);

/**
 * One row of the sound in the settings: the music or the sounds. A switch turns it on or off (as its key and its switch
 * at the top right of the game do), and a slider sets its volume in steps of 5 %. A move of the slider turns it on.
 */
export function VolumeRow({
  label,
  sliderLabel,
  keyName,
  icon,
  on,
  volume,
  onChange,
}: {
  /** The name of the row and of its switch, for example "Music". */
  label: string;
  /** The name of the slider, for example "Music volume". */
  sliderLabel: string;
  /** The key that turns it on or off, for example "M". */
  keyName: string;
  /** The picture of the switch: a note or a speaker, with a line through it when it is off. */
  icon: ReactNode;
  on: boolean;
  /** The volume from 0 to 1. */
  volume: number;
  onChange: (next: { on: boolean; volume: number }) => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  const percent = Math.round(volume * 100);
  return (
    <div className="flex flex-col gap-[0.5cqw]">
      <p className={cn(MENU_LABEL, "flex items-center gap-[0.8cqw] text-[1.2cqw]")}>
        {label}
        <kbd className="rounded-[0.3cqw] border-[0.1cqw] border-[#e6d2ad]/60 px-[0.4cqw] py-[0.15cqw] font-sans text-[0.95cqw] tracking-normal">
          {texts.volumeKey(keyName)}
        </kbd>
      </p>
      <div className="flex items-center gap-[1.2cqw]">
        <Button
          variant="secondary"
          aria-label={label}
          aria-pressed={on}
          onClick={() => {
            onChange({ on: !on, volume });
            play("uiClick");
          }}
          className={cn(
            CHOICE_ITEM,
            "relative size-[3.4cqw] shrink-0 rounded-[0.6cqw] border-[0.15cqw] p-0 text-[1.5cqw] [&_svg:not([class*='size-'])]:size-[1.8cqw]",
          )}
        >
          {icon}
        </Button>
        <Slider
          label={sliderLabel}
          value={percent}
          valueText={
            on
              ? texts.volumeValue(percent)
              : `${texts.volumeValue(percent)}, ${texts.onOffNames.off}`
          }
          min={0}
          max={100}
          step={5}
          data-off={!on}
          onValueChange={(next) => {
            onChange({ on: true, volume: next / 100 });
          }}
          className={SLIDER_LOOK}
        />
        <span
          aria-hidden="true"
          className={cn(
            "w-[5.5cqw] shrink-0 text-right text-[1.4cqw] font-bold tabular-nums",
            on ? "text-[#ffd83a]" : "text-[#e6d2ad]/60",
          )}
        >
          {on ? texts.volumeValue(percent) : texts.onOffNames.off}
        </span>
      </div>
    </div>
  );
}
