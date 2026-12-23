import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Check, Lock, Star, X } from "lucide-react";
import type { ReactNode } from "react";
import type { News, Steps } from "../content/workshop.ts";
import type { BenchPlace } from "../render/bench-places.ts";
import { ACTION_FONT } from "./action-font.ts";
import { NewsSticker } from "./news-sticker.tsx";
import { OFFER_PLACES } from "./offer-places.ts";
import { useTexts } from "./texts.ts";

/**
 * How a thing on the workbench shows at a look (the user's wish, 2026-12-13: "Es sollte visuell besser dargestellt werden,
 * was gekauft werden kann und was nicht"):
 * - "open": the player can have it now. Bright paper with a golden edge.
 * - "poor": he has too few pollen. The thing is in the dark, its paper is gray.
 * - "done": he has it, or there is nothing more to buy here. Dark wood with a green mark.
 * - "worn": he uses it now. Dark wood with a golden edge.
 * - "aside": the way of a fork that he does not use now. Dark wood without an edge: the other way is the one in the light.
 */
export type ThingLook = "open" | "poor" | "done" | "worn" | "aside";

/** The tag of each look. */
const TAGS: Record<ThingLook, string> = {
  open: "bg-[#f8ecd0] text-[#2a1405] outline-[0.18cqw] outline-[#ffc933]",
  poor: "bg-[#a89c88] text-[#3a2f24]",
  done: "bg-[#33200f] text-[#e9dcc0]",
  worn: "bg-[#33200f] text-[#e9dcc0] outline-[0.18cqw] outline-[#ffc933]",
  aside: "bg-[#33200f] text-[#e9dcc0]/85",
};

/** The ribbon or the button over the tag. */
const RIBBON =
  "absolute bottom-full left-1/2 mb-[-0.15cqw] -translate-x-1/2 rounded-t-[0.5cqw] leading-tight font-bold whitespace-nowrap shadow-[0_0.1cqw_0.3cqw_rgb(0_0_0/0.5)]";

/**
 * The steps of a thing: a full light for each step that Seven has, an empty one for sale here, a lock for later ones. The last
 * step of a special weapon and of a way of the stones is a star (the user, 2026-12-22 and 2026-12-23). `feature`: true for such
 * a thing.
 */
function StepLights({
  steps: { has, here, all },
  small,
  feature,
}: {
  steps: Steps;
  small: boolean;
  feature: boolean;
}) {
  // The strength has 8 steps: its lights are smaller and nearer, so that its tag is not wider than its name.
  const many = all > 5;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex items-center justify-center",
        many ? "h-[0.85cqw] gap-[0.18cqw]" : "gap-[0.35cqw]",
      )}
    >
      {Array.from({ length: all }, (_, index) => index + 1).map((step) =>
        feature && step === all ? (
          <Star
            key={step}
            className={cn(
              "-my-[0.2cqw] fill-[#ffb01f]/25 stroke-[#b36a00] stroke-[2.5]",
              small ? "size-[1.15cqw]" : "size-[1.35cqw]",
              step <= has && "fill-[#ffb01f] drop-shadow-[0_0_0.3cqw_#ffb01f]",
              step > Math.max(here, has) && "opacity-60",
            )}
          />
        ) : step > Math.max(here, has) ? (
          <Lock
            key={step}
            className={cn(
              "opacity-60",
              many ? "size-[0.65cqw]" : small ? "size-[0.8cqw]" : "size-[0.9cqw]",
            )}
          />
        ) : (
          <span
            key={step}
            className={cn(
              "rounded-full border-[0.14cqw] border-current",
              many ? "size-[0.65cqw]" : small ? "size-[0.75cqw]" : "size-[0.85cqw]",
              step <= has && "border-[#b36a00] bg-[#ffb01f]",
            )}
          />
        ),
      )}
    </span>
  );
}

/**
 * Where the mark of news stands at the top of a thing. The label of a tray with two ways stands in the middle between them:
 * the mark of a way goes to its outer side.
 */
export type NewsSide = "middle" | "left" | "right";

/** The classes of each side. */
const NEWS_SIDES: Record<NewsSide, string> = {
  middle: "left-1/2 -translate-x-1/2",
  left: "left-0 -translate-x-[20%]",
  right: "right-0 translate-x-[20%]",
};

/**
 * One thing on the workbench: a round button over the thing in the picture (`render/workbench-view.ts`), and a tag of
 * paper on a thread under it with its name, its steps and one line about its state (`children`). What the thing does
 * stands in the bubble of the workbench while the pointer is on it. A thing that Seven owns and does not use has a button "Use"
 * at the place of the ribbon "In use" (`onUse`): a click on the thing itself buys its next step. For the same reason, the
 * ribbon of a special weapon in use can be a button with a cross, which takes the weapon off (`onTakeOff`). A thing that is news has a mark
 * at the top of the thing (`news`), and a ring of light around it until the pointer was on it (`glow`).
 */
