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

/** One picture of a stone: its body with its outline, and the glow, the trails and the shine that some kinds have. */
type Picture = {
  group: Group;
  shape: Group;
  body: Mesh;
  halo: Mesh;
  trail: Mesh;
  /** The hot yellow middle of a trail of flame. */
  core: Mesh;
  shine: Mesh;
};

/** A trail behind a stone, in radii of the stone. */
type Trail = { color: Color; length: number; width: number; opacity: number };

/** The look of a kind of stone: its body color, its length (to its width), its halo and trails (or none). */
type Look = {
  body: Color;
  length: number;
  halo: { color: Color; size: number; opacity: number } | null;
  trail: Trail | null;
  core: Trail | null;
  shine: boolean;
};

/** A plain cherry stone: pale, with no glow and no trail. */
const PLAIN: Look = {
  body: new Color("#f3d39a"),
  length: 1.5,
  halo: null,
  trail: null,
  core: null,
  shine: false,
};

/**
 * The look of each kind of stone. A chili stone is a small fireball: a hot body, a wide glow, and a long trail of flame
 * with a yellow middle. A resin stone is a golden drop with a bright shine and a short golden tail.
 */
const LOOKS: Record<Seed["kind"], Look> = {
  stone: PLAIN,
  splitter: PLAIN,
  splinter: PLAIN,
  // A piercing stone is a red-brown cherry stone with a point: the player sees that it goes through.
  piercer: { ...PLAIN, body: new Color("#d9784a"), length: 2 },
  chili: {
    body: new Color("#ffb070").multiplyScalar(2.2),
    length: 1.6,
    halo: { color: new Color("#ff5a14"), size: 7, opacity: 0.9 },
    trail: { color: new Color("#ff3d0c").multiplyScalar(1.8), length: 13, width: 3.4, opacity: 1 },
    core: { color: new Color("#ffd25a").multiplyScalar(2), length: 7, width: 1.6, opacity: 1 },
    shine: false,
  },
  resin: {
    body: new Color("#f0a830"),
    length: 1.7,
    halo: { color: new Color("#ffc24a"), size: 3, opacity: 0.35 },
    trail: { color: new Color("#f5b840"), length: 3.2, width: 1.3, opacity: 0.45 },
    core: null,
    shine: true,
  },
};

/** A blast stone of the finale drum: a big glowing red-gold stone with a wide glow and a trail of fire. */
const FINALE: Pick<Look, "body" | "halo" | "trail"> = {
  body: new Color("#ffcf6a").multiplyScalar(2),
  halo: { color: new Color("#ff8a1c"), size: 5, opacity: 0.9 },
  trail: { color: new Color("#ff5a14").multiplyScalar(1.6), length: 8, width: 2.2, opacity: 1 },
};

/** The light blue glow and tail of a stone that came back to the refill drum: light blue things help Seven. */
const FRESH: Pick<Look, "halo" | "trail"> = {
  halo: { color: new Color("#8fdcff"), size: 4.6, opacity: 0.75 },
  trail: { color: new Color("#7fd4ff"), length: 6.5, width: 1.5, opacity: 0.8 },
};

/** A river pearl (a talisman): a white ball with a wide cold shine, a bright spot and a short tail of light. */
const PEARL: Look = {
  body: new Color("#f7f4ff").multiplyScalar(1.5),
  length: 1,
  halo: { color: new Color("#b9c9ff"), size: 5.2, opacity: 0.85 },
  trail: { color: new Color("#dfe6ff"), length: 6, width: 1.9, opacity: 0.75 },
  core: null,
  shine: true,
};

/** The last stones of the finale drum before its blast stones glow like embers: more with each shot. */
function emberOf(heat: number): Pick<Look, "halo" | "trail"> {
  return {
    halo: { color: new Color("#ff6a1c"), size: 2.6 + 2 * heat, opacity: 0.3 + 0.5 * heat },
    trail: {
      color: new Color("#ff4a12"),
      length: 3 + 4 * heat,
      width: 1.5,
      opacity: 0.3 + 0.6 * heat,
    },
  };
}

