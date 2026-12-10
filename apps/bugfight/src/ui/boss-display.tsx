import { cn } from "@pocket-apps/ui/lib/utils";
import type { BossBar } from "../sim/boss-bar.ts";
import { ACTION_FONT } from "./action-font.ts";
import { CryEffect } from "./cry-effect.tsx";
import { useTexts } from "./texts.ts";

/** The width of the bar in the units of its picture. */
const BAR = 392;

/** The place of a notch in the bar, for a part of the life in percent. */
const notchX = (percent: number) => (4 + (BAR * percent) / 100).toFixed(1);

/**
 * The displays of a boss over the field:
 * - The bar of its life at the top, with its name. Notches mark the starts of its phases after the first (2 for a mini
 *   boss, 4 for the boss of a chapter). From phase 2 on, the bar is red. In the last third of its phases, it throbs.
 * - Its name card at the bottom right during its entrance (the cockpit is at the bottom left): its place in the
 *   campaign over its name, in big letters.
 * - Its cries (see `CryEffect`).
 * The sim says when (`BossBar`): no timer of the browser.
 */
export function BossDisplay({ boss }: { boss: BossBar }) {
  const texts = useTexts();
  const name = texts.bossNames[boss.boss];
  const angry = boss.phase > 1;
  return (
    <>
      {boss.cry !== null && <CryEffect cry={boss.cry} label={texts.bossCries(name)} />}
      <div className="pointer-events-none absolute top-[2.5%] left-1/2 flex w-[40%] -translate-x-1/2 flex-col items-center gap-[0.4cqw]">
        <p
          className={cn(
            ACTION_FONT,
            "text-[1.3cqw] leading-none tracking-[0.2em] text-[#f4f7ee] italic drop-shadow-[0_0.1em_0_#1a0508]",
          )}
        >
          {name}
        </p>
        <svg
          viewBox="0 0 400 20"
          role="progressbar"
          aria-label={name}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={boss.life}
          className={cn("h-[1.4cqw] w-full", boss.desperate && "animate-pulse")}
        >
          <rect
            x="1"
            y="1"
            width="398"
            height="18"
            rx="4"
            fill="#10171a"
            stroke={boss.hit ? "#fffaf0" : "#ff9a1f"}
            strokeWidth={boss.hit ? 3 : 2}
          />
          {/* The part that a hit took: light for a moment, then it shrinks. */}
          <rect x="4" y="4" width={(BAR * boss.trail) / 100} height="12" rx="2" fill="#fff3d6" />
          <rect
            x="4"
            y="4"
            width={(BAR * boss.life) / 100}
            height="12"
            rx="2"
            fill={angry ? "#ff4a3a" : "#ffb21f"}
          />
          {/* The notches at the starts of its phases after the first. */}
          {boss.notches.map((notch) => (
            <path
              key={notch}
              d={`M ${notchX(notch)} 1 L ${notchX(notch)} 19`}
              stroke="#1a0508"
              strokeWidth="3"
            />
          ))}
        </svg>
      </div>
      {boss.card && (
        <div
          role="status"
          className="pointer-events-none absolute right-[3%] bottom-[6%] flex animate-in flex-col items-end gap-[0.5cqw] text-right leading-none duration-500 fade-in slide-in-from-right-8"
        >
          <span className="text-[1.3cqw] tracking-[0.25em] text-[#d9ecaa] italic">
            {texts.bossTitles[boss.boss]}
          </span>
          <span
            className={cn(
              ACTION_FONT,
              "-skew-x-6 bg-[linear-gradient(180deg,#fff6c8,#ffd83a_45%,#ff9a1f)] bg-clip-text pr-[0.2em] text-[5cqw] text-transparent italic drop-shadow-[0_0.05em_0_#2a1200]",
            )}
          >
            {name}
          </span>
        </div>
      )}
    </>
  );
}
