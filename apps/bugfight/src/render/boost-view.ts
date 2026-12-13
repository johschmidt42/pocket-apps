import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import type { Player } from "../sim/state.ts";
import { paintBubble, paintEggshell } from "./drop-painter.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { LAYER } from "./stage.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";

/**
 * What a drop gives Seven while it lasts (`content/drops.ts`), around him:
 * - The shield of dew: a clear drop of dew wraps him, a bubble with a light blue film. It wobbles softly. In its last
 *   1.5 seconds it blinks: the player sees that it ends.
 * - The eggshell (a talisman): a ring of speckled shell around him until it takes a hit.
 * - The rush of sugar: a warm glow under him that throbs fast, in the colors of the sugar and of the soap film.
 */
export type BoostView = {
  object: Group;
  update: (player: Player, seconds: number) => void;
  dispose: () => void;
};

/** The radius of the shield of dew: Seven is about 77 field units wide with open wing covers. */
const SHIELD_RADIUS = 58;
/** The eggshell is a little larger than the shield of dew: both can be there together. */
const EGGSHELL_RADIUS = 66;
/** The shield blinks in its last seconds, this many times per second. */
const SHIELD_WARN = { seconds: 1.5, blinksPerSecond: 6 };
/** The glow of the rush: its radius, and how fast it throbs. */
const RUSH = { radius: 70, throbsPerSecond: 4 };

export function createBoostView(): BoostView {
  const object = new Group();
  object.name = "boosts";
  const plane = new PlaneGeometry(2, 2);
  const shieldTexture = paintBubble("#a6e6ff");
  const shieldMaterial = new MeshBasicMaterial({
    map: shieldTexture,
    transparent: true,
    depthWrite: false,
  });
  const shield = new Mesh(plane, shieldMaterial);
  shield.name = "shield";
  // Over Seven: he is in the drop.
  shield.position.z = LAYER.player + 40;
  const shellTexture = paintEggshell();
  const shellMaterial = new MeshBasicMaterial({
    map: shellTexture,
    transparent: true,
    depthWrite: false,
  });
  const eggshell = new Mesh(plane, shellMaterial);
  eggshell.name = "eggshell";
  // Under Seven, as he sits in it.
  eggshell.position.z = LAYER.player - 15;
  const glowTexture = createGlowTexture();
  const rushMaterial = new MeshBasicMaterial({
    map: glowTexture,
    color: new Color("#ffc6e4"),
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const rush = new Mesh(plane, rushMaterial);
  rush.name = "rush";
  // Under Seven.
  rush.position.z = LAYER.player - 20;
  object.add(shield, eggshell, rush);
  let time = 0;

  return {
    object,
    update(player, seconds) {
      time += seconds;
      const shieldLeft = player.shieldTicks / TICKS_PER_SECOND;
      const warns =
        shieldLeft < SHIELD_WARN.seconds &&
        Math.floor(time * SHIELD_WARN.blinksPerSecond * 2) % 2 === 1;
      shield.visible = player.shieldTicks > 0 && !warns;
      const wobble = Math.sin(time * 2.2 * Math.PI);
      shield.scale.set(SHIELD_RADIUS * (1 + 0.03 * wobble), SHIELD_RADIUS * (1 - 0.03 * wobble), 1);
      shield.position.x = player.x;
      shield.position.y = player.y;
      eggshell.visible = player.eggshell;
      eggshell.scale.setScalar(EGGSHELL_RADIUS);
      eggshell.rotation.z = Math.sin(time * 1.6) * 0.06;
      eggshell.position.x = player.x;
      eggshell.position.y = player.y;
      rush.visible = player.rushTicks > 0;
      const throb = 0.5 + 0.5 * Math.sin(time * RUSH.throbsPerSecond * 2 * Math.PI);
      rush.scale.setScalar(RUSH.radius * (0.9 + 0.15 * throb));
      rushMaterial.opacity = 0.55 + 0.35 * throb;
      rush.position.x = player.x;
      rush.position.y = player.y;
    },
    dispose() {
      plane.dispose();
      shieldTexture.dispose();
      shieldMaterial.dispose();
      shellTexture.dispose();
      shellMaterial.dispose();
      glowTexture.dispose();
      rushMaterial.dispose();
    },
  };
}
