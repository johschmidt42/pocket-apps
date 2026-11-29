import {
  AdditiveBlending,
  BoxGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
} from "three";
import { CAPSULE, LOOT } from "../content/tuning.ts";
import type { Loot } from "../sim/state.ts";
import { outlineMaterial } from "./outline.ts";
import { LAYER } from "./stage.ts";

/**
 * The pictures of what Seven collects: golden pollen, alone or as a clump, and the weapon capsule. The capsule
 * is a blue, glowing dewdrop with a white arrow up in it: it makes the weapons stronger.
 */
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
/** The dewdrop swings a little while it sinks (radians), and it pulses this many times per second. */
const DROP_SWING = 0.15;
const DROP_PULSES_PER_SECOND = 2.5;
/**
 * The circles of the halo around the dewdrop: their size (in units of the drop) and their light. The small
 * circles lie on the large ones and add up: the halo is brightest at the drop and fades to its edge.
 */
const HALO = [
  { size: 2, opacity: 0.06 },
  { size: 1.65, opacity: 0.08 },
  { size: 1.35, opacity: 0.11 },
  { size: 1.1, opacity: 0.15 },
];
/** The dewdrop is this much larger than the hit area of the capsule: it must stand out. */
const DROP_SIZE = 1.5;

export function createLootView(): LootView {
  const object = new Group();
  object.name = "loot";
  object.position.z = LAYER.shots;

  const ball = new SphereGeometry(1, 16, 12);
  // The dewdrop: a round body and a pointed top. Its unit is the radius of the capsule.
  const dropTop = new ConeGeometry(0.72, 1.05, 16, 1, true);
  // One arm of the arrow up.
  const arm = new BoxGeometry(0.16, 0.62, 0.1);
  // Gold that is a little brighter than white in its red part: the glow effect makes it shine softly.
  const gold = new MeshBasicMaterial({ color: new Color("#ffcf3a").multiplyScalar(1.7) });
  const shine = new MeshBasicMaterial({ color: "#fff6c4" });
  // Blue is the color of the capsule only. Nothing else in the game uses it.
  const blue = new MeshBasicMaterial({ color: new Color("#2f9bff").multiplyScalar(2.2) });
  const white = new MeshBasicMaterial({ color: "#f2fbff" });
  // The halo of the drop: circles of light that add to the picture behind it. Together they fade to the edge.
  const halo = new CircleGeometry(1, 32);
  const haloMaterials = HALO.map(
    ({ opacity }) =>
      new MeshBasicMaterial({
        color: new Color("#5fb8ff"),
        transparent: true,
        opacity,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
  );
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
    // The body of the drop, and its pointed top.
    const body = new Mesh(ball, blue);
    body.scale.setScalar(0.8);
    body.position.y = -0.2;
    const bodyLine = new Mesh(ball, outlineMaterial());
    bodyLine.scale.setScalar(0.8);
    bodyLine.position.y = -0.2;
    const top = new Mesh(dropTop, blue);
    top.position.y = 0.6;
    const topLine = new Mesh(dropTop, outlineMaterial());
    topLine.position.y = 0.6;
    // A light spot at the top left, and the arrow up in front.
    const light = new Mesh(ball, white);
    light.scale.setScalar(0.17);
    light.position.set(-0.32, 0.12, 0.75);
    const left = new Mesh(arm, white);
    left.position.set(-0.17, -0.2, 0.85);
    left.rotation.z = -0.75;
    const right = new Mesh(arm, white);
    right.position.set(0.17, -0.2, 0.85);
    right.rotation.z = 0.75;
    // The halo lies behind the drop.
    const glow = new Group();
    glow.name = "halo";
    HALO.forEach(({ size }, ring) => {
      const disc = new Mesh(halo, haloMaterials[ring]);
      disc.scale.setScalar(size);
      disc.position.z = -1.2;
      glow.add(disc);
    });
    capsule.add(glow, body, bodyLine, top, topLine, light, left, right);
    capsule.scale.setScalar(CAPSULE.radius * DROP_SIZE);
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
          group.rotation.z = Math.sin(time * 3 + index) * DROP_SWING;
          const wave = Math.sin(time * DROP_PULSES_PER_SECOND * 2 * Math.PI);
          capsule.scale.setScalar(CAPSULE.radius * DROP_SIZE * (1 + 0.08 * wave));
          // The halo breathes more than the drop: it grows and gets brighter with each pulse.
          const halo = capsule.getObjectByName("halo");
          halo?.scale.setScalar(1 + 0.15 * wave);
          haloMaterials.forEach((material, ring) => {
            material.opacity = (HALO[ring]?.opacity ?? 0) * (1 + 0.6 * wave);
          });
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
      dropTop.dispose();
      arm.dispose();
      gold.dispose();
      shine.dispose();
      blue.dispose();
      white.dispose();
      halo.dispose();
      for (const material of haloMaterials) material.dispose();
    },
  };
}
