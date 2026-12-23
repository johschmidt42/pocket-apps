import { cn } from "@pocket-apps/ui/lib/utils";
import { Lock, Star } from "lucide-react";
import type { Steps } from "../content/workshop.ts";
import { PercentText } from "./percent-text.tsx";
import { useTexts } from "./texts.ts";

/** How a step shows: Seven has it, it is the next one for sale, or it comes later. */
function markOf(step: number, { has, here }: Steps): "has" | "next" | "later" {
  if (step <= has) return "has";
  return step === has + 1 && step <= here ? "next" : "later";
}
type Mark = ReturnType<typeof markOf>;

const COINS: Record<Mark, string> = {
  has: "border-[#b36a00] bg-[#ffc933] text-[#2a1405]",
  next: "border-[#1d5515] bg-[#2f7d23] text-white",
  later: "border-[#b9a27a] bg-[#fdf6e3] text-[#8a7350]",
};
const LINES: Record<Mark, string> = {
  has: "",
  next: "text-[#23661a]",
  later: "text-[#2a1405]/60",
};

/** The coin of a step: its number, a lock for a step of a later workshop, or a star for the feature of a special weapon. */
function StepCoin({
  step,
  mark,
  locked,
  feature,
}: {
  step: number;
  mark: Mark;
  locked: boolean;
  feature: boolean;
}) {
  if (feature) {
    return (
      <Star
        aria-hidden="true"
        className={cn(
          "relative -mx-[0.2cqw] size-[1.9cqw] shrink-0 fill-[#fff3c4] stroke-[#c98a1e] stroke-[1.8]",
          mark === "has" && "fill-[#ffb01f] stroke-[#b36a00] drop-shadow-[0_0_0.4cqw_#ffb01f]",
          mark === "next" && "fill-[#7fce5f] stroke-[#1d5515]",
        )}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid size-[1.5cqw] shrink-0 place-items-center rounded-full border-[0.14cqw] text-[0.95cqw] leading-none",
        COINS[mark],
      )}
    >
      {locked ? <Lock className="size-[0.8cqw] stroke-[2.5]" /> : step}
    </span>
  );
}

/**
 * All steps of a way of a fork or of a special weapon, one line for each (the user, 2026-12-14: "soll man gleich alle Stufen
 * sehen können?"): he keeps such a thing for long, thus he sees where it goes before he pays for it. Each step is a coin on a
 * sewn thread (the user, 2026-12-22, did not like the bars with "Step 1" to "Step 4"): gold for the steps that Seven has, green
 * for the next one for sale, and pale for a later one, with a lock when this workshop does not sell it. `values`: what each step
 * gives (`stepValues()`). The last one of four steps is a star, as on the tag: the feature of a special weapon, or the best step
 * of a way.
 */
export function StepLadder({ values, steps }: { values: readonly string[]; steps: Steps }) {
  const texts = useTexts();
  // A special weapon and a way of the stones have four steps: the last one is a star.
  const long = values.length > 3;
  return (
    <span
      className={cn(
        "relative flex flex-col leading-tight",
        long ? "gap-[0.3cqw] text-[1cqw]" : "gap-[0.6cqw] text-[1.05cqw]",
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-[0.7cqw] left-[0.68cqw] border-l-[0.15cqw] border-dashed border-[#c08a3a]"
      />
      {values.map((value, index) => {
        const step = index + 1;
        const mark = markOf(step, steps);
        return (
          <span key={value} className="flex items-center gap-[0.6cqw]">
            <StepCoin
              step={step}
              mark={mark}
              locked={step > Math.max(steps.here, steps.has)}
              feature={long && step === values.length}
            />
            <span className="sr-only">{texts.catalogStep(step)}: </span>
            <span className={LINES[mark]}>
              <PercentText text={value} tone={mark === "has" ? "light" : "line"} />
            </span>
          </span>
        );
      })}
    </span>
  );
}
