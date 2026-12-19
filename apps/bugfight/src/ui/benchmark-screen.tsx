import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useId } from "react";
import type { LevelId } from "../content/campaign.ts";
import type { ResolutionChoice } from "../content/graphics.ts";
import { ALL_FIGHTS, secondsOfTest } from "../game/self-test.ts";
import { ActionButton } from "./action-button.tsx";
import { MENU_ITEM, MENU_LABEL } from "./choice-style.ts";
import { MenuScreen } from "./menu-screen.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/**
 * The choice of the fights of the benchmark (the user's wish, 2026-12-19: not all of them each time), and the button that
 * starts it. After a benchmark, this screen comes back with the same choice: a second run is one click.
 */
export function BenchmarkScreen({
  chosen,
  resolution,
  onChoose,
  onStart,
  onBack,
}: {
  chosen: readonly LevelId[];
  /** The resolution of the settings: with "Auto", a fight takes longer. */
  resolution: ResolutionChoice;
  onChoose: (levels: readonly LevelId[]) => void;
  onStart: () => void;
  onBack: () => void;
}) {
  const { selfTest: texts, levelNames } = useTexts();
  const play = useUiSound();
  const labelId = useId();
  return (
    <MenuScreen title={texts.title} onBack={onBack}>
      <p className="text-[1.15cqw] text-[#e6d2ad]">{texts.startInfo}</p>
      <div className="flex flex-col gap-[0.35cqw]">
        <p id={labelId} className={MENU_LABEL}>
          {texts.fights}
        </p>
        <ToggleGroup
          type="multiple"
          aria-labelledby={labelId}
          className="grid w-full grid-cols-3 gap-[0.4cqw]"
          value={[...chosen]}
          onValueChange={(next) => {
            play("uiChoice");
            // The fights keep their order, also when the player chooses them in another one.
            onChoose(ALL_FIGHTS.filter((level) => next.includes(level)));
          }}
        >
          {ALL_FIGHTS.map((level) => (
            <ToggleGroupItem
              key={level}
              value={level}
              className={cn(MENU_ITEM, "min-w-0 px-[0.5cqw] py-[0.35cqw] text-[1.15cqw]")}
            >
              {levelNames[level]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div className="flex items-center gap-[1cqw]">
        <ActionButton
          onClick={() => {
            onChoose(ALL_FIGHTS);
          }}
        >
          {texts.all}
        </ActionButton>
        <ActionButton
          onClick={() => {
            onChoose([]);
          }}
        >
          {texts.none}
        </ActionButton>
        <p role="status" className="text-[1.15cqw] text-[#e6d2ad]">
          {chosen.length === 0 ? texts.chooseOne : texts.time(secondsOfTest(chosen, resolution))}
        </p>
        {chosen.length > 0 && (
          <div className="ml-auto">
            <ActionButton onClick={onStart}>{texts.go}</ActionButton>
          </div>
        )}
      </div>
    </MenuScreen>
  );
}
