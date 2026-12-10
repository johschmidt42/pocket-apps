import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { MUZZLE_Y } from "../content/tuning.ts";
import type { GameState } from "../sim/state.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { LAYER } from "./stage.ts";

/**
 * The warning of the finale drum (`SeedDrum` "finale"): in the last stones of the drum, a hot red glow grows at the
 * muzzle of the "Kernspucker". With each shot it is larger, brighter and beats faster. When only the blast stone is
 * left, it is at its full size. Thus the player knows: the next shot is the blast.
 */
export type FinaleView = {
  object: Group;
  update: (state: GameState, seconds: number) => void;
  dispose: () => void;
};

/** The glow starts at this number of stones left. */
export const FINALE_WARN_STONES = 4;

export function createFinaleView(): FinaleView {
  const object = new Group();
  object.name = "finale";
  object.position.z = LAYER.shots + 5;
  const plane = new PlaneGeometry(1, 1);
  const texture = createGlowTexture();
  const material = (color: Color) =>
    new MeshBasicMaterial({
      map: texture,
      color,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    });
  const outer = material(new Color("#ff3d12").multiplyScalar(1.4));
  const inner = material(new Color("#ffd25a").multiplyScalar(1.8));
  const glow = new Mesh(plane, outer);
  const core = new Mesh(plane, inner);
  object.add(glow, core);
  object.visible = false;
  let time = 0;

  return {
    object,
    update(state, seconds) {
      time += seconds;
      const { player } = state;
      const magazine = player.gauges.seeds;
      const warn =
        player.drum === "finale" &&
        player.weapon === "seeds" &&
        !magazine.locked &&
        magazine.rounds > 0 &&
        magazine.rounds <= FINALE_WARN_STONES &&
        state.over === null;
      object.visible = warn;
      if (!warn) return;
      // From 0.25 (4 stones left) to 1 (only the blast stone).
      const strength = (FINALE_WARN_STONES + 1 - magazine.rounds) / FINALE_WARN_STONES;
      const beat = 0.5 + 0.5 * Math.sin(time * Math.PI * 2 * (2 + 5 * strength));
      object.position.set(player.x, player.y + MUZZLE_Y, LAYER.shots + 5);
      glow.scale.setScalar((40 + 90 * strength) * (0.8 + 0.4 * beat));
      outer.opacity = 0.35 + 0.6 * strength;
      core.scale.setScalar((12 + 26 * strength) * (0.85 + 0.3 * beat));
      inner.opacity = 0.5 + 0.5 * strength;
    },
    dispose() {
      plane.dispose();
      texture.dispose();
      outer.dispose();
      inner.dispose();
    },
  };
}
