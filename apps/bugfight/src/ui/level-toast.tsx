import { cn } from "@pocket-apps/ui/lib/utils";
import { useEffect, useRef, useState } from "react";
import { dandelionOf, seedsOf, type WeaponName } from "../content/weapons.ts";
import { ACTION_FONT } from "./action-font.ts";
import { isShotStones, useTexts, type Texts } from "./texts.ts";

/** The words on the field show for this time. */
const SHOW_MILLISECONDS = 1600;

/** What the new level gives, in a few words. */
function gainOf(level: number, weapon: WeaponName, texts: Texts): string {
  switch (weapon) {
    case "lens":
      return texts.hotterLens;
    case "spray":
      return texts.gasStreams(level);
    case "seeds":
      return seedsGainOf(level, texts);
    case "dandelion":
      // The levels 4, 7 and 10 add a seed to each puff. Each other level makes the seeds stronger.
      return dandelionOf(level).count > dandelionOf(level - 1).count
        ? texts.moreFluff
        : texts.strongerFluff;
  }
}

/** What the new level gives to the "Kernspucker". */
function seedsGainOf(level: number, texts: Texts): string {
  const { count } = seedsOf(level);
  // A level that adds a stone to each shot is a big step. Each other level makes the stones stronger.
  const more = count > seedsOf(level - 1).count;
  if (!more) return texts.strongerSeeds;
  return isShotStones(count) ? texts.shots[count] : texts.moreSeeds;
}

/**
 * Big words in the middle of the field when the fire power goes up one level, in the look of the title:
 * "Level 4" and what the level gives, for example "Double shot". Seven never loses a level in a game. A new game
 * sets the level back to 1: that shows no words.
 */
export function LevelToast({ level, weapon }: { level: number; weapon: WeaponName }) {
  const texts = useTexts();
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
        {texts.level} {shown}
      </span>
      <span className="text-[2.2cqw] tracking-[0.3em] [text-shadow:0_2px_8px_rgb(0_0_0/0.9)]">
        {gainOf(shown, weapon, texts)}
      </span>
    </p>
  );
}
