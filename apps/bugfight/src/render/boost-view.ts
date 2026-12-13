import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import type { Player } from "../sim/state.ts";
import { paintAcornCap, paintBubble } from "./drop-painter.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { LAYER } from "./stage.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";

/**
 * What a drop gives Seven while it lasts (`content/drops.ts`), around him:
 * - The shield of dew: a clear drop of dew wraps him, a bubble with a light blue film. It wobbles softly. In its last
 *   1.5 seconds it blinks: the player sees that it ends.
 * - The acorn cap (a talisman): it sits on his head (`models/seven.ts`). At a hit, it flies off here.
 * - The rush of sugar: a warm glow under him that throbs fast, in the colors of the sugar and of the soap film.
 */
export type BoostView = {
  object: Group;
  update: (player: Player, seconds: number) => void;
  dispose: () => void;
};

/** The radius of the shield of dew: Seven is about 77 field units wide with open wing covers. */
const SHIELD_RADIUS = 58;
/**
 * The flight of the acorn cap: its radius, the place of the head over the middle of Seven, its speed to the side and up,
 * its fall, its turns in radians per second, and how long it shows.
 */
const CAP = {
  radius: 13,
  head: 30,
  speed: [260, 420],
  fall: 1100,
  turn: 13,
  seconds: 0.95,
} as const;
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
  const capTexture = paintAcornCap();
  const capMaterial = new MeshBasicMaterial({
    map: capTexture,
    transparent: true,
    depthWrite: false,
  });
  const cap = new Mesh(plane, capMaterial);
  cap.name = "cap";
  cap.position.z = LAYER.player + 45;
  cap.visible = false;
  /** The flight of the cap: the time since it left his head and the place of that, or null. */
  let flight: { seconds: number; x: number; y: number; side: 1 | -1 } | null = null;
  let hadCap = false;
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
  object.add(shield, cap, rush);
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
      // He lost the cap: it flies off to the side with more room, turns, and falls out of the picture.
      // (A new game after he took it off in his gear is no hit.)
      if (hadCap && !player.acorn && player.talismans.includes("acorn")) {
        flight = { seconds: 0, x: player.x, y: player.y + CAP.head, side: player.x > 0 ? -1 : 1 };
      }
      hadCap = player.acorn;
      if (flight !== null) {
        flight.seconds += seconds;
        const { seconds: since, side } = flight;
        cap.position.x = flight.x + side * CAP.speed[0] * since;
        cap.position.y = flight.y + CAP.speed[1] * since - (CAP.fall * since ** 2) / 2;
        cap.rotation.z = -side * CAP.turn * since;
        // It comes up to the camera first, then it falls down to the ground.
        const part = Math.min(since / CAP.seconds, 1);
        cap.scale.setScalar(CAP.radius * (1 + 0.7 * Math.sin(part * Math.PI) - 0.4 * part));
        capMaterial.opacity = Math.min((1 - part) * 4, 1);
        if (part >= 1) flight = null;
      }
      cap.visible = flight !== null;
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
      capTexture.dispose();
      capMaterial.dispose();
      glowTexture.dispose();
      rushMaterial.dispose();
    },
  };
}
