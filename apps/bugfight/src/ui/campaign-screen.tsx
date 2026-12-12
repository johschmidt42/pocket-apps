import { PLAYER } from "../content/tuning.ts";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Fragment, useId } from "react";
import {
  CAMPAIGN,
  levelToShowIn,
  nextLevel,
  openLevels,
  openParts,
  partOf,
  shownLevel,
  type CampaignLevel,
  type CampaignPart,
} from "../content/campaign.ts";
import type { SevenColor } from "../content/seven-colors.ts";
import type { CampaignProgress } from "../schema.ts";
import { ACTION_FONT } from "./action-font.ts";
import { ActionButton } from "./action-button.tsx";
import { BackButton } from "./back-button.tsx";
import { CHOICE_ITEM } from "./choice-style.ts";
import { ScreenFrame } from "./screen-frame.tsx";
import { SEVEN_COLOR_ICONS } from "./seven-color-icons.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/** The line under the name of a workshop: what the player does there. */
function workshopLine(
  { fork, offers }: Extract<CampaignLevel, { kind: "workshop" }>,
  texts: ReturnType<typeof useTexts>,
): string {
  if (fork !== undefined) return texts.forkLevel;
  return offers.length === 0 ? texts.spotLevel : texts.workshopLevel;
}

/** A step of the path between two levels: a short dashed line. */
function PathStep() {
  return (
    <span
      aria-hidden="true"
      className="mx-[0.5cqw] w-[2cqw] border-t-[0.3cqw] border-dashed border-[#ffd83a]/70"
    />
  );
}

/** A round button at the side of the path: it goes to the part before or after the part on the map. */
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
  // An empty place of the same size: the path stays in the middle.
  if (part === undefined) return <span aria-hidden="true" className="size-[4cqw]" />;
  return (
    <button
      type="button"
      aria-label={texts.goToPart(texts.partNames[part.id])}
      onClick={() => {
        play("uiChoice");
        onPart(part);
      }}
      className="grid size-[4cqw] place-items-center rounded-full border-[0.25cqw] border-[#e6d2ad]/70 bg-[rgb(8_14_10/0.5)] text-[#e6d2ad] transition-colors hover:border-[#ffd83a] hover:text-[#ffd83a] focus-visible:border-[#ffd83a] focus-visible:outline-none"
    >
      {side === "before" ? (
        <ChevronLeft aria-hidden="true" className="size-[2.4cqw]" />
      ) : (
        <ChevronRight aria-hidden="true" className="size-[2.4cqw]" />
      )}
    </button>
  );
}

/**
 * The map of the campaign (a first form: the map with the growing path comes later). It shows one part at a time (the
 * part of the chosen level), with a path of the levels that the player can play: the levels that the player won (with
 * a check), and the next level, where a small Seven waits. One level in the fog after it says that the part has more:
 * the player does not see where the path goes. A click on a won level chooses it again. The round arrows at the sides
 * go to the part before or after, when the player can play a level there. "Start" plays the chosen level. After the
 * last level, the map says that the campaign is complete for now.
 */
