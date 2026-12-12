import { cn } from "@pocket-apps/ui/lib/utils";
import { PLAYER } from "../content/tuning.ts";
import { ActionButton } from "./action-button.tsx";
import { useTexts } from "./texts.ts";

/**
 * The question before the player plays a won level again: he starts it with the spots that he has (the user's wish,
 * 2026-12-12). It takes the place of the button that he pressed (`side`: at the left or at the right of its place).
 * "Cancel" lies where this button was, so a double click starts nothing. It is no dialog: a dialog would be outside of
 * the field, with other sizes.
 */
export function ReplayQuestion({
  spots,
  side,
  onYes,
  onNo,
}: {
  /** The spots that he starts with. */
  spots: number;
  side: "left" | "right";
  onYes: () => void;
  onNo: () => void;
}) {
  const texts = useTexts();
  return (
    <div
      className={cn(
        "flex flex-col gap-[0.9cqw]",
        side === "left" ? "items-center" : "items-end text-right",
      )}
    >
      <p
        role="status"
        className="max-w-[36cqw] text-[1.4cqw] font-bold [text-shadow:0_2px_8px_rgb(0_0_0/0.8)]"
      >
        {texts.replayQuestion(spots, PLAYER.spots)}
      </p>
      <div className={cn("flex gap-[1.2cqw]", side === "right" && "flex-row-reverse")}>
        <ActionButton sound="uiBack" onClick={onNo}>
          {texts.replayNo}
        </ActionButton>
        <ActionButton sound="uiStart" onClick={onYes}>
          {texts.again}
        </ActionButton>
      </div>
    </div>
  );
}
