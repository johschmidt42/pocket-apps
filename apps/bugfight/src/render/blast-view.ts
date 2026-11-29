import {
  CircleGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  type BufferGeometry,
} from "three";
import { CATERPILLAR } from "../content/enemies.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Caterpillar, GameState } from "../sim/state.ts";
import { GLOW, LAYER } from "./stage.ts";

/**
 * The circles of the bursts of the caterpillars. While a caterpillar swells, a circle shows the area of its
 * burst, so that the player can get out of it. When it bursts, a bright ring flies out to the edge of the area.
 */
export type BlastView = {
  object: Group;
  update: (state: GameState, events: SimEvent[], seconds: number) => void;
  /** Removes all circles. For a new game. */
  reset: () => void;
  dispose: () => void;
};

/** The color of the warning: a hot orange. It differs from the pink of the enemy shots and from the gold of the pollen. */
const WARNING = new Color("#ff6a1a");
/** The ring of the burst glows. */
const SHOCK = new Color("#e8ff9a").multiplyScalar(GLOW);
/** The ring of the burst flies out in this time. */
const SHOCK_SECONDS = 0.3;

type Warning = {
  ring: Mesh;
  area: Mesh;
  ringMaterial: MeshBasicMaterial;
  areaMaterial: MeshBasicMaterial;
};
type Shock = { mesh: Mesh; material: MeshBasicMaterial; seconds: number };

export function createBlastView(): BlastView {
  const object = new Group();
  // The warnings lie behind the enemies (at 0). The bursts are in front of them.
  const warnings = new Group();
  warnings.position.z = LAYER.gas + 10;
  const shocks = new Group();
  shocks.position.z = LAYER.particles - 10;
  object.add(warnings, shocks);

  const ringGeometry: BufferGeometry = new RingGeometry(0.94, 1, 64);
  const areaGeometry: BufferGeometry = new CircleGeometry(1, 64);
  const shockGeometry: BufferGeometry = new RingGeometry(0.8, 1, 64);
  const shown = new Map<number, Warning>();
  let flying: Shock[] = [];

  const removeWarning = (id: number) => {
    const warning = shown.get(id);
    if (warning === undefined) return;
    warnings.remove(warning.ring, warning.area);
    warning.ringMaterial.dispose();
    warning.areaMaterial.dispose();
    shown.delete(id);
  };
  const warningOf = (caterpillar: Caterpillar): Warning => {
    let warning = shown.get(caterpillar.id);
    if (warning === undefined) {
      const ringMaterial = new MeshBasicMaterial({
        color: WARNING,
        transparent: true,
        depthWrite: false,
      });
      const areaMaterial = new MeshBasicMaterial({
        color: WARNING,
        transparent: true,
        depthWrite: false,
      });
      warning = {
        ring: new Mesh(ringGeometry, ringMaterial),
        area: new Mesh(areaGeometry, areaMaterial),
        ringMaterial,
        areaMaterial,
      };
      warning.ring.scale.setScalar(CATERPILLAR.blastRadius);
      warning.area.scale.setScalar(CATERPILLAR.blastRadius);
      warnings.add(warning.area, warning.ring);
      shown.set(caterpillar.id, warning);
    }
    return warning;
  };

  const clear = () => {
    for (const id of [...shown.keys()]) removeWarning(id);
    for (const shock of flying) {
      shocks.remove(shock.mesh);
      shock.material.dispose();
    }
    flying = [];
  };

  return {
    object,
    update(state, events, seconds) {
      const fusing = new Set<number>();
      for (const enemy of state.enemies) {
        if (enemy.kind !== "caterpillar" || enemy.state !== "fusing") continue;
        fusing.add(enemy.id);
        const warning = warningOf(enemy);
        warning.ring.position.set(enemy.x, enemy.y, 0);
        warning.area.position.set(enemy.x, enemy.y, 0);
        // The circle gets stronger while the fuse burns, and it pulses.
        const part = Math.min(enemy.stateTicks / enemy.fuseTicks, 1);
        const pulse = 0.5 + 0.5 * Math.sin(enemy.stateTicks * 0.35);
        warning.ringMaterial.opacity = 0.35 + 0.5 * part + 0.15 * pulse;
        warning.areaMaterial.opacity = 0.06 + 0.12 * part;
      }
      for (const id of [...shown.keys()]) if (!fusing.has(id)) removeWarning(id);

      for (const event of events) {
        if (event.type !== "blast") continue;
        const material = new MeshBasicMaterial({
          color: SHOCK,
          transparent: true,
          depthWrite: false,
        });
        const mesh = new Mesh(shockGeometry, material);
        mesh.position.set(event.x, event.y, 0);
        shocks.add(mesh);
        flying.push({ mesh, material, seconds: 0 });
      }
      flying = flying.filter((shock) => {
        shock.seconds += seconds;
        const part = shock.seconds / SHOCK_SECONDS;
        if (part >= 1) {
          shocks.remove(shock.mesh);
          shock.material.dispose();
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
      ringGeometry.dispose();
      areaGeometry.dispose();
      shockGeometry.dispose();
    },
  };
}