export function CampaignScreen({
  progress,
  level,
  sevenColor,
  onLevel,
  onStart,
  onBack,
}: {
  progress: CampaignProgress;
  /** The chosen level. Null after the last level. */
  level: CampaignLevel | null;
  sevenColor: SevenColor;
  onLevel: (id: string) => void;
  onStart: () => void;
  onBack: () => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  const labelId = useId();
  const next = nextLevel(progress);
  const shown = shownLevel(level);
  const part = shown === undefined ? CAMPAIGN[0] : partOf(shown);
  const all = openLevels(progress);
  const open = part === undefined ? [] : part.levels.filter((item) => all.includes(item));
  const more = part !== undefined && open.length < part.levels.length;
  const parts = openParts(progress);
  const partIndex = part === undefined ? -1 : parts.indexOf(part);
  const toPart = (chosen: CampaignPart) => {
    const to = levelToShowIn(chosen, progress);
    if (to !== undefined) onLevel(to.id);
  };
  return (
    <>
      <ScreenFrame
        {...(part === undefined ? {} : { line: texts.partNames[part.id] })}
        title={texts.mapTitle}
        dim
      >
        <span id={labelId} className="sr-only">
          {texts.levels}
        </span>
        <div className="relative mt-[2.5cqw] flex items-center gap-[2cqw]">
          <PartButton
            part={partIndex > 0 ? parts[partIndex - 1] : undefined}
            side="before"
            onPart={toPart}
          />
          <div className="flex items-center">
            <ToggleGroup
              type="single"
              aria-labelledby={labelId}
              className="relative gap-0"
              value={level?.id ?? ""}
              onValueChange={(id) => {
                // A click on the chosen level gives no value: the choice stays.
                if (id === "") return;
                play("uiChoice");
                onLevel(id);
              }}
            >
              {open.map((item, index) => {
                const cleared = progress.cleared.includes(item.id);
                return (
                  <Fragment key={item.id}>
                    {index > 0 && <PathStep />}
                    <ToggleGroupItem
                      value={item.id}
                      aria-label={texts.levelLabel(index + 1, texts.levelNames[item.id], cleared)}
                      className={cn(
                        CHOICE_ITEM,
                        ACTION_FONT,
                        "relative size-[5.5cqw] skew-x-0 rounded-full border-[0.25cqw] text-[2.2cqw] not-italic",
                      )}
                    >
                      {index + 1}
                      {cleared && (
                        <Check
                          aria-hidden="true"
                          className="absolute -top-[0.6cqw] -right-[0.6cqw] size-[2.2cqw] rounded-full bg-[#3f9c3a] p-[0.3cqw] text-white"
                        />
                      )}
                      {item === next && (
                        // The small Seven waits on the next level.
                        <svg
                          viewBox="0 0 40 40"
                          aria-hidden="true"
                          className="absolute -top-[3.6cqw] size-[3.4cqw] animate-bounce"
                        >
                          {SEVEN_COLOR_ICONS[sevenColor]}
                        </svg>
                      )}
                    </ToggleGroupItem>
                  </Fragment>
                );
              })}
            </ToggleGroup>
            {more && (
              // The fog: more levels come, but the player does not see them yet. A plain question mark: the slanted
              // letters of the game made it look mirrored.
              <>
                <PathStep />
                <div
                  aria-hidden="true"
                  className="grid size-[5.5cqw] place-items-center rounded-full border-[0.25cqw] border-dashed border-[#b9c4b0]/60 bg-[rgb(8_14_10/0.5)] text-[2.6cqw] font-black text-[#e6d2ad]/80"
                >
                  ?
                </div>
              </>
            )}
          </div>
          <PartButton
            part={partIndex >= 0 && partIndex < parts.length - 1 ? parts[partIndex + 1] : undefined}
            side="after"
            onPart={toPart}
          />
        </div>
        {level === null ? (
          <p className="text-[2cqw] font-bold [text-shadow:0_2px_8px_rgb(0_0_0/0.8)]">
            {texts.campaignDone}
          </p>
        ) : (
          <div className="flex flex-col items-center gap-[0.4cqw]">
            <p
              className={cn(
                ACTION_FONT,
                "-skew-x-6 text-[3cqw] leading-none text-[#ffd83a] italic [text-shadow:0_2px_8px_rgb(0_0_0/0.8)]",
              )}
            >
              {texts.levelNames[level.id]}
            </p>
            {(level.kind === "boss" || level.kind === "workshop") && (
              <p className="text-[1.4cqw] font-bold tracking-[0.3em] uppercase [text-shadow:0_2px_8px_rgb(0_0_0/0.8)]">
                {level.kind === "boss" ? texts.bossLevel : workshopLine(level, texts)}
              </p>
            )}
            {level.pollen > 0 && (
              <p className="text-[1.4cqw] font-bold text-[#ffd83a] [text-shadow:0_2px_8px_rgb(0_0_0/0.8)]">
                {texts.levelPollen(
                  Math.min(progress.earned[level.id] ?? 0, level.pollen),
                  level.pollen,
                )}
              </p>
            )}
          </div>
        )}
        <p className="text-[1.6cqw] font-bold [text-shadow:0_2px_8px_rgb(0_0_0/0.8)]">
          {texts.pollenOwned(progress.pollen)} · {texts.spotsOwned(progress.spots, PLAYER.spots)}
        </p>
        {level !== null && (
          <ActionButton main sound="uiStart" onClick={onStart}>
            {texts.start}
          </ActionButton>
        )}
      </ScreenFrame>
      <BackButton onBack={onBack} />
    </>
  );
}
