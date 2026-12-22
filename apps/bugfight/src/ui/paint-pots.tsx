import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { SEVEN_COLORS, type SevenColor } from "../content/seven-colors.ts";
import { ACTION_FONT } from "./action-font.ts";
import { DoneMark } from "./done-mark.tsx";
import { SEVEN_COLOR_ICONS } from "./seven-color-icons.tsx";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/** The tag under a color on its page: its name, and its price or a check mark. */
function ColorTag({
  name,
  worn,
  price,
  poor,
}: {
  name: string;
  worn: boolean;
  price: number;
  poor: boolean;
}) {
  const texts = useTexts();
  return (
    <p
      aria-hidden="true"
      className={cn(
        "flex flex-col items-center gap-[0.35cqw] rounded-[0.4cqw] px-[0.7cqw] py-[0.45cqw] text-[1.05cqw] leading-tight font-bold whitespace-nowrap shadow-[0_0.25cqw_0.6cqw_rgb(0_0_0/0.55)]",
        worn ? "bg-[#33200f] text-[#e9dcc0]" : "bg-[#f8ecd0] text-[#2a1405]",
      )}
    >
      <span className={cn(ACTION_FONT, "-skew-x-6 text-[1.2cqw] leading-none italic")}>{name}</span>
      {worn ? (
        <DoneMark>{texts.worn}</DoneMark>
      ) : (
        <span
          className={cn(
            "rounded-full px-[0.8cqw] py-[0.1cqw] text-white",
            poor ? "bg-[#8f1d14]" : "bg-[#2f7d23]",
          )}
        >
          {texts.pollenPrice(price)}
        </span>
      )}
    </p>
  );
}

/**
 * The colors of Seven at the bottom right of a workshop (the user's wish, 2026-12-13): a click paints him in another
 * color for a few pollen. His color now has a golden edge. The board is at the bottom edge: over it, the pendants of Seven
 * need the room (the user, 2026-12-22). In a large workshop, the colors have their own page: there they lie `large` in a row
 * on the mat, each with its name and its price (the user, 2026-12-22).
 */
export function PaintPots({
  large,
  color,
  pollen,
  price,
  onPaint,
  onPoint,
}: {
  /** True on the page of a large workshop. */
  large: boolean;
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
      className={
        large
          ? "absolute top-[34%] left-[2.4%] w-[80.2%]"
          : "absolute top-[84%] right-[0.5%] flex flex-col items-center gap-[0.3cqw] rounded-[0.5cqw] bg-[#2a1405]/85 p-[0.45cqw] text-[#f3e7c9] shadow-[0_0.25cqw_0.6cqw_rgb(0_0_0/0.55)]"
      }
    >
      {!large && (
        <p aria-hidden="true" className="text-[0.88cqw] leading-tight font-bold">
          {texts.paintTitle(price)}
        </p>
      )}
      <ul className={large ? "grid grid-cols-6" : "grid grid-cols-3 gap-[0.25cqw]"}>
        {SEVEN_COLORS.map((one) => {
          const name = texts.sevenColorNames[one];
          const worn = one === color;
          const point = (on: boolean) => {
            onPoint(on ? one : null);
          };
          return (
            <li key={one} className="flex flex-col items-center gap-[0.8cqw]">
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
                  "block border-transparent hover:bg-white/15 aria-disabled:cursor-default",
                  large
                    ? "size-[9.6cqw] rounded-[1.2cqw] border-[0.25cqw] p-[0.8cqw]"
                    : "size-[2.75cqw] rounded-[0.4cqw] border-[0.15cqw] p-[0.1cqw]",
                  worn && "border-[#ffc933] bg-white/10",
                  poor && !worn && "opacity-40",
                )}
              >
                <svg viewBox="0 0 40 40" className="size-full">
                  {SEVEN_COLOR_ICONS[one]}
                </svg>
              </Button>
              {large && <ColorTag name={name} worn={worn} price={price} poor={poor} />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
