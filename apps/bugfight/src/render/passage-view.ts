import { Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { ease } from "../models/pose.ts";
import { FIELD } from "../sim/field.ts";
import { LAYER } from "./stage.ts";

/**
 * A passage from one picture of a place to the next one, in the flight of a journey through the campaign (the user's
 * wish, 2026-12-08: a soft change, not a cut). Seven flies through a dark passage: the floor gets dark, the new
 * picture comes while it is dark, and the floor gets light again. The veil lies over the background and under the gas,
 * the enemies and Seven: they stay clear.
 */
export type PassageView = {
  object: Mesh;
  /**
   * Starts a passage: `change` paints the new picture when the floor is dark. A passage that runs ends at once. With `dark`,
   * the floor is dark at once: when the camera turns, the old picture must not show from the wrong side.
   */
  start: (change: () => void, dark?: boolean) => void;
  /** Moves the passage on by `seconds`. */
  update: (seconds: number) => void;
  /** Ends a passage at once: its change comes now. */
  finish: () => void;
  /** Ends a passage at once with no change: an other picture came in its place. */
  cancel: () => void;
  dispose: () => void;
};

/** The floor gets dark in this time, stays dark, and gets light again. */
const DARKEN_SECONDS = 0.45;
const DARK_SECONDS = 0.15;
const LIGHTEN_SECONDS = 0.7;

/** The veil at its darkest: not fully black, as a dark passage. */
const DARKEST = 0.92;

/** The veil is larger than the field: the camera shakes. */
const COVER = 1.6;

export function createPassageView(): PassageView {
  const geometry = new PlaneGeometry(FIELD.width * COVER, FIELD.height * COVER);
  const material = new MeshBasicMaterial({
    color: "#060403",
    transparent: true,
    depthWrite: false,
    opacity: 0,
  });
  const object = new Mesh(geometry, material);
  object.name = "passage";
  object.position.z = LAYER.passage;
  object.visible = false;
  /** The time since the start of the passage, and its change while it waits. Null: no passage. */
  let passage: { time: number; change: (() => void) | null } | null = null;

  const end = () => {
    passage = null;
    object.visible = false;
    material.opacity = 0;
  };

  const finish = () => {
    const change = passage?.change ?? null;
    end();
    change?.();
  };

  return {
    object,
    start(change, dark = false) {
      finish();
      object.visible = true;
      passage = { time: dark ? DARKEN_SECONDS : 0, change: dark ? null : change };
      if (!dark) return;
      material.opacity = DARKEST;
      change();
    },
    update(seconds) {
      if (passage === null) return;
      passage.time += seconds;
      const { time } = passage;
      if (time >= DARKEN_SECONDS && passage.change !== null) {
        const { change } = passage;
        passage.change = null;
        change();
      }
      const light = time - DARKEN_SECONDS - DARK_SECONDS;
      if (light >= LIGHTEN_SECONDS) {
        end();
        return;
      }
      const dark =
        time < DARKEN_SECONDS ? ease(time / DARKEN_SECONDS) : 1 - ease(light / LIGHTEN_SECONDS);
      material.opacity = DARKEST * dark;
    },
    finish,
    cancel: end,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
