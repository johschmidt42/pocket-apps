import { Color, Group, Mesh, MeshBasicMaterial, RingGeometry, type BufferGeometry } from "three";
import { CATERPILLAR } from "../content/enemies.ts";
import type { SimEvent } from "../sim/events.ts";
import { GLOW, LAYER } from "./stage.ts";

/**
 * The rings of the bursts of the caterpillars. When a caterpillar bursts, a bright ring flies out to the
 * edge of the area of the burst. No circle shows the area before the burst: the caterpillar warns the
 * player with its own swell and blink.
 */
export type BlastView = {
  object: Group;
  update: (events: SimEvent[], seconds: number) => void;
  /** Removes all rings. For a new game. */
  reset: () => void;
  dispose: () => void;
};

/** The ring of the burst glows. */
const SHOCK = new Color("#e8ff9a").multiplyScalar(GLOW);
/** The ring of the burst flies out in this time. */
const SHOCK_SECONDS = 0.3;

type Shock = { mesh: Mesh; material: MeshBasicMaterial; seconds: number };

export function createBlastView(): BlastView {
  const object = new Group();
  // The rings are in front of the enemies.
  object.position.z = LAYER.particles - 10;

  const geometry: BufferGeometry = new RingGeometry(0.8, 1, 64);
  let flying: Shock[] = [];

  const remove = (shock: Shock) => {
    object.remove(shock.mesh);
    shock.material.dispose();
  };
  const clear = () => {
    for (const shock of flying) remove(shock);
    flying = [];
  };

  return {
    object,
    update(events, seconds) {
      for (const event of events) {
        if (event.type !== "blast") continue;
        const material = new MeshBasicMaterial({
          color: SHOCK,
          transparent: true,
          depthWrite: false,
        });
        const mesh = new Mesh(geometry, material);
        mesh.position.set(event.x, event.y, 0);
        object.add(mesh);
        flying.push({ mesh, material, seconds: 0 });
      }
      flying = flying.filter((shock) => {
        shock.seconds += seconds;
        const part = shock.seconds / SHOCK_SECONDS;
        if (part >= 1) {
          remove(shock);
          return false;
        }
        // Fast at first, slow at the end, and it fades.
        shock.mesh.scale.setScalar(CATERPILLAR.blastRadius * (0.3 + 0.75 * (1 - (1 - part) ** 2)));
        shock.material.opacity = 1 - part;
        return true;
      });
    },
    reset: clear,
    dispose() {
      clear();
      geometry.dispose();
    },
  };
}
