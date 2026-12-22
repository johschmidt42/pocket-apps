import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { SEVEN_COLORS, type SevenColor } from "../content/seven-colors.ts";
import { SEVEN_COLOR_ICONS } from "./seven-color-icons.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/**
 * The colors of Seven at the bottom right of a workshop (the user's wish, 2026-12-13): a click paints him in another
 * color for a few pollen. His color now has a golden edge. The board is at the bottom edge: over it, the pendants of Seven
 * need the room (the user, 2026-12-22).
 */
export function PaintPots({
  color,
  pollen,
  price,
  onPaint,
  onPoint,
}: {
  /** The color of Seven now. */
  color: SevenColor;
  pollen: number;
  /** The pollen for one color. */
  price: number;
  onPaint: (color: SevenColor) => void;
  /** The color under the pointer or with the focus, or null. */
  onPoint: (color: SevenColor | null) => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  const poor = pollen < price;
  return (
    <section
      aria-label={texts.paintTitle(price)}
      className="absolute top-[84%] right-[0.5%] flex flex-col items-center gap-[0.3cqw] rounded-[0.5cqw] bg-[#2a1405]/85 p-[0.45cqw] text-[#f3e7c9] shadow-[0_0.25cqw_0.6cqw_rgb(0_0_0/0.55)]"
    >
      <p aria-hidden="true" className="text-[0.88cqw] leading-tight font-bold">
        {texts.paintTitle(price)}
      </p>
      <ul className="grid grid-cols-3 gap-[0.25cqw]">
        {SEVEN_COLORS.map((one) => {
          const name = texts.sevenColorNames[one];
          const worn = one === color;
          const point = (on: boolean) => {
            onPoint(on ? one : null);
          };
          return (
            <li key={one}>
              <Button
                variant="ghost"
                aria-label={worn ? `${name}: ${texts.worn}` : texts.paintColor(name, price)}
                aria-disabled={worn || poor}
                onClick={() => {
                  if (worn || poor) return;
                  play("sevenPainted");
                  onPaint(one);
                }}
                onPointerEnter={() => {
                  point(true);
                }}
                onPointerLeave={() => {
                  point(false);
                }}
                onFocus={() => {
                  point(true);
                }}
                onBlur={() => {
                  point(false);
                }}
                className={cn(
                  "block size-[2.75cqw] rounded-[0.4cqw] border-[0.15cqw] border-transparent p-[0.1cqw] hover:bg-white/15 aria-disabled:cursor-default",
                  worn && "border-[#ffc933] bg-white/10",
                  poor && !worn && "opacity-40",
                )}
              >
                <svg viewBox="0 0 40 40" className="size-full">
                  {SEVEN_COLOR_ICONS[one]}
                </svg>
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
