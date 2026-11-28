import { cn } from "@pocket-apps/ui/lib/utils";
import { useEffect, useRef, useState } from "react";
import { seedsOf, type WeaponName } from "../content/weapons.ts";
import { ACTION_FONT } from "./action-font.ts";

/** The words on the field show for this time. */
const SHOW_MILLISECONDS = 1600;

/** The names of a shot with 2, 3 and 4 stones. */
const SHOTS: Record<number, string> = {
  2: "Doppelschuss",
  3: "Dreifachschuss",
  4: "Vierfachschuss",
};

/** What the new level gives, in a few words. */
function gainOf(level: number, weapon: WeaponName): string {
  if (weapon === "spray") return `${String(level)} Gasstrahlen`;
  const { count } = seedsOf(level);
  // A level that adds a stone to each shot is a big step. Each other level makes the stones stronger.
  const more = count > seedsOf(level - 1).count;
  return more ? (SHOTS[count] ?? "Mehr Kerne") : "Stärkere Kerne";
}

/**
 * Big words in the middle of the field when the fire power goes up one level, in the look of the title:
 * "Stufe 4" and what the level gives, for example "Doppelschuss". A level that Seven loses shows no words.
 */
export function LevelToast({ level, weapon }: { level: number; weapon: WeaponName }) {
  const [shown, setShown] = useState<number | null>(null);
  const before = useRef(level);

  // The words go away after a time: a timer of the browser.
  useEffect(() => {
    const rose = level > before.current;
    before.current = level;
    if (!rose) return;
    setShown(level);
    const timer = window.setTimeout(() => {
      setShown(null);
    }, SHOW_MILLISECONDS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [level]);

  if (shown === null) return null;
  return (
    <p
      role="status"
      // A new key starts the animation again for each new level.
      key={shown}
      className={cn(
        ACTION_FONT,
        "pointer-events-none absolute inset-x-0 top-[30%] flex animate-in flex-col items-center leading-none italic duration-300 zoom-in-50 fade-in",
      )}
    >
      <span className="-skew-x-6 bg-[linear-gradient(180deg,#e9f7ff,#7fd0ff_45%,#2f9bff)] bg-clip-text px-[0.2em] text-[6cqw] text-transparent drop-shadow-[0_0.05em_0_#0b1a2a]">
        Stufe {shown}
      </span>
      <span className="text-[2.2cqw] tracking-[0.3em] [text-shadow:0_2px_8px_rgb(0_0_0/0.9)]">
        {gainOf(shown, weapon)}
      </span>
    </p>
  );
}
