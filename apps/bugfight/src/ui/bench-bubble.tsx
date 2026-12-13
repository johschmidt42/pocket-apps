import { cn } from "@pocket-apps/ui/lib/utils";
import { ACTION_FONT } from "./action-font.ts";

/**
 * The bubble at the top of the workbench: the words of the mechanic, or what the thing under the pointer does. It has one
 * fixed place: the tags stay small, and nothing covers the other things. Its tail points to the figure at its right.
 */
export function BenchBubble({ name, text }: { name: string | null; text: string }) {
  return (
    <p className="absolute top-[2cqw] right-[21cqw] flex min-h-[7cqw] w-[30cqw] flex-col justify-center rounded-[1.2cqw] bg-[#fdf6e3] px-[1.4cqw] py-[0.8cqw] text-[1.25cqw] leading-snug font-bold text-[#2a1405] shadow-[0_0.3cqw_0.8cqw_rgb(0_0_0/0.5)] after:absolute after:top-[2cqw] after:-right-[1.2cqw] after:border-y-[0.8cqw] after:border-l-[1.4cqw] after:border-y-transparent after:border-l-[#fdf6e3] after:content-['']">
      {name !== null && (
        <span className={cn(ACTION_FONT, "-skew-x-6 text-[1.6cqw] text-[#a5482a] italic")}>
          {name}
        </span>
      )}
      <span>{text}</span>
    </p>
  );
}
