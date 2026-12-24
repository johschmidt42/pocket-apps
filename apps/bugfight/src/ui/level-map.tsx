import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Gift, Split, Wrench } from "lucide-react";
import { Fragment, type ReactNode, useId } from "react";
import {
  bonusesWon,
  hasAllPollen,
  isClosed,
  type CampaignLevel,
  type CampaignPart,
} from "../content/campaign.ts";
import { companionOf } from "../content/gifts.ts";
import type { SevenColor } from "../content/seven-colors.ts";
import type { CampaignProgress } from "../schema.ts";
import { ACTION_FONT } from "./action-font.ts";
import { BonusMarks } from "./bonus-marks.tsx";
import { CHOICE_ITEM } from "./choice-style.ts";
import { BOSS_ICONS, LEVEL_ICONS } from "./enemy-icons.tsx";
import { LevelMarks } from "./level-marks.tsx";
import { fogOf, MAP_PLACES, MAP_SIZES, pathStep, shownSteps } from "./map-places.ts";
import { MAP_PICTURES } from "./map-pictures.ts";
import { FRIEND_ICONS } from "./friend-icons.tsx";
import { SEVEN_COLOR_ICONS } from "./seven-color-icons.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/** The look of a place in the fog: the player does not see yet what is there. */
const FOG =
  "absolute grid -translate-1/2 place-items-center rounded-full border-[0.25cqw] border-dashed border-[#b9c4b0]/60 bg-[rgb(8_14_10/0.5)] text-[2.4cqw] font-black text-[#e6d2ad]/80";

/** A picture on the button of a level, with a warm glow behind it: a dark figure shows on the dark wood too. */
function picture(icon: ReactNode): ReactNode {
  return (
    <svg
      viewBox="0 0 40 40"
      aria-hidden="true"
      className="size-[78%] drop-shadow-[0_0_0.35cqw_#ffd98a]"
    >
      {icon}
    </svg>
  );
}

/**
 * What stands on the button of a level: the face of a boss, the tool of a workshop, the sign of the level
 * (`LEVEL_ICONS`), or its number.
 */
function signOf(level: CampaignLevel, index: number): ReactNode {
  switch (level.kind) {
    case "boss":
      return picture(BOSS_ICONS[level.boss]);
    case "workshop": {
      const Icon = level.gifts !== undefined ? Gift : level.fork !== undefined ? Split : Wrench;
      return <Icon aria-hidden="true" className="size-[2.7cqw]" />;
    }
    case "waves":
    case "lesson":
    case "hazard": {
      const icon = LEVEL_ICONS[level.id];
      return icon === undefined ? index + 1 : picture(icon);
    }
  }
}

/**
 * The path of one part of the campaign, as a snake (`MAP_PLACES`). It shows the levels that the player won (with their
 * marks, `LevelMarks`), and the next one. A small Seven flies in circles around the chosen level (the user's wish,
 * 2026-12-12). The player can choose them, but not a closed one: a
 * workshop that he visited, or a boss that he beat. The level after the next one is in the fog: a circle with a question
 * mark. The places after that are hidden (the user's idea of the map: the path grows, and the player does not see where
 * it goes), but the shadow of the end boss waits in the middle from the start.
 */
