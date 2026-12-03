import { cn } from "@pocket-apps/ui/lib/utils";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ACTION_FONT } from "./action-font.ts";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/** The jar fills in this time, while the number of the pollen counts up. */
const FILL_SECONDS = 1.4;

/** The inside of the jar in the units of its picture: from this height at the top to its bottom. */
const INSIDE_TOP = 24;
const INSIDE_BOTTOM = 94;

/**
 * The pieces of the confetti: each flies to its own side and fades. The classes are full class names (Tailwind finds
 * only these). The colors are the colors of the game: gold, the orange of fire, the red of Seven, leaf green, white.
 */
const CONFETTI = [
  "bg-[#ffd83a] slide-out-to-top-[18cqw] slide-out-to-left-[3cqw] spin-out-[220deg]",
  "bg-[#ff9a1f] slide-out-to-top-[15cqw] slide-out-to-left-[11cqw] spin-out-[160deg]",
  "bg-[#e0241b] slide-out-to-top-[11cqw] slide-out-to-left-[17cqw] spin-out-[300deg]",
  "bg-[#7fc04f] slide-out-to-top-[4cqw] slide-out-to-left-[20cqw] spin-out-[120deg]",
  "bg-[#ffffff] slide-out-to-bottom-[4cqw] slide-out-to-left-[17cqw] spin-out-[260deg]",
  "bg-[#ffd83a] slide-out-to-bottom-[10cqw] slide-out-to-left-[11cqw] spin-out-[200deg]",
  "bg-[#ff9a1f] slide-out-to-bottom-[13cqw] slide-out-to-left-[4cqw] spin-out-[340deg]",
  "bg-[#e0241b] slide-out-to-top-[20cqw] slide-out-to-right-[4cqw] spin-out-[180deg]",
  "bg-[#7fc04f] slide-out-to-top-[15cqw] slide-out-to-right-[13cqw] spin-out-[240deg]",
  "bg-[#ffffff] slide-out-to-top-[10cqw] slide-out-to-right-[18cqw] spin-out-[140deg]",
  "bg-[#ffd83a] slide-out-to-top-[3cqw] slide-out-to-right-[21cqw] spin-out-[320deg]",
  "bg-[#ff9a1f] slide-out-to-bottom-[6cqw] slide-out-to-right-[17cqw] spin-out-[200deg]",
  "bg-[#e0241b] slide-out-to-bottom-[11cqw] slide-out-to-right-[10cqw] spin-out-[280deg]",
  "bg-[#7fc04f] slide-out-to-bottom-[13cqw] slide-out-to-right-[3cqw] spin-out-[100deg]",
  "bg-[#ffd83a] slide-out-to-top-[22cqw] slide-out-to-right-[8cqw] spin-out-[260deg]",
  "bg-[#ffffff] slide-out-to-top-[21cqw] slide-out-to-left-[8cqw] spin-out-[220deg]",
];

/** The grains that glow in the pollen of the jar: their places in the units of its picture. */
const GRAINS: [number, number][] = [
  [22, 86],
  [40, 80],
  [56, 88],
  [30, 68],
  [50, 62],
  [24, 48],
  [44, 42],
  [58, 52],
  [36, 32],
];

/**
 * The jar of pollen at the end of a won level of the campaign (an idea of the user, after the jar of Rayman Legends).
 * The jar fills from its bottom while the number of the collected pollen counts up. It is full when Seven collected
 * all pollen that the enemies dropped. At the end, confetti bursts out of it, and `after` shows (the bonus and the
 * pollen of Seven).
 */
