import { cn } from "@pocket-apps/ui/lib/utils";
import { useId, type ReactNode } from "react";
import type { SevenColor } from "../content/seven-colors.ts";
import { ACTION_FONT } from "./action-font.ts";
import { BonusAmount } from "./bonus-amount.tsx";
import { ClearedFinale } from "./cleared-finale.tsx";
import { ClearedJar } from "./cleared-jar.tsx";
import { ClearedTitle } from "./cleared-title.tsx";
import { FlowerBonus } from "./flower-bonus.tsx";
import { MissedBonus } from "./missed-bonus.tsx";
import { FlyingGrains, type Grain } from "./flying-grains.tsx";
import { PouchBonus } from "./pouch-bonus.tsx";
import { ThistleBonus } from "./thistle-bonus.tsx";
import { ShieldBonus } from "./shield-bonus.tsx";
import {
  BONUS_SCENE,
  countAt,
  FILL,
  foundAt,
  JAR_LANDS,
  levelAt,
  type BonusKind,
  type Show,
} from "./cleared-show.ts";
import { easeOut, jolt, phase, placed, pop, scattered, type Point } from "./cleared-motion.ts";
import { useTexts } from "./texts.ts";

/** The ground of the jar and of the icons, and the line of the numbers under them. */
const GROUND = 54.5;
const NUMBERS = 59.8;
/** The size of the jar, and its mouth over its ground. */
const JAR_SIZE = 0.9;
const MOUTH = -31 * JAR_SIZE;

/** The collected pollen come from all sides. */
const COLLECTED: Grain[] = Array.from({ length: 26 }, (_, id) => {
  const side = id % 2 === 0 ? -1 : 1;
  return {
    id,
    from: { x: side * (26 + scattered(id, 8) * 46), y: -34 + scattered(id, 9) * 44 },
    lift: 4 + scattered(id, 10) * 10,
    late: id / 26,
  };
});

/** The bonuses at the right of the jar, from left to right: the ones of the talismans first, the flower last. */
const RIGHT: readonly BonusKind[] = ["pouch", "thistle", "allPollen"];

/**
 * The places of the shield, the jar and the bonuses at its right, for 0 to 3 bonuses at the right. With the shield alone,
 * it and the jar are a pair in the middle.
 */
const LAYOUTS = [
  { noDamage: 40, jar: 80, right: [] },
  { noDamage: 40, jar: 80, right: [120] },
  { noDamage: 32, jar: 70, right: [96, 129] },
  { noDamage: 24, jar: 60, right: [86, 111, 138] },
] as const;

/** Where the things stand. */
function placesOf(show: Show): { jar: number; bonuses: Record<BonusKind, number> } {
  const right = RIGHT.filter((kind) => show.bonuses.some((bonus) => bonus.kind === kind));
  const pair = right.length === 0 && show.bonuses.some(({ start }) => start !== null);
  const layout = LAYOUTS[right.length] ?? LAYOUTS[0];
  const bonuses: Record<BonusKind, number> = { noDamage: 0, allPollen: 0, pouch: 0, thistle: 0 };
  bonuses.noDamage = pair ? 63 : layout.noDamage;
  right.forEach((kind, index) => {
    bonuses[kind] = layout.right[index] ?? 0;
  });
  return { jar: pair ? 96 : layout.jar, bonuses };
}

/**
 * The picture of the screen after a won level, over the whole field: the title falls down, the jar jumps in and the
 * collected pollen fly into it, each bonus plays its own small scene and gives its grains to the jar, and the lid claps
 * on. `time` (seconds) gives the whole picture. A screen reader reads the words of `ClearedScreen` in its place.
 */
