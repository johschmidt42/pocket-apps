import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from "three";
import { MUZZLE_Y } from "../content/tuning.ts";
import type { GameState } from "../sim/state.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { LAYER } from "./stage.ts";

/**
 * The two triggers of the "Kernspucker" (`SeedTrigger`) at its muzzle. With the rapid fire, an amber glow grows there while the
 * gun gets warm. It is steady: only the finale drum beats. With the drawn shot, a pale glow comes together while Seven
 * rests, and a star of light shines at the muzzle when the big stone is ready.
 */
export type TriggerView = {
  object: Group;
  update: (state: GameState, seconds: number) => void;
  dispose: () => void;
};

/** The rapid fire glows from this warmth. Below it, a single shot would flicker. */
const GLOWS_FROM = 0.15;
/** The star of the drawn shot pops up in this time, a little too large first. */
const STAR_SECONDS = 0.22;
const STAR = { size: 86, up: 10, turn: 0.35, pulse: 0.12, pulses: 1.1 };

/** The star of light: four long soft rays and a round middle, white. It is painted once. */
function createStarTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const pen = canvas.getContext("2d");
  if (pen === null) throw new Error("The browser has no 2D canvas.");
  pen.translate(32, 32);
  for (let ray = 0; ray < 4; ray++) {
    pen.rotate(Math.PI / 2);
    const light = pen.createLinearGradient(0, 0, 0, -30);
    light.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    light.addColorStop(1, "rgba(255, 255, 255, 0)");
    pen.fillStyle = light;
    pen.beginPath();
    pen.moveTo(-4.2, 0);
    pen.quadraticCurveTo(-1, -8, 0, -30);
    pen.quadraticCurveTo(1, -8, 4.2, 0);
    pen.fill();
  }
  const middle = pen.createRadialGradient(0, 0, 0, 0, 0, 10);
  middle.addColorStop(0, "rgba(255, 255, 255, 1)");
  middle.addColorStop(1, "rgba(255, 255, 255, 0)");
  pen.fillStyle = middle;
  pen.fillRect(-10, -10, 20, 20);
  return new CanvasTexture(canvas);
}

export function createTriggerView(): TriggerView {
  const object = new Group();
  object.name = "trigger";
  const plane = new PlaneGeometry(1, 1);
  const glowTexture = createGlowTexture();
  const starTexture = createStarTexture();
  const glowMaterial = new MeshBasicMaterial({
    map: glowTexture,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const starMaterial = new MeshBasicMaterial({
    map: starTexture,
    color: new Color("#fff6dc"),
    transparent: true,
    depthWrite: false,
  });
  const glow = new Mesh(plane, glowMaterial);
  const star = new Mesh(plane, starMaterial);
  star.position.set(0, STAR.up, 1);
  object.add(glow, star);
  object.visible = false;
  const warm = new Color("#ff8a2a");
  const pale = new Color("#ffe9b8");
  /** The seconds since the big stone is ready. */
  let ready = 0;

  return {
    object,
    update(state, seconds) {
      const { player } = state;
      const pull = player.triggerPull;
      const works = player.weapon === "seeds" && state.over === null && !player.perched;
      const isRapid = player.trigger === "rapid" && pull > GLOWS_FROM;
      const isDrawn = player.trigger === "drawn" && pull > 0;
      object.visible = works && (isRapid || isDrawn);
      ready = isDrawn && pull >= 1 ? ready + seconds : 0;
      if (!object.visible) return;
      object.position.set(player.x, player.y + MUZZLE_Y, LAYER.shots + 6);
      star.visible = ready > 0;
      if (isRapid) {
        glowMaterial.color.copy(warm);
        glow.scale.setScalar(30 + 56 * pull);
        glowMaterial.opacity = 0.25 + 0.55 * pull;
        return;
      }
      // The glow comes together at the muzzle: large and weak first, small and bright at the end.
      glowMaterial.color.copy(pale);
      glow.scale.setScalar(ready > 0 ? 46 : 70 - 34 * pull);
      glowMaterial.opacity = ready > 0 ? 0.55 : 0.08 + 0.3 * pull;
      const pop = Math.min(ready / STAR_SECONDS, 1);
      const beat = 1 + STAR.pulse * Math.sin(ready * Math.PI * 2 * STAR.pulses);
      star.scale.setScalar(STAR.size * pop * (1 + 0.5 * (1 - pop)) * beat);
      star.rotation.z = STAR.turn * Math.sin(ready * 1.3);
    },
    dispose() {
      plane.dispose();
      glowTexture.dispose();
      starTexture.dispose();
      glowMaterial.dispose();
      starMaterial.dispose();
    },
  };
}
