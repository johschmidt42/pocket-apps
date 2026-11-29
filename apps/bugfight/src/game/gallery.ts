import { FIGURES } from "../models/figures.ts";
import type { Figure } from "../models/model.ts";

/** The speeds of the motions in the gallery of the figures. */
export const GALLERY_SPEEDS = [0.25, 0.5, 1] as const;

export type GallerySpeed = (typeof GALLERY_SPEEDS)[number];

/**
 * The gallery of the figures: the screen that shows one figure of the game big, in 3D, with its motions.
 * The player chooses the figure, its motion and the speed, and turns the figure with the mouse.
 */
export type Gallery = {
  /** The name of the figure, for example "seven" or "beetle". */
  figure: string;
  /** The name of its motion, for example "hover". */
  motion: string;
  speed: GallerySpeed;
  /** The turn of the figure, in radians: up and down (around the x axis) and to the sides (around the y axis). */
  turnX: number;
  turnY: number;
};

/** The figure turns this far for each pixel that the mouse moves. */
const TURN_PER_PIXEL = 0.01;
/** The figure turns up and down at most this far: it must not stand on its head. */
const MOST_TILT = 1.3;

/** The gallery at the start: the first figure (Seven), its base motion, half speed, the front view. */
export function createGallery(): Gallery {
  return {
    figure: figureAt(0).name,
    motion: baseMotionOf(figureAt(0)),
    speed: 0.5,
    turnX: 0,
    turnY: 0,
  };
}

function figureAt(index: number): Figure {
  const figure = FIGURES[index];
  if (figure === undefined) throw new Error(`No figure ${String(index)}.`);
  return figure;
}

/** The base motion of a figure: its first motion. */
function baseMotionOf(figure: Figure): string {
  return figure.motions[0]?.name ?? "";
}

/** The figure of the gallery. An unknown name gives the first figure. */
export function figureOf(gallery: Gallery): Figure {
  return FIGURES.find((figure) => figure.name === gallery.figure) ?? figureAt(0);
}

/** Shows another figure, with its base motion and the front view. */
export function chooseFigure(gallery: Gallery, name: string): Gallery {
  const figure = FIGURES.find((one) => one.name === name);
  if (figure === undefined) return gallery;
  return { ...gallery, figure: figure.name, motion: baseMotionOf(figure), turnX: 0, turnY: 0 };
}

/** Plays another motion of the figure. A motion that the figure does not have changes nothing. */
export function chooseMotion(gallery: Gallery, name: string): Gallery {
  if (!figureOf(gallery).motions.some((motion) => motion.name === name)) return gallery;
  return { ...gallery, motion: name };
}

/** Turns the figure by a move of the mouse, in pixels. */
export function turnBy(gallery: Gallery, dx: number, dy: number): Gallery {
  const turnX = Math.min(Math.max(gallery.turnX + dy * TURN_PER_PIXEL, -MOST_TILT), MOST_TILT);
  return { ...gallery, turnX, turnY: gallery.turnY + dx * TURN_PER_PIXEL };
}

/** Turns the figure back to the front view. */
export function frontView(gallery: Gallery): Gallery {
  return { ...gallery, turnX: 0, turnY: 0 };
}
