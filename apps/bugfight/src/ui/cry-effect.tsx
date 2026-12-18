import { useEffect, useRef, useState } from "react";
import type { BossCry } from "../sim/boss-bar.ts";
import { FIELD } from "../sim/field.ts";
import { CRY_BRIGHT, CRY_CANVAS, paintCry } from "./cry-paint.ts";
import { cryPicture } from "./cry-shapes.ts";

/** How dark and how gray the scene gets during a cry. */
const SHADE = { dark: 0.5, gray: 0.85 };

const FIELD_BOX = {
  x: -FIELD.width / 2,
  y: -FIELD.height / 2,
  width: FIELD.width,
  height: FIELD.height,
};
const VIEW_BOX = `${String(FIELD_BOX.x)} ${String(FIELD_BOX.y)} ${String(FIELD_BOX.width)} ${String(FIELD_BOX.height)}`;

/**
 * The cry of a boss over the field (see `cry-shapes.ts`): the scene gets dark and gray, and rings of light grow out of
 * its mouth. Each ring is a soft band of blurred streaks with sharp spikes. The soft light is a small canvas
 * (`cry-paint.ts`): SVG filters made the iPad show one picture per second. A screen reader reads that the boss cries
 * out.
 */
export function CryEffect({ cry, label }: { cry: BossCry; label: string }) {
  const picture = cryPicture(cry);
  const canvas = useRef<HTMLCanvasElement>(null);
  // The canvas in which each layer of light is sharp before it goes blurred into the visible canvas.
  const [scratch] = useState(() => {
    const sheet = document.createElement("canvas");
    sheet.width = CRY_CANVAS.width;
    sheet.height = CRY_CANVAS.height;
    return sheet;
  });
  // The canvas is outside of React: it gets the picture of the cry after each render.
  useEffect(() => {
    const target = canvas.current?.getContext("2d") ?? null;
    const sheet = scratch.getContext("2d");
    if (target === null || sheet === null) return;
    paintCry(target, sheet, cry, cryPicture(cry));
  });
  return (
    <div role="img" aria-label={label} className="pointer-events-none absolute inset-0">
      <svg viewBox={VIEW_BOX} aria-hidden="true" className="absolute inset-0 size-full">
        {/* The scene loses its colors and gets dark. */}
        <rect
          {...FIELD_BOX}
          fill="#808080"
          opacity={SHADE.gray * picture.strength}
          className="mix-blend-saturation"
        />
        <rect {...FIELD_BOX} fill="#070a10" opacity={SHADE.dark * picture.strength} />
      </svg>
      <canvas
        ref={canvas}
        width={CRY_CANVAS.width}
        height={CRY_CANVAS.height}
        className="absolute inset-0 size-full"
      />
      <svg viewBox={VIEW_BOX} aria-hidden="true" className="absolute inset-0 size-full">
        {/* The sharp spikes. Their glow is in the canvas. The field has y up, the picture has y down. */}
        <g
          transform={`translate(${String(cry.x)} ${String(-cry.y)})`}
          opacity={picture.strength}
          fill={CRY_BRIGHT}
        >
          {picture.rings.map((ring) => (
            <g key={ring.id} opacity={ring.opacity}>
              {ring.spikes.map((spike) => (
                <polygon key={spike.id} points={spike.points} />
              ))}
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
