import {
  CircleGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type CanvasTexture,
} from "three";
import { SEED_CRACKER } from "../content/enemies.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { LAYER } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";

/**
 * The pile of grains of the seed cracker (`SEED_CRACKER.entrance`): its store in the storerooms of the nest. It lies on
 * the floor at the top of the field, and it comes with the ground in the arrival of the boss fight (as the tree of the
 * big caterpillar). The boss sits on it in its entrance, then it lifts off; the pile stays. It is a heap of painted
 * golden grains: the grains at its middle lie higher (larger, lighter), the grains at its edge lower (smaller, darker),
 * with a soft shade under it.
 */
export type SeedPileView = {
  object: Group;
  /** `show`: true in the fight with the seed cracker. `arrival`: the way of the ground that is still to come. */
  update: (show: boolean, arrival: number) => void;
  dispose: () => void;
};

/** The size of the pile: half its width and half its height on the screen, and its number of grains. */
const PILE = { halfWidth: 250, halfHeight: 120, grains: 190, grainLength: 32 };

/** Paints one grain: a golden oval, lit at the top left, with a dark crease and a small shine. */
function paintGrain(context: CanvasRenderingContext2D): void {
  const width = 64;
  const height = 96;
  const gradient = context.createRadialGradient(24, 34, 4, 32, 48, 46);
  gradient.addColorStop(0, "#f6d58a");
  gradient.addColorStop(0.55, "#d9a955");
  gradient.addColorStop(1, "#7a4c1c");
  context.fillStyle = gradient;
  context.strokeStyle = "#3e2410";
  context.lineWidth = 3;
  context.beginPath();
  context.ellipse(width / 2, height / 2, 26, 42, 0, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.strokeStyle = "rgba(90, 52, 20, 0.85)";
  context.lineWidth = 3.5;
  context.beginPath();
  context.moveTo(width / 2, 14);
  context.quadraticCurveTo(width / 2 + 4, height / 2, width / 2, height - 14);
  context.stroke();
  context.fillStyle = "rgba(255, 244, 205, 0.8)";
  context.beginPath();
  context.ellipse(22, 30, 5, 10, -0.3, 0, Math.PI * 2);
  context.fill();
}

export function createSeedPileView(): SeedPileView {
  const object = new Group();
  object.name = "seed-pile";
  object.position.z = LAYER.mark - 5;
  object.visible = false;
  const texture: CanvasTexture = canvasTexture(64, 96, paintGrain);
  const plane = new PlaneGeometry(1, 1.5);
  const disc = new CircleGeometry(1, 40);
  const shade = new MeshBasicMaterial({
    color: "#000000",
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const shadow = new Mesh(disc, shade);
  shadow.scale.set(PILE.halfWidth * 1.15, PILE.halfHeight * 1.05, 1);
  shadow.position.set(0, -12, -2);
  object.add(shadow);
  /** The grains, from the edge of the pile to its middle: the higher grains lie over the lower ones. */
  const materials: MeshBasicMaterial[] = [];
  const random = cosmeticRandom(41);
  const places = Array.from({ length: PILE.grains }, () => {
    const angle = random() * Math.PI * 2;
    const reach = Math.sqrt(random());
    return { angle, reach, turn: random() * Math.PI * 2, size: 0.85 + 0.3 * random() };
  }).sort((a, b) => b.reach - a.reach);
  places.forEach(({ angle, reach, turn, size }, index) => {
    // Its height on the pile: 1 at the middle, 0 at the edge. A high grain is larger, lighter and a little higher up.
    const height = 1 - reach * reach;
    const material = new MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      color: new Color().setScalar(0.55 + 0.45 * height),
    });
    materials.push(material);
    const grain = new Mesh(plane, material);
    grain.position.set(
      Math.cos(angle) * reach * PILE.halfWidth,
      Math.sin(angle) * reach * PILE.halfHeight + height * 26,
      index * 0.01,
    );
    grain.rotation.z = turn;
    grain.scale.setScalar(PILE.grainLength * size * (0.8 + 0.35 * height));
    object.add(grain);
  });

  return {
    object,
    update(show, arrival) {
      object.visible = show;
      object.position.set(0, SEED_CRACKER.entrance.pileY - 20 + arrival, LAYER.mark - 5);
    },
    dispose() {
      texture.dispose();
      plane.dispose();
      disc.dispose();
      shade.dispose();
      for (const material of materials) material.dispose();
    },
  };
}