export function LevelMap({
  part,
  open,
  chosen,
  progress,
  sevenColor,
  labelId,
  onLevel,
}: {
  part: CampaignPart;
  /** The levels of the part that the map shows: the won levels and the next one. */
  open: CampaignLevel[];
  chosen: CampaignLevel | null;
  progress: CampaignProgress;
  sevenColor: SevenColor;
  /** The id of the element with the name of the choice. */
  labelId: string;
  onLevel: (id: string) => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  const places = part.levels.map((level) => MAP_PLACES[level.id]);
  const fog = fogOf(part.levels, open);
  const end = part.levels.at(-1);
  const hidden = end !== undefined && !open.includes(end) ? end : undefined;
  const painted = MAP_PICTURES[part.id];
  const trailId = useId();
  const maskId = useId();
  const friend = companionOf(progress.gifts);
  return (
    <>
      <svg
        viewBox="0 0 100 56.25"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full"
      >
        {painted !== undefined && (
          <defs>
            {/* A soft blur: the trail looks painted, as the picture under it. */}
            <filter id={trailId} x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation={0.35} />
            </filter>
            {/* The path goes behind the things of the picture in front of it, with soft edges. */}
            <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={100} height={56.25}>
              <rect width={100} height={56.25} fill="white" />
              {painted.behind.map((box) => (
                <rect
                  key={`${String(box.x)} ${String(box.y)}`}
                  {...box}
                  rx={1}
                  fill="black"
                  filter={`url(#${trailId})`}
                />
              ))}
            </mask>
          </defs>
        )}
        {shownSteps(part.levels, open).map(({ id, index, known }) => (
          <g
            key={id}
            fill="none"
            strokeLinecap="round"
            mask={painted === undefined ? undefined : `url(#${maskId})`}
          >
            {painted !== undefined && (
              // On a painted map, the path is a trodden trail of earth through the grass, under the dashes.
              <path
                d={pathStep(places, index)}
                stroke="#7a5530"
                strokeOpacity={0.7}
                strokeWidth={2.6}
                filter={`url(#${trailId})`}
              />
            )}
            {/* A dark bed under the dashes: the path shows on each scene. */}
            <path
              d={pathStep(places, index)}
              stroke="rgb(8 14 10)"
              // On a painted map, the trail is the bed: a light bed lets its earth show.
              strokeOpacity={painted === undefined ? 0.55 : 0.3}
              strokeWidth={1.5}
            />
            <path
              d={pathStep(places, index)}
              stroke={known ? "#ffd83a" : "#b9c4b0"}
              strokeOpacity={known ? 0.9 : 0.5}
              strokeWidth={0.5}
              strokeDasharray="1.1 1.3"
            />
          </g>
        ))}
      </svg>
      <ToggleGroup
        type="single"
        aria-labelledby={labelId}
        // The group covers the field, but only its buttons take the pointer.
        className="pointer-events-none absolute inset-0 block size-full"
        value={chosen?.id ?? ""}
        onValueChange={(id) => {
          // A click on the chosen level gives no value: the choice stays.
          if (id === "") return;
          play("uiChoice");
          onLevel(id);
        }}
      >
        {open.map((level) => {
          const index = part.levels.indexOf(level);
          const cleared = progress.cleared.includes(level.id);
          const full = cleared && hasAllPollen(progress, level);
          // A workshop has no bonus.
          const bonuses = cleared && level.kind !== "workshop" ? bonusesWon(progress, level) : null;
          const got =
            bonuses === null
              ? []
              : [
                  ...(bonuses.noDamage ? [texts.bonusNames.noDamage] : []),
                  ...(bonuses.allPollen ? [texts.bonusNames.allPollen] : []),
                ];
          const { place, size } = MAP_PLACES[level.id];
          return (
            <Fragment key={level.id}>
              <ToggleGroupItem
                value={level.id}
                disabled={isClosed(level, progress)}
                aria-label={texts.levelLabel(
                  index + 1,
                  texts.levelNames[level.id],
                  cleared,
                  full,
                  got,
                )}
                className={cn(
                  CHOICE_ITEM,
                  ACTION_FONT,
                  // A closed level is dark, not clear: else the path shows through the face of a boss.
                  // A boss is less dark: its face must show under the painted cross.
                  "disabled:opacity-100",
                  level.kind === "boss" ? "disabled:brightness-75" : "disabled:brightness-50",
                  "pointer-events-auto absolute grid -translate-1/2 skew-x-0 place-items-center rounded-full border-[0.25cqw] p-0 not-italic [&_svg:not([class*='size-'])]:size-auto",
                  MAP_SIZES[size].classes,
                  place,
                )}
              >
                {signOf(level, index)}
              </ToggleGroupItem>
              {cleared && (
                <div
                  aria-hidden="true"
                  className={cn("absolute -translate-1/2", MAP_SIZES[size].classes, place)}
                >
                  <LevelMarks size={size} boss={level.kind === "boss"} full={full} />
                  {bonuses !== null && (
                    <BonusMarks {...bonuses} boss={level.kind === "boss"} color={sevenColor} />
                  )}
                </div>
              )}
              {level === chosen && (
                // The small Seven flies around the chosen level, with his head in the direction of his flight.
                <div
                  aria-hidden="true"
                  data-testid="seven-around"
                  className={cn("absolute -translate-1/2", MAP_SIZES[size].classes, place)}
                >
                  <div className="absolute -inset-[1.9cqw] animate-spin [animation-duration:4s]">
                    <svg
                      viewBox="0 0 40 40"
                      className="absolute -top-[1.7cqw] left-1/2 size-[3.4cqw] -translate-x-1/2 rotate-90 drop-shadow-[0_0.5cqw_0.3cqw_rgb(0_0_0/0.6)]"
                    >
                      {SEVEN_COLOR_ICONS[sevenColor]}
                    </svg>
                    {friend !== null && (
                      // His companion flies behind him on the same circle (the user's wish, 2026-12-23).
                      <div data-testid="friend-around" className="absolute inset-0 -rotate-50">
                        <svg
                          viewBox="0 0 40 40"
                          className="absolute -top-[1.2cqw] left-1/2 size-[2.4cqw] -translate-x-1/2 rotate-90 drop-shadow-[0_0.4cqw_0.3cqw_rgb(0_0_0/0.6)]"
                        >
                          {FRIEND_ICONS[friend]}
                        </svg>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Fragment>
          );
        })}
      </ToggleGroup>
      {fog !== undefined && fog !== hidden && (
        // More levels come, but the player does not see them yet: also not that the next one is a mini boss, so the
        // circle has the size of a step. A plain question mark: the slanted letters of the game made it look mirrored.
        <div
          aria-hidden="true"
          className={cn(FOG, MAP_SIZES.step.classes, MAP_PLACES[fog.id].place)}
        >
          ?
        </div>
      )}
      {hidden?.kind === "boss" && (
        <div
          aria-hidden="true"
          className={cn(
            FOG,
            "border-[#b9c4b0]/25 bg-[rgb(8_14_10/0.35)]",
            MAP_SIZES[MAP_PLACES[hidden.id].size].classes,
            MAP_PLACES[hidden.id].place,
          )}
        >
          <svg viewBox="0 0 40 40" className="size-[78%] opacity-60 brightness-0">
            {BOSS_ICONS[hidden.boss]}
          </svg>
        </div>
      )}
    </>
  );
}
