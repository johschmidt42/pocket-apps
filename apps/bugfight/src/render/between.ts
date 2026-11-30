import type { Point } from "../sim/enemy-helpers.ts";

/** A thing that moves in the simulation: its place now and its place one tick before. */
export type Moving = { x: number; y: number; prevX: number; prevY: number };

/**
 * The place of a moving thing between its place one tick before (`alpha` 0) and its place now (`alpha` 1). Thus
 * the picture moves smoothly, also when a frame comes between two ticks.
 */
export function between(thing: Moving, alpha: number): Point {
  return {
    x: thing.prevX + (thing.x - thing.prevX) * alpha,
    y: thing.prevY + (thing.y - thing.prevY) * alpha,
  };
}
