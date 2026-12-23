import { openForkIn } from "../content/workshop.ts";
import { cn } from "@pocket-apps/ui/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId } from "react";
import {
  mostPollenOf,
  canSkipTutorial,
  CAMPAIGN,
  levelToShowIn,
  openLevels,
  openParts,
  partOf,
  shownLevel,
  type CampaignLevel,
  type CampaignPart,
} from "../content/campaign.ts";
import { gearOf } from "../content/gear.ts";
import type { SevenColor } from "../content/seven-colors.ts";
import type { CampaignProgress } from "../schema.ts";
import { ACTION_FONT, FIRE_LETTERS } from "./action-font.ts";
import { ActionButton } from "./action-button.tsx";
import { BackButton } from "./back-button.tsx";
import { useGamepad } from "./device.ts";
import { LevelMap } from "./level-map.tsx";
import { MAP_PICTURES } from "./map-pictures.ts";
import { PadButton } from "./pad-button.tsx";
import { ReplayQuestion } from "./replay-question.tsx";
import { Score } from "./score.tsx";
import { GearButton } from "./gear-button.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/** The line under the name of a workshop: what the player does there. */
function workshopLine(
  level: Extract<CampaignLevel, { kind: "workshop" }>,
  progress: CampaignProgress,
  texts: ReturnType<typeof useTexts>,
): string {
  if (level.gifts !== undefined) return texts.giftLevel;
  // Who has a drum from an older version has nothing to choose.
  return openForkIn(level, progress) === null ? texts.workshopLevel : texts.forkLevel;
}

/**
 * A round button at the side of the path: it goes to the part before or after the part on the map. On a gamepad, LB and RB do
 * the same, as for tabs (the user, 2026-12-22): the button shows it.
 */
