import {
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
} from "three";
import { CAPSULE, LOOT } from "../content/tuning.ts";
import type { Loot } from "../sim/state.ts";
import { outlineMaterial } from "./outline.ts";
import { LAYER } from "./stage.ts";

/** The pictures of what Seven collects: golden pollen, alone or as a clump, and the blue weapon capsule. */
export type LootView = {
  object: Group;
  update: (loot: Loot[], alpha: number, seconds: number) => void;
  dispose: () => void;
};

/** A clump has at most this number of grains. */
const MOST_GRAINS = 4;
/**
 * The places of the grains of a clump, for 1 to 4 grains. The unit is the radius of one grain.
 * The grains touch each other.
 */
const PLACES: [number, number][][] = [
  [[0, 0]],
  [
    [-0.85, 0],
    [0.85, 0],
  ],
  [
    [-0.85, -0.5],
    [0.85, -0.5],
    [0, 0.95],
  ],
  [
    [0, 1.15],
    [-1, 0],
    [1, 0],
    [0, -1.15],
  ],
];
/** A clump turns this number of times per second while it flies. */
const TURNS_PER_SECOND = 0.6;
/** A clump that lies still blinks this number of times per second, until it goes away. */
const BLINKS_PER_SECOND = 7;
/** A capsule leans to the side and swings a little while it sinks. The angles are in radians. */
const CAPSULE_LEAN = 0.5;
const CAPSULE_SWING = 0.3;

export function createLootView(): LootView {
  const object = new Group();
  object.name = "loot";
  object.position.z = LAYER.shots;

  const ball = new SphereGeometry(1, 16, 12);
  // A pill that is a little less than 2 units long.
  const pill = new CapsuleGeometry(0.42, 0.9, 6, 14);
  const band = new CylinderGeometry(0.45, 0.45, 0.24, 14);
  // Gold that is a little brighter than white in its red part: the glow effect makes it shine softly.
  const gold = new MeshBasicMaterial({ color: new Color("#ffcf3a").multiplyScalar(1.7) });
  const shine = new MeshBasicMaterial({ color: "#fff6c4" });
  // Blue is the color of the capsule only. Nothing else in the game uses it.
  const blue = new MeshBasicMaterial({ color: new Color("#2f9bff").multiplyScalar(2.2) });
  const white = new MeshBasicMaterial({ color: "#f2fbff" });
  /** One picture per piece of loot. The list grows when the sim has more pieces. */
  const pictures: { group: Group; grains: Group[]; capsule: Group }[] = [];
  let time = 0;

  const create = () => {
    const group = new Group();
    const grains = Array.from({ length: MOST_GRAINS }, () => {
      const grain = new Group();
      const light = new Mesh(ball, shine);
      // A small light spot at the top left, where the light comes from.
      light.scale.setScalar(0.32);
      light.position.set(-0.35, 0.35, 0.8);
      grain.add(new Mesh(ball, gold), new Mesh(ball, outlineMaterial()), light);
      grain.scale.setScalar(LOOT.radius);
      group.add(grain);
      return grain;
    });
    const capsule = new Group();
    capsule.name = "capsule";
    capsule.add(new Mesh(pill, blue), new Mesh(pill, outlineMaterial()), new Mesh(band, white));
    capsule.scale.setScalar(CAPSULE.radius);
    group.add(capsule);
    object.add(group);
    const picture = { group, grains, capsule };
    pictures.push(picture);
    return picture;
  };

  return {
    object,
    update(loot, alpha, seconds) {
      time += seconds;
      while (pictures.length < loot.length) create();
      pictures.forEach(({ group, grains, capsule }, index) => {
        const piece = loot[index];
        if (piece === undefined) {
          group.visible = false;
          return;
        }
        const blinks = piece.restTicks > 0 && Math.floor(time * BLINKS_PER_SECOND * 2) % 2 === 1;
        group.visible = !blinks;
        group.position.set(
          piece.prevX + (piece.x - piece.prevX) * alpha,
          piece.prevY + (piece.y - piece.prevY) * alpha,
          0,
        );
        capsule.visible = piece.kind === "capsule";
        if (piece.kind === "capsule") {
          group.rotation.z = CAPSULE_LEAN + Math.sin(time * 3 + index) * CAPSULE_SWING;
        } else {
          // Each clump starts at another angle.
          group.rotation.z =
            piece.restTicks > 0 ? 0 : time * TURNS_PER_SECOND * 2 * Math.PI + index;
        }
        const places = piece.kind === "pollen" ? (PLACES[piece.grains - 1] ?? []) : [];
        grains.forEach((grain, grainIndex) => {
          const place = places[grainIndex];
          grain.visible = place !== undefined;
          if (place !== undefined) {
            grain.position.set(place[0] * LOOT.radius, place[1] * LOOT.radius, 0);
          }
        });
      });
    },
    dispose() {
      ball.dispose();
      pill.dispose();
      band.dispose();
      gold.dispose();
      shine.dispose();
      blue.dispose();
      white.dispose();
    },
  };
}
