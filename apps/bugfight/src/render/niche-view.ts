import {
  AdditiveBlending,
  CanvasTexture,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { context2d } from "./paint-canvas.ts";
import { LANTERN, NICHE_REACH, paintNiche } from "./niche-painter.ts";
import { LAYER } from "./stage.ts";

/**
 * The workshop of the ant nest in the picture (`niche-painter.ts`): the painted niche in the wall, on the floor of the
 * tunnels, and the flickering light of the lantern over the haze. The sister of the mechanic stands in the mouth of
 * the niche: `shop-view.ts` puts her there.
 */
export type NicheView = {
  object: Group;
  /** Puts the niche with its mouth at `shop`, `left` field units further up: it comes with the ground. */
  place: (shop: { x: number; y: number }, left: number) => { x: number; y: number; scale: number };
  /** Moves the flicker of the lantern on. `time` is the time of the scene in seconds. */
  update: (time: number) => void;
  dispose: () => void;
};

/**
 * The sister stands on the floor, not on a high deck, but she is as large as Seven: a part of her looks as an ant,
 * and an ant of the nest is large.
 */
const SISTER_SIZE = 1.3;

/** The picture has this many pixels for each field unit. */
const PIXELS_PER_UNIT = 1.25;

/** The light of the lantern: its radius on the floor, how bright it is, and how much and how fast it flickers. */
const LIGHT = { radius: 95, strength: 0.22, flicker: 0.05, speed: [7.3, 11.9] as const };

/** The painted niche as a plane: its origin is the mouth of the niche. */
function createPicture(): { mesh: Mesh; material: MeshBasicMaterial; texture: CanvasTexture } {
  const { left, right, up, down } = NICHE_REACH;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((left + right) * PIXELS_PER_UNIT);
  canvas.height = Math.round((up + down) * PIXELS_PER_UNIT);
  const context = context2d(canvas);
  context.scale(PIXELS_PER_UNIT, PIXELS_PER_UNIT);
  context.translate(left, up);
  paintNiche(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
  const mesh = new Mesh(new PlaneGeometry(left + right, up + down), material);
  mesh.name = "niche";
  // The plane has its middle at its origin: the mouth is `left` from its left edge and `up` from its top edge (the
  // picture has y down, the field y up).
  mesh.position.set((right - left) / 2, (up - down) / 2, LAYER.niche);
  return { mesh, material, texture };
}

/** A soft round light: white in its middle, and nothing at its edge. */
function softLight(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = context2d(canvas);
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.45, "rgba(255, 255, 255, 0.45)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

export function createNicheView(): NicheView {
  const object = new Group();
  object.name = "workshop-niche";
  const picture = createPicture();
  const lightTexture = softLight();
  const lightMaterial = new MeshBasicMaterial({
    map: lightTexture,
    color: "#ffd27a",
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    opacity: LIGHT.strength,
  });
  const light = new Mesh(new PlaneGeometry(2 * LIGHT.radius, 2 * LIGHT.radius), lightMaterial);
  light.name = "lantern-light";
  // Over the haze: the light shines in the dark tunnel.
  light.position.set(LANTERN.x, -LANTERN.y, LAYER.mark);
  object.add(picture.mesh, light);

  return {
    object,
    place(shop, left) {
      object.position.set(shop.x, shop.y + left, 0);
      return { x: shop.x, y: shop.y + left, scale: SISTER_SIZE };
    },
    update(time) {
      const [slow, fast] = LIGHT.speed;
      lightMaterial.opacity =
        LIGHT.strength +
        LIGHT.flicker * (Math.sin(time * slow) * 0.6 + Math.sin(time * fast) * 0.4);
    },
    dispose() {
      picture.mesh.geometry.dispose();
      picture.material.dispose();
      picture.texture.dispose();
      light.geometry.dispose();
      lightMaterial.dispose();
      lightTexture.dispose();
    },
  };
}
