import { FULL } from "./paint-canvas.ts";

/**
 * The painted mark of a place where something lands: two waves around the place, thick and thin like a stroke of a brush.
 * It is white: the sprite gives it the color of danger. `trap-painter.ts` and `candle-painter.ts` put it on their sheets.
 */
export function paintLandingMark(
  context: CanvasRenderingContext2D,
  radius: number,
  line: string,
): void {
  /** One wave: a band between two wobbly circles. Each has its own middle, so that the band is thick at one side. */
  const wave = (far: number, width: number, seed: number) => {
    const edge = (extra: number, back: boolean) => {
      for (let step = 0; step <= 48; step++) {
        const turn = ((back ? 48 - step : step) / 48) * FULL;
        const wobble = 1.6 * Math.sin(turn * 3 + seed) + Math.sin(turn * 5 + seed * 2);
        const thick = width * (0.6 + 0.4 * Math.sin(turn + seed));
        const at = far + wobble + extra * thick;
        context.lineTo(Math.cos(turn) * at, Math.sin(turn) * at);
      }
    };
    context.beginPath();
    edge(0.5, false);
    edge(-0.5, true);
    context.closePath();
    context.lineJoin = "round";
    context.strokeStyle = line;
    context.lineWidth = 5;
    context.stroke();
    context.fillStyle = "#ffffff";
    context.fill();
  };
  wave(radius, radius * 0.17, 0.8);
  wave(radius * 0.62, radius * 0.1, 3.4);
}
