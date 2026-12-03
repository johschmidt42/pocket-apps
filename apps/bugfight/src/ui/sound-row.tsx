import { isOneOf } from "@pocket-apps/core/one-of";
import { Button } from "@pocket-apps/ui/components/button";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Play } from "lucide-react";
import { useId } from "react";
import type { SoundPlayer } from "../audio/player.ts";
import {
  CANDIDATES,
  candidatesOf,
  isRecording,
  soundOf,
  type Candidate,
  type SoundName,
} from "../content/sounds.ts";
import { MENU_ITEM, MENU_LABEL } from "./choice-style.ts";
import { useTexts } from "./texts.ts";

/**
 * One sound in the sound lab: its name, its candidates (A to D), and the buttons that play the chosen
 * candidate once or five times. A click on a candidate chooses it for the game too, and plays it at once. The line
 * below tells where the chosen candidate comes from (code or a recording), and when the sound plays in the game.
 */
export function SoundRow({
  name,
  player,
  varied,
  candidate,
  onCandidate,
}: {
  name: SoundName;
  player: SoundPlayer;
  varied: boolean;
  candidate: Candidate;
  onCandidate: (candidate: Candidate) => void;
}) {
  const texts = useTexts();
  const labelId = useId();
  const soundName = texts.soundNames[name];

  function play(chosen: Candidate, times: number): void {
    player.play(soundOf(name, chosen), { times, varied });
  }

  return (
    <div className="flex flex-col gap-[0.35cqw]">
      <div className="flex items-center gap-[0.8cqw]">
        <p id={labelId} className={cn(MENU_LABEL, "w-[11cqw] shrink-0")}>
          {soundName}
        </p>
        <ToggleGroup
          type="single"
          aria-labelledby={labelId}
          className="flex gap-[0.4cqw]"
          value={candidate}
          onValueChange={(next) => {
            // A click on the candidate that is already on gives no value. It stays on and plays again (onClick).
            if (isOneOf(CANDIDATES, next)) onCandidate(next);
          }}
        >
          {candidatesOf(name).map((key) => (
            <ToggleGroupItem
              key={key}
              value={key}
              className={cn(MENU_ITEM, "min-w-[2.6cqw] uppercase")}
              onClick={() => {
                play(key, 1);
              }}
            >
              {key}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Button
          variant="ghost"
          className={cn(MENU_ITEM, "gap-[0.4cqw]")}
          aria-label={texts.soundPlayLabel(soundName)}
          onClick={() => {
            play(candidate, 1);
          }}
        >
          <Play aria-hidden="true" className="size-[1.2cqw]" />
          {texts.soundPlay}
        </Button>
        <Button
          variant="ghost"
          className={MENU_ITEM}
          aria-label={texts.soundFiveTimesLabel(soundName)}
          onClick={() => {
            play(candidate, 5);
          }}
        >
          {texts.soundFiveTimes}
        </Button>
      </div>
      <p className="pl-[11.8cqw] text-[1.1cqw] leading-tight text-[#b9c4b0]">
        {isRecording(name, candidate) ? texts.soundRecording : texts.soundCode} ·{" "}
        {texts.soundWhen[name]}
      </p>
    </div>
  );
}
