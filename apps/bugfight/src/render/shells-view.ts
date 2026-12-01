import {
  AdditiveBlending,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
} from "three";
import { MORTAR } from "../content/enemies.ts";
import { flightOf } from "../sim/mortars.ts";
import type { Shell } from "../sim/state.ts";
import { between } from "./between.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { GLOW, LAYER } from "./stage.ts";

/**
 * The hot bubbles of the mortar beetles: a glowing ball in the hot pink of all enemy shots, which is larger in the
 * middle of its high flight, and a thin pink ring on the ground at its target. The ring gets stronger and smaller as
 * the bubble comes down: the player sees where it bursts and when.
 */
export type ShellsView = {
  object: Group;
  update: (shells: Shell[], alpha: number) => void;
  dispose: () => void;
};

/** The color of all enemy shots (see `drops-view.ts`). */
const HOT_PINK = "#ff2e88";

/** At the top of its flight, the bubble looks this much larger: it is near the camera. */
const HIGH = 0.9;

type Picture = { ball: Group; ring: Mesh<RingGeometry, MeshBasicMaterial> };

export function createShellsView(): ShellsView {
  const object = new Group();
  object.name = "shells";
  object.position.z = LAYER.shots;
  const sphere = new SphereGeometry(1, 16, 12);
  const square = new PlaneGeometry(2, 2);
  const ringShape = new RingGeometry(0.9, 1, 48);
  const pink = new MeshBasicMaterial({ color: HOT_PINK });
  const core = new MeshBasicMaterial({ color: new Color("#ffe3f0").multiplyScalar(GLOW) });
  const glowTexture = createGlowTexture();
  const glow = new MeshBasicMaterial({
    map: glowTexture,
    color: HOT_PINK,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  /** One picture per bubble. The list grows when the sim has more bubbles. */
  const pictures: Picture[] = [];

  const create = (): Picture => {
    const ball = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.setScalar(2.6);
    halo.position.z = -2;
    const body = new Mesh(sphere, pink);
    const hot = new Mesh(sphere, core);
    hot.scale.setScalar(0.5);
    hot.position.set(-0.25, 0.25, 0.8);
    ball.add(halo, body, hot);
    // The ring lies under the bubbles and the drops.
    const ring = new Mesh(
      ringShape,
      new MeshBasicMaterial({ color: HOT_PINK, transparent: true, depthWrite: false }),
    );
    ring.position.z = -20;
    object.add(ring, ball);
    return { ball, ring };
  };

  return {
    object,
    update(shells, alpha) {
      while (pictures.length < shells.length) pictures.push(create());
      pictures.forEach((picture, index) => {
        const shell = shells[index];
        picture.ball.visible = shell !== undefined;
        picture.ring.visible = shell !== undefined;
        if (shell === undefined) return;
        const at = between(shell, alpha);
        const part = flightOf(shell);
        const height = Math.sin(Math.PI * part);
        picture.ball.position.set(at.x, at.y, 0);
        picture.ball.scale.setScalar(MORTAR.shellRadius * (1 + HIGH * height));
        picture.ring.position.set(shell.targetX, shell.targetY, -20);
        picture.ring.scale.setScalar(MORTAR.markRadius * (1.3 - 0.3 * part));
        picture.ring.material.opacity = 0.25 + 0.6 * part;
      });
    },
    dispose() {
      for (const picture of pictures) picture.ring.material.dispose();
      sphere.dispose();
      square.dispose();
      ringShape.dispose();
      pink.dispose();
      core.dispose();
      glow.dispose();
      glowTexture.dispose();
    },
  };
}
