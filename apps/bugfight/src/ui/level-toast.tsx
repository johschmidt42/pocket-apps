import { cn } from "@pocket-apps/ui/lib/utils";
import { useEffect, useRef, useState } from "react";
import { seedsOf, type WeaponName } from "../content/weapons.ts";
import { ACTION_FONT } from "./action-font.ts";
import { isShotStones, useTexts, type Texts } from "./texts.ts";

/** The words on the field show for this time. */
const SHOW_MILLISECONDS = 1600;

/** What the new level gives, in a few words. */
function gainOf(level: number, weapon: WeaponName, texts: Texts): string {
  if (weapon === "spray") return texts.gasStreams(level);
  const { count } = seedsOf(level);
  // A level that adds a stone to each shot is a big step. Each other level makes the stones stronger.
  const more = count > seedsOf(level - 1).count;
  if (!more) return texts.strongerSeeds;
  return isShotStones(count) ? texts.shots[count] : texts.moreSeeds;
}

/** The level that the words show, and if Seven won or lost it. */
type Change = { level: number; rose: boolean; count: number };

/**
 * Big words in the middle of the field when the fire power changes, in the look of the title. One level more:
 * blue words, "Level 4" and what the level gives, for example "Double shot". One level less after a hit: red
 * words, "Level 3 ▼" and "Firepower lost".
 */
export function LevelToast({ level, weapon }: { level: number; weapon: WeaponName }) {
  const texts = useTexts();
  const [shown, setShown] = useState<Change | null>(null);
  const before = useRef(level);

  // The words go away after a time: a timer of the browser.
  useEffect(() => {
    const old = before.current;
    before.current = level;
    if (level === old) return;
    setShown((last) => ({ level, rose: level > old, count: (last?.count ?? 0) + 1 }));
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
      // A new key starts the animation again for each change.
      key={shown.count}
      className={cn(
        ACTION_FONT,
        "pointer-events-none absolute inset-x-0 top-[30%] flex animate-in flex-col items-center leading-none italic duration-300 zoom-in-50 fade-in",
      )}
    >
      <span
        className={cn(
          "-skew-x-6 bg-clip-text px-[0.2em] text-[6cqw] text-transparent drop-shadow-[0_0.05em_0_#0b1a2a]",
          shown.rose
            ? "bg-[linear-gradient(180deg,#e9f7ff,#7fd0ff_45%,#2f9bff)]"
            : "bg-[linear-gradient(180deg,#ffe1dc,#ff6b5a_45%,#c4160b)]",
        )}
      >
        {texts.level} {shown.level}
        {shown.rose ? "" : " ▼"}
      </span>
      <span className="text-[2.2cqw] tracking-[0.3em] [text-shadow:0_2px_8px_rgb(0_0_0/0.9)]">
        {shown.rose ? gainOf(shown.level, weapon, texts) : texts.levelLost}
      </span>
    </p>
  );
}
