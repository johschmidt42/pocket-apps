import { cn } from "@pocket-apps/ui/lib/utils";
import { ChevronsUp } from "lucide-react";
import type { Offer } from "../content/workshop.ts";
import { DoneMark } from "./done-mark.tsx";
import { useTexts } from "./texts.ts";

/**
 * The line on the tag of a way of a fork: one short line, because the trays lie close to each other. The price is green, or
 * red when Seven has too few pollen. The arrow says that the pollen are for the next step of a way that he owns. Without a
 * price, the lights and the locks over the line say enough. `idle`: he owns the way and does not use it, and a click uses it.
 */
export function WayLine({ offer: { steps, state }, idle }: { offer: Offer; idle: boolean }) {
  const texts = useTexts();
  if (idle) {
    return (
      <span className="rounded-full bg-[#ffd84a] px-[0.8cqw] py-[0.1cqw] text-[#2a1405]">
        {texts.wear}
      </span>
    );
  }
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
