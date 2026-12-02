import type { ReactNode } from "react";
import type { SceneName } from "../content/scenes.ts";

// The icons of the locations on the setup screen. Each one is a round badge with a look into the scene, drawn in a
// box of 40 by 40 units with the dark outline of the cockpit icons.

const OUTLINE = "#1a0d10";

/** The places of `count` items on a circle around the middle of the box, as turns in degrees. */
function turns(count: number, offset = 0): number[] {
  return Array.from({ length: count }, (_, index) => offset + (index * 360) / count);
}

/** The round frame of each badge, with its background color. */
function badge(fill: string): ReactNode {
  return <circle cx="20" cy="20" r="18" fill={fill} stroke={OUTLINE} strokeWidth="2" />;
}

/** The garden: a daisy on its stem in front of the grass. */
const garden = (
  <>
    {badge("#6cbf4a")}
    <path d="M2.7 25 Q11 20.5 20 24 Q29 20.5 37.3 25 A18 18 0 0 1 2.7 25 Z" fill="#3f8f34" />
    <path
      d="M6 30 L8 21 L10 31 Z M11 33 L13.5 22.5 L15 33 Z M25 33 L26.5 22.5 L29 33 Z M30 31 L32 21 L34 30 Z"
      fill="#2c6e28"
    />
    <path d="M20 35 Q18.5 28 20 21" fill="none" stroke="#2c6e28" strokeWidth="2.2" />
    {turns(10).map((turn) => (
      <ellipse
        key={turn}
        cx="20"
        cy="10.2"
        rx="2.5"
        ry="4.6"
        transform={`rotate(${String(turn)} 20 15.5)`}
        fill="#fffdf2"
        stroke={OUTLINE}
        strokeWidth="1.1"
      />
    ))}
    <circle cx="20" cy="15.5" r="3.6" fill="#ffd23a" stroke={OUTLINE} strokeWidth="1.2" />
  </>
);

/** The pond: a lily pad with its notch on the water, and a pink water lily on it. */
const pond = (
  <>
    {badge("#3d8fc6")}
    <path
      d="M6 13 Q9 11 12 13 M25 7.5 Q28 5.5 31 7.5 M29 31 Q32 29 35 31"
      fill="none"
      stroke="#a8dcf5"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path
      d="M18 24 L27.97 19.35 A11 11 0 1 1 23.5 14.47 Z"
      fill="#5cb84a"
      stroke={OUTLINE}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M18 24 L8.5 21 M18 24 L12 32.5 M18 24 L22.5 34 M18 24 L28.5 26.5"
      stroke="#3e8f34"
      strokeWidth="1.1"
    />
    {turns(6, 30).map((turn) => (
      <ellipse
        key={turn}
        cx="14.5"
        cy="15.2"
        rx="2.2"
        ry="4"
        transform={`rotate(${String(turn)} 14.5 19.5)`}
        fill="#ff8fc4"
        stroke={OUTLINE}
        strokeWidth="1"
      />
    ))}
    {turns(5).map((turn) => (
      <ellipse
        key={turn}
        cx="14.5"
        cy="17.3"
        rx="1.4"
        ry="2.4"
        transform={`rotate(${String(turn)} 14.5 19.5)`}
        fill="#ffd2e6"
      />
    ))}
    <circle cx="14.5" cy="19.5" r="1.6" fill="#ffd23a" />
  </>
);

/** The sunflower field: the head of a sunflower against the sky, with two rings of petals and the dark seeds. */
const sunflowers = (
  <>
    {badge("#7cc8f2")}
    {turns(14, 360 / 28).map((turn) => (
      <ellipse
        key={turn}
        cx="20"
        cy="7.5"
        rx="3"
        ry="5.6"
        transform={`rotate(${turn.toFixed(1)} 20 20)`}
        fill="#f0a020"
        stroke={OUTLINE}
        strokeWidth="1.1"
      />
    ))}
    {turns(14).map((turn) => (
      <ellipse
        key={turn}
        cx="20"
        cy="9"
        rx="2.9"
        ry="5"
        transform={`rotate(${turn.toFixed(1)} 20 20)`}
        fill="#ffc61a"
        stroke={OUTLINE}
        strokeWidth="1.1"
      />
    ))}
    <circle cx="20" cy="20" r="7.6" fill="#6b3a17" stroke={OUTLINE} strokeWidth="1.6" />
    <circle cx="20" cy="20" r="4.6" fill="#4a2410" />
    <path
      d="M15.5 17.5 h0.01 M18 15.3 h0.01 M22 15.3 h0.01 M24.5 17.5 h0.01 M24.5 22.5 h0.01 M22 24.7 h0.01 M18 24.7 h0.01 M15.5 22.5 h0.01 M20 20 h0.01"
      stroke="#b0702c"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </>
);