/**
 * The look of a stone: of its kind, and what the drum and the river pearl add to it. The flame of a chili stone stays, also
 * behind a pearl.
 */
function lookOf({ kind, finale, glow, pearl }: Seed): Look {
  const look = LOOKS[kind];
  if (pearl === true) return { ...PEARL, trail: look.trail ?? PEARL.trail, core: look.core };
  if (finale) return { ...look, ...FINALE, trail: look.trail ?? FINALE.trail };
  if (glow === undefined) return look;
  const { halo, trail } = glow.kind === "fresh" ? FRESH : emberOf(glow.heat);
  return { ...look, halo, trail: look.trail ?? trail };
}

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
  const pearlBody = new MeshBasicMaterial({ color: PEARL.body });
  const finaleBody = new MeshBasicMaterial({ color: FINALE.body });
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
    const core = new Mesh(plane, additive(flameTexture));
    core.rotation.z = Math.PI;
    core.position.z = -0.4;
    group.add(halo, trail, shape, core);
    object.add(group);
    return { group, shape, body, halo, trail, core, shine: spark };
  };

  return {
    object,
    update(seeds, alpha) {
      while (pictures.length < seeds.length) pictures.push(create());
      pictures.forEach((picture, index) => {
        const seed = seeds[index];
        picture.group.visible = seed !== undefined;
        if (seed === undefined) return;
        const look = lookOf(seed);
        const at = between(seed, alpha);
        picture.group.position.set(at.x, at.y, 0);
        picture.group.scale.setScalar(seed.radius);
        picture.group.rotation.z = -Math.atan2(seed.speedX, seed.speedY);
        // A stone is longer than it is wide, in the direction of its flight.
        const width = seed.pearl === true ? 1 : 0.8;
        picture.shape.scale.set(width, look.length, width);
        const special = seed.finale ? finaleBody : seed.pearl === true ? pearlBody : null;
        picture.body.material = special ?? bodies.get(seed.kind) ?? picture.body.material;
        picture.shine.visible = look.shine;
        // The flame flickers on its way: its beat comes from the place of the stone.
        const flicker = 1 + 0.18 * Math.sin(at.y * 0.09 + at.x * 0.05);
        picture.halo.visible = look.halo !== null;
        if (look.halo !== null) {
          picture.halo.scale.setScalar(look.halo.size * flicker);
          setColor(picture.halo, look.halo.color, look.halo.opacity);
        }
        showTrail(picture.trail, look.trail, flicker);
        showTrail(picture.core, look.core, 2 - flicker);
      });
    },
    dispose() {
      ball.dispose();
      plane.dispose();
      glowTexture.dispose();
      flameTexture.dispose();
      shine.dispose();
      finaleBody.dispose();
      pearlBody.dispose();
      for (const material of bodies.values()) material.dispose();
      for (const { halo, trail, core } of pictures) {
        for (const mesh of [halo, trail, core]) {
          if (mesh.material instanceof MeshBasicMaterial) mesh.material.dispose();
        }
      }
    },
  };
}

/** Shows a trail behind a stone (its foot at the stone), or hides it. `flicker` makes it longer or shorter. */
function showTrail(mesh: Mesh, trail: Trail | null, flicker: number): void {
  mesh.visible = trail !== null;
  if (trail === null) return;
  const length = trail.length * flicker;
  mesh.scale.set(trail.width, length, 1);
  mesh.position.y = -length * 0.42;
  setColor(mesh, trail.color, trail.opacity);
}

/** Gives the glow or the trail of a stone its color and its opacity. */
function setColor(mesh: Mesh, color: Color, opacity: number): void {
  if (!(mesh.material instanceof MeshBasicMaterial)) return;
  mesh.material.color.copy(color);
  mesh.material.opacity = opacity;
}
