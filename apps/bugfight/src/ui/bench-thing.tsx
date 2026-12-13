import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Check, Lock } from "lucide-react";
import type { ReactNode } from "react";
import type { Steps } from "../content/workshop.ts";
import type { BenchPlace } from "../render/bench-places.ts";
import { ACTION_FONT } from "./action-font.ts";
import { OFFER_PLACES } from "./offer-places.ts";

/**
 * How a thing on the workbench shows at a look (the user's wish, 2026-12-13: "Es sollte visuell besser dargestellt werden,
 * was gekauft werden kann und was nicht"):
 * - "open": the player can have it now. Bright paper with a golden edge.
 * - "gift": it is free. Golden paper.
 * - "poor": he has too few pollen. The thing is in the dark, its paper is gray.
 * - "done": he has it, or there is nothing more to buy here. Dark wood with a green mark.
 * - "worn": he uses it now (the gear). Dark wood with a golden edge.
 */
export type ThingLook = "open" | "gift" | "poor" | "done" | "worn";

/** The tag of each look. */
const TAGS: Record<ThingLook, string> = {
  open: "bg-[#f8ecd0] text-[#2a1405] outline-[0.18cqw] outline-[#ffc933]",
  gift: "bg-[#ffd84a] text-[#2a1405] outline-[0.18cqw] outline-[#fff3c0]",
  poor: "bg-[#a89c88] text-[#3a2f24]",
  done: "bg-[#33200f] text-[#e9dcc0]",
  worn: "bg-[#33200f] text-[#e9dcc0] outline-[0.18cqw] outline-[#ffc933]",
};

/** The steps of a thing: a full light for each step that Seven has, an empty one for sale here, a lock for later ones. */
function StepLights({ steps: { has, here, all } }: { steps: Steps }) {
  return (
    <span aria-hidden="true" className="flex items-center justify-center gap-[0.35cqw]">
      {Array.from({ length: all }, (_, index) => index + 1).map((step) =>
        step > Math.max(here, has) ? (
          <Lock key={step} className="size-[0.9cqw] opacity-60" />
        ) : (
          <span
            key={step}
            className={cn(
              "size-[0.85cqw] rounded-full border-[0.14cqw] border-current",
              step <= has && "border-[#b36a00] bg-[#ffb01f]",
            )}
          />
        ),
      )}
    </span>
  );
}

/** The line with a green check mark: Seven has it. */
export function DoneMark({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-center justify-center gap-[0.3cqw] text-[#9fe07a]">
      <Check className="size-[1.2cqw]" />
      {children}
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
  /** Seven uses the thing now: a green check mark stands at the corner of the tag. */
  used?: boolean;
  /** The click, or null: the player cannot have the thing now. */
  onPick: (() => void) | null;
  /** The pointer or the focus is on the thing (true), or it leaves. */
  onPoint: (on: boolean) => void;
  children: ReactNode;
}) {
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
          "pointer-events-none absolute top-full left-1/2 flex w-max -translate-x-1/2 flex-col items-center gap-[0.28cqw] rounded-[0.4cqw] px-[0.6cqw] py-[0.35cqw] text-center text-[1.05cqw] leading-tight font-bold whitespace-nowrap shadow-[0_0.25cqw_0.6cqw_rgb(0_0_0/0.55)]",
          TAGS[look],
        )}
      >
        <span className={cn(ACTION_FONT, "-skew-x-6 text-[1.2cqw] leading-none italic")}>
          {name}
        </span>
        {used && (
          <span className="absolute -top-[0.9cqw] -right-[0.7cqw] rounded-full bg-[#2f7d23] p-[0.25cqw] text-white shadow-[0_0.1cqw_0.3cqw_rgb(0_0_0/0.5)]">
            <Check className="size-[1.1cqw]" />
          </span>
        )}
        {steps !== null && <StepLights steps={steps} />}
        {children}
      </div>
    </li>
  );
}