/** The autumn garden: an orange maple leaf in front of a pale sky and the brown earth, and an acorn with its cup. */
const autumn = (
  <>
    {badge("#f4d9a0")}
    <path d="M2.6 27 Q11 24 20 27.5 Q29 24 37.4 27 A18 18 0 0 1 2.6 27 Z" fill="#9a6236" />
    <path
      d="M19.7 24.6 L19.3 25.1 L18.9 25.9 L18.2 26.5 L17.5 26.6 L16.8 26.5 L15.6 26.9 L13.9 27.5 L11.6 27.9 L11.4 26.5 L12.6 24.7 L13.6 23.4 L13.3 22.6 L11.2 21.7 L8.6 20.1 L5.7 17.6 L8.7 16.9 L12 17.2 L14.5 17.8 L14.7 16.6 L14.2 13.9 L14.2 10.4 L15 6.3 L17.7 9.5 L19.3 12.6 L20.2 15.2 L21 16.1 L22.8 14.4 L25.6 12.6 L28.5 11.7 L27.3 15.3 L25.7 18 L24.3 19.8 L24.4 20.6 L25.9 21.3 L27.8 22.3 L28.3 23.7 L26.1 24.4 L24.3 24.7 L23.1 24.8 L22.6 25.3 L21.9 25.6 L21 25.4 L20.2 24.9 Z"
      fill="#f06a26"
      stroke={OUTLINE}
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <path
      d="M19 22 L15.8 9.5 M19 22 L26.7 13.3 M19 22 L8.1 18.1 M19 22 L27.1 23.1 M19 22 L12.4 26.8"
      fill="none"
      stroke="#b23a14"
      strokeWidth="1"
      strokeLinecap="round"
    />
    <path
      d="M19 22 L21.6 31"
      fill="none"
      stroke={OUTLINE}
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <ellipse
      cx="29"
      cy="30.2"
      rx="3.3"
      ry="4.2"
      transform="rotate(-35 29 30.2)"
      fill="#c98a3c"
      stroke={OUTLINE}
      strokeWidth="1.1"
    />
    <path
      d="M24.6 28.2 Q26.2 24.4 30.2 25.4 Q32.4 26.2 31.6 27.6 Q28 26.4 24.6 28.2 Z"
      fill="#7a5232"
      stroke={OUTLINE}
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
  </>
);

/**
 * The vaulted cellar: a round arch of gray stones in a dark wall, a lamp that hangs from the vault and lights the
 * passage behind the arch warm, and a preserving jar on the floor.
 */
const cellar = (
  <>
    {badge("#4b5465")}
    <path
      d="M4 13 L9 13 M3.5 27 L7 27 M33 13 L36 13 M33 27 L36.5 27 M6 13 L6 20 M34.5 20 L34.5 27"
      stroke="#323a48"
      strokeWidth="1"
    />
    <path d="M9.5 22 A10.5 10.5 0 0 1 30.5 22 L30.5 34.6 A18 18 0 0 1 9.5 34.6 Z" fill="#e39a4c" />
    <circle cx="20" cy="22" r="7.5" fill="#ffcf7e" />
    <path d="M9.5 31 L30.5 31 L30.5 34.6 A18 18 0 0 1 9.5 34.6 Z" fill="#a8622e" />
    <path d="M7.3 22 L7.3 31.5 M32.7 22 L32.7 31.5" stroke="#b9c0cc" strokeWidth="4.4" />
    <path d="M7.3 22 A12.7 12.7 0 0 1 32.7 22" fill="none" stroke="#b9c0cc" strokeWidth="4.4" />
    <path
      d="M5.1 31.5 L5.1 22 A14.9 14.9 0 0 1 34.9 22 L34.9 31.5 M9.5 31.5 L9.5 22 A10.5 10.5 0 0 1 30.5 22 L30.5 31.5"
      fill="none"
      stroke={OUTLINE}
      strokeWidth="1.1"
    />
    <path
      d="M5.1 26.8 L9.5 26.8 M30.5 26.8 L34.9 26.8 M6.4 15 L10.5 16.9 M11.6 9.2 L14 12.8 M20 7.1 L20 11.5 M28.4 9.2 L26 12.8 M33.6 15 L29.5 16.9"
      stroke={OUTLINE}
      strokeWidth="1"
    />
    <path d="M20 11.5 L20 16.4" stroke={OUTLINE} strokeWidth="1" />
    <path
      d="M15.6 19.6 Q16 16.2 20 16 Q24 16.2 24.4 19.6 Z"
      fill="#2f4a3e"
      stroke={OUTLINE}
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
    <circle cx="20" cy="20.4" r="1.7" fill="#fff6d2" stroke={OUTLINE} strokeWidth="0.7" />
    <rect
      x="23.6"
      y="25.4"
      width="5"
      height="6.4"
      rx="1.1"
      fill="#7a2630"
      stroke={OUTLINE}
      strokeWidth="1"
    />
    <path d="M23.6 26.8 L28.6 26.8" stroke="#ff8a3d" strokeWidth="1.1" />
  </>
);