export function ClearedStage({
  show,
  time,
  title,
  fresh,
  color,
}: {
  show: Show;
  time: number;
  title: string;
  /** The line under the number after a new try of a won level: the grains that are new. Null after the first win. */
  fresh: string | null;
  color: SevenColor;
}) {
  const texts = useTexts();
  const id = useId();
  const places = placesOf(show);
  const starts = show.bonuses.flatMap(({ start }) => (start === null ? [] : [start]));
  const lidTime = time - show.lid;
  // The jar jumps over its place and lands. Each heap of grains and the lid push it down a little.
  const jump = phase(time, 0.12, JAR_LANDS - 0.12);
  const push =
    jolt(time, JAR_LANDS) * 0.2 +
    starts.reduce(
      (sum, start) => sum + jolt(time, start + BONUS_SCENE.fly + BONUS_SCENE.seconds * 0.7) * 0.08,
      0,
    ) +
    jolt(time, show.lid) * 0.16;
  // The clap of the lid lets all icons jump once.
  const hop = Math.sin(phase(time, show.lid, 0.3) * Math.PI) * -3.4;
  const glow = phase(time, 0.2, 0.5);
  const mouth: Point = { x: places.jar, y: GROUND + MOUTH + 3 };

  const scene = (kind: BonusKind, since: number): ReactNode => {
    switch (kind) {
      case "noDamage":
        return (
          <g transform="translate(0 -13)">
            <ShieldBonus time={since} color={color} />
          </g>
        );
      case "allPollen":
        return (
          <g transform="translate(0 -12)">
            <FlowerBonus time={since} />
          </g>
        );
      case "pouch":
        return <PouchBonus time={since} />;
      case "thistle":
        return <ThistleBonus time={since} />;
    }
  };
  /** The grains of a bonus start at its icon. At most nine fly, also for a large bonus. */
  const grainsOf = (kind: BonusKind, amount: number): Grain[] =>
    Array.from({ length: Math.min(amount, 9) }, (_, index) => ({
      id: index,
      from: {
        x: places.bonuses[kind] + (scattered(index, 11) - 0.5) * 8,
        y: GROUND - 14 + (scattered(index, 12) - 0.5) * 6,
      },
      lift: 9 + scattered(index, 13) * 7,
      late: index / Math.min(amount, 9),
    }));

  return (
    <svg
      viewBox="0 0 160 90"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full overflow-hidden"
    >
      <defs>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor="#ffcf5a" stopOpacity="0.5" />
          <stop offset="0.5" stopColor="#ff9a1f" stopOpacity="0.16" />
          <stop offset="1" stopColor="#ff9a1f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse
        cx={places.jar}
        cy={GROUND - 14}
        rx="44"
        ry="30"
        fill={`url(#${id}-glow)`}
        opacity={glow}
      />
      {show.perfect && lidTime > 0 && (
        // The rays of a perfect level turn slowly behind the jar.
        <g
          transform={`translate(${String(places.jar)} ${String(GROUND - 15)})`}
          opacity={phase(lidTime, 0, 0.3) * 0.5}
        >
          <path
            d={Array.from({ length: 12 }, (_, ray) => {
              const at = (angle: number) =>
                `${(Math.cos(angle) * 40).toFixed(1)} ${(Math.sin(angle) * 40).toFixed(1)}`;
              const angle = (ray * Math.PI) / 6;
              return `M 0 0 L ${at(angle - 0.12)} L ${at(angle + 0.12)} Z`;
            }).join(" ")}
            fill={`url(#${id}-glow)`}
            className="origin-center animate-spin [animation-duration:40s] [transform-box:fill-box] motion-reduce:animate-none"
          />
        </g>
      )}
      {show.bonuses.map(({ kind, amount, start }) => {
        const x = places.bonuses[kind];
        if (start === null) {
          return (
            <g
              key={kind}
              transform={`translate(${String(x)} ${String(GROUND - 13)})`}
              opacity={phase(time, JAR_LANDS, 0.3)}
            >
              <MissedBonus kind={kind} />
            </g>
          );
        }
        return (
          time >= start && (
            <g key={kind}>
              <g transform={`translate(${String(x)} ${String(GROUND + hop)})`}>
                {scene(kind, time - start)}
              </g>
              <g transform={`translate(${String(x)} ${String(NUMBERS)})`}>
                <BonusAmount
                  amount={amount}
                  name={texts.bonusNames[kind]}
                  time={time - start - BONUS_SCENE.act}
                />
              </g>
            </g>
          )
        );
      })}
      {/* The jar. */}
      {jump > 0 && (
        <g
          transform={placed({
            x: places.jar,
            y: GROUND + (1 - pop(jump)) * 44,
            wide: JAR_SIZE * (1 + push),
            high: JAR_SIZE * (1 - push),
          })}
        >
          <ClearedJar
            level={levelAt(show, time)}
            label={`${String(foundAt(show, time))} / ${String(show.all)}`}
            lidTime={lidTime}
            golden={show.perfect}
          />
        </g>
      )}
      <g transform={`translate(${String(mouth.x)} ${String(mouth.y)})`}>
        <FlyingGrains
          grains={COLLECTED.slice(0, show.pollen)}
          to={{ x: 0, y: 0 }}
          share={phase(time, FILL.start - 0.1, FILL.seconds)}
        />
      </g>
      {show.bonuses.map(({ kind, amount, start }) => (
        <FlyingGrains
          key={kind}
          grains={grainsOf(kind, amount)}
          to={mouth}
          share={start === null ? 0 : phase(time, start + BONUS_SCENE.fly, BONUS_SCENE.seconds)}
        />
      ))}
      <g transform={`translate(${String(places.jar)} ${String(GROUND + MOUTH)})`}>
        <ClearedFinale time={lidTime} perfect={show.perfect ? texts.perfect : null} />
      </g>
      {/* All grains in the jar. The number jumps with each bonus. */}
      {jump > 0 && (
        <g
          transform={placed({
            x: places.jar,
            y: NUMBERS,
            wide: 1 + push,
            high: 1 + push,
          })}
          opacity={easeOut(phase(time, JAR_LANDS, 0.2))}
        >
          <text
            y="3.2"
            textAnchor="middle"
            fontSize="9.8"
            fontStyle="italic"
            fill="#ffd83a"
            stroke="#1a0508"
            strokeWidth="2"
            strokeLinejoin="round"
            paintOrder="stroke"
            className={ACTION_FONT}
          >
            {countAt(show, time)}
          </text>
        </g>
      )}
      {fresh !== null && lidTime > 0 && (
        <text
          x={places.jar}
          y={NUMBERS + 7.1}
          textAnchor="middle"
          fontSize="3.1"
          fill="#ffe879"
          stroke="#1a0508"
          strokeWidth="1"
          strokeLinejoin="round"
          paintOrder="stroke"
          opacity={phase(lidTime, 0, 0.2)}
          className={cn(ACTION_FONT, "tracking-wide")}
        >
          {fresh}
        </text>
      )}
      <ClearedTitle title={title} time={time} />
    </svg>
  );
}
