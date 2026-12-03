import { Button } from "@pocket-apps/ui/components/button";
import { Checkbox } from "@pocket-apps/ui/components/checkbox";
import { Label } from "@pocket-apps/ui/components/label";
import { candidateIn, withCandidate, type SoundSettings } from "../audio/game-sounds.ts";
import type { SoundPlayer } from "../audio/player.ts";
import { candidatesOf, SOUND_NAMES, soundOf } from "../content/sounds.ts";
import { useTexts } from "./texts.ts";

/**
 * The choice of the sounds in the debug panel: the same choice as in the sound lab, but small. The player can change
 * a sound in the pause and play on at once. A click on a candidate plays it.
 */
export function DebugSounds({
  player,
  settings,
  onSettings,
}: {
  player: SoundPlayer;
  settings: SoundSettings;
  onSettings: (settings: SoundSettings) => void;
}) {
  const texts = useTexts();
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-1">{texts.sounds}</legend>
      <div className="flex max-h-64 flex-col gap-1 overflow-y-auto">
        {SOUND_NAMES.map((name) => (
          <div key={name} className="flex items-center gap-1">
            <span className="flex-1">{texts.soundNames[name]}</span>
            {candidatesOf(name).map((candidate) => {
              const on = candidateIn(settings, name) === candidate;
              return (
                <Button
                  key={candidate}
                  size="xs"
                  className="w-7 uppercase pointer-coarse:h-8"
                  variant={on ? "default" : "outline"}
                  aria-pressed={on}
                  aria-label={`${texts.soundNames[name]} ${candidate.toUpperCase()}`}
                  onClick={() => {
                    onSettings(withCandidate(settings, name, candidate));
                    player.play(soundOf(name, candidate), { times: 1, varied: settings.varied });
                  }}
                >
                  {candidate}
                </Button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Checkbox
          id="debug-sound-variation"
          checked={settings.varied}
          onCheckedChange={(checked) => {
            onSettings({ ...settings, varied: checked === true });
          }}
        />
        <Label htmlFor="debug-sound-variation" className="cursor-pointer text-xs">
          {texts.soundVariation}
        </Label>
      </div>
    </fieldset>
  );
}