/**
 * The greenhouse: a house of glass with its bars against the humid green inside, misted at the bottom, and a clay pot
 * with a chili plant in front of it.
 */
const greenhouse = (
  <>
    {badge("#2f6b4a")}
    <path
      d="M6.5 30 L6.5 17 L20 7 L33.5 17 L33.5 30 Z"
      fill="#bfe8dc"
      stroke={OUTLINE}
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M7.5 24 L32.5 24 L32.5 29.2 L7.5 29.2 Z" fill="#e8f6f0" />
    <path
      d="M20 7 L20 30 M13.2 12 L13.2 30 M26.8 12 L26.8 30 M6.5 20.5 L33.5 20.5"
      stroke="#2a4a3c"
      strokeWidth="1.2"
    />
    <path
      d="M9.5 18 L11.5 16.5 M22.5 12 L24.5 10.5"
      stroke="#ffffff"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path
      d="M20 25.5 Q12.5 24 12 17.5 Q18.5 18.5 20 25.5 Z M20 25.5 Q27.5 24 28 17.5 Q21.5 18.5 20 25.5 Z M20 25.5 Q16.5 19 20 12.5 Q23.5 19 20 25.5 Z"
      fill="#3f9a4a"
      stroke={OUTLINE}
      strokeWidth="1"
      strokeLinejoin="round"
    />
    <path
      d="M24.5 22.5 Q28 24.5 26.8 29.5"
      fill="none"
      stroke="#d8261c"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M13.5 25.5 L26.5 25.5 L24.5 34.5 L15.5 34.5 Z"
      fill="#d06a3a"
      stroke={OUTLINE}
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <path
      d="M12.8 25.5 L27.2 25.5 L27.2 28 L12.8 28 Z"
      fill="#e07c48"
      stroke={OUTLINE}
      strokeWidth="1.1"
    />
  </>
);

/**
 * The ant nest: a look into the earth under an ant hill, with dark tunnels that lead down to the chambers. One chamber
 * holds the cream white eggs.
 */
const antnest = (
  <>
    {badge("#9a6e44")}
    <path d="M4.4 11 A18 18 0 0 1 35.6 11 Z" fill="#7cc0dc" />
    <path d="M4.4 11 L35.6 11 L36.2 12.6 L3.8 12.6 Z" fill="#4f9a3c" />
    <path
      d="M12 12 Q20 2.5 28 12 Z"
      fill="#b8864f"
      stroke={OUTLINE}
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
    <path
      d="M5 18 Q20 15.5 35 18.5 M3.5 26 Q20 23.5 36.5 26"
      fill="none"
      stroke="#866038"
      strokeWidth="1"
    />
    <path
      d="M20 9.5 Q17.5 15 20.5 18.5 Q24 22 21.5 26.5 L20.5 30 M20.5 18.5 Q14 19.5 11.5 23.5 M21.5 26.5 Q25.5 26.5 27.5 25.5"
      fill="none"
      stroke="#2e1c10"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <ellipse cx="10.5" cy="24.5" rx="4.6" ry="2.7" fill="#2e1c10" />
    <ellipse cx="29.5" cy="25" rx="5.2" ry="3.1" fill="#2e1c10" />
    <ellipse cx="20.5" cy="31.5" rx="6" ry="2.9" fill="#2e1c10" />
    <path
      d="M27.4 26.3 h0.01 M29.6 26.6 h0.01 M31.7 26.2 h0.01 M28.5 24.4 h0.01 M30.7 24.5 h0.01"
      stroke="#f4ecd4"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M16.8 32.4 L19.4 32 M21.4 32.6 L24 32"
      stroke="#e6dcc0"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
    <path
      d="M7.8 25.4 L10 24.6 M11.2 25.6 L13.3 24.8"
      stroke="#a5784a"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </>
);

/** The garden at night: the crescent moon, three stars and a firefly that glows. */
const night = (
  <>
    {badge("#1b2446")}
    <path d="M2.7 25 Q11 21.5 20 24.5 Q29 21.5 37.3 25 A18 18 0 0 1 2.7 25 Z" fill="#12301f" />
    <circle cx="15" cy="15.5" r="8.2" fill="#f6e9a8" stroke={OUTLINE} strokeWidth="1.4" />
    <circle cx="19.6" cy="12.2" r="7.2" fill="#1b2446" />
    <path
      d="M28.5 8.5 h0.01 M33 15.5 h0.01 M23.5 5.5 h0.01"
      stroke="#fff6c8"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <circle cx="27" cy="27" r="7" fill="#d8ff5a" fillOpacity="0.22" />
    <circle cx="27" cy="27" r="4.3" fill="#e6ff7a" fillOpacity="0.5" />
    <ellipse
      cx="25"
      cy="25"
      rx="1.9"
      ry="2.8"
      transform="rotate(-45 25 25)"
      fill="#3a2a1c"
      stroke={OUTLINE}
      strokeWidth="0.8"
    />
    <circle cx="27.4" cy="27.4" r="2.4" fill="#f4ffa8" stroke={OUTLINE} strokeWidth="0.8" />
  </>
);

