import {
  AdditiveBlending,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
} from "three";
import type { Seed } from "../sim/state.ts";
import { between } from "./between.ts";
import { createFlameTexture } from "./flame-texture.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { outlineMaterial } from "./outline.ts";
import { LAYER } from "./stage.ts";

/** The pictures of the cherry stones that Seven shoots. */
export type SeedsView = {
  object: Group;
  update: (seeds: Seed[], alpha: number) => void;
  dispose: () => void;
};

/** One picture of a stone: its body with its outline, and the glow, the trail and the shine that some kinds have. */
type Picture = {
  group: Group;
  shape: Group;
  body: Mesh;
  halo: Mesh;
  trail: Mesh;
  shine: Mesh;
};

/**
 * The look of each kind of stone: its body color, its length (to its width), and its halo and trail (or none). A
 * chili stone glows red-hot and pulls a trail of flame; a resin stone is a golden drop with a bright shine and a short
 * golden tail.
 */
const LOOKS: Record<
  Seed["kind"],
  {
    body: Color;
    length: number;
    halo: { color: Color; size: number; opacity: number } | null;
    trail: { color: Color; length: number; width: number; opacity: number } | null;
    shine: boolean;
  }
> = {
  stone: { body: new Color("#f3d39a"), length: 1.5, halo: null, trail: null, shine: false },
  splitter: { body: new Color("#f3d39a"), length: 1.5, halo: null, trail: null, shine: false },
  splinter: { body: new Color("#f3d39a"), length: 1.5, halo: null, trail: null, shine: false },
  // A piercing stone is a red-brown cherry stone with a point: the player sees that it goes through.
  piercer: { body: new Color("#d9784a"), length: 2, halo: null, trail: null, shine: false },
  chili: {
    body: new Color("#ff5a1f").multiplyScalar(1.7),
    length: 1.6,
    halo: { color: new Color("#ff6a1a"), size: 4.2, opacity: 0.7 },
    trail: {
      color: new Color("#ff4a12").multiplyScalar(1.5),
      length: 7,
      width: 2.2,
      opacity: 0.85,
    },
    shine: false,
  },
  resin: {
    body: new Color("#f0a830"),
    length: 1.7,
    halo: { color: new Color("#ffc24a"), size: 3, opacity: 0.35 },
    trail: { color: new Color("#f5b840"), length: 3.2, width: 1.3, opacity: 0.45 },
    shine: true,
  },
};

export function createSeedsView(): SeedsView {
  const object = new Group();
  object.name = "seeds";
  object.position.z = LAYER.shots;

  const ball = new SphereGeometry(1, 14, 10);
  const plane = new PlaneGeometry(1, 1);
  const glowTexture = createGlowTexture();
  const flameTexture = createFlameTexture();
  const bodies = new Map(
    Object.entries(LOOKS).map(([kind, look]) => [
      kind,
      new MeshBasicMaterial({ color: look.body }),
    ]),
  );
  const additive = (map: typeof glowTexture) =>
    new MeshBasicMaterial({
      map,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    });
  const shine = new MeshBasicMaterial({ color: new Color("#fffbe8").multiplyScalar(1.4) });
  const pictures: Picture[] = [];

  const create = (): Picture => {
    const group = new Group();
    const shape = new Group();
    const body = new Mesh(ball);
    const outline = new Mesh(ball, outlineMaterial());
    const spark = new Mesh(ball, shine);
    // The shine of a drop: a small bright spot at the top left of its front.
    spark.position.set(-0.35, 0.45, 0.6);
    spark.scale.setScalar(0.28);
    shape.add(body, outline, spark);
    const halo = new Mesh(plane, additive(glowTexture));
    halo.position.z = -1;
    // The trail lies behind the stone: its foot at the stone, its tip back on its way.
    const trail = new Mesh(plane, additive(flameTexture));
    trail.rotation.z = Math.PI;
    trail.position.z = -0.5;
    group.add(halo, trail, shape);
    object.add(group);
    return { group, shape, body, halo, trail, shine: spark };
  };

  return {
    object,
    update(seeds, alpha) {
      while (pictures.length < seeds.length) pictures.push(create());
      pictures.forEach((picture, index) => {
        const seed = seeds[index];
        picture.group.visible = seed !== undefined;
        if (seed === undefined) return;
        const look = LOOKS[seed.kind];
        const at = between(seed, alpha);
        picture.group.position.set(at.x, at.y, 0);
        picture.group.scale.setScalar(seed.radius);
        picture.group.rotation.z = -Math.atan2(seed.speedX, seed.speedY);
        // A stone is longer than it is wide, in the direction of its flight.
        picture.shape.scale.set(0.8, look.length, 0.8);
        picture.body.material = bodies.get(seed.kind) ?? picture.body.material;
        picture.shine.visible = look.shine;
        // The flame flickers on its way: its beat comes from the place of the stone.
        const flicker = 1 + 0.18 * Math.sin(at.y * 0.09 + at.x * 0.05);
        picture.halo.visible = look.halo !== null;
        if (look.halo !== null) {
          picture.halo.scale.setScalar(look.halo.size * flicker);
          setColor(picture.halo, look.halo.color, look.halo.opacity);
        }
        picture.trail.visible = look.trail !== null;
        if (look.trail !== null) {
          const length = look.trail.length * flicker;
          picture.trail.scale.set(look.trail.width, length, 1);
          picture.trail.position.y = -length * 0.42;
          setColor(picture.trail, look.trail.color, look.trail.opacity);
        }
      });
    },
    dispose() {
      ball.dispose();
      plane.dispose();
      glowTexture.dispose();
      flameTexture.dispose();
      shine.dispose();
      for (const material of bodies.values()) material.dispose();
      for (const { halo, trail } of pictures) {
        for (const mesh of [halo, trail]) {
          if (mesh.material instanceof MeshBasicMaterial) mesh.material.dispose();
        }
      }
    },
  };
}

/** Gives the glow or the trail of a stone its color and its opacity. */
function setColor(mesh: Mesh, color: Color, opacity: number): void {
  if (!(mesh.material instanceof MeshBasicMaterial)) return;
  mesh.material.color.copy(color);
  mesh.material.opacity = opacity;
}
