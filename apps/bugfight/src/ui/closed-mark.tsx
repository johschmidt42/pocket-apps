import { cn } from "@pocket-apps/ui/lib/utils";
import { Check, Lock } from "lucide-react";
import type { PageSale } from "../render/bench-places.ts";
import { useTexts } from "./texts.ts";

/** The mark on the tab of a page with nothing to buy: a check mark, or a lock when a later workshop sells more. */
export function ClosedMark({ sale }: { sale: Exclude<PageSale, "open"> }) {
  const texts = useTexts();
  const Icon = sale === "done" ? Check : Lock;
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "grid size-[1.45cqw] place-items-center rounded-full border-[0.12cqw] border-dashed bg-black/35",
          sale === "done"
            ? "border-[#9fe07a]/70 text-[#9fe07a]"
            : "border-[#ffcf7a]/60 text-[#ffcf7a]",
        )}
      >
        <Icon className={cn("size-[0.9cqw]", sale === "done" && "stroke-[3.5]")} />
      </span>
      <span className="sr-only">({texts.pageSales[sale]})</span>
    </>
  );
}
