import { cn } from "@pocket-apps/ui/lib/utils";
import { ArrowBigUp, Sparkles } from "lucide-react";
import type { News } from "../content/workshop.ts";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts } from "./texts.ts";

/** The colors of the sticker: red with sparkles for a new thing, gold with an arrow for a new step. */
const COLORS: Record<News, string> = {
  new: "bg-[linear-gradient(180deg,#ff7a1a,#d0122a)] text-white",
  step: "bg-[linear-gradient(180deg,#fff1a8,#ffc933)] text-[#2a1405]",
};

/** The sticker "New!" or "Upgrade!": over a thing on the workbench that is news, and on the tab of its page. */
export function NewsSticker({
  news,
  small,
  className,
}: {
  news: News;
  small: boolean;
  className?: string;
}) {
  const texts = useTexts();
  const icon = cn("shrink-0", small ? "size-[0.8cqw]" : "size-[0.9cqw]");
  return (
    <span
      aria-hidden="true"
      className={cn(
        ACTION_FONT,
        "flex -rotate-[5deg] items-center gap-[0.2cqw] rounded-[0.4cqw] leading-tight whitespace-nowrap italic shadow-[0_0.15cqw_0.4cqw_rgb(0_0_0/0.6)]",
        small ? "px-[0.45cqw] text-[0.85cqw]" : "px-[0.55cqw] py-[0.05cqw] text-[0.95cqw]",
        COLORS[news],
        className,
      )}
    >
      {news === "new" ? (
        <Sparkles className={icon} />
      ) : (
        <ArrowBigUp className={cn(icon, "fill-current")} />
      )}
      {texts.newsMarks[news]}
    </span>
  );
}
