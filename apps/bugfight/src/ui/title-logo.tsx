import type { SVGProps } from "react";
import { SHELL_COLORS, type SevenColor } from "../content/seven-colors.ts";
import { TITLE_ANTENNAE, TITLE_LETTERS, TITLE_VIEW_BOX } from "./title-letters.ts";

/**
 * The lacquer of the letters, from the light top to the dark edge: the shell of a ladybug.
 * The light top and the dark edge give each letter its round shape.
 */
type Lacquer = readonly [string, string, string, string];

const LACQUER: Record<"red" | "yellow" | "orange" | "black", Lacquer> = {
  red: ["#ff7a55", "#e8141f", "#930717", "#5e030d"],
  yellow: ["#fff6a8", "#ffd21f", "#d89a06", "#8a5a03"],
  orange: ["#ffd27a", "#ff8a14", "#c24d06", "#7a2a03"],
  black: ["#5a5560", "#1d1a20", "#0b090c", "#050405"],
};

/** The lacquer of the title for each color of Seven. A black Seven has black letters. */
const LACQUER_OF: Record<SevenColor, Lacquer> = {
  red: LACQUER.red,
  yellow: LACQUER.yellow,
  orange: LACQUER.orange,
  "black-red": LACQUER.black,
  "black-yellow": LACQUER.black,
  "black-orange": LACQUER.black,
};

/** The dark outline and the side of the letters: the edge of the shell. */
const EDGE = "#14020a";
/** A letter in the color of the edge, with a thick round outline. */
const EDGE_SHAPE = { fill: EDGE, stroke: EDGE, strokeWidth: 20, strokeLinejoin: "round" } as const;

/** The IDs in the SVG. Only one title shows at a time, so the IDs are fixed. */
const ID = {
  letter: (index: number) => `bugfight-title-letter-${String(index)}`,
  lacquer: "bugfight-title-lacquer",
  clip: "bugfight-title-clip",
  shadow: "bugfight-title-shadow",
  bevel: "bugfight-title-bevel",
};

/** Each letter at its place, with the given attributes. */
function letters(attributes: SVGProps<SVGUseElement> = {}) {
  return TITLE_LETTERS.map((letter, index) => (
    <use
      key={letter.transform}
      href={`#${ID.letter(index)}`}
      transform={letter.transform}
      {...attributes}
    />
  ));
}

/**
 * The name of the game as a logo: round letters with the glossy lacquer of a ladybug, black spots, and two antennae
 * on the "B". The letters have the colors of Seven, as the player chose them in the settings.
 * The logo is a picture only: the heading around it holds the name as text.
 */
export function TitleLogo({ color }: { color: SevenColor }) {
  const lacquer = LACQUER_OF[color];
  const spots = SHELL_COLORS[color].spots;
  return (
    <svg viewBox={TITLE_VIEW_BOX} aria-hidden="true" className="block w-full overflow-visible">
      <defs>
        {TITLE_LETTERS.map((letter, index) => (
          <path key={letter.transform} id={ID.letter(index)} d={letter.d} />
        ))}
        {/* The light falls from the top left: each letter gets its own light spot. */}
        <radialGradient id={ID.lacquer} cx="0.35" cy="0.1" r="1">
          <stop offset="0" stopColor={lacquer[0]} data-testid="title-lacquer" />
          <stop offset="0.4" stopColor={lacquer[1]} />
          <stop offset="0.85" stopColor={lacquer[2]} />
          <stop offset="1" stopColor={lacquer[3]} />
        </radialGradient>
        <clipPath id={ID.clip}>{letters()}</clipPath>
        <filter id={ID.shadow} x="-10%" y="-20%" width="120%" height="160%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        {/* A light from above makes the letters round and glossy. The filter blurs the shape of the letters. */}
        {/* The blurred edges are slopes, and the light shines on them. */}
        <filter id={ID.bevel} x="-5%" y="-10%" width="110%" height="120%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="blur" />
          <feSpecularLighting
            in="blur"
            surfaceScale="7"
            specularConstant="1.1"
            specularExponent="22"
            lightingColor="#fff"
            result="light"
          >
            <fePointLight x="290" y="-700" z="500" />
          </feSpecularLighting>
          <feComposite in="light" in2="SourceAlpha" operator="in" result="lightInside" />
          <feComposite
            in="SourceGraphic"
            in2="lightInside"
            operator="arithmetic"
            k1="0"
            k2="1"
            k3="0.75"
            k4="0"
          />
        </filter>
      </defs>
      {/* The shadow on the ground, the side of the letters, and their outline. */}
      <g filter={`url(#${ID.shadow})`} opacity="0.6" transform="translate(6 24)">
        {letters({ stroke: "#000", strokeWidth: 22, strokeLinejoin: "round" })}
      </g>
      <g transform="translate(0 12)">{letters(EDGE_SHAPE)}</g>
      {letters(EDGE_SHAPE)}
      <g fill="none" stroke={EDGE} strokeWidth="9" strokeLinecap="round">
        {TITLE_ANTENNAE.stalks.map((stalk) => (
          <path key={stalk} d={stalk} />
        ))}
      </g>
      {TITLE_ANTENNAE.knobs.map(([x, y]) => (
        <circle key={`${String(x)} ${String(y)}`} cx={x} cy={y} r="11" fill={EDGE} />
      ))}
      {/* The lacquer with its spots. The light of the bevel falls on both. */}
      <g filter={`url(#${ID.bevel})`}>
        {letters({ fill: `url(#${ID.lacquer})` })}
        <g clipPath={`url(#${ID.clip})`} fill={spots} data-testid="title-spots">
          {TITLE_LETTERS.map((letter) => (
            <g key={letter.transform} transform={letter.transform}>
              {letter.spots.map(([x, y, radius]) => (
                <circle key={`${String(x)} ${String(y)}`} cx={x} cy={y} r={radius} />
              ))}
            </g>
          ))}
        </g>
      </g>
      {/* The reflection of the light: one white spot at the top left of each letter. */}
      <g clipPath={`url(#${ID.clip})`} fill="#fff" opacity="0.85">
        {TITLE_LETTERS.map((letter) => (
          <ellipse key={letter.transform} transform={letter.transform} {...letter.gloss} />
        ))}
      </g>
    </svg>
  );
}
