import { cn } from "@pocket-apps/ui/lib/utils";
import { useTexts } from "./texts.ts";

/** The color of the number: green for a smooth game, yellow below 55 pictures per second, red below 30. */
function colorOf(fps: number): string {
  if (fps >= 55) return "text-[#7ee06a]";
  return fps >= 30 ? "text-[#ffd83a]" : "text-[#ff6b5a]";
}

/**
 * The pictures per second (`?fps`), at the top right of the field. During the game, the corner is free. In the menus, the
 * counter stands under the button of the full screen. The game measures the number four times a second. After it: the
 * mean time of the JavaScript for one picture (`Stats.pictureMilliseconds`), to find out on a device whether the CPU or
 * the GPU is the limit, and the part of the pixels that the picture draws (`Stats.pixelFactor`): under 100 %, the auto
 * resolution made the picture less sharp.
 */
export function FpsCounter({
  fps,
  milliseconds,
  pixelFactor,
  playing,
}: {
  fps: number;
  milliseconds: number;
  /** The factor of the pixels that the picture draws: 1 is the full resolution. */
  pixelFactor: number;
  playing: boolean;
}) {
  const texts = useTexts();
  return (
    <p
      aria-label={`${texts.debugFramesPerSecond}: ${String(fps)}`}
      className={cn(
        "pointer-events-none absolute right-[1%] rounded-[0.4cqw] bg-[rgb(7_11_8/0.7)] px-[0.6cqw] py-[0.2cqw] font-mono text-[1.1cqw] leading-tight font-bold text-[#f4f7ee] tabular-nums",
        playing ? "top-[1.5%]" : "top-[8.5%]",
      )}
    >
      <span className={colorOf(fps)}>{fps}</span> FPS · {milliseconds.toFixed(1)} ms JS ·{" "}
      {Math.round(pixelFactor * 100)} %
    </p>
  );
}