export function BenchThing({
  place,
  name,
  label,
  look,
  steps = null,
  feature = false,
  used = false,
  finished = false,
  small = false,
  news = null,
  newsSide = "middle",
  glow = false,
  onPick,
  onUse = null,
  onTakeOff = null,
  onPoint,
  children,
}: {
  place: BenchPlace;
  name: string;
  /** The name of the button for a screen reader. */
  label: string;
  look: ThingLook;
  steps?: Steps | null;
  /** The last step shows as a star. */
  feature?: boolean;
  /** Seven uses the thing now: the green ribbon "In use" stands over the tag. It is the one sign for it on the whole bench. */
  used?: boolean;
  /** There is nothing more to buy: a check mark stands at the name, and the tag has no lights for the steps. */
  finished?: boolean;
  /** True where the things lie near to each other (the gear): the tag is a little smaller. */
  small?: boolean;
  /** Why the thing is news (`newsOf()`), or null. */
  news?: News | null;
  /** Where the mark of news stands. */
  newsSide?: NewsSide;
  /** True for a ring of light around the thing: it is news, and the pointer was not on it yet. */
  glow?: boolean;
  /** The click, or null: the player cannot have the thing now. */
  onPick: (() => void) | null;
  /** The click on the button "Use" over the tag, or null without it. `label`: its name for a screen reader. */
  onUse?: { label: string; pick: () => void } | null;
  /** The click on the ribbon "In use", or null if the ribbon is no button. `label`: its name for a screen reader. */
  onTakeOff?: { label: string; pick: () => void } | null;
  /** The pointer or the focus is on the thing (true), or it leaves. */
  onPoint: (on: boolean) => void;
  children: ReactNode;
}) {
  const texts = useTexts();
  const { place: at, size } = OFFER_PLACES[place];
  return (
    <li className={cn("absolute -translate-1/2", at)}>
      {glow && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[0.3cqw] rounded-full shadow-[0_0_2.6cqw_0.9cqw_rgb(255_200_60/0.75),inset_0_0_1.8cqw_0.4cqw_rgb(255_216_74/0.5)] ring-[0.3cqw] ring-[#ffe27a] motion-safe:animate-pulse"
        />
      )}
      <Button
        variant="ghost"
        aria-label={label}
        aria-disabled={onPick === null}
        onClick={() => onPick?.()}
        onPointerEnter={() => {
          onPoint(true);
        }}
        onPointerLeave={() => {
          onPoint(false);
        }}
        onFocus={() => {
          onPoint(true);
        }}
        onBlur={() => {
          onPoint(false);
        }}
        className={cn(
          "block rounded-full p-0 aria-disabled:cursor-default",
          look === "poor"
            ? "bg-[rgb(16_10_6/0.55)] hover:bg-[rgb(16_10_6/0.3)]"
            : "bg-transparent hover:bg-transparent",
          size,
        )}
      />
      {/* The ribbon "In use" is under the thing: the two do not touch. */}
      {news !== null && (
        <NewsSticker
          news={news}
          small={small}
          className={cn("pointer-events-none absolute -top-[0.7cqw]", NEWS_SIDES[newsSide])}
        />
      )}
      <div
        className={cn(
          "pointer-events-none absolute top-full left-1/2 w-max -translate-x-1/2",
          small ? "-mt-[0.7cqw]" : "",
        )}
      >
        <div
          aria-hidden="true"
          className={cn(
            "flex flex-col items-center rounded-[0.4cqw] text-center leading-tight font-bold whitespace-nowrap shadow-[0_0.25cqw_0.6cqw_rgb(0_0_0/0.55)]",
            small
              ? "gap-[0.2cqw] px-[0.5cqw] py-[0.25cqw] text-[0.95cqw]"
              : "gap-[0.28cqw] px-[0.6cqw] py-[0.35cqw] text-[1.05cqw]",
            TAGS[look],
          )}
        >
          <span
            className={cn(
              ACTION_FONT,
              "flex -skew-x-6 items-center gap-[0.3cqw] leading-none italic",
              small ? "text-[1.1cqw]" : "text-[1.2cqw]",
            )}
          >
            {finished && <Check className="size-[1.2cqw] shrink-0 stroke-[3.5] text-[#9fe07a]" />}
            {name}
          </span>
          {steps !== null && !finished && (
            <StepLights steps={steps} small={small} feature={feature} />
          )}
          {children}
        </div>
        {used && onTakeOff !== null && (
          <Button
            aria-label={onTakeOff.label}
            onClick={onTakeOff.pick}
            className={cn(
              RIBBON,
              "pointer-events-auto flex h-auto items-center gap-[0.35cqw] rounded-b-none bg-[#2f7d23] px-[0.7cqw] py-[0.12cqw] text-[0.95cqw] text-white hover:bg-[#3f9a31] pointer-coarse:h-8",
            )}
          >
            <Check className="size-[1cqw] stroke-[3.5]" />
            {texts.worn}
            <X className="size-[1cqw] stroke-[3.5] text-[#ffe27a]" />
          </Button>
        )}
        {used && onTakeOff === null && (
          <span
            aria-hidden="true"
            className={cn(
              RIBBON,
              "flex items-center gap-[0.25cqw] bg-[#2f7d23] text-white",
              small ? "px-[0.6cqw] text-[0.82cqw]" : "px-[0.8cqw] py-[0.12cqw] text-[0.95cqw]",
            )}
          >
            <Check className={cn("stroke-[3.5]", small ? "size-[0.85cqw]" : "size-[1cqw]")} />
            {texts.worn}
          </span>
        )}
        {onUse !== null && (
          <Button
            aria-label={onUse.label}
            onClick={onUse.pick}
            className={cn(
              RIBBON,
              "pointer-events-auto h-auto rounded-b-none bg-[#ffd84a] py-[0.12cqw] text-[#2a1405] hover:bg-[#ffe694] pointer-coarse:h-8",
              small ? "px-[0.7cqw] text-[0.85cqw]" : "px-[0.9cqw] text-[0.95cqw]",
            )}
          >
            {texts.wear}
          </Button>
        )}
      </div>
    </li>
  );
}
