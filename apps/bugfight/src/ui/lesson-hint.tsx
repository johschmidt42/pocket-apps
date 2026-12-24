import { cn } from "@pocket-apps/ui/lib/utils";
import { Heart, Hourglass, Move, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";
import type { Device } from "../game/controls.ts";
import type { LessonHint as Hint } from "../sim/lesson.ts";
import { ACTION_FONT } from "./action-font.ts";
import { MouseButton } from "./mouse-button.tsx";
import { PadButton } from "./pad-button.tsx";
import { useTexts } from "./texts.ts";
import { DARK_WOOD } from "./wood-style.ts";

/** A grain of pollen, as on the score. */
const POLLEN = (
  <svg viewBox="0 0 100 100" aria-hidden="true" className="h-[2cqw] shrink-0">
    <circle cx="50" cy="50" r="42" fill="#ffcf3a" stroke="#1a0d10" strokeWidth="8" />
    <circle cx="36" cy="36" r="12" fill="#fff6c4" />
  </svg>
);

/** The soap bubble of a drop, as in the game. */
const BUBBLE = (
  <svg viewBox="0 0 100 100" aria-hidden="true" className="h-[2cqw] shrink-0">
    <circle cx="50" cy="50" r="42" fill="rgb(190 240 255 / 0.3)" stroke="#bff3ff" strokeWidth="8" />
    <path
      d="M24 40 A28 28 0 0 1 44 22"
      stroke="#ffffff"
      strokeWidth="8"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
);

/** The picture of the key of each hint. */
const KEYS: Record<Hint, ReactNode> = {
  fly: <Move aria-hidden="true" className="size-[2cqw] shrink-0 text-[#ff9a1f]" />,
  shoot: <MouseButton side="left" />,
  collect: POLLEN,
  empty: <MouseButton side="left" />,
  refill: <Hourglass aria-hidden="true" className="size-[2cqw] shrink-0 text-[#ff9a1f]" />,
  gas: (
    // The key 2 on a keyboard.
    <span
      aria-hidden="true"
      className="grid size-[2cqw] shrink-0 place-items-center rounded-[0.3cqw] border-[0.15cqw] border-[#b9c4b0] bg-[#10171a] text-[1.2cqw] text-[#ff9a1f]"
    >
      2
    </span>
  ),
  spray: <MouseButton side="left" />,
  rocket: <MouseButton side="right" />,
  silk: <MouseButton side="right" />,
  unwrap: <MouseButton side="left" />,
  rain: POLLEN,
  nuptial: <ShieldAlert aria-hidden="true" className="size-[2cqw] shrink-0 text-[#ff9a1f]" />,
  perfect: POLLEN,
  roof: POLLEN,
  honey: POLLEN,
  flood: POLLEN,
  puffballs: POLLEN,
  eggs: POLLEN,
  rollers: POLLEN,
  bottles: POLLEN,
  strike: POLLEN,
  swatter: POLLEN,
  popcorn: POLLEN,
  pearl: <Move aria-hidden="true" className="size-[2cqw] shrink-0 text-[#ff9a1f]" />,
  nudge: <MouseButton side="left" />,
  snails: POLLEN,
  lily: POLLEN,
  coal: <MouseButton side="left" />,
  fossil: BUBBLE,
  cleanFloor: POLLEN,
  frog: POLLEN,
  storm: POLLEN,
  mousetraps: <MouseButton side="left" />,
  greatchain: POLLEN,
  paw: <ShieldAlert aria-hidden="true" className="size-[2cqw] shrink-0 text-[#ff9a1f]" />,
  gianttrap: <ShieldAlert aria-hidden="true" className="size-[2cqw] shrink-0 text-[#ff9a1f]" />,
  candles: POLLEN,
  draft: <ShieldAlert aria-hidden="true" className="size-[2cqw] shrink-0 text-[#ff9a1f]" />,
  relight: POLLEN,
  blaze: POLLEN,
  chain: POLLEN,
  feeding: <MouseButton side="left" />,
  hungry: <ShieldAlert aria-hidden="true" className="size-[2cqw] shrink-0 text-[#ff9a1f]" />,
  fed: POLLEN,
  poison: POLLEN,
  sprayers: <ShieldAlert aria-hidden="true" className="size-[2cqw] shrink-0 text-[#ff9a1f]" />,
  pestsGone: POLLEN,
  heat: <MouseButton side="left" />,
  noon: <ShieldAlert aria-hidden="true" className="size-[2cqw] shrink-0 text-[#ff9a1f]" />,
  sunCovered: POLLEN,
  pinwheel: <MouseButton side="left" />,
  pinwheelStorm: <ShieldAlert aria-hidden="true" className="size-[2cqw] shrink-0 text-[#ff9a1f]" />,
  pinwheelGoal: POLLEN,
  pinwheelLifts: POLLEN,
  harvester: <ShieldAlert aria-hidden="true" className="size-[2cqw] shrink-0 text-[#ff9a1f]" />,
  harvesterOver: POLLEN,
  harvesterFuses: POLLEN,
  harvesterStands: POLLEN,
  bales: <MouseButton side="left" />,
  baleStrike: POLLEN,
  baleRiders: <ShieldAlert aria-hidden="true" className="size-[2cqw] shrink-0 text-[#ff9a1f]" />,
  balesCalm: POLLEN,
  organ: <MouseButton side="left" />,
  organChord: <MouseButton side="left" />,
  organFull: POLLEN,
  organEnds: POLLEN,
  curtain: <MouseButton side="left" />,
  curtainPrey: POLLEN,
  curtainMother: <ShieldAlert aria-hidden="true" className="size-[2cqw] shrink-0 text-[#ff9a1f]" />,
  curtainGoal: POLLEN,
  curtainEnds: POLLEN,
  echoLake: <MouseButton side="left" />,
  echoCrystals: <MouseButton side="left" />,
  echoOlm: <ShieldAlert aria-hidden="true" className="size-[2cqw] shrink-0 text-[#ff9a1f]" />,
  echoGoal: POLLEN,
  echoEnds: POLLEN,
  chestnuts: <MouseButton side="left" />,
  chestnutGoal: POLLEN,
  chestnutGiant: <ShieldAlert aria-hidden="true" className="size-[2cqw] shrink-0 text-[#ff9a1f]" />,
  chestnutsOver: POLLEN,
  kite: <MouseButton side="left" />,
  kiteMoths: <MouseButton side="left" />,
  kiteFlies: POLLEN,
  frost: <MouseButton side="left" />,
  frostWarm: <MouseButton side="left" />,
  frostSun: POLLEN,
  catchCharge: BUBBLE,
  catchShield: BUBBLE,
  catchSpot: BUBBLE,
  catchRush: BUBBLE,
  heart: (
    <Heart aria-hidden="true" className="size-[2cqw] shrink-0 fill-[#e3262e] text-[#ff8a7a]" />
  ),
};

/** The picture of the key of the hints that name the mouse or a key, on a gamepad. The other hints keep their picture. */
const PAD_KEYS: Partial<Record<Hint, ReactNode>> = {
  fly: <PadButton part="stick" />,
  shoot: <PadButton part="rt" />,
  empty: <PadButton part="rt" />,
  gas: <PadButton part="rb" />,
  spray: <PadButton part="rt" />,
  rocket: <PadButton part="lt" />,
  silk: <PadButton part="lt" />,
  unwrap: <PadButton part="rt" />,
  nudge: <PadButton part="rt" />,
  coal: <PadButton part="rt" />,
  mousetraps: <PadButton part="rt" />,
  feeding: <PadButton part="rt" />,
  heat: <PadButton part="rt" />,
  pinwheel: <PadButton part="rt" />,
  bales: <PadButton part="rt" />,
  organ: <PadButton part="rt" />,
  organChord: <PadButton part="rt" />,
  curtain: <PadButton part="rt" />,
  echoLake: <PadButton part="rt" />,
  echoCrystals: <PadButton part="rt" />,
  chestnuts: <PadButton part="rt" />,
  kite: <PadButton part="rt" />,
  kiteMoths: <PadButton part="rt" />,
  frost: <PadButton part="rt" />,
  frostWarm: <PadButton part="rt" />,
};

/**
 * The hint of the step of a lesson of the tutorial, or of the start of the shower of rain (see `sim/lesson.ts`), at the top of the field under the way to the
 * goal: what Seven must do, in big letters, and its key under it. A new hint pops in. With a gamepad
 * (`device`), the key is the button of the gamepad.
 */
export function LessonHint({ hint, device }: { hint: Hint; device: Device }) {
  const texts = useTexts();
  const pad = device === "gamepad";
  return (
    <div
      role="status"
      className="pointer-events-none absolute top-[10%] left-1/2 flex -translate-x-1/2 animate-in flex-col items-center gap-[0.6cqw] duration-300 zoom-in-90 fade-in"
    >
      <p
        className={cn(
          ACTION_FONT,
          "-skew-x-6 text-center text-[2.6cqw] leading-none whitespace-nowrap text-[#ffd83a] italic [text-shadow:0_2px_8px_rgb(0_0_0/0.85)]",
        )}
      >
        {texts.lessonHints[hint]}
      </p>
      <p
        className={cn(
          DARK_WOOD,
          "flex items-center gap-[0.6cqw] rounded-[0.8cqw] border-[0.18cqw] px-[1cqw] py-[0.4cqw] text-[1.3cqw] font-bold text-[#f4f7ee]",
        )}
      >
        {(pad ? PAD_KEYS[hint] : undefined) ?? KEYS[hint]}
        {(pad ? texts.lessonPadKeys[hint] : undefined) ?? texts.lessonKeys[hint]}
      </p>
    </div>
  );
}
