import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import type { SoundVolume } from "../schema.ts";
import { CHOICE_ITEM } from "./choice-style.ts";
import { SoundIcon } from "./sound-icon.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/**
 * The two switches at the top right, next to the full screen (the user's wish, 2026-12-21): the music (key M) and the
 * sounds (key N). Each one shows if it is on: a note or a speaker, and a line through it when it is off.
 */
export function SoundSwitches({
  volume,
  onVolume,
}: {
  volume: SoundVolume;
  onVolume: (volume: SoundVolume) => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  const look = cn(CHOICE_ITEM, "relative h-8 w-8 rounded-lg border-2 px-0");
  return (
    <>
      <Button
        variant="secondary"
        size="icon-sm"
        className={look}
        aria-label={texts.musicSwitch}
        aria-pressed={volume.musicOn}
        title={volume.musicOn ? texts.musicSwitchOn : texts.musicSwitchOff}
        onClick={() => {
          play("uiClick");
          onVolume({ ...volume, musicOn: !volume.musicOn });
        }}
      >
        <SoundIcon kind="music" on={volume.musicOn} />
      </Button>
      <Button
        variant="secondary"
        size="icon-sm"
        className={look}
        aria-label={texts.effectsSwitch}
        aria-pressed={volume.effectsOn}
        title={volume.effectsOn ? texts.effectsSwitchOn : texts.effectsSwitchOff}
        onClick={() => {
          // The click sound plays after the switch: on, it is the first sound; off, it is silent.
          onVolume({ ...volume, effectsOn: !volume.effectsOn });
          play("uiClick");
        }}
      >
        <SoundIcon kind="effects" on={volume.effectsOn} />
      </Button>
    </>
  );
}
