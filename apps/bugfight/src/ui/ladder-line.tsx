import { cn } from "@pocket-apps/ui/lib/utils";
import { ChevronsUp } from "lucide-react";
import type { Offer } from "../content/workshop.ts";
import { DoneMark } from "./done-mark.tsx";
import { TakeOffMark } from "./take-off-mark.tsx";
import { useTexts } from "./texts.ts";
import { UseTag } from "./use-tag.tsx";

/**
 * The line on the tag of a way of a fork or of a special weapon: one short line, because the tags lie close to each other. The
 * price is green, or red when Seven has too few pollen. The arrow says that the pollen are for the next step of a thing that he
 * owns. Without a price, the lights and the locks over the line say enough. `idle`: he owns the thing and does not use it, and a
 * click uses it. `loose`: he uses the thing, and a click takes it off.
 */
export function LadderLine({
  offer: { steps, state },
  idle,
  loose,
}: {
  offer: Offer;
  idle: boolean;
  loose: boolean;
}) {
  const texts = useTexts();
  if (idle) {
    return <UseTag />;
  }
  if (loose) return <TakeOffMark />;
  if (state.kind === "all") return <DoneMark>{texts.fullyUpgraded}</DoneMark>;
  if (state.kind !== "price") return null;
  return (
    <span
      className={cn(
        "flex items-center gap-[0.2cqw] rounded-full px-[0.8cqw] py-[0.1cqw] text-white",
        state.missing === 0 ? "bg-[#2f7d23]" : "bg-[#8f1d14]",
      )}
    >
      {steps !== null && steps.has > 0 && (
        <ChevronsUp aria-hidden="true" className="-ml-[0.2cqw] size-[1.2cqw] stroke-[3]" />
      )}
      {texts.pollenPrice(state.price)}
    </span>
  );
}