export function PollenJar({
  pollen,
  dropped,
  after,
}: {
  pollen: number;
  dropped: number;
  after: ReactNode;
}) {
  const texts = useTexts();
  const ids = useId();
  // The time of the animation from 0 to 1. The frames of the browser are an external system: an effect runs them.
  const [time, setTime] = useState(0);
  const play = useUiSound();
  // The sounds play once for each jar, also when React runs the effect twice (StrictMode in development).
  const sounded = useRef({ fill: false, confetti: false });
  useEffect(() => {
    let frame = 0;
    let start: number | null = null;
    // The jar fills with a rising sound, and the confetti pops at the end.
    if (!sounded.current.fill) play("jarFill");
    sounded.current.fill = true;
    const tick = (now: number) => {
      start ??= now;
      const next = Math.min((now - start) / (FILL_SECONDS * 1000), 1);
      setTime(next);
      if (next < 1) frame = requestAnimationFrame(tick);
      else if (!sounded.current.confetti) {
        sounded.current.confetti = true;
        play("confettiPop");
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [play]);
  const eased = 1 - (1 - time) ** 3;
  const share = dropped === 0 ? 1 : Math.min(pollen / dropped, 1);
  const height = (INSIDE_BOTTOM - INSIDE_TOP) * share * eased;
  const done = time >= 1;
  return (
    <div className="flex flex-col items-center gap-[0.6cqw]">
      <div className="relative">
        <svg
          viewBox="0 0 80 100"
          role="img"
          aria-label={texts.pollenJar(pollen, dropped)}
          className={cn("h-[13cqw]", done && "animate-in duration-300 zoom-in-110")}
        >
          <defs>
            <clipPath id={`${ids}-inside`}>
              <rect x="10" y={INSIDE_TOP} width="60" height={INSIDE_BOTTOM - INSIDE_TOP} rx="13" />
            </clipPath>
            <linearGradient id={`${ids}-pollen`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff3a0" />
              <stop offset="0.35" stopColor="#ffcf3a" />
              <stop offset="1" stopColor="#ff9a1f" />
            </linearGradient>
          </defs>
          {/* The glass. */}
          <rect
            x="8"
            y="20"
            width="64"
            height="77"
            rx="15"
            fill="rgb(220 240 255 / 0.16)"
            stroke="#e8f4ff"
            strokeWidth="2.5"
          />
          {/* The pollen in it: it rises from the bottom. */}
          <g clipPath={`url(#${ids}-inside)`}>
            <rect
              x="10"
              y={INSIDE_BOTTOM - height}
              width="60"
              height={height}
              fill={`url(#${ids}-pollen)`}
            />
            {GRAINS.filter(([, y]) => y > INSIDE_BOTTOM - height + 3).map(([x, y]) => (
              <circle key={`${String(x)} ${String(y)}`} cx={x} cy={y} r="2.2" fill="#fff9d8" />
            ))}
          </g>
          {/* The shine of the glass. */}
          <path
            d="M 16 34 Q 15 60 17 84"
            stroke="rgb(255 255 255 / 0.55)"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
          {/* The neck and the lid. */}
          <rect
            x="18"
            y="12"
            width="44"
            height="10"
            rx="3"
            fill="rgb(220 240 255 / 0.2)"
            stroke="#e8f4ff"
            strokeWidth="2"
          />
          <rect
            x="13"
            y="3"
            width="54"
            height="12"
            rx="4"
            fill="#b0662a"
            stroke="#1a0d10"
            strokeWidth="2"
          />
          <path d="M 17 8 L 63 8" stroke="#d98c45" strokeWidth="2" strokeLinecap="round" />
        </svg>
        {done && (
          // A ring of golden light pops out of the full jar.
          <span
            aria-hidden="true"
            className="absolute inset-0 m-auto size-[8cqw] animate-out rounded-full bg-[radial-gradient(circle,rgb(255_230_120/0.9),rgb(255_154_31/0.4)_45%,transparent_70%)] duration-700 ease-out fill-mode-forwards fade-out zoom-out-[3]"
          />
        )}
        {done &&
          CONFETTI.map((piece) => (
            <span
              key={piece}
              aria-hidden="true"
              className={cn(
                "absolute top-1/2 left-1/2 h-[1.4cqw] w-[0.9cqw] animate-out rounded-[0.15cqw] duration-[1600ms] ease-out fill-mode-forwards fade-out",
                piece,
              )}
            />
          ))}
      </div>
      <p
        aria-hidden="true"
        className={cn(
          ACTION_FONT,
          "-skew-x-6 text-[3.4cqw] leading-none text-[#ffd83a] italic [text-shadow:0_2px_8px_rgb(0_0_0/0.8)]",
        )}
      >
        {Math.round(pollen * eased)}
        <span className="text-[1.8cqw] text-[#f4f7ee]"> / {dropped}</span>
      </p>
      {/* The room of the lines is there from the start: the screen does not jump when they come. */}
      <div
        role="group"
        aria-label={texts.pollenSummary}
        aria-hidden={!done}
        className={cn(
          "flex flex-col items-center",
          done ? "animate-in duration-300 zoom-in-125" : "invisible",
        )}
      >
        {after}
      </div>
    </div>
  );
}