function PartButton({
  part,
  side,
  onPart,
}: {
  part: CampaignPart | undefined;
  side: "before" | "after";
  onPart: (part: CampaignPart) => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  const gamepad = useGamepad();
  if (part === undefined) return null;
  const padKey = side === "before" ? "lb" : "rb";
  return (
    <button
      type="button"
      data-pad-key={padKey}
      aria-label={texts.goToPart(texts.partNames[part.id])}
      onClick={() => {
        play("uiChoice");
        onPart(part);
      }}
      className={cn(
        "absolute top-[25cqw] grid size-[4cqw] -translate-y-1/2 place-items-center rounded-full border-[0.25cqw] border-[#e6d2ad]/70 bg-[rgb(8_14_10/0.5)] text-[#e6d2ad] transition-colors hover:border-[#ffd83a] hover:text-[#ffd83a] focus-visible:border-[#ffd83a] focus-visible:outline-none",
        side === "before" ? "left-[1.5cqw]" : "right-[1.5cqw]",
      )}
    >
      {side === "before" ? (
        <ChevronLeft aria-hidden="true" className="size-[2.4cqw]" />
      ) : (
        <ChevronRight aria-hidden="true" className="size-[2.4cqw]" />
      )}
      {gamepad && (
        <span className="absolute top-full left-1/2 mt-[0.4cqw] -translate-x-1/2">
          <PadButton part={padKey} />
        </span>
      )}
    </button>
  );
}

/** The small letters on the map, with a shadow: they are readable on each scene. */
const SMALL = "text-[1.4cqw] font-bold [text-shadow:0_2px_8px_rgb(0_0_0/0.8)]";

/**
 * The map of the campaign. It shows one part at a time (the part of the chosen level), with its path as a snake
 * (`LevelMap`). A click on a won level chooses it again. The round arrows at the sides go to the part before or after,
 * when the player can play a level there. Under the path: the chosen level at the left, and "Start" at the right, which
 * plays it. For a level that the player won before, it asks first. Between them, Seven waits. At the top left, next to
 * "Back", the pollen of Seven, as in a level. After the last level, the map says that the campaign is complete for now.
 */
export function CampaignScreen({
  progress,
  level,
  sevenColor,
  onLevel,
  onSkipTutorial,
  onGear,
  onStart,
  replayAsked,
  onCancelReplay,
  onBack,
}: {
  progress: CampaignProgress;
  /** The chosen level. Null after the last level. */
  level: CampaignLevel | null;
  sevenColor: SevenColor;
  onLevel: (id: string) => void;
  /** The tutorial counts as won. The map of the tutorial has a button for it until the player won all its levels. */
  onSkipTutorial: () => void;
  /** Opens the gear of Seven: a button for it shows next to him, from chapter 1 on, and in the
   * tutorial when he comes back with more than his silk bomb. */
  onGear: () => void;
  onStart: () => void;
  /** True while the map asks if the player wants to play the chosen level again (`onStart` is the yes). */
  replayAsked: boolean;
  onCancelReplay: () => void;
  onBack: () => void;
}) {
  const texts = useTexts();
  const labelId = useId();
  const shown = shownLevel(level);
  const part = shown === undefined ? CAMPAIGN[0] : partOf(shown);
  const all = openLevels(progress);
  const open = part === undefined ? [] : part.levels.filter((item) => all.includes(item));
  const parts = openParts(progress);
  const partIndex = part === undefined ? -1 : parts.indexOf(part);
  const toPart = (chosen: CampaignPart) => {
    const to = levelToShowIn(chosen, progress);
    if (to !== undefined) onLevel(to.id);
  };
  return (
    <>
      <section
        className={cn(
          "absolute inset-0 text-[#f4f7ee]",
          // A painted map of the part, or the scene of the game behind a dark veil.
          (part !== undefined && MAP_PICTURES[part.id]?.picture) ?? "bg-[rgb(4_12_6/0.6)]",
        )}
      >
        <div className="absolute top-[1cqw] left-1/2 flex w-max -translate-x-1/2 flex-col items-center gap-[0.1cqw]">
          <h2 className={cn(ACTION_FONT, FIRE_LETTERS, "text-[3.4cqw]")}>{texts.mapTitle}</h2>
          {part !== undefined && (
            <p className={cn(SMALL, "text-[1.3cqw] tracking-[0.35em] uppercase")}>
              {texts.partNames[part.id]}
            </p>
          )}
        </div>
        <span id={labelId} className="sr-only">
          {texts.levels}
        </span>
        {part !== undefined && (
          <LevelMap
            part={part}
            open={open}
            chosen={level}
            progress={progress}
            sevenColor={sevenColor}
            labelId={labelId}
            onLevel={onLevel}
          />
        )}
        <PartButton
          part={partIndex > 0 ? parts[partIndex - 1] : undefined}
          side="before"
          onPart={toPart}
        />
        <PartButton
          part={partIndex >= 0 && partIndex < parts.length - 1 ? parts[partIndex + 1] : undefined}
          side="after"
          onPart={toPart}
        />
        <div className="absolute bottom-[2.5cqw] left-[5cqw] flex h-[9cqw] w-[38cqw] flex-col justify-center gap-[0.5cqw]">
          {level === null ? (
            <p className={cn(SMALL, "text-[2cqw]")}>{texts.campaignDone(CAMPAIGN.length - 1)}</p>
          ) : (
            <>
              <p
                className={cn(
                  ACTION_FONT,
                  "-skew-x-6 text-[3.2cqw] leading-none text-[#ffd83a] italic [text-shadow:0_2px_8px_rgb(0_0_0/0.8)]",
                )}
              >
                {texts.levelNames[level.id]}
              </p>
              {(level.kind === "boss" || level.kind === "workshop") && (
                <p className={cn(SMALL, "tracking-[0.3em] uppercase")}>
                  {level.kind === "boss" ? texts.bossLevel : workshopLine(level, progress, texts)}
                </p>
              )}
              {level.pollen > 0 && (
                <p className={SMALL}>
                  {texts.levelPollen(progress.earned[level.id] ?? 0, mostPollenOf(level))}
                </p>
              )}
            </>
          )}
        </div>
        <div className="absolute right-[5cqw] bottom-[0.8cqw] flex w-[32cqw] flex-col items-end gap-[0.8cqw]">
          {level !== null &&
            (replayAsked ? (
              // The boss of a map can lie under the question: a dark ground keeps it readable.
              <div className="-m-[1cqw] rounded-[1cqw] bg-[rgb(8_14_10/0.8)] p-[1cqw]">
                <ReplayQuestion
                  spots={progress.spots}
                  side="right"
                  onYes={onStart}
                  onNo={onCancelReplay}
                />
              </div>
            ) : (
              <ActionButton
                main
                // The question has no sound of a start.
                sound={progress.cleared.includes(level.id) ? "uiClick" : "uiStart"}
                onClick={onStart}
              >
                {texts.start}
              </ActionButton>
            ))}
        </div>
      </section>
      <BackButton onBack={onBack} />
      <Score score={progress.pollen} place="left-[16.5cqw]" />
      {/* Next to Seven at the bottom. At his first visit of the tutorial, he owns nothing yet. The question before a won level
          needs its place. */}
      {!replayAsked && (part?.id !== "tutorial" || gearOf(progress).length > 1) && (
        <div className="absolute bottom-[3cqw] left-[65%] -translate-x-1/2">
          <GearButton onGear={onGear} />
        </div>
      )}
      {part?.id === "tutorial" && canSkipTutorial(progress) && (
        <div className="absolute top-[6cqw] right-[2%]">
          <ActionButton onClick={onSkipTutorial}>{texts.skipTutorial}</ActionButton>
        </div>
      )}
    </>
  );
}
