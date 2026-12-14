import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { MUZZLE_Y } from "../content/tuning.ts";
import { FINALE_TICK_STONES, toFirstBlast } from "../sim/seeds.ts";
import type { GameState } from "../sim/state.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { LAYER } from "./stage.ts";

/**
 * The warning of the finale drum (`SeedDrum` "finale"): before its blast stones, a hot red glow grows at the muzzle of the
 * "Kernspucker" and in the drum on the back of Seven. With each shot it is larger, brighter and beats faster. When only
 * blast stones are left, it is at its full size. Thus the player knows: the next shot is a blast.
 */
export type FinaleView = {
  object: Group;
  update: (state: GameState, seconds: number) => void;
  dispose: () => void;
};

/** The place of the drum on the back of Seven (`DRUM` in `models/seven.ts`), from his middle. */
const DRUM_Y = -9;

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
  // The drum on his back glows too, over his wing covers: the ember sits in the weapon that he wears.
  const drum = new Mesh(plane, inner);
  object.add(glow, core, drum);
  object.visible = false;
  let time = 0;

  return {
    object,
    update(state, seconds) {
      time += seconds;
      const { player } = state;
      const magazine = player.gauges.seeds;
      const toBlast = toFirstBlast(player, magazine.rounds);
      const warn =
        player.drum === "finale" &&
        player.weapon === "seeds" &&
        !magazine.locked &&
        magazine.rounds > 0 &&
        toBlast <= FINALE_TICK_STONES &&
        state.over === null;
      object.visible = warn;
      if (!warn) return;
      // From 1/6 (the first tick) to 1 (only blast stones).
      const strength = (FINALE_TICK_STONES + 1 - Math.max(toBlast, 1)) / FINALE_TICK_STONES;
      const beat = 0.5 + 0.5 * Math.sin(time * Math.PI * 2 * (2 + 5 * strength));
      object.position.set(player.x, player.y + MUZZLE_Y, LAYER.shots + 5);
      glow.scale.setScalar((40 + 90 * strength) * (0.8 + 0.4 * beat));
      outer.opacity = 0.35 + 0.6 * strength;
      core.scale.setScalar((12 + 26 * strength) * (0.85 + 0.3 * beat));
      inner.opacity = 0.5 + 0.5 * strength;
      drum.position.set(0, DRUM_Y - MUZZLE_Y, LAYER.player - LAYER.shots + 25);
      drum.scale.setScalar((20 + 34 * strength) * (0.85 + 0.3 * beat));
    },
    dispose() {
      plane.dispose();
      texture.dispose();
      outer.dispose();
      inner.dispose();
    },
  };
}
