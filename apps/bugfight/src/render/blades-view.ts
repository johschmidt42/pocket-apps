import { BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicMaterial } from "three";
import { FIELD } from "../sim/field.ts";
import type { GameState } from "../sim/state.ts";
import { lookOf } from "./enemy-looks.ts";

/**
 * The tall blades of grass of the females of the fireflies: from under the bottom edge up to the tip of the blade in
 * each figure (`models/glowworm.ts`). The blade is their carrier: they do not fly. It lies a little behind the figures.
 * A blade is two strips: a dark green one and a light middle line.
 */
export type BladesView = {
  object: Group;
  update: (state: GameState) => void;
  dispose: () => void;
};

/** The tip of the blade in the figure ends this far under the middle of the female. The strip goes on from there. */
const TIP_BELOW = 70;

/** The blade starts this far under the bottom edge. */
const BOTTOM = -FIELD.height / 2 - 40;

/** The half width of the blade at the top (as the tip in the figure) and at the bottom, and of its middle line. */
const HALF_TOP = 3.4;
const HALF_BOTTOM = 6;
const RIB = 0.24;

/** The figures are at the depth 0: the blades are a little behind them. */
const DEPTH = -8;

type Blade = {
  blade: Mesh<BufferGeometry, MeshBasicMaterial>;
  rib: Mesh<BufferGeometry, MeshBasicMaterial>;
};

/** A strip of four corners: two at the bottom, two at the top. */
function strip(material: MeshBasicMaterial, z: number): Mesh<BufferGeometry, MeshBasicMaterial> {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(4 * 3), 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const mesh = new Mesh(geometry, material);
  mesh.position.z = z;
  mesh.frustumCulled = false;
  return mesh;
}

/** Sets the corners of a strip: the middle of its top, and its half widths at the bottom and at the top. */
function shape(
  mesh: Mesh<BufferGeometry, MeshBasicMaterial>,
  x: number,
  top: number,
  bottom: number,
  half: number,
) {
  const positions = mesh.geometry.getAttribute("position");
  positions.setXYZ(0, x - bottom, BOTTOM, 0);
  positions.setXYZ(1, x + bottom, BOTTOM, 0);
  positions.setXYZ(2, x - half, top, 0);
  positions.setXYZ(3, x + half, top, 0);
  positions.needsUpdate = true;
}

export function createBladesView(): BladesView {
  const object = new Group();
  object.name = "grass-blades";
  object.position.z = DEPTH;
  const dark = new MeshBasicMaterial({ color: "#3f7230" });
  const light = new MeshBasicMaterial({ color: "#6fae4f" });
  /** One blade per female. The list grows when the sim has more females. */
  const blades: Blade[] = [];

  return {
    object,
    update(state) {
      // The kinds with a blade as their carrier (`carrier` in `enemy-looks.ts`).
      const females = state.enemies.filter(
        (enemy) => lookOf(enemy.kind).carrier?.(enemy)?.kind === "blade",
      );
      while (blades.length < females.length) {
        const blade = { blade: strip(dark, 0), rib: strip(light, 0.5) };
        object.add(blade.blade, blade.rib);
        blades.push(blade);
      }
      blades.forEach((blade, index) => {
        const female = females[index];
        blade.blade.visible = female !== undefined;
        blade.rib.visible = female !== undefined;
        if (female === undefined) return;
        const top = female.y - TIP_BELOW;
        shape(blade.blade, female.x, top, HALF_BOTTOM, HALF_TOP);
        shape(blade.rib, female.x, top, HALF_BOTTOM * RIB, HALF_TOP * RIB);
      });
    },
    dispose() {
      for (const blade of blades) {
        blade.blade.geometry.dispose();
        blade.rib.geometry.dispose();
      }
      dark.dispose();
      light.dispose();
    },
  };
}
