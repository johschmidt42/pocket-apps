import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Check, Lock } from "lucide-react";
import type { ReactNode } from "react";
import type { Steps } from "../content/workshop.ts";
import type { BenchPlace } from "../render/bench-places.ts";
import { ACTION_FONT } from "./action-font.ts";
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

/** The steps of a thing: a full light for each step that Seven has, an empty one for sale here, a lock for later ones. */
function StepLights({ steps: { has, here, all }, small }: { steps: Steps; small: boolean }) {
  return (
    <span aria-hidden="true" className="flex items-center justify-center gap-[0.35cqw]">
      {Array.from({ length: all }, (_, index) => index + 1).map((step) =>
        step > Math.max(here, has) ? (
          <Lock
            key={step}
            className={cn("opacity-60", small ? "size-[0.8cqw]" : "size-[0.9cqw]")}
          />
        ) : (
          <span
            key={step}
            className={cn(
              "rounded-full border-[0.14cqw] border-current",
              small ? "size-[0.75cqw]" : "size-[0.85cqw]",
              step <= has && "border-[#b36a00] bg-[#ffb01f]",
            )}
          />
        ),
      )}
    </span>
  );
}

/**
 * One thing on the workbench: a round button over the thing in the picture (`render/workbench-view.ts`), and a tag of
 * paper on a thread under it with its name, its steps and one line about its state (`children`). What the thing does
 * stands in the bubble of the workbench while the pointer is on it.
 */
export function BenchThing({
  place,
  name,
  label,
  look,
  steps = null,
  used = false,
  small = false,
  onPick,
  onPoint,
  children,
}: {
  place: BenchPlace;
  name: string;
  /** The name of the button for a screen reader. */
  label: string;
  look: ThingLook;
  steps?: Steps | null;
  /** Seven uses the thing now: the green ribbon "In use" stands over the tag. It is the one sign for it on the whole bench. */
  used?: boolean;
  /** True where the rows lie near to each other (`topped`): the tag is a little smaller. */
  small?: boolean;
  /** The click, or null: the player cannot have the thing now. */
  onPick: (() => void) | null;
  /** The pointer or the focus is on the thing (true), or it leaves. */
  onPoint: (on: boolean) => void;
  children: ReactNode;
}) {
  const texts = useTexts();
  const { place: at, size } = OFFER_PLACES[place];
  return (
    <li className={cn("absolute -translate-1/2", at)}>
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
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-full left-1/2 flex w-max -translate-x-1/2 flex-col items-center rounded-[0.4cqw] text-center leading-tight font-bold whitespace-nowrap shadow-[0_0.25cqw_0.6cqw_rgb(0_0_0/0.55)]",
          small
            ? "-mt-[0.7cqw] gap-[0.2cqw] px-[0.5cqw] py-[0.25cqw] text-[0.95cqw]"
            : "gap-[0.28cqw] px-[0.6cqw] py-[0.35cqw] text-[1.05cqw]",
          TAGS[look],
        )}
      >
        <span
          className={cn(
            ACTION_FONT,
            "-skew-x-6 leading-none italic",
            small ? "text-[1.1cqw]" : "text-[1.2cqw]",
          )}
        >
          {name}
        </span>
        {used && (
          <span
            className={cn(
              "absolute bottom-full left-1/2 mb-[-0.15cqw] flex -translate-x-1/2 items-center gap-[0.25cqw] rounded-t-[0.5cqw] bg-[#2f7d23] text-white shadow-[0_0.1cqw_0.3cqw_rgb(0_0_0/0.5)]",
              small ? "px-[0.6cqw] text-[0.82cqw]" : "px-[0.8cqw] py-[0.12cqw] text-[0.95cqw]",
            )}
          >
            <Check className={cn("stroke-[3.5]", small ? "size-[0.85cqw]" : "size-[1cqw]")} />
            {texts.worn}
          </span>
        )}
        {steps !== null && <StepLights steps={steps} small={small} />}
        {children}
      </div>
    </li>
  );
}
