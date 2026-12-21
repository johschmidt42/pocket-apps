import { OOTHECA } from "../content/mantis.ts";
import type { Figure, FigureInput, FigurePose, Part } from "./model.ts";
import { addPoses, clamp, ease, wave } from "./pose.ts";

// The egg case of the praying mantis (an ootheca), seen from above: a ball of foam that she lays on her stem. It gets hard
// and brown. Its chambers lie in rows on both sides of a pale seam along its top: there the nymphs come out.

const FOAM = "#cdb88c";
const FOAM_DARK = "#9c8458";
const SEAM = "#ece0bf";
const FRESH = "#f2ead4";

/** Its chambers: rows across it, from its front (+y) to its back. */
const ROWS = [-20, -12, -4, 4, 12, 20] as const;

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "case",
      shape: {
        kind: "sphere",
        size: [OOTHECA.radius * 0.72, OOTHECA.radius, OOTHECA.radius * 0.5],
      },
      color: FOAM,
      surface: "soft",
      shine: 0,
      parts: [
        ...ROWS.flatMap((y, index): Part[] => {
          const along = y / OOTHECA.radius;
          const wide = OOTHECA.radius * 0.7 * Math.sqrt(Math.max(1 - along * along, 0.1));
          return [
            {
              name: `ridge-${String(index)}`,
              at: [0, y, OOTHECA.radius * 0.44 * Math.sqrt(Math.max(1 - along * along, 0.2))],
              shape: { kind: "sphere", size: [wide * 0.9, 2.2, 3] },
              color: FOAM_DARK,
              shine: 0,
              outline: false,
            },
          ];
        }),
        {
          name: "seam",
          at: [0, 0, OOTHECA.radius * 0.47],
          shape: { kind: "capsule", radius: 2.6, length: OOTHECA.radius * 1.3 },
          color: SEAM,
          shine: 0,
          outline: false,
        },
        {
          name: "fresh",
          at: [0, 0, OOTHECA.radius * 0.1],
          shape: {
            kind: "sphere",
            size: [OOTHECA.radius * 0.8, OOTHECA.radius * 1.08, OOTHECA.radius * 0.5],
          },
          color: FRESH,
          surface: "soft",
          shine: 0,
          outline: false,
        },
      ],
    },
  ],
};

/**
 * "grow": the foam comes out and swells; it is pale and fresh, then it gets brown. "rest": it waits; near its hatch
 * (`ripe`) it trembles and swells. "death": it breaks apart.
 */
function pose(input: FigureInput): FigurePose {
  const { time, motionTime } = input;
  if (input.motion === "death") {
    const out = ease(motionTime / 0.4);
    return {
      parts: {
        figure: { grow: [1 + 0.4 * out, 1 + 0.2 * out, 1 - 0.8 * out] },
        case: { grow: 1 - out },
      },
      flash: 1 - ease(motionTime / 0.15),
    };
  }
  const grow = input.motion === "grow" ? ease(motionTime / 1.1) : 1;
  const fresh = input.motion === "grow" ? 1 - ease((motionTime - 0.4) / 0.9) : 0;
  const ripe = input.ripe ?? 0;
  const near = clamp((ripe - (1 - OOTHECA.trembleSeconds / OOTHECA.hatchSeconds)) * 3, 0, 1);
  const tremble = near * (1.2 + 1.8 * ripe);
  const pulse = near > 0 ? Math.max(wave(time, 2 + 6 * ripe), 0) : 0;
  return {
    parts: addPoses({
      figure: {
        move: [wave(time, 23) * tremble, wave(time, 19, 0.3) * tremble * 0.6, 0],
        turn: [0, 0, wave(time, 13) * 0.04 * near],
        grow: (0.25 + 0.75 * grow) * (1 + 0.05 * pulse),
      },
      fresh: { grow: fresh <= 0.02 ? 0 : [1, 1, fresh] },
      seam: { grow: [1 + 0.5 * pulse, 1, 1] },
    }),
    flash: 0.3 * pulse * near,
  };
}

export const ootheca: Figure = {
  name: "ootheca",
  label: "Eipaket",
  spec: { root },
  motions: [
    { name: "rest", label: "Reifen", seconds: null },
    { name: "grow", label: "Entstehen", seconds: 1.3 },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
