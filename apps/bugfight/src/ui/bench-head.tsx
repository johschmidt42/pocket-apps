import { cn } from "@pocket-apps/ui/lib/utils";
import type { ReactNode } from "react";
import { ACTION_FONT, FIRE_LETTERS } from "./action-font.ts";

/** The look of a line of text on the bench. */
const LINE = "font-bold [text-shadow:0_2px_6px_rgb(0_0_0/0.8)]";

/** The head of a screen on the workbench, at the top left: its title, a part next to it, and two lines under it. */
export function BenchHead({
  title,
  hint,
  line,
  back = false,
  children,
}: {
  title: string;
  /** What the player can do now, or null. */
  hint: string | null;
  /** A line about the screen, or null. */
  line: string | null;
  /** True with the button "Back" at the top left (`BackButton`): the title stands at its right. */
  back?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="absolute top-[1.4cqw] left-[2cqw] flex flex-col gap-[0.3cqw]">
      <div className={cn("flex items-center gap-[1.2cqw]", back && "ml-[14cqw]")}>
        <h2 className={cn(ACTION_FONT, FIRE_LETTERS, "text-[3.6cqw]")}>{title}</h2>
        {children}
      </div>
      {line !== null && <p className={cn(LINE, "text-[1.15cqw] text-[#e6d2ad]")}>{line}</p>}
      {hint !== null && (
        <p role="status" className={cn(LINE, "text-[1.35cqw] text-[#ffd83a]")}>
          {hint}
        </p>
      )}
    </div>
  );
}
