import { CircleGeometry, Group, Mesh, MeshBasicMaterial } from "three";

/**
 * A soft shade under a figure that stands or sits on a thing: Seven on the deck of a shop, the mechanic and her sister.
 * It is many ovals on top of each other, each smaller, all with the same small darkness: together they are dark in the
 * middle and soft at the edge, in steps too small to see. (A shade with a soft edge in a texture or in the colors of
 * its points did not show in the picture, 2026-12-09.) It has the size 1: scale its `object`.
 */
export type SoftShade = {
  object: Group;
  /** How dark the shade is, from 0 (none) to 1 (as dark as it gets). */
  setDarkness: (darkness: number) => void;
  dispose: () => void;
};

/** The number of ovals. */
const LAYERS = 24;
/** The darkness of one oval at the full darkness of the shade: together about 0.85 in the middle. */
const ONE_LAYER = 0.075;

export function createSoftShade(name: string): SoftShade {
  const material = new MeshBasicMaterial({
    color: "#0a0603",
    transparent: true,
    depthWrite: false,
    opacity: 0,
  });
  const geometry = new CircleGeometry(0.5, 48);
  const object = new Group();
  object.name = name;
  for (let layer = 0; layer < LAYERS; layer++) {
    const oval = new Mesh(geometry, material);
    oval.scale.setScalar(1 - (0.7 * layer) / LAYERS);
    oval.position.z = layer * 0.01;
    // After the lights that add to the picture (the light of a shop on its deck): else they lit the shade up again.
    oval.renderOrder = 2;
    object.add(oval);
  }
  object.visible = false;
  return {
    object,
    setDarkness(darkness) {
      material.opacity = ONE_LAYER * darkness;
      object.visible = darkness > 0;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
