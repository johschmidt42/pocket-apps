import { cn } from "@pocket-apps/ui/lib/utils";

/**
 * A computer mouse from above, with one button lit in the orange of the game: the key of a weapon in the cockpit. The
 * left button fires the weapon that Seven carries, the right button the special weapon. The other button and the body
 * stay dark. A line divides the two buttons, and a small wheel sits between them. It is only a picture: the text next
 * to it names the key for a screen reader.
 */
export function MouseButton({ side, className }: { side: "left" | "right"; className?: string }) {
  return (
    <svg viewBox="0 0 24 34" aria-hidden="true" className={cn("h-[2cqw] shrink-0", className)}>
      <rect
        x="2"
        y="2"
        width="20"
        height="30"
        rx="10"
        fill="#10171a"
        stroke="#b9c4b0"
        strokeWidth="2"
      />
      <path
        d={
          side === "right"
            ? "M12 2 A10 10 0 0 1 22 12 L22 14 L12 14 Z"
            : "M12 2 A10 10 0 0 0 2 12 L2 14 L12 14 Z"
        }
        fill="#ff9a1f"
      />
      <path d="M2 14 L22 14 M12 2 L12 14" stroke="#b9c4b0" strokeWidth="1.6" />
      <rect x="10.5" y="5" width="3" height="6" rx="1.5" fill="#6f8075" />
    </svg>
  );
}