/**
 * The picnic: a blanket with blue and cream checks on the lawn, a little turned, a plate with a sandwich and a green
 * apple on it.
 */
const picnic = (
  <>
    {badge("#5fae45")}
    <g transform="rotate(-14 20 20)">
      <rect x="6" y="9" width="28" height="22" fill="#efe3c8" stroke={OUTLINE} strokeWidth="1" />
      {[8.5, 16.5, 24.5].map((x) => (
        <rect
          key={`down-${String(x)}`}
          x={x}
          y="9"
          width="4"
          height="22"
          fill="#3f63a8"
          opacity="0.75"
        />
      ))}
      {[11, 19, 27].map((y) => (
        <rect
          key={`across-${String(y)}`}
          x="6"
          y={y}
          width="28"
          height="2.6"
          fill="#3f63a8"
          opacity="0.75"
        />
      ))}
    </g>
    <circle cx="16" cy="21" r="6.4" fill="#f2f5f7" stroke={OUTLINE} strokeWidth="1" />
    <path
      d="M12.6 23.4 L19.6 23.4 L15.8 17.4 Z"
      fill="#d9a45c"
      stroke={OUTLINE}
      strokeWidth="0.9"
      strokeLinejoin="round"
    />
    <circle cx="26.5" cy="24.5" r="4" fill="#8cc63f" stroke={OUTLINE} strokeWidth="1" />
    <path d="M26.5 20.5 L27.5 18.8" stroke={OUTLINE} strokeWidth="1" />
  </>
);

/**
 * The forest floor: two dark spruces, the floor of needles, and the mound of the wood ants with some ants on it.
 */
const forest = (
  <>
    {badge("#7a5a3c")}
    <path d="M2.5 24 Q20 19 37.5 24 A18 18 0 0 1 2.5 24 Z" fill="#5e432c" />
    <path
      d="M11 6 L17 16 L14 16 L19 24 L3 24 L8 16 L5 16 Z"
      fill="#2f5a34"
      stroke={OUTLINE}
      strokeWidth="1"
      strokeLinejoin="round"
    />
    <path
      d="M24 9 L29 17 L27 17 L31 23 L17 23 L21 17 L19 17 Z"
      fill="#3b6d3e"
      stroke={OUTLINE}
      strokeWidth="1"
      strokeLinejoin="round"
    />
    <path
      d="M17 33 Q27 18 37 33 Z"
      fill="#a7764a"
      stroke={OUTLINE}
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
    {[
      [24, 27],
      [29, 25],
      [31, 30],
    ].map(([x, y]) => (
      <ellipse key={`${String(x)}-${String(y)}`} cx={x} cy={y} rx="1.2" ry="0.8" fill={OUTLINE} />
    ))}
  </>
);

/**
 * The cave: dark rock, a shaft of green daylight from the top left, and a web with its spider.
 */
const cave = (
  <>
    {badge("#33403f")}
    <path d="M6 9 L14 4.5 L31 27 L22 33 Z" fill="#cfe6b0" opacity="0.45" />
    <path
      d="M3 25 Q8 21 13 24 Q17 21 21 25 L21 34 A18 18 0 0 1 3 25 Z"
      fill="#56645f"
      stroke={OUTLINE}
      strokeWidth="1"
      strokeLinejoin="round"
    />
    {turns(8, 10).map((turn) => (
      <path
        key={turn}
        d="M27 18 L27 8.5"
        transform={`rotate(${String(turn)} 27 18)`}
        stroke="#e4ecea"
        strokeWidth="0.8"
      />
    ))}
    {[3.6, 6.8].map((radius) => (
      <circle
        key={radius}
        cx="27"
        cy="18"
        r={radius}
        fill="none"
        stroke="#e4ecea"
        strokeWidth="0.8"
      />
    ))}
    <path
      d="M24.4 16 L29.6 20 M24.4 20 L29.6 16 M24 18 L30 18"
      stroke={OUTLINE}
      strokeWidth="0.9"
    />
    <circle cx="27" cy="18" r="1.9" fill={OUTLINE} />
  </>
);

/** The icon of each location, next to its name. */
export const SCENE_ICONS: Record<SceneName, ReactNode> = {
  garden,
  pond,
  sunflowers,
  autumn,
  greenhouse,
  cellar,
  antnest,
  picnic,
  forest,
  cave,
  night,
};
