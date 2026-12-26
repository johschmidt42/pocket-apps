import { CoalSign } from "./coal-sign.tsx";
import { MousetrapSign } from "./mousetrap-sign.tsx";
import { CandleSign } from "./candle-sign.tsx";
import { FeedingSign } from "./feeding-sign.tsx";
import { HeatSign } from "./heat-sign.tsx";
import { JungleSign } from "./jungle-sign.tsx";
import { HarvesterSign } from "./harvester-sign.tsx";
import { PinwheelSign } from "./pinwheel-sign.tsx";
import { OrganSign } from "./organ-sign.tsx";
import { CurtainSign } from "./curtain-sign.tsx";
import { EchoSign } from "./echo-sign.tsx";
import { LakeSign } from "./lake-sign.tsx";
import { LarderSign } from "./larder-sign.tsx";
import { ChestnutsSign } from "./chestnuts-sign.tsx";
import { KiteSign } from "./kite-sign.tsx";
import { FrostSign } from "./frost-sign.tsx";
import { FogSign } from "./fog-sign.tsx";
import { FeastSign } from "./feast-sign.tsx";
import { BalesSign } from "./bales-sign.tsx";
import { ScarecrowSign } from "./scarecrow-sign.tsx";
import { CrosswindSign } from "./crosswind-sign.tsx";
import { PitcherSign } from "./pitcher-sign.tsx";
import { PoisonSign } from "./poison-sign.tsx";
import { VaultSign } from "./vault-sign.tsx";
import { FrogSign } from "./frog-sign.tsx";
import { StormSign } from "./storm-sign.tsx";
import { PearlSign } from "./pearl-sign.tsx";
import type { ReactNode } from "react";
import type { LevelId } from "../content/campaign.ts";
import type { BossChoice, EnemyChoice } from "../content/waves.ts";
import { BottleRunSign } from "./bottle-run-sign.tsx";
import { PopcornSign } from "./popcorn-sign.tsx";
import { SwatterSign } from "./swatter-sign.tsx";

// The icons of the enemies on the setup screen, in a box of 40 by 40 units. Each kind has the colors of its figure
// (`src/models/`) and the dark outline of the cockpit icons. The head is at the top. A leg or a feeler is a line in
// its color on a wider dark line, so that it shows on the dark items too.

const OUTLINE = "#1a0d10";
const EYE = "#fffdf2";
const PUPIL = "#14141a";

/** The shapes of the left side, and their mirror picture on the right side. */
function both(shapes: ReactNode): ReactNode {
  return (
    <>
      {shapes}
      <g transform="matrix(-1 0 0 1 40 0)">{shapes}</g>
    </>
  );
}

