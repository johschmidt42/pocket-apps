import { cn } from "@pocket-apps/ui/lib/utils";
import type { ReactNode } from "react";
import { ACTION_FONT, FIRE_LETTERS } from "./action-font.ts";

/**
 * The frame of a screen that lies on the field: a short line, a big title and the buttons.
 * All sizes use the width of the field as their unit (`cqw`). Thus the screen fits a small field too.
 * The look is that of an action film of the 1980s: heavy, slanted letters in the colors of fire.
 * The colors are fixed, as the colors of the picture are: they do not follow the theme.
 */
export function ScreenFrame({
  line,
  title,
  dim = false,
  children,
}: {
  /** The short line over the title. */
  line?: string;
  title: string;
  /** Makes the picture behind the screen darker. */
  dim?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        // The content stays above Seven, who waits at the bottom center: his middle is 150 field units over the bottom
        // edge (9.4 % of the width of the field), his top about 12 %.
        "absolute inset-0 flex flex-col items-center justify-center gap-[2cqw] pb-[13cqw] text-center",
        dim && "bg-[rgb(4_12_6/0.6)]",
      )}
    >
      {line !== undefined && (
        <p className="text-[1.5cqw] font-bold tracking-[0.45em] uppercase [text-shadow:0_2px_8px_rgb(0_0_0/0.8)]">
          {line}
        </p>
      )}
      <h2 className={cn(ACTION_FONT, FIRE_LETTERS, "text-[8cqw]")}>{title}</h2>
      {children}
    </section>
  );
}
