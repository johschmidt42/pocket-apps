import { cn } from "@pocket-apps/ui/lib/utils";
import { Check, Lock, Star } from "lucide-react";
import type { Steps } from "../content/workshop.ts";
import { PercentText } from "./percent-text.tsx";
import { useTexts } from "./texts.ts";

/** How a step shows: Seven has it, it is the next one for sale, or it comes later. */
function markOf(step: number, { has, here }: Steps): "has" | "next" | "later" {
  if (step <= has) return "has";
  return step === has + 1 && step <= here ? "next" : "later";
}

const PILLS: Record<ReturnType<typeof markOf>, string> = {
  has: "bg-[#ffc933]",
  next: "bg-[#2f7d23] text-white",
  later: "bg-[#e6d6b4]",
};

/**
 * All steps of a way of a fork or of a special weapon, one line for each (the user, 2026-12-14: "soll man gleich alle Stufen
 * sehen können?"): he keeps such a thing for long, thus he sees where it goes before he pays for it. A check mark stands at the
 * steps that Seven has, the next one for sale is green, and a lock stands at the steps of a later chapter. `values`: what each
 * step gives (`stepValues()`). The last step of a special weapon gives a feature: it has a star and a golden edge, as its star on
 * the tag.
 */
export function StepLadder({ values, steps }: { values: readonly string[]; steps: Steps }) {
  const texts = useTexts();
  // Only a special weapon has more than three steps.
  const special = values.length > 3;
  return (
    <span
      className={cn(
        "grid grid-cols-[max-content_1fr] items-center gap-x-[0.7cqw] whitespace-nowrap",
        // A special weapon has one step more than a way: four lines have to fit the bubble.
        special
          ? "gap-y-[0.15cqw] text-[1.05cqw] leading-tight"
          : "mt-[0.3cqw] gap-y-[0.25cqw] text-[1.15cqw] leading-snug",
      )}
    >
      {values.map((value, index) => {
        const step = index + 1;
        const mark = markOf(step, steps);
        const feature = special && step === values.length;
        return (
          <span key={value} className="contents">
            <span
              className={cn(
                "flex items-center gap-[0.3cqw] rounded-[0.4cqw] px-[0.5cqw] text-[0.95cqw]",
                PILLS[mark],
                feature && "outline-[0.14cqw] outline-[#e08a00]",
                feature && mark === "later" && "bg-[#ffe9a8]",
              )}
            >
              {texts.catalogStep(step)}
              {feature && (
                <Star className="size-[0.95cqw] fill-[#ffb01f] stroke-[#b36a00] stroke-[2.5]" />
              )}
              {mark === "has" && !feature && <Check className="size-[0.95cqw] stroke-[3.5]" />}
              {step > Math.max(steps.here, steps.has) && !feature && (
                <Lock className="size-[0.9cqw]" />
              )}
            </span>
            <span
              className={cn(
                mark === "next" && "text-[#23661a]",
                mark === "later" && "text-[#2a1405]/70",
              )}
            >
              <PercentText
                text={value}
                tone={mark === "next" || mark === "later" ? "line" : "light"}
              />
            </span>
          </span>
        );
      })}
    </span>
  );
}