/** A leg, a feeler or a thread: a line in its color on a wider dark line. */
function limb(d: string, color: string, width = 1.5): ReactNode {
  return (
    <>
      <path
        d={d}
        fill="none"
        stroke={OUTLINE}
        strokeWidth={width + 1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
}

/** A big cartoon eye. Its pupil looks down, to Seven. */
function eye(x: number, y: number, radius: number): ReactNode {
  return (
    <>
      <circle cx={x} cy={y} r={radius} fill={EYE} stroke={OUTLINE} strokeWidth="1" />
      <circle cx={x} cy={y + radius * 0.35} r={radius * 0.52} fill={PUPIL} />
    </>
  );
}

/** An angry brow over the left eye. */
function brow(d: string): ReactNode {
  return <path d={d} fill="none" stroke={OUTLINE} strokeWidth="1.7" strokeLinecap="round" />;
}

/** The colors of an ant icon: the flying ant and the carpenter ant share the shape. */
type AntColors = { body: string; shine: string; thorax: string; limbs: string };

/**
 * An ant from the front: a big round head, angry eyes, pale wings and a fat back part. `marks` are the signs of a
 * variant, drawn over the ant.
 */
function antIcon(
  colors: AntColors,
  marks: ReactNode = null,
  /** The back body in place of the plain one. */
  back: ReactNode = null,
): ReactNode {
  return (
    <>
      {both(
        <>
          {limb("M17 20 L11 15.5 L7.5 17.5", colors.limbs)}
          {limb("M17 22.5 L10 24 L7.5 28.5", colors.limbs)}
          {limb("M18 25 L13.5 30.5 L13.5 35", colors.limbs)}
          <ellipse
            cx="10.5"
            cy="17.5"
            rx="7"
            ry="3.2"
            transform="rotate(-28 10.5 17.5)"
            fill="#e3edf5"
            fillOpacity="0.9"
            stroke={OUTLINE}
            strokeWidth="1.2"
          />
          {limb("M17.5 6.5 L15.5 2.5 L11.5 3", colors.limbs, 1.4)}
        </>,
      )}
      {back ?? (
        <>
          <ellipse
            cx="20"
            cy="29.5"
            rx="6.8"
            ry="8"
            fill={colors.body}
            stroke={OUTLINE}
            strokeWidth="1.8"
          />
          <ellipse cx="17.6" cy="26.5" rx="2" ry="3" fill={colors.shine} />
        </>
      )}
      <ellipse
        cx="20"
        cy="21"
        rx="3.6"
        ry="3.4"
        fill={colors.thorax}
        stroke={OUTLINE}
        strokeWidth="1.6"
      />
      <circle cx="20" cy="12" r="7.4" fill={colors.body} stroke={OUTLINE} strokeWidth="1.8" />
      {marks}
      {both(
        <>
          {eye(17.1, 12.2, 2.7)}
          {brow("M13.8 8.4 L19.2 10.2")}
        </>,
      )}
    </>
  );
}

/** The flying ant: rust red. */
const ant = antIcon({ body: "#b04a2b", shine: "#d4704c", thorax: "#7d2f1c", limbs: "#8a3520" });

/** The steel of the armor of the guard ant: the same colors as `STEEL` and `STEEL_DARK` in `models/bearer.ts`. */
const STEEL = "#7d8894";
const STEEL_DARK = "#545d68";

/**
 * The guard ant: the ant in pale sand, in armor of steel: a helmet over its eyes, a plate on its chest and bands
 * around its back part.
 */
const guard = antIcon(
  { body: "#c99a62", shine: "#e0bb85", thorax: "#a0703f", limbs: "#5a3a20" },
  <>
    <path
      d="M12.8 10.4 A7.4 7.4 0 0 1 27.2 10.4 Z"
      fill={STEEL}
      stroke={OUTLINE}
      strokeWidth="1.4"
    />
    <ellipse cx="20" cy="20.4" rx="3.9" ry="2.4" fill={STEEL} stroke={OUTLINE} strokeWidth="1.2" />
    <path d="M13.6 27 L26.4 27" stroke={STEEL_DARK} strokeWidth="2" strokeLinecap="round" />
    <path d="M13.4 32 L26.6 32" stroke={STEEL_DARK} strokeWidth="2" strokeLinecap="round" />
  </>,
);

/** The wood ant: deep red, a black back part, and a pale yellow tip of acid. */
const woodant = antIcon(
  { body: "#a8301c", shine: "#d0583c", thorax: "#17100d", limbs: "#5a160c" },
  <circle cx="20" cy="37.6" r="2.2" fill="#e8e27a" stroke={OUTLINE} strokeWidth="1" />,
);

/** The army ant: amber brown, with two long sickle jaws under its head. */
const armyant = antIcon(
  { body: "#a8642a", shine: "#cc8a4a", thorax: "#5a3012", limbs: "#2e1608" },
  <path
    d="M17.2 17.5 Q14.2 22 17.6 24.4 M22.8 17.5 Q25.8 22 22.4 24.4"
    fill="none"
    stroke="#24120a"
    strokeWidth="1.8"
    strokeLinecap="round"
  />,
);

/** The kamikaze ant: ochre, with a big back part and two bright yellow bands of poison on it. */
const kamikaze = antIcon(
  { body: "#b8862e", shine: "#dcae5a", thorax: "#7a4a14", limbs: "#3a240c" },
  <path
    d="M13.6 28.6 Q20 31 26.4 28.6 M14.4 33 Q20 35.2 25.6 33"
    fill="none"
    stroke="#ffd92a"
    strokeWidth="1.8"
  />,
);

/** The trap-jaw ant: dark chestnut, with two long, straight, light brown jaws held open to the sides. */
const trapjaw = antIcon(
  { body: "#6a3218", shine: "#8e5434", thorax: "#3a1a0c", limbs: "#24100a" },
  <path
    d="M6.5 19.5 L17.5 19.5 M22.5 19.5 L33.5 19.5"
    stroke="#c4844a"
    strokeWidth="2.4"
    strokeLinecap="round"
  />,
);

/** The fire ant: bright fire red, a nearly black back part with two rings in the color of embers, and a stinger. */
const fireant = antIcon(
  { body: "#ff4d1a", shine: "#ff8a5c", thorax: "#1f0c08", limbs: "#5c1a0c" },
  <>
    <path d="M20 37.5 L20 40" stroke={OUTLINE} strokeWidth="1.8" strokeLinecap="round" />
    <path
      d="M14.5 28.5 Q20 30.5 25.5 28.5 M15.2 32.5 Q20 34.3 24.8 32.5"
      fill="none"
      stroke="#ff9a3c"
      strokeWidth="1.5"
    />
  </>,
);

/** The leafcutter ant: golden brown, with a green piece of a leaf high over its head, as a sail. */
const leafcutter = antIcon(
  { body: "#c47a2c", shine: "#e09a4e", thorax: "#6b3410", limbs: "#3e200c" },
  <>
    <path
      d="M20 0.8 C26.5 2 27.5 8 23.5 11 L16.5 11 C12.5 8 13.5 2 20 0.8 Z"
      fill="#5f9e3a"
      stroke={OUTLINE}
      strokeWidth="1.1"
    />
    <path
      d="M20 2.5 L20 10.5 M20 5.5 L23 4 M20 7.5 L17 6"
      fill="none"
      stroke="#a6d870"
      strokeWidth="0.9"
    />
  </>,
);

/**
 * The carpenter ant: black with a dark red middle part, long jaws under its head, and rings of golden hair on its back
 * part.
 */
const carpenter = antIcon(
  { body: "#2d2b33", shine: "#5c5a68", thorax: "#7a2e22", limbs: "#4a4652" },
  <>
    {both(limb("M18 18.2 Q14.6 19.4 15.6 22.4", "#b9a48c", 1.4))}
    <path
      d="M13.6 27.4 H26.4 M13.3 31 H26.7 M14.6 34.6 H25.4"
      stroke="#c9a35e"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
  </>,
);

/** The tiger mosquito from above: dark with white stripes, narrow wings, long legs and the light sting forward. */
/** The colors of a mosquito icon: the tiger mosquito and the malaria mosquito share the shape. */
type MosquitoColors = { body: string; stripe: string; wing: string; legs: string; sting: string };

/** A mosquito from above: thin legs, long wings, a striped body, a round head and its sting. `marks` go on top. */
function mosquitoIcon(colors: MosquitoColors, marks: ReactNode = null): ReactNode {
  return (
    <>
      {both(
        <>
          {limb("M18 15 L11 9 L6.5 3.5", colors.legs, 1.2)}
          {limb("M17.5 17 L9 18.5 L3.5 23", colors.legs, 1.2)}
          {limb("M18 19 L12 26 L9.5 36", colors.legs, 1.2)}
          <ellipse
            cx="12.5"
            cy="24"
            rx="3"
            ry="8.5"
            transform="rotate(32 12.5 24)"
            fill={colors.wing}
            fillOpacity="0.85"
            stroke={OUTLINE}
            strokeWidth="1.2"
          />
        </>,
      )}
      {limb("M20 6 L20 0.8", colors.sting, 1.5)}
      <ellipse
        cx="20"
        cy="28"
        rx="3.6"
        ry="9.5"
        fill={colors.body}
        stroke={OUTLINE}
        strokeWidth="1.6"
      />
      <path
        d="M17 23 L23 23 M16.6 26.5 L23.4 26.5 M16.8 30 L23.2 30 M17.4 33.5 L22.6 33.5"
        stroke={colors.stripe}
        strokeWidth="1.5"
      />
      <circle cx="20" cy="16.5" r="4.6" fill={colors.body} stroke={OUTLINE} strokeWidth="1.6" />
      <path d="M20 13.5 L20 19.5" stroke={colors.stripe} strokeWidth="1.5" />
      <circle cx="20" cy="9" r="4" fill={colors.body} stroke={OUTLINE} strokeWidth="1.6" />
      {both(eye(18.3, 8.8, 2))}
      {marks}
    </>
  );
}

/** The tiger mosquito: dark, with white stripes. */
const mosquito = mosquitoIcon({
  body: "#2a3142",
  stripe: "#eef0e6",
  wing: "#dfe8f2",
  legs: "#c9cfdb",
  sting: "#d4dae4",
});

/** The malaria mosquito: brown, dark spots on its wings, and two feelers beside its sting. */
const anopheles = mosquitoIcon(
  { body: "#5b4636", stripe: "#77604c", wing: "#f1e9da", legs: "#b9a48c", sting: "#e8d9c4" },
  both(
    <>
      {limb("M18.6 6 L17.4 1", "#4a382b", 1.1)}
      <circle cx="13.9" cy="19" r="1.3" fill="#3a2a20" />
      <circle cx="11.2" cy="23.2" r="1.3" fill="#3a2a20" />
      <circle cx="8.6" cy="27.5" r="1.3" fill="#3a2a20" />
    </>,
  ),
);

/** The hover fly from above: two huge red eyes, one pair of clear wings, and the bands of a wasp on its back part. */
const hoverfly = (
  <>
    {both(
      <>
        <ellipse
          cx="8.6"
          cy="18.6"
          rx="8"
          ry="3.6"
          transform="rotate(-14 8.6 18.6)"
          fill="#e3edf5"
          fillOpacity="0.9"
          stroke={OUTLINE}
          strokeWidth="1.2"
        />
        {limb("M15.5 23 L10.5 26 L9.5 30", "#8a6a34", 1.3)}
      </>,
    )}
    <ellipse cx="20" cy="28.5" rx="7.2" ry="10" fill="#ffb21e" stroke={OUTLINE} strokeWidth="1.8" />
    <path
      d="M13.4 25.6 Q20 27.4 26.6 25.6 M13.6 31.4 Q20 33.2 26.4 31.4"
      fill="none"
      stroke="#1e1a1c"
      strokeWidth="2.6"
    />
    <path d="M16.4 36 Q20 37 23.6 36" fill="none" stroke="#1e1a1c" strokeWidth="1.8" />
    <ellipse cx="20" cy="17.2" rx="6" ry="5.6" fill="#6f6a2c" stroke={OUTLINE} strokeWidth="1.6" />
    <path d="M16.2 20.6 Q20 23 23.8 20.6" fill="none" stroke="#ffe04a" strokeWidth="2" />
    {both(
      <>
        <ellipse
          cx="15.8"
          cy="9"
          rx="4.6"
          ry="5.2"
          fill="#b5341c"
          stroke={OUTLINE}
          strokeWidth="1.6"
        />
        <ellipse cx="14.8" cy="6.6" rx="1.5" ry="1.2" fill="#ff8a5a" />
      </>,
    )}
  </>
);

/** The segments of the caterpillar from its tail up to its head: the place, the size and the side of its spot. */
const SEGMENTS = [
  { x: 15.5, y: 35.2, r: 3.9, spot: -1 },
  { x: 18.6, y: 31.2, r: 5, spot: 1 },
  { x: 22.4, y: 26.4, r: 5.9, spot: -1 },
  { x: 22.6, y: 20.4, r: 6.4, spot: 1 },
] as const;

/** The caterpillar on its silk thread: fat and green with yellow spots, a big head, mean brows and a wide grin. */
const caterpillar = (
  <>
    {limb("M20 3 L20 8", "#f4f6ee", 1.4)}
    <circle cx="20" cy="2.8" r="2.4" fill="#f4f6ee" stroke={OUTLINE} strokeWidth="1" />
    {SEGMENTS.map(({ x, y, r, spot }) => (
      <g key={y}>
        <circle cx={x} cy={y} r={r} fill="#86cf45" stroke={OUTLINE} strokeWidth="1.6" />
        <circle cx={x + spot * r * 0.45} cy={y - r * 0.2} r={r * 0.3} fill="#ffd23a" />
      </g>
    ))}
    <circle cx="20" cy="14" r="7.6" fill="#86cf45" stroke={OUTLINE} strokeWidth="1.8" />
    <ellipse cx="16.4" cy="10.8" rx="2" ry="1.2" fill="#b4e57a" />
    <path
      d="M15.4 17.4 Q20 20.8 24.6 17.4"
      fill="none"
      stroke="#2a1410"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {both(
      <>
        {eye(17.2, 13, 2.5)}
        {brow("M14 9.6 L19 11.2")}
      </>,
    )}
  </>
);

/**
 * The caterpillar of the peacock butterfly on its thread: the shape of the caterpillar, black with white dots, and
 * black spines on its sides.
 */
const peacock = (
  <>
    {limb("M20 3 L20 8", "#f4f6ee", 1.4)}
    <circle cx="20" cy="2.8" r="2.4" fill="#f4f6ee" stroke={OUTLINE} strokeWidth="1" />
    {SEGMENTS.map(({ x, y, r, spot }) => (
      <g key={y}>
        {limb(
          `M${String(x - r)} ${String(y)} L${String(x - r - 3.2)} ${String(y - 2.2)}`,
          "#3b3742",
          1.1,
        )}
        {limb(
          `M${String(x + r)} ${String(y)} L${String(x + r + 3.2)} ${String(y - 2.2)}`,
          "#3b3742",
          1.1,
        )}
        <circle cx={x} cy={y} r={r} fill="#1f1c22" stroke={OUTLINE} strokeWidth="1.6" />
        <circle cx={x + spot * r * 0.45} cy={y - r * 0.2} r={r * 0.22} fill="#f1eff4" />
        <circle cx={x - spot * r * 0.35} cy={y + r * 0.35} r={r * 0.16} fill="#f1eff4" />
      </g>
    ))}
    <circle cx="20" cy="14" r="7.6" fill="#1f1c22" stroke={OUTLINE} strokeWidth="1.8" />
    <ellipse cx="16.4" cy="10.8" rx="2" ry="1.2" fill="#4a4652" />
    <path
      d="M15.4 17.4 Q20 20.8 24.6 17.4"
      fill="none"
      stroke="#e4e0ea"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {both(
      <>
        {eye(17.2, 13, 2.5)}
        <path
          d="M14 9.6 L19 11.2"
          fill="none"
          stroke="#e4e0ea"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </>,
    )}
  </>
);

/** The earwig: a long brown body, light wing covers, light legs and feelers, and the big curved pincers at its end. */
const earwig = (
  <>
    {both(
      <>
        {limb("M18.5 5 Q15 1.5 8.5 1.5", "#c99a58", 1.2)}
        {limb("M15.5 13 L10.5 10 L8 12", "#c99a58", 1.4)}
        {limb("M15 16.5 L9 18 L7 22", "#c99a58", 1.4)}
        {limb("M15.5 20 L11 25 L11 29", "#c99a58", 1.4)}
        <path
          d="M16.8 28.5 Q9.5 32.5 16.2 39.4 Q17.8 39.8 17.6 38.4 Q13.6 33.8 19.8 31.6 Z"
          fill="#a85a2a"
          stroke={OUTLINE}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </>,
    )}
    <path
      d="M14.4 20 L25.6 20 L24.6 28.4 Q20 32.6 15.4 28.4 Z"
      fill="#5c2c18"
      stroke={OUTLINE}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M15 23.4 L25 23.4 M15.6 26.6 L24.4 26.6" stroke="#2c1208" strokeWidth="1.2" />
    <rect
      x="13.8"
      y="13.2"
      width="12.4"
      height="8"
      rx="1.8"
      fill="#b0622f"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    <path d="M20 13.2 L20 21.2" stroke={OUTLINE} strokeWidth="1.2" />
    <ellipse cx="17" cy="15.6" rx="1.4" ry="1.8" fill="#d08a4e" />
    <rect
      x="15.6"
      y="9"
      width="8.8"
      height="5"
      rx="1.6"
      fill="#5c2c18"
      stroke={OUTLINE}
      strokeWidth="1.5"
    />
    <circle cx="20" cy="6" r="4.4" fill="#5c2c18" stroke={OUTLINE} strokeWidth="1.5" />
    {both(eye(18.2, 5.8, 1.8))}
  </>
);

/** The rhinoceros beetle: a shiny brown shell, a dark head and the big horn, curved up and back. */
const beetle = (
  <>
    {both(
      <>
        {limb("M14 18 L8.5 14.5 L6.5 16.5", "#6a5446", 1.6)}
        {limb("M12.5 24 L6.5 25.5 L4.5 30", "#6a5446", 1.6)}
        {limb("M14 30 L9.5 35 L10 38.5", "#6a5446", 1.6)}
      </>,
    )}
    <ellipse cx="20" cy="27" rx="10.6" ry="11" fill="#b8741f" stroke={OUTLINE} strokeWidth="1.8" />
    <path d="M20 18 L20 38" stroke={OUTLINE} strokeWidth="1.3" />
    <ellipse
      cx="15.4"
      cy="26"
      rx="2.2"
      ry="5"
      transform="rotate(12 15.4 26)"
      fill="#f0b860"
      fillOpacity="0.9"
    />
    <ellipse
      cx="20"
      cy="17.8"
      rx="8.8"
      ry="5.2"
      fill="#8d5518"
      stroke={OUTLINE}
      strokeWidth="1.7"
    />
    <ellipse cx="16.8" cy="16.4" rx="3" ry="1.5" fill="#d0903c" />
    <path
      d="M16.4 15.6 Q14.4 8 18.4 1.4 Q21.8 0.2 22 2.6 Q19.8 8 23.6 15.6 Z"
      fill="#3a2c26"
      stroke={OUTLINE}
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M18.2 12.5 Q17.2 7.5 19.2 3.4"
      fill="none"
      stroke="#b0a49a"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    {both(eye(14.6, 14.4, 1.8))}
  </>
);

/** The points of the hot puff of the bombardier: a small star of 8 points behind its tail. */
const PUFF = Array.from({ length: 16 }, (_, index) => {
  const angle = (index / 16) * 2 * Math.PI;
  const radius = index % 2 === 0 ? 5.4 : 3;
  return `${(20 + radius * Math.sin(angle)).toFixed(1)},${(34.4 - radius * Math.cos(angle)).toFixed(1)}`;
}).join(" ");

/**
 * The rose chafer: a broad shell in metallic green with a golden shine in the middle of each cover, a bright glint,
 * the big triangle between the covers, white flecks and a small green head, as its figure.
 */
const chafer = (
  <>
    {both(
      <>
        {limb("M14 18 L8.5 14.5 L6.5 16.5", "#2b4a36", 1.5)}
        {limb("M11.5 24 L5.5 25.5 L4 30", "#2b4a36", 1.5)}
        {limb("M13 31 L9 35.5 L9.5 38.5", "#2b4a36", 1.5)}
        <ellipse
          cx="14.6"
          cy="27"
          rx="6"
          ry="10.8"
          fill="#1f9a52"
          stroke={OUTLINE}
          strokeWidth="1.7"
        />
        <ellipse cx="14.8" cy="27.4" rx="3.4" ry="7.6" fill="#c6dc45" />
        <circle cx="10.6" cy="30" r="0.8" fill="#fbfbf2" />
        <circle cx="14" cy="34.6" r="0.7" fill="#fbfbf2" />
      </>,
    )}
    <ellipse cx="12.6" cy="25" rx="1.3" ry="4.6" transform="rotate(8 12.6 25)" fill="#f4fff0" />
    <circle cx="25.6" cy="20.6" r="1" fill="#f4fff0" />
    <path d="M16.6 17.6 L23.4 17.6 L20 25.6 Z" fill="#137040" stroke={OUTLINE} strokeWidth="1.2" />
    <ellipse
      cx="20"
      cy="14.8"
      rx="8.6"
      ry="4.6"
      fill="#1f9a52"
      stroke={OUTLINE}
      strokeWidth="1.7"
    />
    <ellipse cx="18.6" cy="14.4" rx="4.6" ry="2.4" fill="#c6dc45" />
    <ellipse cx="16.4" cy="13.6" rx="1.8" ry="0.8" fill="#f4fff0" />
    {both(limb("M18.4 8.4 L16.2 5.2", "#2b4a36", 1.1))}
    <ellipse cx="20" cy="9.4" rx="4.2" ry="3.4" fill="#137040" stroke={OUTLINE} strokeWidth="1.5" />
    {both(eye(17.7, 9.2, 1.6))}
  </>
);

/** The bombardier beetle: an orange head and front, dark blue wing covers with light ribs, and a hot puff behind. */
const bombardier = (
  <>
    {both(
      <>
        {limb("M17.5 4 Q15 1.5 12 2", "#d9702a", 1.2)}
        {limb("M15 16 L9.5 13 L7 15", "#d9702a", 1.5)}
        {limb("M14 22 L8 23.5 L6 27.5", "#d9702a", 1.5)}
        {limb("M15 26.5 L11 31 L11 34.5", "#d9702a", 1.5)}
      </>,
    )}
    <polygon
      points={PUFF}
      fill="#fff1a8"
      stroke="#f0a030"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M12.6 18.5 L27.4 18.5 L27 26.5 Q20 34 13 26.5 Z"
      fill="#1b2446"
      stroke={OUTLINE}
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path
      d="M20 18.5 L20 30.5 M16.3 19.5 L16.3 28 M23.7 19.5 L23.7 28"
      stroke="#4a6aa8"
      strokeWidth="1.3"
    />
    <path
      d="M13.5 11.5 L26.5 11.5 L27.8 18.6 L12.2 18.6 Z"
      fill="#e0621c"
      stroke={OUTLINE}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <circle cx="20" cy="7.6" r="5" fill="#e0621c" stroke={OUTLINE} strokeWidth="1.6" />
    {both(eye(17.8, 7.4, 2.1))}
  </>
);

/**
 * The mortar beetle: the shape of the bombardier in olive and dark red, with a wide iron barrel at the end of its back
 * part, and a pink bubble that flies out of it.
 */
const mortar = (
  <>
    {both(
      <>
        {limb("M17.5 4 Q15 1.5 12 2", "#a8502a", 1.2)}
        {limb("M15 16 L9.5 13 L7 15", "#a8502a", 1.5)}
        {limb("M14 22 L8 23.5 L6 27.5", "#a8502a", 1.5)}
        {limb("M15 26.5 L11 31 L11 34.5", "#a8502a", 1.5)}
      </>,
    )}
    <rect
      x="15"
      y="29"
      width="10"
      height="7"
      rx="1"
      fill="#3b3530"
      stroke={OUTLINE}
      strokeWidth="1.4"
    />
    <rect
      x="14"
      y="34.5"
      width="12"
      height="3"
      rx="1.2"
      fill="#6e655c"
      stroke={OUTLINE}
      strokeWidth="1.1"
    />
    <path
      d="M12.6 18.5 L27.4 18.5 L27 26.5 Q20 34 13 26.5 Z"
      fill="#33401f"
      stroke={OUTLINE}
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path
      d="M20 18.5 L20 30.5 M16.3 19.5 L16.3 28 M23.7 19.5 L23.7 28"
      stroke="#8a5a2a"
      strokeWidth="1.3"
    />
    <path
      d="M13.5 11.5 L26.5 11.5 L27.8 18.6 L12.2 18.6 Z"
      fill="#9a3418"
      stroke={OUTLINE}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <circle cx="20" cy="7.6" r="5" fill="#9a3418" stroke={OUTLINE} strokeWidth="1.6" />
    {both(eye(17.8, 7.4, 2.1))}
    <circle cx="32" cy="34" r="4" fill="#ff2e88" stroke={OUTLINE} strokeWidth="1.1" />
    <circle cx="31" cy="33" r="1.2" fill="#ffe3f0" />
  </>
);

/** The stink bug: the shape of a shield in ochre, with dark specks, the light triangle, small red eyes and long feelers. */
const stinkbug = (
  <>
    {both(
      <>
        {limb("M18.5 5.5 L15 2 L10 1.5", "#2a1d14", 1.1)}
        {limb("M10.5 18 L5.5 16.5 L4 19", "#b8944a", 1.4)}
        {limb("M10 24 L5 26 L4.5 30", "#b8944a", 1.4)}
        {limb("M12 29 L9 33.5 L10 37", "#b8944a", 1.4)}
      </>,
    )}
    <path
      d="M13.5 10 L26.5 10 L34 16.5 L32.5 27 Q27 34 20 38.5 Q13 34 7.5 27 L6 16.5 Z"
      fill="#a07c3c"
      stroke={OUTLINE}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M8.5 25.5 Q14 31.5 20 35.5 Q26 31.5 31.5 25.5"
      fill="none"
      stroke="#efe0a6"
      strokeWidth="1.3"
      strokeDasharray="2 1.6"
    />
    <path d="M6.4 18 L33.6 18" stroke="#8a6530" strokeWidth="1.2" />
    <path
      d="M13 18 L27 18 L20 30.5 Z"
      fill="#cbab60"
      stroke={OUTLINE}
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <circle cx="20" cy="28.6" r="1.3" fill="#efe0a6" />
    <path
      d="M11 14.5 h0.01 M15.5 13 h0.01 M24.5 13 h0.01 M29 14.5 h0.01 M10 22 h0.01 M30 22 h0.01 M14 26.5 h0.01 M26 26.5 h0.01"
      stroke="#3b2a16"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <path
      d="M17 10.5 L17.4 4.5 Q20 3 22.6 4.5 L23 10.5 Z"
      fill="#8a6530"
      stroke={OUTLINE}
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {both(<circle cx="16.4" cy="8.6" r="1.5" fill="#5a1f16" stroke={OUTLINE} strokeWidth="0.8" />)}
  </>
);

/** The colors of a wasp icon: the wasp and the hornet share the shape. */
type WaspColors = { dark: string; gold: string; legs: string; wings: string };

/** The wasp from above: a yellow face with dark eyes, a black front, amber wings and a striped back part with a point. */
function waspIcon(colors: WaspColors): ReactNode {
  return (
    <>
      {both(
        <>
          {limb("M18.5 5 Q16 1.5 12.5 1.5", colors.dark, 1.2)}
          {limb("M18 14 L11.5 10.5 L8.5 12", colors.legs, 1.4)}
          {limb("M17.5 16.5 L10 18.5 L7.5 23", colors.legs, 1.4)}
          {limb("M18 19 L13 25 L12.5 30", colors.legs, 1.4)}
          <ellipse
            cx="14"
            cy="24"
            rx="2.6"
            ry="8.5"
            transform="rotate(18 14 24)"
            fill={colors.wings}
            fillOpacity="0.85"
            stroke={OUTLINE}
            strokeWidth="1.2"
          />
        </>,
      )}
      <path
        d="M20 20 Q27 21.5 26.5 28 Q25.5 33.5 20 39 Q14.5 33.5 13.5 28 Q13 21.5 20 20 Z"
        fill={colors.gold}
        stroke={OUTLINE}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M13.6 25.2 Q20 27.5 26.4 25.2 L26.2 27.8 Q20 30 13.8 27.8 Z M14.6 31 Q20 33.2 25.4 31 L24.4 33.2 Q20 35 15.6 33.2 Z"
        fill={colors.dark}
      />
      <path d="M20 23 L20 25.8" stroke={colors.dark} strokeWidth="2" strokeLinecap="round" />
      <circle cx="20" cy="15.5" r="4.6" fill={colors.dark} stroke={OUTLINE} strokeWidth="1.6" />
      <path d="M17.4 14 L18.4 17.5 M22.6 14 L21.6 17.5" stroke={colors.gold} strokeWidth="1.1" />
      <ellipse
        cx="20"
        cy="8"
        rx="5.4"
        ry="4.4"
        fill={colors.gold}
        stroke={OUTLINE}
        strokeWidth="1.6"
      />
      {both(
        <>
          <ellipse
            cx="16.4"
            cy="7.6"
            rx="1.9"
            ry="3"
            transform="rotate(-15 16.4 7.6)"
            fill="#2b1b14"
          />
          <circle cx="16" cy="6.6" r="0.7" fill="#fffbe0" />
        </>,
      )}
    </>
  );
}

/** The wasp: yellow and black. */
const wasp = waspIcon({ dark: "#1c1a20", gold: "#ffc61a", legs: "#f0b21c", wings: "#c98f3c" });

/** The hornet: gold and chestnut brown, with brown legs and wings. */
const hornet = waspIcon({ dark: "#6a2817", gold: "#f2ac16", legs: "#b8642a", wings: "#a8652e" });

/**
 * The harlequin ladybug from above: orange covers with many spots, swept back, the black "M" on its white neck shield,
 * mean eyes and its gun.
 */
const harlequin = (
  <>
    {both(
      <>
        {limb("M16 8 L12.5 3.5", "#2a2028", 1.4)}
        {limb("M11 15 L5.5 12 L4 14", "#2a2028", 1.5)}
        {limb("M9 23 L4 24.5", "#2a2028", 1.5)}
      </>,
    )}
    <rect x="18.2" y="1.6" width="3.6" height="7" rx="1" fill="#5d6675" stroke={OUTLINE} />
    {both(
      <>
        <path
          d="M19.4 17 Q7 17.5 5.6 28 Q5.4 35.5 11.5 38 Q18 36 19.4 26 Z"
          fill="#ff8a1c"
          stroke={OUTLINE}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <g fill={OUTLINE}>
          <circle cx="15.6" cy="21" r="1.5" />
          <circle cx="10.4" cy="22.6" r="1.5" />
          <circle cx="13.4" cy="26.8" r="2" />
          <circle cx="8.6" cy="29" r="1.5" />
          <circle cx="12.6" cy="33" r="1.6" />
        </g>
        <path d="M9 24.6 Q7.6 27 7.6 29" stroke="#ffd9a0" strokeWidth="1.2" fill="none" />
      </>,
    )}
    <ellipse cx="20" cy="14.6" rx="9.4" ry="5" fill="#fff3d6" stroke={OUTLINE} strokeWidth="1.6" />
    <path
      d="M15.4 17 L16 13 L20 16 L24 13 L24.6 17"
      fill="none"
      stroke={OUTLINE}
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <ellipse cx="20" cy="8.4" rx="6" ry="3.9" fill="#26222e" stroke={OUTLINE} strokeWidth="1.5" />
    {both(
      <>
        <path d="M14.8 6 L19 8.8 Q17.4 10.6 15.4 9.6 Z" fill={EYE} />
        <circle cx="17" cy="8.6" r="0.9" fill={PUPIL} />
        <path d="M14.2 5.6 L19 8.4" stroke="#ff7416" strokeWidth="1.4" strokeLinecap="round" />
      </>,
    )}
  </>
);

/** The cuckoo wasp from above: a blue green front and a ruby red back part, with the glints of metal. */
const cuckooWasp = (
  <>
    {both(
      <>
        {limb("M17.5 6 L14.5 2 L10.5 2.6", "#123a5c", 1.3)}
        {limb("M14 14 L8.5 11 L6 13", "#123a5c", 1.4)}
        {limb("M13.5 18 L7.5 20 L5.5 24", "#123a5c", 1.4)}
        <ellipse
          cx="9.6"
          cy="24.5"
          rx="3.4"
          ry="9"
          transform="rotate(38 9.6 24.5)"
          fill="#cfe6ee"
          fillOpacity="0.85"
          stroke={OUTLINE}
          strokeWidth="1.2"
        />
      </>,
    )}
    <path
      d="M20 20 Q28.6 21 28.4 28 Q27.4 35 20 38.4 Q12.6 35 11.6 28 Q11.4 21 20 20 Z"
      fill="#d81e4c"
      stroke={OUTLINE}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M12.2 28.4 Q20 31.6 27.8 28.4 M14.4 33.4 Q20 35.8 25.6 33.4"
      stroke="#7d0f36"
      strokeWidth="1.3"
      fill="none"
    />
    <ellipse cx="17.2" cy="25.6" rx="3" ry="1.9" fill="#ff8a5c" />
    <ellipse
      cx="20"
      cy="16.4"
      rx="7.8"
      ry="6.6"
      fill="#0fa3a6"
      stroke={OUTLINE}
      strokeWidth="1.8"
    />
    <path d="M14.6 19.6 Q20 22.4 25.4 19.6" stroke="#3a4bc4" strokeWidth="2" fill="none" />
    <ellipse cx="18" cy="14.4" rx="3.4" ry="2.2" fill="#3fe0b4" />
    <circle cx="16.8" cy="13.8" r="0.9" fill="#f6fffb" />
    <ellipse cx="20" cy="8.4" rx="6" ry="4" fill="#0fa3a6" stroke={OUTLINE} strokeWidth="1.6" />
    {both(
      <>
        <ellipse cx="15.8" cy="7.8" rx="2" ry="2.3" fill={EYE} stroke={OUTLINE} strokeWidth="0.9" />
        <circle cx="16.2" cy="7" r="1" fill={PUPIL} />
        <path d="M13.6 8.8 L17.8 10.2" stroke="#3a4bc4" strokeWidth="1.5" strokeLinecap="round" />
      </>,
    )}
  </>
);
/** The colors of a fly icon: the three flies of the picnic share the shape. `wide`: how fat its back part is. */
type FlyColors = {
  body: string;
  back: string;
  mark: string;
  eyes: string;
  legs: string;
  wide: number;
};

/** A fly from above: huge red eyes, a short thick body and only two wings. */
function flyIcon({ body, back, mark, eyes, legs, wide }: FlyColors, more: ReactNode = null) {
  return (
    <>
      {both(
        <>
          {limb("M16.5 13.5 L10.5 10 L9.5 3.5", legs, 1.4)}
          {limb("M15.5 18 L7.5 18.5 L3.5 23", legs, 1.4)}
          {limb("M16 22 L9.5 28.5 L9 35", legs, 1.4)}
        </>,
      )}
      <ellipse
        cx="20"
        cy="27.5"
        rx={wide}
        ry="9.5"
        fill={back}
        stroke={OUTLINE}
        strokeWidth="1.7"
      />
      <path
        d={`M${String(20 - wide * 0.82)} 25.5 Q20 28 ${String(20 + wide * 0.82)} 25.5 M${String(20 - wide * 0.72)} 31 Q20 33.5 ${String(20 + wide * 0.72)} 31`}
        fill="none"
        stroke={mark}
        strokeWidth="1.8"
      />
      {more}
      <circle cx="20" cy="17" r="6.3" fill={body} stroke={OUTLINE} strokeWidth="1.7" />
      <path
        d="M18.2 13.2 L18.2 21 M21.8 13.2 L21.8 21"
        stroke={mark}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      {both(
        <>
          <ellipse
            cx="11.5"
            cy="25.5"
            rx="4"
            ry="10"
            transform="rotate(32 11.5 25.5)"
            fill="#eaf3f5"
            fillOpacity="0.78"
            stroke={OUTLINE}
            strokeWidth="1.2"
          />
          <ellipse
            cx="15.4"
            cy="8.6"
            rx="4.4"
            ry="5.2"
            transform="rotate(16 15.4 8.6)"
            fill={eyes}
            stroke={OUTLINE}
            strokeWidth="1.6"
          />
          <circle cx="14.4" cy="6.6" r="1.2" fill={EYE} />
        </>,
      )}
    </>
  );
}

/** The house fly: grey, with brick red eyes. */
const housefly = flyIcon({
  body: "#8b92a0",
  back: "#b0a58e",
  mark: "#3a3b42",
  eyes: "#d2381f",
  legs: "#4b4d5a",
  wide: 7,
});

/** One fruit fly, small: honey brown with bright red eyes. */
const tinyFly = flyIcon({
  body: "#d88f3c",
  back: "#f0bd62",
  mark: "#6b3518",
  eyes: "#e5231b",
  legs: "#8a5526",
  wide: 7,
});

/** A cloud of fruit flies: five of them, as an arrow. */
const fruitflies = (
  <>
    <g transform="translate(12 -1) scale(0.42)">{tinyFly}</g>
    <g transform="translate(2 10) scale(0.42)">{tinyFly}</g>
    <g transform="translate(22 10) scale(0.42)">{tinyFly}</g>
    <g transform="translate(-2 23) scale(0.42)">{tinyFly}</g>
    <g transform="translate(26 23) scale(0.42)">{tinyFly}</g>
  </>
);

/** The diving beetle: a flat olive oval in a pale rim, with two long oars. */
const divingbeetle = (
  <>
    {both(
      <>
        {limb("M12.5 25 L4.5 24 L2 34", "#a8843c", 2.2)}
        {limb("M13 17 L7 14.5 L5.5 10.5", "#a8843c", 1.5)}
      </>,
    )}
    <ellipse cx="20" cy="7.6" rx="6.6" ry="4.4" fill="#4c4a26" stroke={OUTLINE} strokeWidth="1.7" />
    <ellipse cx="20" cy="22" rx="11" ry="14.5" fill="#c9b768" stroke={OUTLINE} strokeWidth="1.8" />
    <ellipse cx="20" cy="23" rx="8.6" ry="11.8" fill="#4c4a26" />
    <path d="M9.8 16.5 Q20 12.5 30.2 16.5" fill="none" stroke={OUTLINE} strokeWidth="1.5" />
    <path d="M20 14.8 L20 35.5" stroke={OUTLINE} strokeWidth="1.4" />
    <ellipse cx="15.6" cy="22" rx="1.8" ry="5.5" fill="#8a8752" transform="rotate(8 15.6 22)" />
    <circle cx="20" cy="36.2" r="3" fill="#dcebf2" stroke={OUTLINE} strokeWidth="1.3" />
    {both(<circle cx="15.6" cy="6.6" r="2.1" fill={EYE} stroke={OUTLINE} strokeWidth="1.2" />)}
  </>
);

/** The water scorpion: a dead leaf with two front legs, two eyes and a long breathing tube. */
const waterscorpion = (
  <>
    {both(
      <>
        {limb("M14.5 20 L7 20.5 L4 25", "#6b5230", 1.4)}
        {limb("M14.5 24 L8.5 28 L7 33", "#6b5230", 1.4)}
        {limb("M16 12 L9.5 7.5 L14.5 2.8", "#8a6c3e", 2.6)}
      </>,
    )}
    {limb("M20 30 L20 38.5", "#513c22", 1.8)}
    <path
      d="M20 11 C29.5 13 30 25 20 33.5 C10 25 10.5 13 20 11 Z"
      fill="#7d6138"
      stroke={OUTLINE}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M20 13.5 L20 31 M20 18 L25.5 15.5 M20 18 L14.5 15.5 M20 23 L25.5 20.5 M20 23 L14.5 20.5"
      stroke="#c4ad74"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    <ellipse cx="20" cy="10.4" rx="5" ry="3.6" fill="#7d6138" stroke={OUTLINE} strokeWidth="1.6" />
    {both(<circle cx="16.6" cy="9.4" r="1.9" fill="#ffd95e" stroke={OUTLINE} strokeWidth="1.1" />)}
  </>
);

/** The greenbottle: fat and shiny green, with a glowing egg cluster under its back part. */
const greenbottle = flyIcon(
  {
    body: "#23a65c",
    back: "#23a65c",
    mark: "#c8e65a",
    eyes: "#a3271f",
    legs: "#2d4f4a",
    wide: 9.5,
  },
  <circle cx="20" cy="36" r="3" fill="#ff2e88" stroke={OUTLINE} strokeWidth="1.3" />,
);

/** The orb weaver from above: a big round back part in rust brown with the dark leaf band and the pale cross. */
const weaver = (
  <>
    {both(
      <>
        {limb("M17 11 L11 6 L7.5 0.8", "#b98250", 1.3)}
        {limb("M16.5 12.5 L8.5 10 L2.5 6", "#b98250", 1.3)}
        {limb("M16.5 14.5 L8.5 16.5 L3 21", "#b98250", 1.3)}
        {limb("M17 16 L11 22 L8 28", "#b98250", 1.3)}
      </>,
    )}
    <circle cx="20" cy="27" r="11" fill="#8a4b26" stroke={OUTLINE} strokeWidth="1.8" />
    {both(<circle cx="13.6" cy="20" r="2.4" fill="#a8622f" stroke={OUTLINE} strokeWidth="1.1" />)}
    <path
      d="M20 17.5 Q25.5 22 24.6 29 Q23 34 20 37 Q17 34 15.4 29 Q14.5 22 20 17.5 Z"
      fill="#4e2814"
    />
    <path
      d="M20 20.5 L20 31.5 M15.8 24.6 L24.2 24.6"
      stroke="#f3e6c4"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M16.2 30 h0.01 M23.8 30 h0.01 M17.6 34 h0.01 M22.4 34 h0.01"
      stroke="#f3e6c4"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <ellipse cx="20" cy="13" rx="4.6" ry="4.4" fill="#4a2a1b" stroke={OUTLINE} strokeWidth="1.6" />
    <path
      d="M18.4 10.6 h0.01 M21.6 10.6 h0.01 M19.2 12.2 h0.01 M20.8 12.2 h0.01"
      stroke="#ffffff"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </>
);

/**
 * The wasp spider from above: banded legs, a long yellow back body with black bands and a white band at the front, and
 * a silver front body.
 */
const argiope = (
  <>
    {both(
      <>
        {limb("M17 11 L11 6 L7.5 0.8", "#e8dc9c", 1.3)}
        {limb("M16.5 12.5 L8.5 10 L2.5 6", "#e8dc9c", 1.3)}
        {limb("M16.5 14.5 L8.5 16.5 L3 21", "#e8dc9c", 1.3)}
        {limb("M17 16 L11 22 L8 28", "#e8dc9c", 1.3)}
        <path
          d="M11.5 6.4 L10.2 5.3 M8.6 10.1 L7.2 9.6 M8.6 16.4 L7.3 17.4 M11 22 L10.1 23.4"
          stroke="#2a2420"
          strokeWidth="1.6"
        />
      </>,
    )}
    <ellipse cx="20" cy="27.5" rx="8.4" ry="11" fill="#f2c623" stroke={OUTLINE} strokeWidth="1.8" />
    <path
      d="M13 22 Q20 24.5 27 22 M12.2 26 Q20 28.5 27.8 26 M12.6 30 Q20 32.5 27.4 30 M14.4 34 Q20 36 25.6 34"
      fill="none"
      stroke="#1c1714"
      strokeWidth="1.7"
    />
    <path d="M14 19.2 Q20 21.4 26 19.2" fill="none" stroke="#f7f4ea" strokeWidth="1.8" />
    <ellipse cx="20" cy="13" rx="4.6" ry="4.4" fill="#cfcdc4" stroke={OUTLINE} strokeWidth="1.6" />
    <path
      d="M18.4 10.6 h0.01 M21.6 10.6 h0.01 M19.2 12.2 h0.01 M20.8 12.2 h0.01"
      stroke="#1c1714"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </>
);

/**
 * The spider mother from above: long grey legs, a slim grey-brown back body with a pale stripe, and her white egg sac
 * under her head.
 */
const mother = (
  <>
    {both(
      <>
        {limb("M17 13 L10 7 L6 1", "#a89884", 1.2)}
        {limb("M16.5 14.5 L8 13 L1.5 9", "#a89884", 1.2)}
        {limb("M16.5 16.5 L8.5 19 L2.5 24", "#a89884", 1.2)}
        {limb("M17 18 L11 24 L8 31", "#a89884", 1.2)}
      </>,
    )}
    <ellipse cx="20" cy="28" rx="4.4" ry="9" fill="#7a6a5a" stroke={OUTLINE} strokeWidth="1.6" />
    <path d="M20 21 L20 35" stroke="#d9ccb4" strokeWidth="1.6" strokeLinecap="round" />
    <ellipse cx="20" cy="15" rx="4.2" ry="4" fill="#6a5a4c" stroke={OUTLINE} strokeWidth="1.5" />
    <circle cx="20" cy="6.5" r="5.6" fill="#f4f1e6" stroke={OUTLINE} strokeWidth="1.5" />
    <path
      d="M16.2 5 Q20 7.6 23.8 5 M16.6 8.8 Q20 11 23.4 8.8"
      fill="none"
      stroke="#cfc6a8"
      strokeWidth="1"
    />
  </>
);

/**
 * The firefly from above: the round pink shield with its dark spot and yellow rim over the head, the open dark wing
 * covers with a pale rim, and the bright yellow-green lantern at the end of its back part, with a soft glow.
 */
const firefly = (
  <>
    <circle cx="20" cy="33" r="7.5" fill="#e8ff6a" fillOpacity="0.25" />
    <circle cx="20" cy="33" r="5" fill="#e8ff6a" fillOpacity="0.35" />
    {both(
      <>
        {limb("M17.5 7 L13 2.5 L8 1", "#3a2a22", 1.1)}
        <ellipse
          cx="12"
          cy="24"
          rx="3.4"
          ry="9.5"
          transform="rotate(38 12 24)"
          fill="#e9e3d2"
          fillOpacity="0.85"
          stroke={OUTLINE}
          strokeWidth="1.1"
        />
        <ellipse
          cx="15.2"
          cy="21.5"
          rx="3.2"
          ry="9"
          transform="rotate(20 15.2 21.5)"
          fill="#2c231f"
          stroke="#ecd27c"
          strokeWidth="1.3"
        />
      </>,
    )}
    <ellipse cx="20" cy="25" rx="3.8" ry="8.5" fill="#3a2a22" stroke={OUTLINE} strokeWidth="1.5" />
    <ellipse cx="20" cy="32" rx="3.6" ry="3.4" fill="#e8ff6a" stroke={OUTLINE} strokeWidth="1.3" />
    <ellipse cx="20" cy="12.5" rx="7" ry="5.6" fill="#ecd27c" stroke={OUTLINE} strokeWidth="1.6" />
    <ellipse cx="20" cy="12.8" rx="5" ry="3.9" fill="#ef8a72" />
    <ellipse cx="20" cy="13" rx="1.7" ry="2.3" fill="#1d1513" />
    {both(eye(16.9, 7.6, 1.7))}
  </>
);

/**
 * The female of the firefly on the tip of her blade of grass: a small brown larva with a round shield over her head and
 * a glowing tail.
 */
const glowworm = (
  <>
    <path d="M20 40 L18.6 26 L21.4 26 Z" fill="#4f8a3a" stroke={OUTLINE} strokeWidth="1" />
    <circle cx="20" cy="25" r="8" fill="#e8ff6a" fillOpacity="0.25" />
    <circle cx="20" cy="25" r="5.5" fill="#e8ff6a" fillOpacity="0.35" />
    <ellipse cx="20" cy="25.5" rx="5" ry="3" fill="#e8ff6a" stroke={OUTLINE} strokeWidth="1.2" />
    <ellipse cx="20" cy="21" rx="6.4" ry="2.6" fill="#e4e7b0" stroke={OUTLINE} strokeWidth="1.2" />
    <ellipse cx="20" cy="16.8" rx="7" ry="2.6" fill="#4a3a30" stroke={OUTLINE} strokeWidth="1.2" />
    <ellipse
      cx="20"
      cy="12.8"
      rx="6.6"
      ry="2.5"
      fill="#2f241e"
      stroke={OUTLINE}
      strokeWidth="1.2"
    />
    {both(<circle cx="15.4" cy="13" r="0.9" fill="#e8d9a0" />)}
    <ellipse cx="20" cy="8" rx="5.2" ry="4.2" fill="#5c4a3a" stroke={OUTLINE} strokeWidth="1.4" />
    {both(eye(18.2, 8, 1.5))}
  </>
);

/** The caterpillars of the chain in the icon of the processionaries, from the end to the one behind the head. */
const CHAIN = [
  { x: 6.5, y: 34 },
  { x: 13, y: 30 },
  { x: 19.5, y: 26 },
  { x: 25, y: 20.5 },
];

/**
 * The processionaries: a short chain of grey caterpillars, each with a dark band, an orange wart and white tufts, on a
 * thin silk thread. The head at the top has a dark face with angry eyes.
 */
const processionary = (
  <>
    <path
      d="M2.5 37 L6.5 34 L13 30 L19.5 26 L25 20.5 L29.5 12"
      fill="none"
      stroke="#f4f1e8"
      strokeWidth="0.9"
    />
    {CHAIN.map(({ x, y }) => (
      <g key={`${String(x)} ${String(y)}`}>
        <circle
          cx={x - 4.2}
          cy={y - 1.2}
          r="2.1"
          fill="#f4f1e8"
          stroke={OUTLINE}
          strokeWidth="0.6"
        />
        <circle cx={x + 3} cy={y + 3.4} r="2.1" fill="#f4f1e8" stroke={OUTLINE} strokeWidth="0.6" />
        <circle cx={x} cy={y} r="4.8" fill="#8f9096" stroke={OUTLINE} strokeWidth="1.5" />
        <circle cx={x} cy={y} r="2.2" fill="#4a3d38" />
        <circle cx={x} cy={y} r="1" fill="#e07a3c" />
      </g>
    ))}
    <circle cx="30" cy="12" r="6.2" fill="#3a2a22" stroke={OUTLINE} strokeWidth="1.6" />
    {eye(27.8, 11.6, 2)}
    {eye(32.4, 10.8, 2)}
    {brow("M25.8 8.2 L29 9.4")}
    {brow("M34.6 7 L31.4 8.6")}
  </>
);

/** "All": three kinds in a small group, the ant and the wasp at the back, the beetle in front. */
const all = (
  <>
    <g transform="translate(-1 0) scale(0.6)">{ant}</g>
    <g transform="translate(17 0) scale(0.6)">{wasp}</g>
    <g transform="translate(8 14) scale(0.65)">{beetle}</g>
  </>
);

/** The whirligig beetle from above: a black drop of lacquer with split eyes, in its curling wake. */
const whirligig = (
  <>
    <path
      d="M6 27 C2 12 16 2 29 6 C38 9 40 22 34 30"
      fill="none"
      stroke="#bfe6e0"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M11 33 C17 39 27 39 32 34"
      fill="none"
      stroke="#bfe6e0"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {both(
      <>
        {limb("M14 19 L8.5 21", "#d89a3a", 2.2)}
        {limb("M14.5 25 L9.5 29", "#d89a3a", 2.2)}
        {limb("M17 11 L14 7.5 L16 4", "#d89a3a", 1.5)}
      </>,
    )}
    <path
      d="M20 9.5 C28 9.5 29.5 22 26.5 28 C24.5 32 21.5 34 20 35.5 C18.5 34 15.5 32 13.5 28 C10.5 22 12 9.5 20 9.5 Z"
      fill="#1f2746"
      stroke={OUTLINE}
      strokeWidth="1.8"
    />
    <path d="M20 17 L20 33" stroke="#56639a" strokeWidth="1" />
    <ellipse
      cx="16.6"
      cy="20.5"
      rx="1.7"
      ry="4.2"
      fill="#dbe8ff"
      transform="rotate(12 16.6 20.5)"
    />
    {both(
      <>
        <circle cx="14.4" cy="13.4" r="2.2" fill="#8fd05a" stroke={OUTLINE} strokeWidth="0.9" />
        {eye(17.2, 11.8, 2.6)}
      </>,
    )}
  </>
);

/** The water strider from above: a thin body on four very long legs, a dimple in the water under each foot. */
const strider = (
  <>
    {both(
      <>
        <ellipse
          cx="5"
          cy="9.5"
          rx="3.8"
          ry="2.7"
          fill="#174a52"
          stroke="#bfe6e0"
          strokeWidth="1"
        />
        <ellipse
          cx="6"
          cy="34.5"
          rx="3.8"
          ry="2.7"
          fill="#174a52"
          stroke="#bfe6e0"
          strokeWidth="1"
        />
        {limb("M18.5 17 L9 17.5 L5 9.5", "#8a6a48", 1.3)}
        {limb("M18.5 20 L9.5 25 L6 34.5", "#8a6a48", 1.3)}
        {limb("M18.5 13 L14.5 8.5 L17 4.5", "#d9a05a", 1.4)}
      </>,
    )}
    <ellipse cx="20" cy="24" rx="4" ry="12" fill="#dfe9e4" stroke={OUTLINE} strokeWidth="1.5" />
    <ellipse cx="20" cy="23.5" rx="2.5" ry="10.5" fill="#7b5836" />
    <path
      d="M18.4 22 H21.6 M18.4 26 H21.6 M18.8 30 H21.2"
      stroke="#c98f4e"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
    <circle cx="20" cy="11.5" r="3.6" fill="#7b5836" stroke={OUTLINE} strokeWidth="1.5" />
    {both(<>{eye(17.1, 10.6, 2.4)}</>)}
  </>
);

/** The damselfly from above: a needle of blue metal, four broad dark wings, an eye at each end of its head. */
const damselfly = (
  <>
    {both(
      <>
        <path
          d="M18 16 C12 8 4 6 2.5 9.5 C1.5 13.5 9 18 18 17.5 Z"
          fill="#2c3fa8"
          stroke={OUTLINE}
          strokeWidth="1.6"
        />
        <path
          d="M18 19 C11 17.5 4.5 20 5 24 C6 27.5 13.5 25.5 18 20.5 Z"
          fill="#2c3fa8"
          stroke={OUTLINE}
          strokeWidth="1.6"
        />
        <path d="M5.5 10 C9 10.5 13 13 15.5 15" fill="none" stroke="#8fb8ff" strokeWidth="1.2" />
      </>,
    )}
    <rect
      x="18.1"
      y="20"
      width="3.8"
      height="17.5"
      rx="1.9"
      fill="#12b5a4"
      stroke={OUTLINE}
      strokeWidth="1.5"
    />
    <path d="M18.3 25 H21.7 M18.3 29 H21.7 M18.3 33 H21.7" stroke="#0b4f7d" strokeWidth="1.2" />
    <ellipse cx="20" cy="16" rx="3.8" ry="5.6" fill="#1fd0b4" stroke={OUTLINE} strokeWidth="1.6" />
    <circle cx="20" cy="14.2" r="1.5" fill="#e4fcff" />
    <circle cx="20" cy="18" r="1.5" fill="#e4fcff" />
    <ellipse cx="20" cy="8.4" rx="5" ry="2.4" fill="#1fd0b4" stroke={OUTLINE} strokeWidth="1.5" />
    {both(<>{eye(14.8, 8, 2.8)}</>)}
  </>
);

/** The cellar spider from above: eight long thin legs with dark knees around a tiny pale body. */
const cellarspider = (
  <>
    {both(
      <>
        {limb("M18 15 L10.5 8 L13 1.5", "#cdb48c", 1.3)}
        {limb("M17 17 L7 12 L1.8 6", "#cdb48c", 1.3)}
        {limb("M17 20 L6.5 24 L1.8 31.5", "#cdb48c", 1.3)}
        {limb("M18 22 L11 30 L12.5 38.5", "#cdb48c", 1.3)}
        <circle cx="10.5" cy="8" r="1.6" fill="#3a2430" />
        <circle cx="7" cy="12" r="1.6" fill="#3a2430" />
        <circle cx="6.5" cy="24" r="1.6" fill="#3a2430" />
        <circle cx="11" cy="30" r="1.6" fill="#3a2430" />
      </>,
    )}
    <ellipse
      cx="20"
      cy="24.5"
      rx="4.2"
      ry="6.6"
      fill="#c8b596"
      stroke={OUTLINE}
      strokeWidth="1.5"
    />
    <path d="M18.4 22.5 H21.6 M18.6 26 H21.4" stroke="#7d6450" strokeWidth="1.3" />
    <circle cx="20" cy="15.5" r="5" fill="#d9c7a6" stroke={OUTLINE} strokeWidth="1.6" />
    {both(<>{eye(17.4, 13.8, 2.7)}</>)}
  </>
);

/** The millipede from above, rolled up: round black beads with pale rings, its small legs at the rim, its head inside. */
const millipede = (
  <>
    <circle
      cx="20"
      cy="20"
      r="15.4"
      fill="none"
      stroke="#f4e3c2"
      strokeWidth="6"
      strokeDasharray="1.2 2.1"
    />
    <path
      d="M31 35 C38 30 38.5 14 29.5 7.5 C19 0 4.5 7 4.8 20.5 C5 31 16 36.5 24 32.5 C31.5 28.5 31 18 24 15.5"
      fill="none"
      stroke={OUTLINE}
      strokeWidth="9.4"
      strokeLinecap="round"
    />
    <path
      d="M31 35 C38 30 38.5 14 29.5 7.5 C19 0 4.5 7 4.8 20.5 C5 31 16 36.5 24 32.5 C31.5 28.5 31 18 24 15.5"
      fill="none"
      stroke="#57447a"
      strokeWidth="6.6"
      strokeLinecap="round"
    />
    <path
      d="M31 35 C38 30 38.5 14 29.5 7.5 C19 0 4.5 7 4.8 20.5 C5 31 16 36.5 24 32.5 C31.5 28.5 31 18 24 15.5"
      fill="none"
      stroke="#f0dcae"
      strokeWidth="6.6"
      strokeDasharray="1.5 4.2"
    />
    <circle cx="20" cy="18" r="6.4" fill="#3b2c4d" stroke={OUTLINE} strokeWidth="1.6" />
    {eye(17.4, 17.4, 2.6)}
    {eye(22.4, 16.4, 2.6)}
  </>
);
/** The meal moth from above: wings of silver and copper, feathered antennas and big eyes. */
const mealmoth = (
  <>
    {both(
      <>
        <path
          d="M17.5 8.5 C15 4.5 12 2.6 9 2.4 M15.6 5.9 L15.4 2.6 M13.4 4 L12.4 1.2 M14.6 5 L11.4 5.6"
          fill="none"
          stroke="#7a4a35"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M17 22 C11 22 6 27 8.5 31.5 C12 34.5 17 30 18 26 Z"
          fill="#b9bac8"
          stroke={OUTLINE}
          strokeWidth="1.4"
        />
        <path
          d="M17 14 C12 9.5 4 10.5 1.8 15 C1 21 5 26 9 26 C13.5 25.5 16.5 22.5 17.5 19.5 Z"
          fill="#a8623d"
          stroke={OUTLINE}
          strokeWidth="1.6"
        />
        <path
          d="M17 14.6 C14.5 12.6 12.4 12 10.6 12 L9.6 24.8 C13.5 24 16.4 22 17.4 19.3 Z"
          fill="#d3d6df"
        />
        <path d="M10.6 12 C8.6 16 8.4 20.6 9.6 25" fill="none" stroke="#4c2724" strokeWidth="1.7" />
        <path d="M5.4 12.4 C4 16 4.4 21 6.4 24.2" fill="none" stroke="#5d2f2b" strokeWidth="1.3" />
      </>,
    )}
    <ellipse cx="20" cy="27" rx="4" ry="8.4" fill="#c9b7a1" stroke={OUTLINE} strokeWidth="1.6" />
    <path d="M16.8 26.5 H23.2 M17.2 30 H22.8" stroke="#b3a291" strokeWidth="1.3" />
    <ellipse
      cx="20"
      cy="17.6"
      rx="5.4"
      ry="5.6"
      fill="#e6ddce"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    <ellipse cx="20" cy="11" rx="4.8" ry="4" fill="#e6ddce" stroke={OUTLINE} strokeWidth="1.5" />
    {both(<>{eye(16.2, 9.8, 2.9)}</>)}
  </>
);

/** The silverfish from above: a drop of silver with two feelers and three threads at its tail. */
const silverfish = (
  <>
    <path
      d="M20 29 L20 39.4 M20 29 C18 33.5 15.5 36 12.6 38 M20 29 C22 33.5 24.5 36 27.4 38"
      fill="none"
      stroke={OUTLINE}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <path
      d="M20 29 L20 39 M20 29 C18 33.5 15.5 36 12.8 37.8 M20 29 C22 33.5 24.5 36 27.2 37.8"
      fill="none"
      stroke="#b9c4d6"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    {both(
      <path
        d="M17.6 6.5 C16 3 12 1.4 7 2.4 M14.8 12 L11 10.6 M14.2 16 L10 16.4 M15 20 L11.4 22.4"
        fill="none"
        stroke="#8d99b0"
        strokeWidth="1.5"
        strokeLinecap="round"
      />,
    )}
    <path
      d="M20 4.5 C25.6 4.5 27 9 27 14 C27 20.5 23.6 26.5 20 33 C16.4 26.5 13 20.5 13 14 C13 9 14.4 4.5 20 4.5 Z"
      fill="#cfd9e6"
      stroke={OUTLINE}
      strokeWidth="1.8"
    />
    <path
      d="M13.6 13 C16 16 24 16 26.4 13 M14.4 18 C17 20.6 23 20.6 25.6 18 M16 23 C18 25 22 25 24 23 M18 27.6 C19 28.6 21 28.6 22 27.6"
      fill="none"
      stroke="#7f8fa8"
      strokeWidth="1.5"
    />
    <path
      d="M17 9.6 C16.2 12 16.6 17 18 21"
      fill="none"
      stroke="#ffffff"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    {both(<>{eye(16.4, 7.8, 2.1)}</>)}
  </>
);

/** The fungus gnat from above: a thin dark body, smoky wings with a dark fork, long legs and antennae of beads. */
const fungusgnat = (
  <>
    {both(
      <>
        <path
          d="M18 11 L11 6 L8 2 M18 15 L9 16 L4 20 M18.4 19 L12 26 L9 33"
          fill="none"
          stroke="#75685d"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M18.6 6 C17 3.6 15.4 2.4 13.4 1.6"
          fill="none"
          stroke="#4b4240"
          strokeWidth="1.3"
          strokeDasharray="1.8 0.8"
          strokeLinecap="round"
        />
        <path
          d="M18 14 C13 15 7.6 20 7 26.5 C7.4 30 10.6 30.4 13 28 C16 25 17.8 19.6 18.6 15.4 Z"
          fill="#8e8a91"
          fillOpacity="0.75"
          stroke={OUTLINE}
          strokeWidth="1.3"
        />
        <path
          d="M16.6 16.4 C14.6 19.6 12.4 22.6 10.2 25.8 M13.8 20.6 L14.6 27"
          fill="none"
          stroke="#4a4548"
          strokeWidth="1.1"
        />
      </>,
    )}
    <ellipse cx="20" cy="26" rx="2.8" ry="9" fill="#c9612c" stroke={OUTLINE} strokeWidth="1.5" />
    <path d="M17.6 24 H22.4 M17.8 28 H22.2" stroke="#f0c08a" strokeWidth="1.1" />
    <ellipse cx="20" cy="14.5" rx="4.4" ry="5" fill="#8d3f24" stroke={OUTLINE} strokeWidth="1.5" />
    <circle cx="20" cy="8" r="3" fill="#5c2a1e" stroke={OUTLINE} strokeWidth="1.4" />
    {both(<>{eye(18.4, 7.4, 1.5)}</>)}
  </>
);

/** The potato beetle from above: its striped covers stand open, an orange shield, a white sweatband, and a tomato in its hands. */
const potatobeetle = (
  <>
    {both(
      <>
        <path
          d="M18 22 C12 22 6 27 5 33 C8 36.6 15 34 18.6 27 Z"
          fill="#d9a36a"
          stroke={OUTLINE}
          strokeWidth="1.2"
        />
        <path
          d="M17.6 18.6 C13 13.6 5 14.4 2.4 19 C1.6 24.4 8 27.4 17.4 23.4 Z"
          fill="#ead9a4"
          stroke={OUTLINE}
          strokeWidth="1.5"
        />
        <path
          d="M15.6 18.4 C11.6 16 7.4 16.2 4.6 18.2 M16 20.4 C11.6 19 7 19.4 3.6 21 M16 22.4 C12 22 8 22.8 5 23.8"
          fill="none"
          stroke="#2b2320"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M15.4 14.4 L11.4 10.4 L14.6 6.4"
          fill="none"
          stroke="#8e4a24"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>,
    )}
    <ellipse cx="20" cy="26" rx="4.6" ry="8.4" fill="#b8622f" stroke={OUTLINE} strokeWidth="1.5" />
    <path d="M16.6 26 H23.4 M17 29.6 H23" stroke="#7c3b1e" strokeWidth="1.3" />
    <ellipse
      cx="20"
      cy="17.6"
      rx="5.6"
      ry="3.8"
      fill="#d9803a"
      stroke={OUTLINE}
      strokeWidth="1.5"
    />
    {both(<circle cx="17" cy="17.4" r="0.9" fill="#2b2320" />)}
    <ellipse cx="20" cy="12.6" rx="4" ry="3.2" fill="#cf7434" stroke={OUTLINE} strokeWidth="1.4" />
    <path d="M16.2 12.8 C18.6 13.8 21.4 13.8 23.8 12.8" stroke="#ece7da" strokeWidth="1.9" />
    <circle cx="20" cy="13.4" r="0.9" fill="#c4392f" />
    <circle cx="20" cy="5.6" r="4.4" fill="#cc3322" stroke={OUTLINE} strokeWidth="1.4" />
    <path
      d="M20 5.4 L17.6 4 M20 5.4 L22.4 4 M20 5.4 V8 M20 5.4 L18 7.2 M20 5.4 L22 7.2"
      stroke="#4f7a2c"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </>
);

/** The froghopper from above: a stout brown drop with two cream bands, a wide head with eyes at its corners, and thick hind legs. */
const froghopper = (
  <>
    {both(
      <>
        <path
          d="M13 22 L7.6 27.6 L10 37 M14 15 L8.6 14.4 M14.6 11 L10.6 8"
          fill="none"
          stroke="#a87848"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M8.2 31 L6.4 31.6 M9.2 35 L7.4 35.8"
          stroke="#3e2716"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <path
          d="M19.8 13.6 C15 13.6 11.6 17 11.8 23 C12 30 15.6 35.6 19.8 37.6 Z"
          fill="#8b5a33"
          stroke={OUTLINE}
          strokeWidth="1.6"
        />
        <path
          d="M19.6 20 C17 19.4 14.2 20.2 12.4 21.6 M19.6 28.4 C17.4 28 15 28.8 13.6 30"
          fill="none"
          stroke="#e8d3a6"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </>,
    )}
    <path d="M20 13.4 V37.6" stroke="#5f3a20" strokeWidth="1.2" />
    <ellipse
      cx="20"
      cy="12.6"
      rx="7.6"
      ry="3.8"
      fill="#9c6a3d"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    <ellipse cx="20" cy="7.6" rx="8.6" ry="3.4" fill="#c99b63" stroke={OUTLINE} strokeWidth="1.6" />
    <ellipse cx="20" cy="5.8" rx="4.4" ry="1.6" fill="#ead6a9" />
    {both(<>{eye(12.4, 7.4, 2.2)}</>)}
  </>
);

/** The mayfly from above: large pale wings and three long threads at its tail. */
const mayfly = (
  <>
    <path
      d="M20 25 L20 39 M20 25 C18 31 14 35 10.5 38 M20 25 C22 31 26 35 29.5 38"
      fill="none"
      stroke="#fff8e6"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    {both(
      <>
        <path
          d="M18.5 14 C12 5 4 4 2.5 8 C1.5 13 10 18 18.5 17 Z"
          fill="#e9fbff"
          stroke={OUTLINE}
          strokeWidth="1.5"
        />
        <path
          d="M18.5 18 C14 18 9.5 20.5 10.5 23 C12 25 16.5 22.5 18.5 20 Z"
          fill="#e9fbff"
          stroke={OUTLINE}
          strokeWidth="1.3"
        />
        <path d="M5.5 8.5 C10 10 14 12.5 17 15" fill="none" stroke="#7fb8cc" strokeWidth="1" />
      </>,
    )}
    <ellipse cx="20" cy="20" rx="2.7" ry="8" fill="#fff1cf" stroke={OUTLINE} strokeWidth="1.5" />
    <path d="M18 20 H22 M18.2 23.5 H21.8" stroke="#e0a468" strokeWidth="1.1" />
    <circle cx="20" cy="10.6" r="3" fill="#fff1cf" stroke={OUTLINE} strokeWidth="1.4" />
    {both(<>{eye(17.4, 9.6, 2.1)}</>)}
  </>
);

/** The woodlouse from above: seven shiny plates and fourteen short legs. */
const woodlouse = (
  <>
    {both(
      <>
        {limb("M10 13 L5 11 M9 18 L3.6 17.4 M9 23 L3.6 24 M10 28 L5 30.4", "#3b4a66", 1.5)}
        {limb("M16 6.5 L12.5 3 L9 4", "#3b4a66", 1.2)}
      </>,
    )}
    <ellipse cx="20" cy="22" rx="12" ry="15.6" fill="#2c3a52" stroke={OUTLINE} strokeWidth="1.8" />
    <g fill="#6f8db0">
      <path d="M11.5 14.6 Q20 10 28.5 14.6 L28 16.6 Q20 12.4 12 16.6 Z" />
      <path d="M9.4 19 Q20 14 30.6 19 L30.6 21.4 Q20 16.6 9.4 21.4 Z" />
      <path d="M9 23.8 Q20 19 31 23.8 L30.6 26.2 Q20 21.6 9.4 26.2 Z" />
      <path d="M10 28.4 Q20 24 30 28.4 L28.8 30.8 Q20 26.6 11.2 30.8 Z" />
      <path d="M12.4 32.6 Q20 29 27.6 32.6 L25 35 Q20 32.4 15 35 Z" />
    </g>
    <path
      d="M16 15 Q14.4 23 16 31.6"
      fill="none"
      stroke="#d6e9f6"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
    <circle cx="25" cy="20.4" r="1.2" fill="#ffe9a8" />
    <circle cx="25.2" cy="25.2" r="1.2" fill="#ffe9a8" />
    <ellipse cx="20" cy="8.6" rx="7" ry="4.4" fill="#6f8db0" stroke={OUTLINE} strokeWidth="1.6" />
    {both(<>{eye(16.6, 7.8, 2.3)}</>)}
  </>
);

/** The cockroach from above: flat and brown, with antennas as long as its body. */
const cockroach = (
  <>
    {both(
      <>
        {limb("M17.5 8 C14 4 8 2.6 2.6 6.6", "#5a2c18", 1)}
        {limb("M13 17 L7.4 15 L5 11", "#8a4522", 1.5)}
        {limb("M12.4 22 L6 23.4 L2.6 28", "#8a4522", 1.5)}
        {limb("M13 27 L7.6 31 L6 37", "#8a4522", 1.5)}
        {limb("M18 36 L16.4 39", "#8a4522", 1)}
      </>,
    )}
    <ellipse
      cx="20"
      cy="25.4"
      rx="8.4"
      ry="12.4"
      fill="#8a4522"
      stroke={OUTLINE}
      strokeWidth="1.8"
    />
    <path
      d="M14 20 Q12.6 27 16 34"
      fill="none"
      stroke="#e79a52"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path d="M20.6 17 Q21.6 27 20 37.4" fill="none" stroke={OUTLINE} strokeWidth="1.2" />
    <ellipse
      cx="20"
      cy="14.6"
      rx="7.8"
      ry="5.2"
      fill="#d98a44"
      stroke={OUTLINE}
      strokeWidth="1.7"
    />
    {both(<ellipse cx="17.2" cy="14.8" rx="1.5" ry="2.6" fill="#3a1a12" />)}
    <ellipse cx="20" cy="8.8" rx="4.6" ry="3.2" fill="#b4602c" stroke={OUTLINE} strokeWidth="1.5" />
    {both(<>{eye(17, 8, 2.1)}</>)}
  </>
);

/**
 * The mealybug with its ant: a white oval of wax wool with threads at its rim, and the black garden ant over it that
 * holds it with its legs.
 */
const mealybug = (
  <>
    {both(
      <>
        {limb("M12 20 L6.4 18.6 M11.4 25 L5.6 25.4 M12.4 30 L7.4 32.6", "#ece6dc", 1.6)}
        {limb("M15 34.6 L12.6 39", "#ece6dc", 1.5)}
        {limb("M17 11.4 L12.6 14.6 L13 19 M17.4 13.2 L14.6 17.6", "#5c4e48", 1.2)}
        <path
          d="M17.4 4 C15.6 2.6 13 2.4 11 3.4 L10.4 8 C13 8.6 16 7.6 17.4 6 Z"
          fill="#e4e1dc"
          opacity="0.8"
        />
      </>,
    )}
    <ellipse
      cx="20"
      cy="26.5"
      rx="8.6"
      ry="11.2"
      fill="#ece6dc"
      stroke={OUTLINE}
      strokeWidth="1.7"
    />
    <path
      d="M13.2 21 C16 22.4 24 22.4 26.8 21 M12 25.6 C15.6 27 24.4 27 28 25.6 M12.4 30.4 C16 31.8 24 31.8 27.6 30.4"
      fill="none"
      stroke="#b89a9c"
      strokeWidth="1.4"
    />
    <ellipse
      cx="20"
      cy="12.4"
      rx="3.4"
      ry="4.4"
      fill="#3a3236"
      stroke={OUTLINE}
      strokeWidth="1.4"
    />
    <ellipse cx="20" cy="6.4" rx="4.2" ry="3.4" fill="#3a3236" stroke={OUTLINE} strokeWidth="1.4" />
    {both(<>{eye(17.6, 5.6, 1.6)}</>)}
  </>
);

/** The owl butterfly from above: wide brown wings with a cream band and a big owl eye on each hind wing. */
const owlbutterfly = (
  <>
    {both(
      <>
        {limb("M18.6 6 C17 3.4 15 2 12.6 1.6", "#3f3026", 1.1)}
        <path
          d="M18 10 C13 5 5 4.4 1.6 8.4 C0.6 13 3.4 18 9 19.4 C12.6 20 16 18.6 18 16.4 Z"
          fill="#6e5038"
          stroke={OUTLINE}
          strokeWidth="1.5"
        />
        <path d="M17.6 11.6 C14 9.4 9.6 9 7 10.6 C9 13.4 13.6 15.4 17.6 15 Z" fill="#5f6a78" />
        <path d="M4 10 C6.4 12.6 9.6 14 13 14.4" fill="none" stroke="#d9c9a4" strokeWidth="1.8" />
        <path
          d="M18 18 C13 18.2 5.6 21 5 27.4 C5.4 33 10.6 36 14.6 34.4 C17 32.4 18.2 26 18.4 21 Z"
          fill="#6b5440"
          stroke={OUTLINE}
          strokeWidth="1.5"
        />
        <circle cx="11.6" cy="27.2" r="4.2" fill="#b8934a" />
        <circle cx="11.6" cy="27.2" r="2.6" fill="#1e1814" />
        <circle cx="12.4" cy="26.2" r="0.8" fill="#efe6d0" />
      </>,
    )}
    <ellipse cx="20" cy="22" rx="2.6" ry="10" fill="#4a3a30" stroke={OUTLINE} strokeWidth="1.4" />
    <ellipse
      cx="20"
      cy="10.6"
      rx="3.6"
      ry="4.4"
      fill="#7a6450"
      stroke={OUTLINE}
      strokeWidth="1.4"
    />
    <ellipse cx="20" cy="5.8" rx="2.6" ry="2.2" fill="#4a3a30" stroke={OUTLINE} strokeWidth="1.3" />
  </>
);

/** The crab spider from above: a broad yellow back body with two red bands, on a rose petal, its front legs open as claws. */
const crabspider = (
  <>
    <path
      d="M20 1.6 C31 6 37.6 16 35 27 C32.6 35 26 38.6 20 38.6 C14 38.6 7.4 35 5 27 C2.4 16 9 6 20 1.6 Z"
      fill="#c98582"
      stroke={OUTLINE}
      strokeWidth="1.4"
    />
    <path
      d="M20 5 V36 M13 9 C10 17 10.4 27 14 35 M27 9 C30 17 29.6 27 26 35"
      fill="none"
      stroke="#a8646a"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
    {both(
      <>
        <path
          d="M16 16 C9 17.6 4.6 13 7.8 5.4 M15 19 C7 22 2.4 18.6 3.4 11.6 M14.6 24 L8 26.6 L7 31"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16 16 C9 17.6 4.6 13 7.8 5.4 M15 19 C7 22 2.4 18.6 3.4 11.6 M14.6 24 L8 26.6 L7 31"
          fill="none"
          stroke="#e0b750"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>,
    )}
    <path
      d="M20 18.6 C25 18.6 30.4 23 30.2 28.6 C30 33.4 25 35.4 20 35.4 C15 35.4 10 33.4 9.8 28.6 C9.6 23 15 18.6 20 18.6 Z"
      fill="#e2b94f"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    {both(
      <path
        d="M12.6 25 C11.8 27.6 12 30.4 13.4 32.2"
        fill="none"
        stroke="#a8505a"
        strokeWidth="2"
        strokeLinecap="round"
      />,
    )}
    <ellipse
      cx="20"
      cy="15.6"
      rx="5.6"
      ry="4.8"
      fill="#ecc968"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    {both(<>{eye(17.6, 12.8, 1.8)}</>)}
  </>
);

/** The whip spider from above: flat and wide, its legs spread as a crab, and two very long thin whips in big bows. */
const whipspider = (
  <>
    {both(
      <>
        <path
          d="M17 14 C11 9 4 4 2.4 12 C1.2 19 4.4 28 2 38"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M17 14 C11 9 4 4 2.4 12 C1.2 19 4.4 28 2 38"
          fill="none"
          stroke="#c79f7c"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M15 18 L8.6 14.6 L6.4 20.6 M14.6 21 L7.6 22 L7.4 29 M16 24 L10 29 L11 36"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M15 18 L8.6 14.6 L6.4 20.6 M14.6 21 L7.6 22 L7.4 29 M16 24 L10 29 L11 36"
          fill="none"
          stroke="#a07057"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16 15 L10.6 9.4 L17.4 6.6 M12.6 8.4 L12 5 M15 7.4 L15 4"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>,
    )}
    <ellipse cx="20" cy="28" rx="5.4" ry="7.4" fill="#8a5c49" stroke={OUTLINE} strokeWidth="1.6" />
    <path
      d="M15.4 26 H24.6 M15 29 H25 M16 32 H24"
      stroke="#c39a74"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path
      d="M20 12.4 C27.6 12.4 30 16 28 19.4 C26 22.6 22.6 21.6 20 21.6 C17.4 21.6 14 22.6 12 19.4 C10 16 12.4 12.4 20 12.4 Z"
      fill="#a97e62"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    {both(<circle cx="18.4" cy="14.8" r="1.1" fill="#c8372e" />)}
  </>
);

/** The spitting spider from above: a high dome with spots, thin banded legs, and a zigzag of pink glue. */
const spittingspider = (
  <>
    <path
      d="M20 24 L14.6 27.4 L25.6 30.6 L14.4 34 L25 37.6"
      fill="none"
      stroke="#b9486b"
      strokeWidth="3.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M20 24 L14.6 27.4 L25.6 30.6 L14.4 34 L25 37.6"
      fill="none"
      stroke="#f29ab3"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {both(
      <>
        <path
          d="M13 11 L6 5 L3.6 10 M12 14 L4 13.4 L2.4 20 M12.6 18 L6 21 L6.4 28 M15 21 L10.4 25.6 L11 31"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13 11 L6 5 L3.6 10 M12 14 L4 13.4 L2.4 20 M12.6 18 L6 21 L6.4 28 M15 21 L10.4 25.6 L11 31"
          fill="none"
          stroke="#d3a970"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>,
    )}
    <ellipse cx="20" cy="7.6" rx="6" ry="5.4" fill="#b98652" stroke={OUTLINE} strokeWidth="1.6" />
    <ellipse cx="20" cy="16" rx="8.4" ry="8.2" fill="#d3a066" stroke={OUTLINE} strokeWidth="1.6" />
    <path
      d="M14.6 13 C15.4 10.6 17.4 9.6 19.4 9.8"
      stroke="#efcfa0"
      strokeWidth="1.8"
      fill="none"
      strokeLinecap="round"
    />
    <path d="M20 11.6 V19" stroke="#5d3527" strokeWidth="1.8" strokeLinecap="round" />
    {both(
      <>
        <circle cx="16" cy="15.6" r="1.6" fill="#5d3527" />
        <circle cx="14.6" cy="19" r="1.1" fill="#5d3527" />
        {eye(17.4, 22, 1.7)}
      </>,
    )}
  </>
);

/** The robber fly from above: a high brown chest, a long banded tail, narrow wings, big red brown eyes and a cream beard. */
const robberfly = (
  <>
    {both(
      <>
        <path
          d="M16 15 L9.4 9 L8.6 3.4 M15.6 17.6 L6.4 17 L3 22.4 M16 20 L8.6 26 L8 34"
          fill="none"
          stroke="#8f5f34"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16.4 16.6 C10.6 21 8.8 29 11.4 35.6 C15.2 32 17.6 24 18 18 Z"
          fill="#d9cdb6"
          fillOpacity="0.85"
          stroke={OUTLINE}
          strokeWidth="1.2"
        />
      </>,
    )}
    <path
      d="M16.6 20 C16.4 27 18 34.4 20 39 C22 34.4 23.6 27 23.4 20 Z"
      fill="#4c3d30"
      stroke={OUTLINE}
      strokeWidth="1.5"
    />
    <path
      d="M17 25 H23 M17.6 29.4 H22.4 M18.4 33.4 H21.6"
      stroke="#bd9150"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
    <ellipse cx="20" cy="17" rx="5.6" ry="6.4" fill="#8b7759" stroke={OUTLINE} strokeWidth="1.6" />
    <path d="M20 12.6 V21.4" stroke="#3b3026" strokeWidth="1.5" strokeLinecap="round" />
    <path
      d="M16.6 7.4 L17.4 2.6 L19 4.6 L20 0.8 L21 4.6 L22.6 2.6 L23.4 7.4 Z"
      fill="#e9d9b2"
      stroke={OUTLINE}
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
    {both(
      <ellipse
        cx="16.4"
        cy="8.6"
        rx="3.2"
        ry="3.5"
        fill="#9a3f2c"
        stroke={OUTLINE}
        strokeWidth="1.4"
      />,
    )}
    {both(<circle cx="15.6" cy="7.6" r="0.9" fill="#f0c8a8" />)}
  </>
);

/** The cicada from above: a wide head with red eyes at its corners, clear wings with strong veins, and two rings of its song. */
const cicada = (
  <>
    <path
      d="M4.4 9 C8.4 1.4 31.6 1.4 35.6 9"
      fill="none"
      stroke="#e07a98"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M20 14 C25 16 26.4 23 25 29 C23.8 33 21.6 35.4 20 36.4 C18.4 35.4 16.2 33 15 29 C13.6 23 15 16 20 14 Z"
      fill="#6b4d33"
      stroke={OUTLINE}
      strokeWidth="1.5"
    />
    <path
      d="M16 26 H24 M16.8 29.6 H23.2"
      stroke="#a97c4a"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {both(
      <>
        <path
          d="M14.6 14.6 C6.6 19 3.6 30 7 38.4 C13 36 18 26 18.4 17 Z"
          fill="#e6e0c8"
          fillOpacity="0.86"
          stroke={OUTLINE}
          strokeWidth="1.4"
        />
        <path
          d="M14.6 17 C9.6 22.6 7.6 30 8.4 35.6 M16.6 18 C13.6 24 11 30 9.4 34 M9.2 25 L13 27.4"
          fill="none"
          stroke="#5a5a34"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </>,
    )}
    <path
      d="M11.4 13 C14 10.8 26 10.8 28.6 13 C28.6 17.6 25 20.4 20 20.4 C15 20.4 11.4 17.6 11.4 13 Z"
      fill="#807c4c"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    <path
      d="M16.6 14.6 L18.6 18 L20 15.4 L21.4 18 L23.4 14.6"
      fill="none"
      stroke="#d0a04a"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M10.6 9.8 C13 6.4 27 6.4 29.4 9.8 C28 12.4 12 12.4 10.6 9.8 Z"
      fill="#5b5a38"
      stroke={OUTLINE}
      strokeWidth="1.5"
    />
    {both(<circle cx="10.8" cy="9.8" r="2.5" fill="#a8382c" stroke={OUTLINE} strokeWidth="1.3" />)}
    {both(<circle cx="10.2" cy="9" r="0.8" fill="#f2c2ae" />)}
  </>
);
/** The locust from above: a slim sand yellow body, long spotted fore wings, clear hind wings and thick thighs. */
const locust = (
  <>
    {both(
      <>
        {limb("M18.8 6 C17.6 3.8 16 2.4 13.8 1.6", "#4a2f1c", 1.2)}
        <path
          d="M18 15 C12 16 5.4 20 4 26 C8.6 28.4 15.6 25 18.4 20 Z"
          fill="#f2dfae"
          stroke={OUTLINE}
          strokeWidth="1.1"
          opacity="0.85"
        />
        <path
          d="M18 11.4 C12 9.2 5 9.4 1.8 12.6 C4 16.2 12.6 17.2 18 15.4 Z"
          fill="#c9a468"
          stroke={OUTLINE}
          strokeWidth="1.4"
        />
        <ellipse cx="7.4" cy="12.8" rx="1.8" ry="1.3" fill="#6b4526" />
        <ellipse cx="12.4" cy="13" rx="1.6" ry="1.2" fill="#6b4526" />
        {limb("M15.4 33.6 L18 38.4", "#b5482e", 1.5)}
        <ellipse
          cx="15.4"
          cy="27.4"
          rx="2.2"
          ry="6.6"
          transform="rotate(8 15.4 27.4)"
          fill="#c67f33"
          stroke={OUTLINE}
          strokeWidth="1.3"
        />
      </>,
    )}
    <ellipse cx="20" cy="25" rx="3.4" ry="11.4" fill="#a8702c" stroke={OUTLINE} strokeWidth="1.5" />
    <path
      d="M15.4 11 C16.6 9.4 23.4 9.4 24.6 11 L24 19.4 C22 21.4 18 21.4 16 19.4 Z"
      fill="#c98a2e"
      stroke={OUTLINE}
      strokeWidth="1.5"
    />
    <path d="M18 11.4 L17.8 19 M22 11.4 L22.2 19" fill="none" stroke="#4a2f1c" strokeWidth="1.5" />
    <ellipse cx="20" cy="7.6" rx="4.2" ry="3.4" fill="#e2b65a" stroke={OUTLINE} strokeWidth="1.4" />
    {both(<ellipse cx="16.8" cy="7" rx="1.4" ry="1.9" fill="#5a2416" />)}
  </>
);

/** The click beetle from above: long and bronze, with two false eyes on its neck shield. */
const clickbeetle = (
  <>
    {both(
      <>
        {limb("M17.6 4.6 C15.4 3.4 13 3 10.4 3.8", "#3d2817", 1.4)}
        {limb("M14 14 L9 12 L7.4 8.8", "#5a3a20", 1.7)}
        {limb("M13.6 21.4 L8.4 22.4 L6 26", "#5a3a20", 1.7)}
        {limb("M14 28 L9.6 31 L9 35.4", "#5a3a20", 1.7)}
        <path
          d="M20 18.4 L13 18.4 C11.8 25 14 33.6 20 38.6 Z"
          fill="#6b4a2a"
          stroke={OUTLINE}
          strokeWidth="1.5"
        />
        <path
          d="M17.8 20.4 C17.6 26 18 31 18.8 34.6 M15.2 20.6 C15 25 15.8 29 17 32"
          fill="none"
          stroke="#b98a4a"
          strokeWidth="1.1"
        />
      </>,
    )}
    <ellipse cx="20" cy="5.4" rx="4" ry="2.9" fill="#4a3220" stroke={OUTLINE} strokeWidth="1.3" />
    <path
      d="M14.6 7.4 C16.4 5.8 23.6 5.8 25.4 7.4 C27.4 10.4 27.6 14.6 28.4 19.6 L25.2 17.8 L14.8 17.8 L11.6 19.6 C12.4 14.6 12.6 10.4 14.6 7.4 Z"
      fill="#7a5530"
      stroke={OUTLINE}
      strokeWidth="1.5"
    />
    {both(
      <>
        <ellipse cx="16.8" cy="11.6" rx="2.2" ry="2.8" fill="#ecd9a8" />
        <ellipse cx="16.8" cy="11.6" rx="1.4" ry="1.9" fill="#1f1510" />
      </>,
    )}
  </>
);

/** The springtail from above: a round amber ball with light spots, two dark eyes, and its fork behind it. */
const springtail = (
  <>
    {limb("M18.4 32 L16.6 38.6", "#e0b26a", 1.6)}
    {limb("M21.6 32 L23.4 38.6", "#e0b26a", 1.6)}
    {both(
      <>
        {limb("M17 6.6 L12.6 3.4 L8.4 5", "#8a5422", 1.5)}
        {limb("M10.6 17 L5.6 14.6", "#8a5422", 1.7)}
        {limb("M9.6 22.6 L4 23.4", "#8a5422", 1.7)}
        {limb("M11.4 28 L6.6 31.6", "#8a5422", 1.7)}
      </>,
    )}
    <circle cx="20" cy="23" r="10.8" fill="#e6a02e" stroke={OUTLINE} strokeWidth="1.7" />
    <ellipse cx="20" cy="29.6" rx="4" ry="2.4" fill="#8a5422" />
    {both(
      <>
        <ellipse cx="15.4" cy="17.4" rx="1.6" ry="2" fill="#f3d79a" />
        <ellipse cx="13" cy="23.4" rx="1.5" ry="1.9" fill="#f3d79a" />
        <ellipse cx="17.6" cy="22.4" rx="1.2" ry="1.5" fill="#f3d79a" />
      </>,
    )}
    <ellipse cx="20" cy="10" rx="6" ry="4.8" fill="#c98534" stroke={OUTLINE} strokeWidth="1.6" />
    {both(<ellipse cx="16.8" cy="8.8" rx="2" ry="2.3" fill="#2a1514" />)}
    {both(<circle cx="17.4" cy="8" r="0.7" fill="#fff1dc" />)}
  </>
);

/** The cave cricket from above: a pale hump with brown bands, thick thighs, and feelers out of the picture. */
const cavecricket = (
  <>
    {both(
      <>
        {limb("M18 5.4 C14 1.6 8 1.4 2 6", "#c08e68", 1.3)}
        {limb("M15 12 L9.6 9.4 L6 11.6", "#b98258", 1.5)}
        {limb("M14.6 16.6 L8.6 16.2 L4.8 19.4", "#b98258", 1.5)}
        {limb("M5.4 23 L10.6 37.6", "#b98258", 1.7)}
        <ellipse
          cx="10.6"
          cy="22.4"
          rx="2.7"
          ry="6.6"
          transform="rotate(-86 10.6 22.4)"
          fill="#d3a57c"
          stroke={OUTLINE}
          strokeWidth="1.4"
        />
        {limb("M9.4 20.4 L8.8 24.4 M12.2 20.4 L11.8 24.4", "#97613f", 1.2)}
      </>,
    )}
    <ellipse cx="20" cy="28" rx="5.6" ry="9.4" fill="#c39a7c" stroke={OUTLINE} strokeWidth="1.5" />
    <path d="M16 31 L24 31 M17 34 L23 34" stroke="#8f5a3c" strokeWidth="1.3" />
    <ellipse
      cx="20"
      cy="17.8"
      rx="7.6"
      ry="8.6"
      fill="#e6c8a4"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    <path
      d="M14 15.4 C17 13.6 23 13.6 26 15.4 M13.6 20.4 C17 18.8 23 18.8 26.4 20.4"
      fill="none"
      stroke="#8f5a3c"
      strokeWidth="1.9"
    />
    <ellipse cx="20" cy="7.4" rx="4.6" ry="3.8" fill="#d1a581" stroke={OUTLINE} strokeWidth="1.5" />
    {both(<circle cx="17.4" cy="6.4" r="1.1" fill="#3a1716" />)}
  </>
);

/** The trapdoor spider from above: stout and shining, under it its open hole and the lid. */
const trapdoor = (
  <>
    <circle cx="20" cy="26" r="12.6" fill="#241d1c" stroke="#7a6a58" strokeWidth="2.4" />
    <path
      d="M9 35 C12 40 28 40 31 35 C27 33 13 33 9 35 Z"
      fill="#8f8570"
      stroke={OUTLINE}
      strokeWidth="1.3"
    />
    {both(
      <>
        {limb("M15 13 L10.4 7.6 L12 2.6", "#94503a", 2.6)}
        {limb("M14 16.4 L7 13.4 L5 8", "#94503a", 2.6)}
        {limb("M14 19 L6.6 20.4 L3.6 25", "#94503a", 2.4)}
        {limb("M15 22 L9.4 27 L9.4 32", "#94503a", 2.4)}
        <ellipse
          cx="17.4"
          cy="7.6"
          rx="2.3"
          ry="3.8"
          fill="#5e2c22"
          stroke={OUTLINE}
          strokeWidth="1.3"
        />
        {limb("M17.2 4.6 L18.8 0.8", "#e9b98a", 1.6)}
      </>,
    )}
    <ellipse
      cx="20"
      cy="26.6"
      rx="7.4"
      ry="7.8"
      fill="#7d5a4a"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    <path
      d="M16.4 25.4 L20 22.8 L23.6 25.4 M17 29.4 L20 27.2 L23 29.4"
      fill="none"
      stroke="#c49a78"
      strokeWidth="1.4"
    />
    <ellipse cx="20" cy="15" rx="6.8" ry="6.4" fill="#8a4630" stroke={OUTLINE} strokeWidth="1.6" />
    {both(<circle cx="18.2" cy="11.8" r="1.3" fill="#ff5236" />)}
    {limb("M15.4 10.2 L19.2 12", "#33140f", 1.3)}
    {limb("M24.6 10.2 L20.8 12", "#33140f", 1.3)}
  </>
);

/** The ivy bees from above: one furry bee, and the ball of the others behind it. */
const ivybee = (
  <>
    <circle cx="27.4" cy="12.4" r="9.6" fill="#4b3427" stroke={OUTLINE} strokeWidth="1.5" />
    <circle cx="22.8" cy="7.8" r="2.7" fill="#a5794a" />
    <circle cx="29.4" cy="6.8" r="2.7" fill="#a5794a" />
    <circle cx="33.4" cy="12" r="2.7" fill="#8d5f38" />
    <circle cx="30.6" cy="17.8" r="2.7" fill="#8d5f38" />
    <g transform="rotate(-32 17 23)">
      {limb(
        "M10.6 20 L5.8 17.4 M10.4 24 L5.4 25 M23.4 20 L28.2 17.4 M23.6 24 L28.6 25",
        "#2c201c",
        1.7,
      )}
      {limb("M15 11 L12.6 6.6 M19 11 L21.4 6.6", "#2c201c", 1.5)}
      <ellipse
        cx="17"
        cy="30.6"
        rx="6.2"
        ry="8.2"
        fill="#33251f"
        stroke={OUTLINE}
        strokeWidth="1.5"
      />
      <path
        d="M11.6 28 C15 29.8 19 29.8 22.4 28 M11.4 31.8 C15 33.6 19 33.6 22.6 31.8 M12.8 35.2 C15.4 36.6 18.6 36.6 21.2 35.2"
        fill="none"
        stroke="#c2a068"
        strokeWidth="1.9"
      />
      <ellipse
        cx="17"
        cy="14.2"
        rx="5.4"
        ry="4"
        fill="#3c2b25"
        stroke={OUTLINE}
        strokeWidth="1.4"
      />
      <ellipse
        cx="17"
        cy="21.6"
        rx="6.8"
        ry="6"
        fill="#8d5f38"
        stroke={OUTLINE}
        strokeWidth="1.5"
      />
      <ellipse cx="15.8" cy="20.4" rx="4" ry="3.2" fill="#b98a58" />
      <circle cx="13.4" cy="13" r="1.4" fill="#ff5236" />
      <circle cx="20.6" cy="13" r="1.4" fill="#ff5236" />
    </g>
  </>
);

/** The crane fly from above: a thin body, two narrow wings, and six very long legs with knees. */
const cranefly = (
  <>
    {both(
      <>
        {limb("M19 13 L12.6 9 L9 1.6", "#a28a66", 1.2)}
        {limb("M18.6 16 L9 14.4 L1.8 18.6", "#a28a66", 1.2)}
        {limb("M19 19 L10.4 25.6 L7.4 37", "#a28a66", 1.2)}
        <circle cx="12.6" cy="9" r="1.1" fill="#4e3d30" />
        <circle cx="9" cy="14.4" r="1.1" fill="#4e3d30" />
        <circle cx="10.4" cy="25.6" r="1.1" fill="#4e3d30" />
        <ellipse
          cx="12.2"
          cy="21"
          rx="2.7"
          ry="9.4"
          transform="rotate(56 12.2 21)"
          fill="#d6dccf"
          fillOpacity="0.8"
          stroke={OUTLINE}
          strokeWidth="1"
        />
      </>,
    )}
    <path
      d="M18.4 18 L21.6 18 L21.8 34 L20 37.6 L18.2 34 Z"
      fill="#a79e84"
      stroke={OUTLINE}
      strokeWidth="1.3"
    />
    {limb("M18.6 23 L21.4 23 M18.6 27 L21.4 27 M18.6 31 L21.4 31", "#5f5748", 1.2)}
    <ellipse cx="20" cy="15" rx="3.6" ry="4.4" fill="#8f8a76" stroke={OUTLINE} strokeWidth="1.4" />
    <circle cx="20" cy="8.8" r="2.7" fill="#7b7463" stroke={OUTLINE} strokeWidth="1.3" />
    {limb("M20 6 L20 3", "#5a5044", 1.5)}
    {both(<circle cx="18.2" cy="8.4" r="1" fill="#ff5236" />)}
  </>
);
/** The red admiral from above: nearly black wings with a band of fire red, and drunk eyes. */
const admiralIcon = (
  <>
    {both(
      <>
        <path
          d="M18.6 21 C13 20 5.6 22 5 28 C4.6 33 10.4 37 14.6 35 C17.6 33 18.8 27 18.6 21 Z"
          fill="#33262a"
          stroke={OUTLINE}
          strokeWidth="1.5"
        />
        <path d="M6.4 29 C7.4 33 11 35 14.4 33.4" fill="none" stroke="#d64a22" strokeWidth="2.6" />
        <path
          d="M18.6 20 C16 13 9 7 2.6 7 C0.8 9 2.6 12 3.6 15 C3.6 19 8 22.6 18.6 21.6 Z"
          fill="#33262a"
          stroke={OUTLINE}
          strokeWidth="1.5"
        />
        <path d="M13.6 11.6 L4.8 19.4" stroke="#d64a22" strokeWidth="3" strokeLinecap="round" />
        <circle cx="6" cy="10.6" r="1.2" fill="#aca79e" />
        {limb("M18.4 9.6 C16 6 13.4 6.4 12.4 8.4", "#7a5a44", 1.2)}
        <circle cx="12.4" cy="8.8" r="1.1" fill="#d9934a" />
      </>,
    )}
    <ellipse cx="20" cy="25.6" rx="3.4" ry="8" fill="#5b4030" stroke={OUTLINE} strokeWidth="1.4" />
    <circle cx="20" cy="13.4" r="4.2" fill="#6a4a36" stroke={OUTLINE} strokeWidth="1.4" />
    {both(<circle cx="17.2" cy="12" r="2.6" fill="#c9a66a" stroke={OUTLINE} strokeWidth="1" />)}
    <circle cx="16.4" cy="11.4" r="1" fill="#1b1215" />
    <circle cx="23.8" cy="12.8" r="1" fill="#1b1215" />
    <circle cx="20" cy="9.4" r="1.5" fill="#c8432f" />
  </>
);

/** The acorn weevil from above: a round mottled beetle, its very long snout, and its acorn under it. */
const acornweevilIcon = (
  <>
    <ellipse cx="17" cy="29.6" rx="13" ry="7.6" fill="#8f9140" stroke={OUTLINE} strokeWidth="1.5" />
    <path
      d="M25 22 C34 22 36.4 27 36.4 29.6 C36.4 33 33 37.4 25 37.2 C27.6 33 27.6 26 25 22 Z"
      fill="#7a6a4e"
      stroke={OUTLINE}
      strokeWidth="1.4"
    />
    {limb("M20 13 C20 8 19 4 15.4 1.6", "#7e3f20", 1.9)}
    {both(
      <>
        {limb("M19.4 7.8 L14.6 8.4 L12.6 5.6", "#7d5530", 1)}
        {limb("M13 19 L7.4 15.4", "#7d5530", 1.9)}
        {limb("M12 24 L5.6 24.6", "#7d5530", 1.9)}
        {limb("M13.4 28 L8.6 33", "#7d5530", 1.9)}
      </>,
    )}
    <ellipse cx="20" cy="24" rx="8.4" ry="8.8" fill="#b98a4e" stroke={OUTLINE} strokeWidth="1.6" />
    <path d="M20 17.6 L20 32.4" stroke={OUTLINE} strokeWidth="1" />
    {both(<path d="M14 22.6 L17.6 21 M14.4 27.4 L17.4 28.6" stroke="#6f4724" strokeWidth="1.6" />)}
    <ellipse cx="20" cy="15" rx="4.6" ry="3.6" fill="#8f6234" stroke={OUTLINE} strokeWidth="1.4" />
    {both(<circle cx="17.2" cy="13.6" r="1.5" fill="#2a1613" />)}
  </>
);

/** The winter moth from above: pale gray wings with fine wavy lines, and a small star of ice. */
const wintermothIcon = (
  <>
    {both(
      <>
        <path
          d="M18.8 21 C13 20 7 23 7 28 C7.4 32 12 34 15 32 C17.6 30 18.8 25 18.8 21 Z"
          fill="#9c9284"
          stroke={OUTLINE}
          strokeWidth="1.4"
        />
        <path
          d="M18.8 16.4 C14 12.4 7 10 2.6 11.6 C1.6 16 3.6 21.6 9 23.6 C13 24.4 17.4 23 18.8 21 Z"
          fill="#b5aa98"
          stroke={OUTLINE}
          strokeWidth="1.4"
        />
        <path
          d="M7.4 11.6 C6.4 15 9 17 8 22.6 M11.6 13 C11 16 13 18 12 23"
          fill="none"
          stroke="#5c5044"
          strokeWidth="1"
        />
        {limb("M19 11 C17 7 14.6 5 12 4.6", "#6f655a", 1.2)}
        {limb("M15.6 7.6 L17.4 5.6 M13.8 6.4 L15.2 4.2", "#6f655a", 0.8)}
      </>,
    )}
    <ellipse cx="20" cy="22" rx="2.7" ry="8.6" fill="#857a6d" stroke={OUTLINE} strokeWidth="1.3" />
    <circle cx="20" cy="12.4" r="2.9" fill="#a89d8e" stroke={OUTLINE} strokeWidth="1.3" />
    {both(<circle cx="18.2" cy="11.6" r="1" fill="#a84a2c" />)}
    <path
      d="M32 28.6 L32 38.4 M27.8 31 L36.2 36 M36.2 31 L27.8 36"
      stroke="#8fa09f"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
  </>
);

/** The icon of each choice of the enemies, next to its name. */
export const ENEMY_ICONS: Record<EnemyChoice, ReactNode> = {
  ants: ant,
  carpenters: carpenter,
  fireants: fireant,
  leafcutters: leafcutter,
  woodants: woodant,
  armyants: armyant,
  kamikazes: kamikaze,
  trapjaws: trapjaw,
  hoverflies: hoverfly,
  mosquitoes: mosquito,
  anopheles,
  fireflies: firefly,
  glowworms: glowworm,
  caterpillars: caterpillar,
  peacocks: peacock,
  processionaries: processionary,
  earwigs: earwig,
  beetles: beetle,
  chafers: chafer,
  guards: guard,
  bombardiers: bombardier,
  mortars: mortar,
  stinkbugs: stinkbug,
  wasps: wasp,
  hornets: hornet,
  harlequins: harlequin,
  cuckoowasps: cuckooWasp,
  weavers: weaver,
  argiopes: argiope,
  mothers: mother,
  houseflies: housefly,
  fruitflies,
  greenbottles: greenbottle,
  divingbeetles: divingbeetle,
  waterscorpions: waterscorpion,
  whirligigs: whirligig,
  striders: strider,
  damselflies: damselfly,
  mayflies: mayfly,
  woodlice: woodlouse,
  cockroaches: cockroach,
  cellarspiders: cellarspider,
  millipedes: millipede,
  mealmoths: mealmoth,
  silverfish,
  fungusgnats: fungusgnat,
  potatobeetles: potatobeetle,
  froghoppers: froghopper,
  mealybugs: mealybug,
  owlbutterflies: owlbutterfly,
  crabspiders: crabspider,
  robberflies: robberfly,
  cicadas: cicada,
  locusts: locust,
  clickbeetles: clickbeetle,
  springtails: springtail,
  cavecrickets: cavecricket,
  trapdoors: trapdoor,
  whipspiders: whipspider,
  spitters: spittingspider,
  ivybees: ivybee,
  craneflies: cranefly,
  admirals: admiralIcon,
  acornweevils: acornweevilIcon,
  wintermoths: wintermothIcon,
  all,
};

/** The aphid of the first lesson: the colors of `models/aphid.ts`, with its two small tubes and worried big eyes. */
const aphid = (
  <>
    {both(
      <>
        {limb("M14 22 L8 19.5 L5 22", "#4d7a2a")}
        {limb("M13 27 L7.5 29 L5.5 33", "#4d7a2a")}
        {limb("M16 6.5 L12 2.5 L7.5 4", "#4d7a2a", 1.4)}
        {limb("M15.5 34 L13.5 38.5", "#6fae3a", 2)}
      </>,
    )}
    <ellipse cx="20" cy="26" rx="9.6" ry="11" fill="#9ad45a" stroke={OUTLINE} strokeWidth="1.8" />
    <ellipse cx="16.4" cy="22.5" rx="2.6" ry="4" fill="#c9ec8f" />
    <circle cx="20" cy="12" r="7.4" fill="#9ad45a" stroke={OUTLINE} strokeWidth="1.8" />
    {both(
      <>
        {eye(16.9, 11.8, 3)}
        {brow("M13.6 8.6 L18 6.8")}
      </>,
    )}
  </>
);

/** A big raindrop: the colors of `models/raindrop.ts`. */
const raindrop = (
  <>
    <path
      d="M20 3 C23 11 32 17.5 32 26 A12 12 0 0 1 8 26 C8 17.5 17 11 20 3 Z"
      fill="#4fa9ec"
      stroke={OUTLINE}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M13 25 C13 21 15.5 18 17.5 15.5"
      fill="none"
      stroke="#ffffff"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M15 32.5 A9 9 0 0 0 27 30"
      fill="none"
      stroke="#9fd8ff"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </>
);

/** A young queen of the nuptial flight: the colors of `models/princess.ts`, with a small crown. */
const princess = antIcon(
  { body: "#d4912e", shine: "#f0bd62", thorax: "#9a5a1c", limbs: "#6b3f18" },
  <path
    d="M14.6 6.6 L14 0.9 L17.6 3.6 L20 0.4 L22.4 3.6 L26 0.9 L25.4 6.6 Q20 4.6 14.6 6.6 Z"
    fill="#ffd83a"
    stroke={OUTLINE}
    strokeWidth="1.3"
    strokeLinejoin="round"
  />,
);

/** The honeypot ant: the colors of `models/honeypot.ts`, with its big ball of honey and the dark plates on it. */
const honeypot = antIcon(
  { body: "#a8743e", shine: "#c99a62", thorax: "#6e4522", limbs: "#5a3a20" },
  null,
  <>
    <circle cx="20" cy="29" r="10" fill="#f4b947" stroke={OUTLINE} strokeWidth="1.8" />
    <ellipse
      cx="14.6"
      cy="26.4"
      rx="1.8"
      ry="3.4"
      transform="rotate(24 14.6 26.4)"
      fill="#fff3cc"
    />
    <path
      d="M17.4 30 h1.8 M20.8 30 h1.8 M17.4 34 h1.8 M20.8 34 h1.8"
      stroke="#6b3e1a"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </>,
);

/** The flood: a wave of water with a head of foam, and two drops over it. */
const jetOfWater = (
  <>
    <path
      d="M2 31 C6 13 20 5 31 11 C38 15 38 24 31 26 C26.5 27 24 23 26.5 20 C20.5 20 19 27 25 33 Z"
      fill="#3f93c9"
      stroke={OUTLINE}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M6.5 29 C10 17 19 10.5 28 13"
      fill="none"
      stroke="#a9e2ff"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    {[
      [31, 11.5, 3.6],
      [35.2, 16.5, 3.2],
      [34.4, 22.4, 2.9],
      [25.6, 9, 2.7],
    ].map(([x, y, r]) => (
      <circle key={x} cx={x} cy={y} r={r} fill="#f3fbff" stroke={OUTLINE} strokeWidth="1.2" />
    ))}
    <path
      d="M2 32 Q7 28.5 11.5 32 T21 32 T30.5 32 T38 31.5 V36.5 H2 Z"
      fill="#2c6f9e"
      stroke={OUTLINE}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </>
);

/** The puffballs: a ball with white flakes and a torn hole, two streaks of wind behind it, and spores before it. */
const blownPuffball = (
  <>
    <g fill="none" stroke="#e8f4ff" strokeWidth="2.2" strokeLinecap="round">
      <path d="M2 13 H11" />
      <path d="M1 21 H8" />
      <path d="M3 29 H11" />
    </g>
    <circle cx="21" cy="21" r="12.5" fill="#b98d5c" stroke={OUTLINE} strokeWidth="1.8" />
    {[
      [15, 15, 4.4, 3],
      [23.5, 13, 3.6, 2.6],
      [13.5, 23.5, 3.4, 4],
      [20.5, 21.5, 4.2, 3.2],
      [19, 29.5, 4.6, 2.5],
      [27.5, 27, 3, 3.4],
    ].map(([x, y, rx, ry]) => (
      <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill="#f4ecdb" />
    ))}
    <circle cx="29.5" cy="17.5" r="3.6" fill="#3a2414" stroke="#8a5f36" strokeWidth="1.4" />
    {[
      [35, 13.5, 1.9],
      [37.5, 18, 1.5],
      [35.5, 21.5, 1.2],
    ].map(([x, y, r]) => (
      <circle key={x} cx={x} cy={y} r={r} fill="#8a6238" />
    ))}
  </>
);

/** The ball rollers: a dark beetle with long hind legs on its large ball of earth and leaves. */
const rolledBall = (
  <>
    <circle cx="17" cy="24" r="14.5" fill="#8d6a50" stroke={OUTLINE} strokeWidth="1.8" />
    <ellipse cx="11.5" cy="18.5" rx="5" ry="3.4" fill="#b58f72" />
    <path d="M7 27 C11 22 17 23 19 28 C15 32 9 32 7 27 Z" fill="#b0572f" />
    <path d="M7.5 27.2 L18 28" stroke="#e3c3a0" strokeWidth="1" />
    <path d="M18 15 C23 14 26 17 26 21 C22 22 18 20 18 15 Z" fill="#7d7b45" />
    <circle cx="22" cy="31" r="2.6" fill="#b9c2cc" stroke={OUTLINE} strokeWidth="1" />
    {limb("M29 11 L22 8 L17 14", "#7d8ab2", 1.6)}
    {limb("M32 14 L34 21 L28 25", "#7d8ab2", 1.6)}
    {limb("M34 8 L37.5 11", "#7d8ab2")}
    {limb("M30 5.5 L28 2", "#7d8ab2")}
    <ellipse
      cx="31"
      cy="9.5"
      rx="5.4"
      ry="6.6"
      transform="rotate(42 31 9.5)"
      fill="#39435e"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    <ellipse cx="29" cy="9.8" rx="1.3" ry="2.6" transform="rotate(42 29 9.8)" fill="#8fa3c8" />
    <circle cx="35.5" cy="5" r="2.1" fill={EYE} stroke={OUTLINE} strokeWidth="0.9" />
    <circle cx="35.9" cy="4.7" r="1" fill={PUPIL} />
  </>
);

/** The eggs of the ladybugs: three golden eggs on a green leaf. */
const goldenEggs = (
  <>
    <path
      d="M3 27 C7 16 25 13 38 24 C31 35 11 37 3 27 Z"
      fill="#5f9e36"
      stroke={OUTLINE}
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M5 27 Q20 22 36 24" fill="none" stroke="#d8f2a8" strokeWidth="1.4" />
    {[
      [11.5, 19, -10],
      [28.5, 18.5, 10],
      [20, 16.5, 0],
    ].map(([x, y, turn]) => (
      <g key={x} transform={`translate(${String(x)} ${String(y)}) rotate(${String(turn)})`}>
        <ellipse rx="5.6" ry="8.2" fill="#ffc42e" stroke={OUTLINE} strokeWidth="1.6" />
        <ellipse cx="-1.8" cy="-3.2" rx="1.3" ry="2.2" fill="#fff6d0" />
      </g>
    ))}
  </>
);

/**
 * The signs of levels on the map, in place of their numbers (the user, 2026-12-12): the enemy or the hazard that the
 * player meets there. Each level has another sign. A level without a sign shows its number.
 */
export const LEVEL_ICONS: Partial<Record<LevelId, ReactNode>> = {
  "first-wings": aphid,
  toolbox: ant,
  rain: raindrop,
  "nest-entrance": fireant,
  tunnels: carpenter,
  "nuptial-flight": princess,
  storerooms: armyant,
  "honey-chamber": honeypot,
  "fungus-garden": trapjaw,
  "crumbling-roof": woodant,
  flood: jetOfWater,
  "brood-chambers": kamikaze,
  "forest-edge": chafer,
  "dead-wood": beetle,
  puffballs: blownPuffball,
  "leaf-road": leafcutter,
  "mushroom-glade": stinkbug,
  "egg-thieves": goldenEggs,
  "spider-thicket": weaver,
  "leaf-litter": earwig,
  "ball-rollers": rolledBall,
  "old-oak": mortar,
  "picnic-lawn": hoverfly,
  "picnic-blanket": fruitflies,
  "fly-swatter": <SwatterSign />,
  "cream-cake": greenbottle,
  melon: harlequin,
  grill: firefly,
  popcorn: <PopcornSign />,
  "jam-jars": cuckooWasp,
  "bottle-run": <BottleRunSign />,
  "paper-nest": wasp,
  "misty-shore": whirligig,
  reeds: damselfly,
  frog: <FrogSign />,
  "water-lilies": divingbeetle,
  "before-storm": hornet,
  thunderstorm: <StormSign />,
  "wild-brook": waterscorpion,
  "day-dance": mayfly,
  "water-pearl": <PearlSign />,
  "black-water": anopheles,
  "cellar-stairs": woodlouse,
  pantry: mealmoth,
  mousetraps: <MousetrapSign />,
  "wine-cellar": cellarspider,
  "coal-cellar": cockroach,
  "coal-chute": <CoalSign />,
  "boiler-room": millipede,
  "old-drain": silverfish,
  candlelight: <CandleSign />,
  "old-vault": <VaultSign />,
  "seed-trays": fungusgnat,
  "tomato-house": potatobeetle,
  "pest-control": <PoisonSign />,
  "orchid-house": froghopper,
  "cactus-house": mealybug,
  "midday-heat": <HeatSign />,
  "palm-house": owlbutterfly,
  "bog-bench": <PitcherSign />,
  "feeding-time": <FeedingSign />,
  jungle: <JungleSign />,
  "morning-dew": locust,
  "long-rows": clickbeetle,
  "the-harvester": <HarvesterSign />,
  "big-blossoms": crabspider,
  crosswind: <CrosswindSign />,
  "the-pinwheel": <PinwheelSign />,
  "poppy-strip": robberfly,
  "stubble-field": cicada,
  "rolling-bales": <BalesSign />,
  scarecrow: <ScarecrowSign />,
  "cave-mouth": springtail,
  dripstones: cavecricket,
  "dripstone-organ": <OrganSign />,
  "crystal-hall": whipspider,
  "silk-gallery": spittingspider,
  "glowing-curtain": <CurtainSign />,
  trapdoors: trapdoor,
  "black-lake": <LakeSign />,
  "the-echo": <EchoSign />,
  "the-larder": <LarderSign />,
  windfall: admiralIcon,
  "under-the-oak": acornweevilIcon,
  "chestnut-rain": <ChestnutsSign />,
  "ivy-wall": ivybee,
  "pumpkin-patch": cranefly,
  "the-kite": <KiteSign />,
  "morning-fog": <FogSign />,
  "cold-night": wintermothIcon,
  "first-frost": <FrostSign />,
  "last-feast": <FeastSign />,
};

/**
 * The big caterpillar: it stands up on its leaf, a column of pale green segments with light stripes, and a big head
 * with an open mouth and feelers.
 */
const bigCaterpillar = (
  <>
    <ellipse
      cx="20"
      cy="30"
      rx="18"
      ry="8.5"
      fill="#4e8f3a"
      stroke={OUTLINE}
      strokeWidth="1.4"
      transform="rotate(-10 20 30)"
    />
    <path d="M4 33 L36 27" stroke="#7fb86a" strokeWidth="1.2" strokeLinecap="round" />
    {both(limb("M15 8.5 L11.5 2.5", "#6aa83d", 1.4))}
    {[
      { y: 33, r: 7.4 },
      { y: 27, r: 6.8 },
      { y: 21.4, r: 6.3 },
    ].map(({ y, r }) => (
      <g key={y}>
        <circle cx="20" cy={y} r={r} fill="#8fcf5a" stroke={OUTLINE} strokeWidth="1.6" />
        <path
          d={`M${String(20 - r * 0.6)} ${String(y + 1)} Q20 ${String(y + 2.6)} ${String(20 + r * 0.6)} ${String(y + 1)}`}
          fill="none"
          stroke="#d9ecaa"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </g>
    ))}
    <circle cx="20" cy="12.5" r="8.4" fill="#8fcf5a" stroke={OUTLINE} strokeWidth="1.8" />
    <ellipse cx="20" cy="16.8" rx="2.6" ry="2" fill="#2a1410" />
    {both(
      <>
        {eye(16.4, 11.4, 2.6)}
        {brow("M13.2 7.8 L18.2 9.2")}
      </>,
    )}
  </>
);

/**
 * The queen of the ants: her dark red head with angry eyes and three golden gems on her brow (her simple eyes, as a
 * crown), her bent feelers, and under them her huge pale back part with dark plates.
 */
const antQueen = (
  <>
    <ellipse cx="20" cy="29" rx="11" ry="9.5" fill="#dcbf8e" stroke={OUTLINE} strokeWidth="1.5" />
    {[25.5, 30, 34.2].map((y) => (
      <path
        key={y}
        d={`M${String(20 - 10.5 + Math.abs(y - 29) * 0.4)} ${String(y)} Q20 ${String(y + 2.2)} ${String(20 + 10.5 - Math.abs(y - 29) * 0.4)} ${String(y)}`}
        fill="none"
        stroke="#5a1a10"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    ))}
    <circle cx="20" cy="19.5" r="4.6" fill="#8a2c1c" stroke={OUTLINE} strokeWidth="1.4" />
    {both(limb("M15 7 L10.5 3.5 L7 6.5", "#3a1a12", 1.3))}
    <circle cx="20" cy="11.5" r="8" fill="#8a2c1c" stroke={OUTLINE} strokeWidth="1.8" />
    {both(
      <>
        {eye(16.8, 11.6, 2.5)}
        {brow("M13.8 8.2 L18.6 9.8")}
        <path
          d="M16.6 17 Q18.2 19.6 19.6 18.4"
          fill="none"
          stroke="#2e140c"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </>,
    )}
    <circle cx="20" cy="4.6" r="2.1" fill="#ffc23a" stroke={OUTLINE} strokeWidth="0.8" />
    {both(<circle cx="16.6" cy="5.8" r="1.4" fill="#ffc23a" stroke={OUTLINE} strokeWidth="0.7" />)}
  </>
);

/**
 * The seed cracker: a huge red-brown head with angry eyes and fine ridges, long feelers, two huge dark jaws that hold a
 * golden grain, and a small black body under it.
 */
const seedCracker = (
  <>
    <ellipse cx="20" cy="33" rx="7" ry="5" fill="#241615" stroke={OUTLINE} strokeWidth="1.4" />
    {both(limb("M12 9 L7 3 L3.5 5", "#3a1c12", 1.3))}
    <ellipse
      cx="20"
      cy="16"
      rx="13.5"
      ry="11.5"
      fill="#a3401f"
      stroke={OUTLINE}
      strokeWidth="1.8"
    />
    <path d="M20 6 L20 11" stroke="#7a2a12" strokeWidth="1" strokeLinecap="round" />
    {both(
      <>
        <path d="M17 6.5 L16 11" stroke="#7a2a12" strokeWidth="0.9" strokeLinecap="round" />
        {eye(14.6, 15.5, 2.6)}
        {brow("M11 11.5 L17.2 13.6")}
        <path
          d="M14 24 Q13.5 30 18.2 32.2"
          fill="none"
          stroke="#4a1a0e"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </>,
    )}
    <ellipse
      cx="20"
      cy="29.5"
      rx="3.2"
      ry="4.4"
      fill="#d9a955"
      stroke={OUTLINE}
      strokeWidth="1.1"
    />
    <path d="M20 26 L20 33" stroke="#8a5a24" strokeWidth="0.8" strokeLinecap="round" />
  </>
);

/**
 * The giant leafcutter (a prototype): a huge rust head with two lobes and spines at its back, angry eyes, long feelers,
 * two dark jaws that cross as scissors, and a green piece of leaf in them. A small body under it.
 */
const giantCutter = (
  <>
    <ellipse cx="20" cy="34" rx="6" ry="4.4" fill="#4e2412" stroke={OUTLINE} strokeWidth="1.4" />
    {both(
      <>
        {limb("M11.5 10 L5.5 5.5 L2.5 9", "#5a2a12", 1.2)}
        <path d="M10 8.5 L6.5 2.5 L13.5 6" fill="#7a3414" stroke={OUTLINE} strokeWidth="1" />
        <circle cx="13" cy="10" r="6.6" fill="#b4562a" stroke={OUTLINE} strokeWidth="1.6" />
      </>,
    )}
    <ellipse cx="20" cy="16" rx="13" ry="10.5" fill="#b4562a" stroke={OUTLINE} strokeWidth="1.8" />
    <path d="M20 6.5 L20 11" stroke="#7a3414" strokeWidth="1.1" strokeLinecap="round" />
    {both(
      <>
        {eye(14.8, 15.5, 2.6)}
        {brow("M11.2 11.6 L17.4 13.6")}
      </>,
    )}
    <path
      d="M13 29.5 Q19.5 37.5 27 30.5 L26 28.5 Q19.5 33 14.5 27.5 Z"
      fill="#6aa83d"
      stroke={OUTLINE}
      strokeWidth="1.1"
    />
    {both(
      <path
        d="M15 23 Q16.5 30 25 33.5"
        fill="none"
        stroke="#2b1a12"
        strokeWidth="2.6"
        strokeLinecap="round"
      />,
    )}
  </>
);

/**
 * The bullet ant (a prototype): a glossy black ant seen from above, her head at the top with angry eyes and toothed
 * jaws, a hump on her thorax, a big node, a heavy back part with a red shine, and a long sting with a pink drop of venom.
 */
const bulletAnt = (
  <>
    {both(
      <>
        {limb("M17 17 L10 13 L6 15.5", "#3a1f18", 1.3)}
        {limb("M17 19.5 L9 21 L6 26", "#3a1f18", 1.3)}
        {limb("M17.5 21.5 L12 27.5 L11 33", "#3a1f18", 1.3)}
        {limb("M17 6 L12.5 3 L9 5.5", "#3a1f18", 1.1)}
        <path d="M16.5 4 Q15.5 1 18.5 0.8" fill="#3a1a12" stroke={OUTLINE} strokeWidth="1" />
      </>,
    )}
    <ellipse cx="20" cy="30" rx="6.6" ry="6.4" fill="#1d1211" stroke={OUTLINE} strokeWidth="1.5" />
    <ellipse cx="18" cy="28.5" rx="1.8" ry="3" fill="#5a2a22" />
    <path d="M18.6 36 L20 39.6 L21.4 36 Z" fill="#6b1e14" stroke={OUTLINE} strokeWidth="0.8" />
    <circle cx="20" cy="39" r="1.1" fill="#ff7ab8" />
    <circle cx="20" cy="22.5" r="2.6" fill="#1d1211" stroke={OUTLINE} strokeWidth="1.2" />
    <ellipse cx="20" cy="17" rx="4.2" ry="4.6" fill="#1d1211" stroke={OUTLINE} strokeWidth="1.4" />
    <ellipse cx="20" cy="8.5" rx="7.2" ry="6.4" fill="#2c1614" stroke={OUTLINE} strokeWidth="1.6" />
    {both(
      <>
        {eye(16.6, 8.6, 2.3)}
        {brow("M13.6 5.2 L18.2 6.8")}
      </>,
    )}
  </>
);

/**
 * The stag beetle: his great red-brown antlers over his black head, each with an inner tooth and a forked tip, his
 * angry eyes, his black neck shield and his two chestnut wing covers.
 */
const stagBeetle = (
  <>
    {both(
      <>
        {limb("M13 23 L7.5 20.5 L5 23.5", "#1d1512", 1.3)}
        {limb("M12.5 28 L7 28.5 L5 32.5", "#1d1512", 1.3)}
        {limb("M14 33 L10 35.5 L9.5 38.5", "#1d1512", 1.3)}
        <path
          d="M14.5 15 Q5 10.5 7.4 3.6 L9.6 1.4 L10 4 L13.4 2.6 Q10.4 6 11 8.2 L14.2 8 L11.6 10.2 Q13.4 12.6 17.6 12.8 Z"
          fill="#a23a1e"
          stroke={OUTLINE}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </>,
    )}
    <path
      d="M20 24 Q11.5 22.5 12 30 Q13.5 38 20 39 Q26.5 38 28 30 Q28.5 22.5 20 24 Z"
      fill="#8a3f1c"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    <path d="M20 24.5 L20 38.5" stroke={OUTLINE} strokeWidth="1.1" />
    <path d="M15 28 Q14.6 32 16.6 35" fill="none" stroke="#d98a52" strokeWidth="1.2" />
    <ellipse
      cx="20"
      cy="22.5"
      rx="8.6"
      ry="3.8"
      fill="#1d1512"
      stroke={OUTLINE}
      strokeWidth="1.4"
    />
    <ellipse cx="20" cy="16" rx="8.8" ry="5.2" fill="#2a1a16" stroke={OUTLINE} strokeWidth="1.6" />
    {both(
      <>
        {eye(16.2, 16.4, 2.3)}
        {brow("M13 12.8 L18.2 14.8")}
      </>,
    )}
  </>
);

/**
 * The Iron Woodlouse: a huge old knight of steel with rust at the edges of its plates, a crack, two long antennas, and small
 * wise eyes under white brows.
 */
const ironWoodlouse = (
  <>
    {both(
      <>
        {limb("M9 15 L3.6 12.6 M7.6 20 L2 19.4 M7.6 25 L2 26 M9 30 L3.6 33", "#46566e", 1.9)}
        {limb("M16 6.6 L11.6 1.8 L6 3.4", "#46566e", 1.4)}
        {limb("M18.4 5 L17 1.6", "#46566e", 1.1)}
      </>,
    )}
    <ellipse cx="20" cy="22.6" rx="14" ry="16" fill="#ffb493" stroke={OUTLINE} strokeWidth="1.8" />
    <g fill="#7d97b4" stroke={OUTLINE} strokeWidth="0.9" strokeLinejoin="round">
      <path d="M10 15 Q20 8.6 30 15 L29.6 18.6 Q20 13.4 10.4 18.6 Z" />
      <path d="M7.2 20 Q20 12.8 32.8 20 L32.8 23.6 Q20 17.6 7.2 23.6 Z" />
      <path d="M6.6 25 Q20 18 33.4 25 L32.8 28.6 Q20 22.8 7.2 28.6 Z" />
      <path d="M8 30 Q20 23.6 32 30 L30.4 33.2 Q20 28 9.6 33.2 Z" />
      <path d="M11.4 34.4 Q20 29.4 28.6 34.4 L25 37.4 Q20 34.6 15 37.4 Z" />
    </g>
    <path
      d="M9 18 Q10 17.4 12 17 M30.6 23 Q29 21.6 27 21 M8.4 28 Q10 27 13 26.4 M29.4 32.4 Q27 30.8 25 30.4"
      fill="none"
      stroke="#c4672f"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path d="M22 19.6 L24 21.6 L22.6 23.4 L25 26" fill="none" stroke="#1c2638" strokeWidth="1" />
    <path
      d="M14 14.4 Q12.6 22 14.4 31"
      fill="none"
      stroke="#e6f2fb"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <ellipse cx="20" cy="8.8" rx="7.6" ry="4.8" fill="#7d97b4" stroke={OUTLINE} strokeWidth="1.6" />
    {both(
      <>
        {eye(16.6, 9, 2.1)}
        <path
          d="M13 5.8 L18.6 6.8"
          stroke="#f0f5fa"
          strokeWidth="1.9"
          strokeLinecap="round"
          fill="none"
        />
      </>,
    )}
  </>
);

/**
 * The giant centipede: its round red-brown head with the angry eyes, two long feelers, its poison claws with pink drops,
 * and its body of plates with many orange legs that winds away behind it.
 */
const giantCentipede = (
  <>
    {limb("M27 9 L24 3.5", "#d56a26", 1.3)}
    {limb("M31 13.5 L36 10", "#d56a26", 1.3)}
    {limb("M30 18.5 L35.5 20.5", "#d56a26", 1.3)}
    {limb("M19.5 9.5 L17 4", "#d56a26", 1.3)}
    {limb("M13 11 L9 6.5", "#d56a26", 1.3)}
    {limb("M9.5 16.5 L4 15.5", "#d56a26", 1.3)}
    {limb("M10 22 L4.5 24", "#d56a26", 1.3)}
    {[
      { x: 28, y: 16.6 },
      { x: 26, y: 12.6 },
      { x: 21.4, y: 11 },
      { x: 16.6, y: 11.6 },
      { x: 13, y: 14.8 },
      { x: 12.2, y: 19.4 },
      { x: 14.6, y: 23.2 },
    ].map(({ x, y }) => (
      <circle key={x} cx={x} cy={y} r="4" fill="#97301a" stroke={OUTLINE} strokeWidth="1.2" />
    ))}
    {both(
      <>
        <path d="M16.6 23.5 Q8 25 5.6 31" fill="none" stroke="#8c3414" strokeWidth="1.5" />
        <path
          d="M13.6 30.5 Q10.4 35 14.6 38.4 L18.4 38.8 Q15.6 36.4 17.6 33.4 Z"
          fill="#d56a26"
          stroke={OUTLINE}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="18.2" cy="38.6" r="1.3" fill="#ff2e88" />
      </>,
    )}
    <ellipse cx="20" cy="28.5" rx="9" ry="6.6" fill="#b23a1c" stroke={OUTLINE} strokeWidth="1.6" />
    <path d="M14 25 Q20 22.4 26 25" fill="none" stroke="#ea7f4a" strokeWidth="1.1" />
    {both(
      <>
        {eye(16.2, 29.4, 2.3)}
        {brow("M12.8 25.8 L18.4 27.8")}
      </>,
    )}
  </>
);

/** The Deathwatch: an angry face in a monk's hood looks out of the face of a clock with two hands and nails. */
const deathwatch = (
  <>
    <circle cx="20" cy="19" r="17" fill="#5d6670" stroke={OUTLINE} strokeWidth="1.6" />
    <circle cx="20" cy="19" r="14.4" fill="#b98a56" stroke={OUTLINE} strokeWidth="1" />
    {Array.from({ length: 12 }, (_, hour) => (hour * Math.PI) / 6).map((angle) => (
      <circle
        key={angle}
        cx={20 + Math.sin(angle) * 12}
        cy={19 - Math.cos(angle) * 12}
        r="1.1"
        fill="#dfe6ea"
        stroke={OUTLINE}
        strokeWidth="0.6"
      />
    ))}
    {limb("M20 19 L30.4 7.6", "#4a2d20", 2)}
    {limb("M20 19 L10.6 12.4", "#4a2d20", 2)}
    <path
      d="M8.6 34.6 C7.6 21 12.4 13.4 20 12 C27.6 13.4 32.4 21 31.4 34.6 Z"
      fill="#57372a"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    <ellipse cx="20" cy="27.2" rx="8.6" ry="8.8" fill="#8a6148" stroke={OUTLINE} strokeWidth="1" />
    <ellipse cx="20" cy="28.4" rx="7" ry="7.2" fill="#2a1914" />
    {both(
      <>
        {eye(16.8, 27.8, 2.3)}
        {brow("M13.2 23.8 L18.8 26")}
      </>,
    )}
    {limb("M10 35.4 L30 35.4", "#bdb29a", 1.6)}
  </>
);

/** The Master Builder: an angry brown head with gray brows looks out of its house of stones, a button and a shell. */
const caddis = (
  <>
    {both(
      <>
        {limb("M15 25 L8.5 27 L7.5 34.5", "#9c6636", 1.8)}
        {limb("M14 21 L6 20.5 L3 27", "#9c6636", 1.8)}
      </>,
    )}
    <rect
      x="8"
      y="2"
      width="24"
      height="17"
      rx="6"
      fill="#6d5b45"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    {[
      { x: 13.2, y: 7, r: 4.3, color: "#b3a58c" },
      { x: 21.4, y: 6.4, r: 3.6, color: "#5d7186" },
      { x: 28, y: 8, r: 3.4, color: "#8e4a36" },
      { x: 12.4, y: 14.4, r: 3.4, color: "#a8683a" },
      { x: 20, y: 13.6, r: 4.4, color: "#5f9ff0" },
      { x: 27.6, y: 14.6, r: 3.4, color: "#b3a58c" },
    ].map(({ x, y, r, color }) => (
      <circle
        key={color + String(x)}
        cx={x}
        cy={y}
        r={r}
        fill={color}
        stroke={OUTLINE}
        strokeWidth="1.1"
      />
    ))}
    <circle cx="18.6" cy="13.6" r="0.8" fill={OUTLINE} />
    <circle cx="21.4" cy="13.6" r="0.8" fill={OUTLINE} />
    <ellipse
      cx="20"
      cy="25.6"
      rx="8.8"
      ry="7.8"
      fill="#8a5228"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    {both(
      <>
        {eye(16.4, 26, 2.4)}
        {brow("M12.4 21.6 L18.8 24")}
        <path d="M18 32.4 L16.4 36.6 L19.4 34" fill="#33170f" stroke={OUTLINE} strokeWidth="0.8" />
      </>,
    )}
  </>
);

/** The harvestman: a small round body with two angry eyes, high between the knees of its eight long, thin legs. */
const harvestman = (
  <>
    {both(
      <>
        {limb("M17 17 L11.5 7.5 L3.4 13", "#8f5228", 1.5)}
        {limb("M15.5 19 L7 13.5 L2.4 24", "#8f5228", 1.5)}
        {limb("M15.5 21 L7.5 21.5 L5 33.5", "#8f5228", 1.5)}
        {limb("M17 23 L12.5 27.5 L12.5 37.5", "#8f5228", 1.5)}
        {[
          [3.4, 13],
          [2.4, 24],
          [5, 33.5],
          [12.5, 37.5],
        ].map(([x, y]) => (
          <circle key={y} cx={x} cy={y} r="1.5" fill="#ff2e88" />
        ))}
      </>,
    )}
    <ellipse
      cx="20"
      cy="19.5"
      rx="8.6"
      ry="8.4"
      fill="#b4602a"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    <path d="M16.5 12.5 Q20 15.5 23.5 12.5 Q22 18 20 18 Q18 18 16.5 12.5 Z" fill="#6b2f17" />
    {both(
      <>
        {eye(16.6, 21.6, 2.2)}
        {brow("M13.4 18.2 L18.6 20")}
      </>,
    )}
  </>
);

/**
 * The Lord of the Flies: a fat blue-black fly, two clear wings, huge dark red eyes with angry brows, a sponge for a mouth,
 * a white paper collar and a crown of biscuit with cherries.
 */
const flylord = (
  <>
    {both(
      <>
        {limb("M14 20 L7 18 L4 21.5", "#171b29", 1.3)}
        {limb("M12 26 L6 27.5 L4 32", "#171b29", 1.3)}
        <path
          d="M16 20 Q4 22 2.5 33 Q10 34 17.5 25 Z"
          fill="#cfe0ee"
          fillOpacity="0.85"
          stroke={OUTLINE}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </>,
    )}
    <ellipse
      cx="20"
      cy="29.5"
      rx="10.5"
      ry="9.3"
      fill="#1b2f5e"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    <path d="M10.2 27 Q20 31 29.8 27" fill="none" stroke="#d8c9a8" strokeWidth="1.1" />
    <path d="M10.8 32.5 Q20 36.4 29.2 32.5" fill="none" stroke="#d8c9a8" strokeWidth="1.1" />
    <path d="M14.5 24 Q12.6 26 12.6 28" fill="none" stroke="#5f93d6" strokeWidth="1.3" />
    <ellipse cx="20" cy="19.5" rx="11" ry="4.6" fill="#f4f1ea" stroke={OUTLINE} strokeWidth="1.2" />
    <path
      d="M13.4 8.6 L12.4 2.6 L16.6 5.6 L20 1.4 L23.4 5.6 L27.6 2.6 L26.6 8.6 Z"
      fill="#b5753c"
      stroke={OUTLINE}
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <circle cx="20" cy="2.2" r="1.5" fill="#c4142c" stroke={OUTLINE} strokeWidth="0.7" />
    <path
      d="M18.4 18 L18.4 22.4 L21.6 22.4 L21.6 18 Z"
      fill="#3a3346"
      stroke={OUTLINE}
      strokeWidth="1"
    />
    <ellipse cx="20" cy="23.2" rx="3.6" ry="1.9" fill="#a56a5c" stroke={OUTLINE} strokeWidth="1" />
    <ellipse cx="20" cy="14" rx="4" ry="5.2" fill="#b9c3d2" stroke={OUTLINE} strokeWidth="1.2" />
    {both(
      <>
        <ellipse
          cx="14.4"
          cy="13.4"
          rx="5"
          ry="6"
          fill="#9c1730"
          stroke={OUTLINE}
          strokeWidth="1.4"
        />
        {eye(15.6, 14.4, 2.3)}
        {brow("M11.6 10 L18 12.2")}
      </>,
    )}
  </>
);

/**
 * The Emperor Dragonfly: a blue abdomen with a black line, a green breast, four clear wings, and huge eyes that meet on its
 * head.
 */
const dragonfly = (
  <>
    {both(
      <>
        <path
          d="M18 19 Q8 10 1.6 13.4 Q1.4 18.4 17.6 21.4 Z"
          fill="#d8f4f4"
          stroke={OUTLINE}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <path
          d="M18 22 Q6 21 3 27.4 Q7 31.6 18 25.6 Z"
          fill="#d8f4f4"
          stroke={OUTLINE}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <path d="M16.6 19.4 Q9 14.6 3.4 15.4" fill="none" stroke="#27506a" strokeWidth="0.8" />
        <path d="M16.6 24 Q9 24.4 5.6 27.6" fill="none" stroke="#27506a" strokeWidth="0.8" />
      </>,
    )}
    <path
      d="M17.4 25 L17.8 37 Q20 39.6 22.2 37 L22.6 25 Z"
      fill="#2aa5e8"
      stroke={OUTLINE}
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M20 27 L20 37" stroke="#16202e" strokeWidth="1.4" />
    <path d="M17.8 29.4 L22.2 29.4 M17.8 33 L22.2 33" stroke="#16202e" strokeWidth="0.8" />
    <ellipse
      cx="20"
      cy="21.4"
      rx="4.8"
      ry="5.6"
      fill="#7fc23a"
      stroke={OUTLINE}
      strokeWidth="1.4"
    />
    <ellipse cx="20" cy="15.4" rx="3.6" ry="2.6" fill="#d6ef86" stroke={OUTLINE} strokeWidth="1" />
    {both(
      <>
        <ellipse
          cx="15.4"
          cy="9.6"
          rx="5.2"
          ry="6"
          fill="#1590a8"
          stroke={OUTLINE}
          strokeWidth="1.4"
        />
        {eye(16.2, 10.4, 2.4)}
        {brow("M12 6 L18.4 8.4")}
      </>,
    )}
  </>
);
/**
 * The giant mosquito: her small dark face with the big red eyes and the feathers of her antennas, her long needle, her
 * white-banded legs and her glowing belly, in front of the moon.
 */
const giantMosquito = (
  <>
    {/* The moon lets light through: else it hides the long legs in the shadow of the boss on the map. */}
    <circle cx="20" cy="17" r="13.5" fill="#dfe6f2" opacity="0.4" />
    {both(
      <>
        {limb("M17 15 L8.5 5.5 L3 15 L2.4 22", "#1d2030", 1.5)}
        {limb("M16.6 18 L6 15.5 L3.6 26 L5.4 32", "#1d2030", 1.5)}
        {limb("M17 21 L9 24 L8.6 33 L11.4 38", "#1d2030", 1.5)}
        <path
          d="M6.2 8.4 L4.2 12 M3.9 18.4 L3.6 22 M4.6 21 L3.7 25 M8.8 27.6 L8.6 31"
          stroke="#f4f6fb"
          strokeWidth="1.7"
        />
        <path
          d="M17 10 Q8.4 4.6 6.6 12.4 Q9.6 17 17.4 14.4 Z"
          fill="#aebbd2"
          stroke={OUTLINE}
          strokeWidth="1"
          opacity="0.9"
        />
      </>,
    )}
    <ellipse cx="20" cy="7.4" rx="4.6" ry="6.6" fill="#c81e34" stroke={OUTLINE} strokeWidth="1.4" />
    <path d="M16.4 4.6 Q20 6.4 23.6 4.6 M15.6 8.4 Q20 10.4 24.4 8.4" fill="none" stroke="#1d2030" />
    <ellipse cx="20" cy="16.6" rx="5.4" ry="5" fill="#1d2030" stroke={OUTLINE} strokeWidth="1.4" />
    <path
      d="M17.6 14 Q16.6 17 18.6 19.4 M22.4 14 Q23.4 17 21.4 19.4"
      fill="none"
      stroke="#f4f6fb"
    />
    <path d="M20 26 L20 39.4" stroke={OUTLINE} strokeWidth="2.6" strokeLinecap="round" />
    <path d="M20 27 L20 38.6" stroke="#f4f6fb" strokeWidth="1" strokeLinecap="round" />
    <ellipse cx="20" cy="24" rx="4.6" ry="4" fill="#2b3048" stroke={OUTLINE} strokeWidth="1.4" />
    {both(
      <>
        {eye(17, 24.4, 2.3)}
        {brow("M13.8 21 L18.6 23")}
      </>,
    )}
  </>
);

/**
 * The wasp queen: her yellow face with the angry eyes and the crown of points, her narrow waist, her striped bell, her
 * long wings, and her sting as a rapier across the picture.
 */
const waspQueen = (
  <>
    {both(
      <>
        <path
          d="M16.5 18 Q5 17 2.4 28.5 Q3.6 34.5 8 32.5 Q14.4 28 17.4 21 Z"
          fill="#e9dcc0"
          stroke={OUTLINE}
          strokeWidth="1.2"
          opacity="0.95"
        />
        <path d="M15 20 Q8.6 22.5 5.4 29.5" fill="none" stroke="#8f7c5a" strokeWidth="0.9" />
        {limb("M16.5 9.5 L11.5 5.5 L7 7.5", "#2a2226", 1.2)}
      </>,
    )}
    <path
      d="M20 23 Q12.6 25.4 14 31 Q16 36 20 38 Q24 36 26 31 Q27.4 25.4 20 23 Z"
      fill="#f2b21b"
      stroke={OUTLINE}
      strokeWidth="1.5"
    />
    <path d="M14.4 28 Q20 30.6 25.6 28 L26 30.6 Q20 33.4 14 30.6 Z" fill="#2a2226" />
    <path d="M16.4 34 Q20 35.6 23.6 34 L20 38 Z" fill="#2a2226" />
    <ellipse cx="20" cy="19.6" rx="4.6" ry="4" fill="#2a2226" stroke={OUTLINE} strokeWidth="1.3" />
    <ellipse cx="20" cy="12" rx="7.6" ry="5.8" fill="#f2b21b" stroke={OUTLINE} strokeWidth="1.6" />
    <path
      d="M13.2 8.6 L12.2 2.4 L16.2 5.4 L20 0.8 L23.8 5.4 L27.8 2.4 L26.8 8.6 Q20 5.8 13.2 8.6 Z"
      fill="#2a2226"
      stroke={OUTLINE}
      strokeWidth="1"
      strokeLinejoin="round"
    />
    {both(
      <>
        {eye(16.6, 12.6, 2.3)}
        {brow("M13.2 9 L18.4 11")}
      </>,
    )}
    <path d="M32 39 L8.6 15.6" stroke={OUTLINE} strokeWidth="2.6" strokeLinecap="round" />
    <path d="M32 39 L8.6 15.6" stroke="#ece6da" strokeWidth="1.3" strokeLinecap="round" />
    <circle cx="30.4" cy="37.4" r="2.2" fill="#2a2226" stroke={OUTLINE} strokeWidth="0.8" />
  </>
);

/**
 * The Cockroach King: a flat face with a moustache and angry brows, two very long antennas, a crown of a silver crown cork,
 * and the blue bag of chips as his cloak.
 */
const roachKing = (
  <>
    {both(
      <path
        d="M16.5 12 Q9 1 2 6 Q-1 12 5 17"
        fill="none"
        stroke="#7a3c1f"
        strokeWidth="1.3"
        strokeLinecap="round"
      />,
    )}
    <path
      d="M11 20 Q3 28 3.5 38 L8 35.6 L12 38.6 L16 35.6 L20 38.8 L24 35.6 L28 38.6 L32 35.6 L36.5 38 Q37 28 29 20 Z"
      fill="#2c62b8"
      stroke={OUTLINE}
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path
      d="M12 24 Q8 29 8 34 M28 24 Q32 29 32 34"
      fill="none"
      stroke="#8fc0f2"
      strokeWidth="1.2"
    />
    <ellipse cx="20" cy="31" rx="6.4" ry="4" fill="#c23a30" stroke="#eef2f6" strokeWidth="1.1" />
    <ellipse cx="20" cy="31.2" rx="3" ry="1.8" fill="#dcb274" />
    <path
      d="M9 18 Q9 10.5 20 10.5 Q31 10.5 31 18 Q30 25.5 20 26.6 Q10 25.5 9 18 Z"
      fill="#b9632f"
      stroke={OUTLINE}
      strokeWidth="1.5"
    />
    <path
      d="M11.4 11.6 L10.4 4 L13.8 6.4 L16 2.6 L18.6 5.6 L21.4 2.2 L23.8 5.6 L26.6 3 L29.8 4.6 L28.6 11.6 Q20 14.4 11.4 11.6 Z"
      fill="#b9c4cc"
      stroke={OUTLINE}
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path d="M12 9.6 Q20 12.4 28.4 9.6" fill="none" stroke="#c23a30" strokeWidth="1.5" />
    {both(
      <>
        {eye(15.8, 17, 2.8)}
        {brow("M12 13.4 L18.4 15.4")}
        <path
          d="M19.6 21 Q15 19.8 12 23.6 Q9.4 24.4 8 22.4 Q9 27 13.6 26 Q17.6 25 19.6 22.8 Z"
          fill="#2a120c"
        />
      </>,
    )}
  </>
);

/** The Walking Leaf from above: a green leaf with brown veins and a dry tip, legs with leaf lobes, a small angry head. */
const walkingLeaf = (
  <>
    {both(
      <>
        {limb("M17.4 13 L11 9.6 L9.4 4", "#68873a", 1.6)}
        {limb("M16.4 18 L7.6 17 L4.4 21.6", "#68873a", 1.6)}
        <path
          d="M11.6 16.4 Q8 14.6 6 17.6 Q9.6 18.8 11.6 16.4 Z"
          fill="#8aad4e"
          stroke={OUTLINE}
          strokeWidth="0.8"
        />
        {limb("M16.6 22 L9 26.4 L7.6 31.6", "#68873a", 1.6)}
        <path
          d="M12.4 24.4 Q8.4 24 7.6 27.8 Q11.2 27.4 12.4 24.4 Z"
          fill="#8aad4e"
          stroke={OUTLINE}
          strokeWidth="0.8"
        />
      </>,
    )}
    <path
      d="M20 14 C29.6 17.4 30.4 28 20 38.6 C9.6 28 10.4 17.4 20 14 Z"
      fill="#86a94a"
      stroke={OUTLINE}
      strokeWidth="1.6"
    />
    <path d="M20 15.6 L20 36.4" fill="none" stroke="#6f5230" strokeWidth="1" />
    {both(
      <>
        <path d="M20 21 L14.4 18.6" fill="none" stroke="#6f5230" strokeWidth="0.8" />
        <path d="M20 26 L13.4 23.6" fill="none" stroke="#6f5230" strokeWidth="0.8" />
        <path d="M20 31 L15.4 29.2" fill="none" stroke="#6f5230" strokeWidth="0.8" />
      </>,
    )}
    <ellipse cx="24.4" cy="25" rx="2" ry="1.4" fill="#b8935a" />
    <path d="M18.6 36.4 Q20 39.4 21.4 36.4 Z" fill="#7a5a34" />
    <ellipse cx="20" cy="12.6" rx="5" ry="3.4" fill="#7ea34a" stroke={OUTLINE} strokeWidth="1.3" />
    <ellipse cx="20" cy="7.6" rx="6" ry="4.8" fill="#7f9c44" stroke={OUTLINE} strokeWidth="1.5" />
    {both(
      <>
        {limb("M18.4 3.6 L16.6 0.8", "#8c4a2c", 1.2)}
        {eye(16.8, 7.6, 2.1)}
        {brow("M14 4.8 L18.6 6.6")}
      </>,
    )}
  </>
);

/**
 * The praying mantis: her long green back part under her wing covers, her thin neck, her triangle head with the large
 * eyes at its corners, and her forelegs folded in prayer under it, with the black spot of her kind.
 */
const mantis = (
  <>
    {both(
      <>
        {limb("M18.4 16.6 L9.6 12.6 L4.2 18.4", "#86a346", 1.3)}
        {limb("M18.8 13 L10.6 6 L6.4 1.8", "#86a346", 1.3)}
        {limb("M18.6 28.4 Q12 33 5.6 38.4", "#56732c", 0.8)}
        {limb("M18.2 22.6 L13.2 29.6 L17.6 35.6", "#86a346", 2)}
        <circle cx="14.6" cy="27.4" r="1.2" fill="#2a2420" />
      </>,
    )}
    <ellipse cx="20" cy="9.4" rx="4.8" ry="8.4" fill="#86a346" stroke={OUTLINE} strokeWidth="1.4" />
    <path
      d="M17.6 2.4 Q16.4 9.4 18.6 17 M22.4 2.4 Q23.6 9.4 21.4 17"
      fill="none"
      stroke="#c2d47c"
    />
    <path d="M20 16 L20 25" stroke={OUTLINE} strokeWidth="4" strokeLinecap="round" />
    <path d="M20 16.6 L20 24.4" stroke="#86a346" strokeWidth="2" strokeLinecap="round" />
    <path
      d="M11.6 25.4 Q20 22.6 28.4 25.4 Q24.6 32.6 20 34.6 Q15.4 32.6 11.6 25.4 Z"
      fill="#93b152"
      stroke={OUTLINE}
      strokeWidth="1.4"
    />
    {both(
      <>
        {eye(14.8, 26.4, 2.6)}
        {brow("M12 22.6 L17.8 24.8")}
      </>,
    )}
  </>
);

/**
 * The Atlas Moth: four huge red brown wings with cream bands and clear windows, lilac snake heads at the tips of its fore
 * wings, a furry body with a cream collar, feathery antennas and an angry face.
 */
const atlasMoth = (
  <>
    {both(
      <>
        <path
          d="M18 22 Q10 22 5.4 27 Q4 33 9 36.4 Q15 37 18.6 28 Z"
          fill="#a8482a"
          stroke={OUTLINE}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path d="M8.6 26 Q8 31 11.4 34.6" fill="none" stroke="#ecdcb8" strokeWidth="1.1" />
        <path d="M12.6 26.6 L15.4 27.4 L13.4 30 Z" fill="#f4ecd8" />
        <path
          d="M18 15 Q12 9 3.2 8.6 Q0.6 10 1.6 12.6 Q2.6 13.6 3 15 Q3 21 7 25 Q13 26 18.4 22 Z"
          fill="#8c3a22"
          stroke={OUTLINE}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M9 10.4 Q6.6 15 8 19.4 Q7 22 9.4 24.6"
          fill="none"
          stroke="#ecdcb8"
          strokeWidth="1.2"
        />
        <path
          d="M12.6 15 L16.4 16 L13.4 19.6 Z"
          fill="#f4ecd8"
          stroke="#2a120c"
          strokeWidth="0.6"
        />
        <ellipse cx="3.4" cy="10.8" rx="2.6" ry="2" fill="#c9a0b2" />
        <circle cx="3" cy="10.6" r="0.9" fill="#1a0d10" />
        {limb("M18.6 10 Q15 5 11 3.6", "#c58447", 1.1)}
        <path
          d="M17.4 8.4 L16.4 6 M16 7 L14.6 4.6 M14.4 5.8 L13 3.4 M17.4 8.4 L18.8 6.2 M16 7 L16.8 4.6"
          stroke="#c58447"
          strokeWidth="0.8"
        />
      </>,
    )}
    <ellipse cx="20" cy="27.6" rx="3" ry="6" fill="#8c3a22" stroke={OUTLINE} strokeWidth="1.3" />
    <path
      d="M17.4 26 L22.6 26 M17.2 29 L22.8 29 M17.8 32 L22.2 32"
      stroke="#ecdcb8"
      strokeWidth="0.9"
    />
    <ellipse cx="20" cy="18.6" rx="4.6" ry="5" fill="#8c3a22" stroke={OUTLINE} strokeWidth="1.3" />
    <path d="M16.2 15.4 Q20 13.6 23.8 15.4" fill="none" stroke="#ecdcb8" strokeWidth="1.4" />
    <ellipse
      cx="20"
      cy="11.6"
      rx="3.8"
      ry="3.2"
      fill="#93412a"
      stroke={OUTLINE}
      strokeWidth="1.2"
    />
    {both(
      <>
        {eye(18.2, 11.4, 1.5)}
        {brow("M16 9.4 L19.4 10.6")}
      </>,
    )}
  </>
);

/** The Fog Crow: a gray back, black wings, a black head with a thick beak, and one red eye under a heavy lid. */
const fogCrowIcon = (
  <>
    <path
      d="M15 27 L13 38.6 L20 36.6 L27 38.6 L25 27 Z"
      fill="#25212c"
      stroke={OUTLINE}
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    {both(
      <path
        d="M16 13 Q8 11 1.4 17 L5 18.6 L2 22 L6.6 22.4 L5 26.6 L10 25.8 L10.4 29.6 Q16 28 17.6 22 Z"
        fill="#2b2633"
        stroke={OUTLINE}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />,
    )}
    <ellipse
      cx="20"
      cy="22.6"
      rx="6.4"
      ry="8.4"
      fill="#8a837e"
      stroke={OUTLINE}
      strokeWidth="1.3"
    />
    <path
      d="M16.4 21 Q20 23.4 23.6 21 M16.2 25 Q20 27.4 23.8 25"
      fill="none"
      stroke="#6b6561"
      strokeWidth="1"
    />
    <path
      d="M21.6 9.6 Q30 6.6 36.4 11.4 Q30 12 22.6 14.4 Z"
      fill="#4a4552"
      stroke={OUTLINE}
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <circle cx="19" cy="11" r="7" fill="#221e29" stroke={OUTLINE} strokeWidth="1.3" />
    <circle cx="20.6" cy="10.4" r="2.8" fill="#b0431f" />
    <circle cx="21" cy="10.6" r="1.4" fill="#0b0709" />
    <path d="M16.6 7.4 L24.2 9.8" stroke="#0f0c13" strokeWidth="2.4" strokeLinecap="round" />
  </>
);

const blackBiker = (
  <>
    {both(
      <>
        <path
          d="M23.5 18 Q33 14.4 38.4 18.6 Q38.6 22.4 32 23.6 Q26 23.6 22.6 21 Z"
          fill="#6d5f98"
          stroke={OUTLINE}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <path d="M25 19 Q31 17.4 36.6 19.4" fill="none" stroke="#a79cc6" strokeWidth="0.8" />
        <path
          d="M23 22 Q30 23 32.6 27.6 Q30.6 30 26.4 28 Q23.4 25.6 22.4 23.4 Z"
          fill="#51456f"
          stroke={OUTLINE}
          strokeWidth="1"
          strokeLinejoin="round"
        />
        {limb("M22 7 Q27 2.6 31.4 5.8", "#8f8ca6", 1.5)}
        {limb("M29.6 4.6 L32 6.4", "#2c2438", 2.4)}
        {limb("M24.6 15 L29.6 11.4 L29.4 7.4", "#2c2438", 1.7)}
      </>,
    )}
    <ellipse cx="20" cy="29" rx="7" ry="8.6" fill="#221c2e" stroke={OUTLINE} strokeWidth="1.4" />
    <ellipse cx="17.6" cy="27.4" rx="2.6" ry="4.8" fill="#584b80" />
    <path
      d="M13.4 26.4 Q20 28.4 26.6 26.4 M13.4 30.6 Q20 32.6 26.6 30.6 M15 34.2 Q20 35.8 25 34.2"
      fill="none"
      stroke="#0f0c15"
      strokeWidth="0.9"
    />
    <circle cx="20" cy="18" r="6.6" fill="#2c2438" stroke={OUTLINE} strokeWidth="1.4" />
    <path d="M16 14 L18 23.6 M24 14 L22 23.6" stroke="#6b4536" strokeWidth="1.7" />
    <path
      d="M16.4 16 h0.1 M17.2 20 h0.1 M23.6 16 h0.1 M22.8 20 h0.1"
      stroke="#d6d2da"
      strokeWidth="1"
      strokeLinecap="round"
    />
    <ellipse cx="20" cy="9.6" rx="5.4" ry="4.4" fill="#2c2438" stroke={OUTLINE} strokeWidth="1.3" />
    <ellipse cx="20" cy="7.8" rx="3.8" ry="2.2" fill="#7d7a96" />
    {both(
      <>
        {eye(17.8, 10.6, 1.6)}
        {brow("M15.2 8.4 L19 9.9")}
        <path d="M18.4 13.4 L19.4 15" stroke="#8a5a4a" strokeWidth="1.3" strokeLinecap="round" />
      </>,
    )}
    <path d="M24.2 6.8 L22.6 13" stroke="#e09a9a" strokeWidth="0.7" />
  </>
);

/** The Blind Watchman: a swollen body of amber glass, a slim neck, long thin legs and feelers, and no eyes. */
const blindWatchman = (
  <>
    {both(
      <>
        {limb("M22.4 22 L31 15.4 L34.6 8", "#8a4a22", 1.3)}
        {limb("M24 25 L35 23 L38 29", "#8a4a22", 1.3)}
        {limb("M24 30 L33.6 33 L36 38.4", "#8a4a22", 1.3)}
        {limb("M21.6 9.6 Q25 3 33 2", "#c47a3c", 1.2)}
        <path
          d="M21.4 6.4 Q24.4 3.6 21.6 1.6"
          fill="none"
          stroke="#5c2d17"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </>,
    )}
    <ellipse cx="20" cy="28" rx="7.6" ry="9.4" fill="#a85c28" stroke={OUTLINE} strokeWidth="1.4" />
    <ellipse cx="17" cy="25.4" rx="2.4" ry="4.4" fill="#e6b884" />
    <path d="M20 19 V37" stroke="#4a2212" strokeWidth="0.9" />
    <path
      d="M17 18.8 Q16 15 17.6 12.4 H22.4 Q24 15 23 18.8 Z"
      fill="#8a4a22"
      stroke={OUTLINE}
      strokeWidth="1.2"
    />
    <ellipse cx="20" cy="9.6" rx="4.6" ry="4.6" fill="#a85c28" stroke={OUTLINE} strokeWidth="1.3" />
    {both(
      <>
        <ellipse cx="22" cy="8.4" rx="1.6" ry="1.1" fill="#1a0a08" />
        <circle cx="21.8" cy="8.4" r="0.6" fill="#ff4a2c" />
        <path d="M20.6 8.4 L24 10.6" stroke="#4a2212" strokeWidth="1.3" strokeLinecap="round" />
      </>,
    )}
  </>
);

/**
 * The Diva: a broad dark green cicada with clear wings with gold veins, eyes far apart under heavy brows, red jewels on her
 * forehead, dark red lips, and her two gold drums at the sides of her belly.
 */
const divaIcon = (
  <>
    {both(
      <>
        <path
          d="M15.4 15 Q6 19 3.6 32 Q4.4 37.6 9 36 Q15.6 31 18 21 Z"
          fill="#e9e2bd"
          fillOpacity="0.75"
          stroke="#a8803a"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path
          d="M15.6 16.6 Q9 22 6.4 34 M14.4 18.6 Q12 26 9.4 33 M8.4 24.4 L12.4 26.4"
          fill="none"
          stroke="#a8803a"
          strokeWidth="0.8"
        />
      </>,
    )}
    <ellipse cx="20" cy="26.4" rx="6" ry="9" fill="#2c4a37" stroke={OUTLINE} strokeWidth="1.4" />
    <path
      d="M14.4 24 L25.6 24 M14.4 28 L25.6 28 M15.8 32 L24.2 32"
      stroke="#b48d3e"
      strokeWidth="1"
    />
    {both(
      <>
        <ellipse
          cx="12.4"
          cy="22.4"
          rx="2.7"
          ry="3.6"
          fill="#ffe7ae"
          stroke={OUTLINE}
          strokeWidth="1.2"
        />
        <path d="M11.6 20.4 L11.6 24.4 M13.4 20.4 L13.4 24.4" stroke="#a8803a" strokeWidth="0.7" />
      </>,
    )}
    <ellipse
      cx="20"
      cy="16.4"
      rx="7.4"
      ry="5.6"
      fill="#38593f"
      stroke={OUTLINE}
      strokeWidth="1.4"
    />
    <path
      d="M15.4 15.4 L17.6 19 L20 16 L22.4 19 L24.6 15.4"
      fill="none"
      stroke="#d0a850"
      strokeWidth="1.2"
    />
    <ellipse cx="20" cy="9" rx="8" ry="4.6" fill="#2c4a37" stroke={OUTLINE} strokeWidth="1.4" />
    <ellipse cx="20" cy="4.8" rx="2.4" ry="1.5" fill="#8e1f30" stroke={OUTLINE} strokeWidth="0.9" />
    <circle cx="20" cy="9" r="0.9" fill="#c8372c" />
    {both(
      <>
        <circle cx="18.4" cy="10.4" r="0.8" fill="#c8372c" />
        {eye(12.6, 8.6, 2.5)}
        {brow("M10 5.4 L15.6 7.6")}
      </>,
    )}
  </>
);

/**
 * The Green Knight: a green bush-cricket with the long head of a horse in a dark helmet with a spike, a crest of dried
 * petals, an old saddle, his two long lances, his huge hind legs and the blade at his tail.
 */
const greenKnight = (
  <>
    <path
      d="M20 1 L17.8 9 L22.2 9 Z"
      fill="#c9cdb4"
      stroke={OUTLINE}
      strokeWidth="1"
      strokeLinejoin="round"
    />
    {both(
      <>
        {limb("M17.4 15 L8.4 5.6 L4.6 17.4", "#6d9a45", 2)}
        {limb("M16 21 L8.8 21.6 L5.6 27", "#6d9a45", 1.2)}
        {limb("M18.6 30 Q12.6 33 9.4 39", "#5b3f26", 1)}
      </>,
    )}
    <ellipse cx="20" cy="14" rx="5" ry="7.4" fill="#4d7f31" stroke={OUTLINE} strokeWidth="1.4" />
    <path d="M20 7.4 L20 18" stroke="#6b4a2a" strokeWidth="2" strokeLinecap="round" />
    <path
      d="M13 21.4 Q13.4 16.6 20 16.4 Q26.6 16.6 27 21.4 Q23.6 25 20 25 Q16.4 25 13 21.4 Z"
      fill="#4a583d"
      stroke={OUTLINE}
      strokeWidth="1.3"
    />
    <path d="M14 21.2 Q14.8 17.6 20 17.4 Q25.2 17.6 26 21.2" fill="none" stroke="#8a6f38" />
    <path
      d="M15.6 24.6 L14.4 20.4 L17.6 22.4 L20 18.8 L22.4 22.4 L25.6 20.4 L24.4 24.6 Z"
      fill="#8a5a2a"
      stroke={OUTLINE}
      strokeWidth="0.9"
      strokeLinejoin="round"
    />
    <path
      d="M14.4 25.4 Q20 21.6 25.6 25.4 Q25.4 31 22.8 35.4 Q20 38.4 17.2 35.4 Q14.6 31 14.4 25.4 Z"
      fill="#a9c56c"
      stroke={OUTLINE}
      strokeWidth="1.4"
    />
    <path
      d="M16.6 25 Q20 22.8 23.4 25 Q22.6 31 20 34.6 Q17.4 31 16.6 25 Z"
      fill="#4a583d"
      stroke="#8a6f38"
      strokeWidth="0.9"
    />
    {both(
      <>
        {eye(15.4, 28, 2.1)}
        {brow("M13 24.8 L17.6 26.9")}
      </>,
    )}
  </>
);

/**
 * The Count: a horseshoe bat as an old nobleman. His wings are his cape, wine red inside, with a high collar. He has big ears,
 * silver brows, a gold monocle, the horseshoe on his nose and two fangs.
 */
const countIcon = (
  <>
    {both(
      <path
        d="M17 17 Q10 11 2 13 Q3.4 18 1.6 23 Q6 21.4 7.4 26 Q11 24 12.4 30 Q15.6 29 18 37 L20 37 L20 17 Z"
        fill="#7d1f30"
        stroke={OUTLINE}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />,
    )}
    {both(
      <path
        d="M16.6 18 Q10 15.4 2.4 13.4 M12 16.4 Q9.6 20.6 7.6 25.4 M15.4 18.6 Q13 23 12.6 29.4"
        fill="none"
        stroke="#c4707a"
        strokeWidth="0.9"
        strokeLinecap="round"
      />,
    )}
    <ellipse cx="20" cy="27" rx="4.4" ry="8" fill="#6a5750" stroke={OUTLINE} strokeWidth="1.2" />
    <path
      d="M11.6 24 Q13 19 20 19 Q27 19 28.4 24 Q20 28.6 11.6 24 Z"
      fill="#cfc8c0"
      stroke={OUTLINE}
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    {both(
      <path
        d="M15.4 10 Q9.4 6.6 9.8 0.8 Q15.4 1.4 18.6 7.4 Z"
        fill="#b06a72"
        stroke={OUTLINE}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />,
    )}
    <ellipse cx="20" cy="14" rx="8" ry="7.8" fill="#77635a" stroke={OUTLINE} strokeWidth="1.4" />
    <path
      d="M17.2 19 Q15.8 15.4 20 15.2 Q24.2 15.4 22.8 19"
      fill="none"
      stroke="#d9959c"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
    <path d="M20 8.6 L18.8 14.6 L21.2 14.6 Z" fill="#d9959c" />
    {both(
      <>
        {eye(16.2, 12.6, 2.1)}
        {brow("M12.8 9.2 L18.2 11")}
        <path
          d="M17.4 20 L18 23.2 L18.9 20.4 Z"
          fill="#fbf3dc"
          stroke={OUTLINE}
          strokeWidth="0.6"
        />
      </>,
    )}
    <circle cx="16.2" cy="12.6" r="3.2" fill="none" stroke="#d8a94c" strokeWidth="1" />
    <path d="M13.4 14.4 Q11.4 18 13.4 21" fill="none" stroke="#d8a94c" strokeWidth="0.7" />
  </>
);

/**
 * The Great Weaver: a dark, heavy orb weaver on the threads of her web, with a pale pattern on her back, eight long banded
 * legs, two large red eyes and small ones around them.
 */
const greatWeaverIcon = (
  <>
    <path
      d="M20 1 L20 39 M1 20 L39 20 M5 5 L35 35 M35 5 L5 35"
      stroke="#93a39b"
      strokeWidth="0.6"
      opacity="0.7"
    />
    <path
      d="M20 7 L30 10.4 L33.6 20 L30 29.6 L20 33 L10 29.6 L6.4 20 L10 10.4 Z"
      fill="none"
      stroke="#93a39b"
      strokeWidth="0.6"
      opacity="0.7"
    />
    {both(
      <>
        {limb("M16.6 28 L8.4 29.4 L7.4 38.4", "#5a4032", 2)}
        {limb("M15.6 26 L6 24 L2 32", "#5a4032", 2)}
        {limb("M15.6 23.6 L6.4 18.4 L2 11.6", "#5a4032", 1.9)}
        {limb("M16.4 22 L10.4 12.4 L8.6 2.6", "#5a4032", 1.9)}
      </>,
    )}
    <path
      d="M20 2.4 Q27.4 3 28.4 11.4 Q28.4 18.8 20 21.4 Q11.6 18.8 11.6 11.4 Q12.6 3 20 2.4 Z"
      fill="#4a3428"
      stroke={OUTLINE}
      strokeWidth="1.4"
    />
    <path
      d="M20 4.4 L22 7.6 L24.6 8 L23 11 L23.6 14 L20 18.6 L16.4 14 L17 11 L15.4 8 L18 7.6 Z"
      fill="#8d5a3a"
      stroke="#cbb793"
      strokeWidth="0.9"
      strokeLinejoin="round"
    />
    <ellipse
      cx="20"
      cy="26.4"
      rx="6.2"
      ry="6.8"
      fill="#5d4333"
      stroke={OUTLINE}
      strokeWidth="1.4"
    />
    <path
      d="M18.2 33 Q17 36 18.6 38 M21.8 33 Q23 36 21.4 38"
      fill="none"
      stroke="#8a3a24"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    {both(
      <>
        {eye(17.2, 29.4, 2)}
        <circle cx="14.8" cy="26.4" r="0.8" fill="#b23a26" />
        <circle cx="17.6" cy="25.6" r="0.7" fill="#b23a26" />
        {brow("M14.6 26.8 L19 28.6")}
      </>,
    )}
  </>
);

/**
 * The Thorn King: a giant hedgehog from above. A crown of large spines around his forehead, red eyes under heavy brows, a
 * long snout with a black nose, and a yellow tooth at each side.
 */
const thornKing = (
  <>
    <path
      d="M20 1.6 L23 6.4 L27.6 3 L28.6 8.6 L34 7.4 L33 13 L38.2 14.2 L35 19 L38.6 23 L33.6 25.4 L34.4 31 L28 30.6 L20 34 L12 30.6 L5.6 31 L6.4 25.4 L1.4 23 L5 19 L1.8 14.2 L7 13 L6 7.4 L11.4 8.6 L12.4 3 L17 6.4 Z"
      fill="#5a4330"
      stroke={OUTLINE}
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {both(
      <>
        {limb("M17.6 9 L16.4 5.4", "#a5885f", 1.1)}
        {limb("M13 11.6 L10.2 7.6", "#a5885f", 1.1)}
        {limb("M9.6 16 L5.6 14.8", "#a5885f", 1.1)}
        {limb("M8.8 21.4 L4.8 22.4", "#a5885f", 1.1)}
        {limb("M10.6 26.4 L7.8 29", "#a5885f", 1.1)}
      </>,
    )}
    <path
      d="M11 17.6 Q11.6 12.6 20 12.6 Q28.4 12.6 29 17.6 Q28.6 24.6 23.4 29 Q22.6 35 20 36.6 Q17.4 35 16.6 29 Q11.4 24.6 11 17.6 Z"
      fill="#7a5c43"
      stroke={OUTLINE}
      strokeWidth="1.4"
    />
    <path d="M14.4 15 L17.4 24.6" stroke="#b98f7c" strokeWidth="1" strokeLinecap="round" />
    {both(
      <>
        <path
          d="M16.8 29.6 L14.6 33.4 L18 32 Z"
          fill="#c2a45c"
          stroke={OUTLINE}
          strokeWidth="0.7"
        />
        <ellipse
          cx="15.4"
          cy="21"
          rx="2.3"
          ry="1.7"
          fill="#d23420"
          stroke={OUTLINE}
          strokeWidth="0.8"
        />
        <circle cx="15.8" cy="21.2" r="0.8" fill={OUTLINE} />
        {brow("M12 17 L18 20.2")}
      </>,
    )}
    <ellipse
      cx="20"
      cy="35.6"
      rx="2.7"
      ry="2.1"
      fill="#17110f"
      stroke={OUTLINE}
      strokeWidth="0.8"
    />
    <circle cx="19.2" cy="35" r="0.6" fill="#a9adb5" />
  </>
);

/**
 * The Drillmaster: a long tube in black and ochre with a drill of steel at its end, narrow amber wings, a helmet of nutshell
 * with a red pencil, and heavy gray brows over angry eyes.
 */
const drillmasterIcon = (
  <>
    {both(
      <>
        <path
          d="M23 15.6 Q32 11.6 38.4 15.2 Q38.8 18.4 32.6 19.8 Q26 20.4 22.6 18.6 Z"
          fill="#8a6a40"
          fillOpacity="0.85"
          stroke={OUTLINE}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        {limb("M23.4 12.6 L28.6 9.4 L29.6 5.4", "#9a7b3e", 1.5)}
        {limb("M23.6 19.6 L29 23.4 L30 28.4", "#9a7b3e", 1.5)}
      </>,
    )}
    <path
      d="M17.4 31 L22.6 31 L20 39.4 Z"
      fill="#8d8c90"
      stroke={OUTLINE}
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path d="M17.6 33.6 L22.2 32 M18.4 36 L21.4 34.8" stroke="#43434b" strokeWidth="1.1" />
    <rect
      x="15.4"
      y="17"
      width="9.2"
      height="15"
      rx="4"
      fill="#25201e"
      stroke={OUTLINE}
      strokeWidth="1.4"
    />
    <path d="M15.8 22.4 L24.2 22.4 M15.8 27.4 L24.2 27.4" stroke="#a98a47" strokeWidth="2.3" />
    <circle cx="20" cy="16.4" r="5.8" fill="#322b28" stroke={OUTLINE} strokeWidth="1.4" />
    <path
      d="M16 17.6 h0.1 M17.6 19.4 h0.1 M23.8 17.6 h0.1 M22.4 19.4 h0.1"
      stroke="#b9a58a"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
    <ellipse cx="20" cy="9.6" rx="5.6" ry="4.4" fill="#322b28" stroke={OUTLINE} strokeWidth="1.3" />
    <path
      d="M14.2 7.8 Q14.6 3 20 3 Q25.4 3 25.8 7.8 Q20 5.8 14.2 7.8 Z"
      fill="#8a6238"
      stroke={OUTLINE}
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
    <path d="M17.6 4 L17 6.4 M20 3.6 L20 6 M22.4 4 L23 6.4" stroke="#5e3f20" strokeWidth="0.7" />
    {limb("M26.6 11.6 L27.4 4.4", "#8c3a30", 1.5)}
    {both(
      <>
        {eye(17.7, 10.6, 1.6)}
        {brow("M14.9 8.6 L19 10")}
        <path d="M18.4 13.4 L19.4 15" stroke="#8f7551" strokeWidth="1.3" strokeLinecap="round" />
      </>,
    )}
  </>
);

/** The icon of each boss, in the grid of the bosses on the setup screen. */
export const BOSS_ICONS: Record<BossChoice, ReactNode> = {
  bigcaterpillar: bigCaterpillar,
  seedcracker: seedCracker,
  giantcutter: giantCutter,
  bulletant: bulletAnt,
  antqueen: antQueen,
  centipede: giantCentipede,
  harvestman,
  deathwatch,
  caddis,
  stagbeetle: stagBeetle,
  ironwoodlouse: ironWoodlouse,
  flylord,
  roachking: roachKing,
  waspqueen: waspQueen,
  dragonfly,
  giantmosquito: giantMosquito,
  walkingleaf: walkingLeaf,
  mantis,
  atlasmoth: atlasMoth,
  blackbiker: blackBiker,
  watchman: blindWatchman,
  diva: divaIcon,
  count: countIcon,
  drillmaster: drillmasterIcon,
  greenknight: greenKnight,
  greatweaver: greatWeaverIcon,
  thornking: thornKing,
  fogcrow: fogCrowIcon,
};
