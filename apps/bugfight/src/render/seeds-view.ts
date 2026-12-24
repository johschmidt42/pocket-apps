import {
  AdditiveBlending,
  type BufferGeometry,
  Color,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
  Vector2,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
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
  outline: Mesh;
  halo: Mesh;
  trail: Mesh;
  /** The hot yellow middle of a trail of flame. */
  core: Mesh;
  shine: Mesh;
};

/** A trail behind a stone, in radii of the stone. */
type Trail = { color: Color; length: number; width: number; opacity: number };

/** The look of a stone: its body color, its halo and trails (or none), and the shine of a drop. */
type Look = {
  body: Color;
  halo: { color: Color; size: number; opacity: number } | null;
  trail: Trail | null;
  core: Trail | null;
  shine: boolean;
};

/** The color of a plain cherry stone: pale. */
const PALE = new Color("#f3d39a");

/**
 * The first layer of a stone is its kind: the player knows it by its SHAPE, also in flames. A plain stone is an egg, a
 * piercing stone a long spike, a splitting stone two halves with a dark gap, a splinter one slim half. `wide` and `long` are
 * its size in radii, `flames` the number of its trails: a splitting stone pulls one behind each half.
 */
const SHAPES: Record<Seed["kind"], { wide: number; long: number; flames: 1 | 2; body: Color }> = {
  stone: { wide: 0.8, long: 1.5, flames: 1, body: PALE },
  // A red-brown cherry stone with a point: the player sees that it goes through.
  piercer: { wide: 0.9, long: 2.5, flames: 1, body: new Color("#d9784a") },
  splitter: { wide: 1.15, long: 1.45, flames: 2, body: PALE },
  splinter: { wide: 0.75, long: 1.7, flames: 1, body: PALE },
};

/**
 * The second layer is the coating: the player knows it by its COLOR, on each shape. Chili makes a stone red-hot, in a
 * trail of flame with a yellow middle. Resin makes it a golden drop with a bright shine and a short golden tail.
 */
const COATS: Record<NonNullable<Seed["coat"]>, Look> = {
  chili: {
    body: new Color("#ff6a32").multiplyScalar(1.7),
    halo: { color: new Color("#ff5a14"), size: 5.4, opacity: 0.55 },
    trail: { color: new Color("#ff3d0c").multiplyScalar(1.8), length: 11, width: 3, opacity: 1 },
    core: { color: new Color("#ffd25a").multiplyScalar(2), length: 6, width: 1.4, opacity: 1 },
    shine: false,
  },
  resin: {
    body: new Color("#f0a830"),
    halo: { color: new Color("#ffc24a"), size: 3.4, opacity: 0.35 },
    trail: { color: new Color("#f5b840"), length: 4.2, width: 1.5, opacity: 0.5 },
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

/** A power shot of the long barrel: a golden stone with a bright glow and a long tail. */
const POWER: Pick<Look, "halo" | "trail"> = {
  halo: { color: new Color("#ffc83a"), size: 5.4, opacity: 0.95 },
  trail: { color: new Color("#ffd860").multiplyScalar(1.4), length: 11, width: 1.8, opacity: 1 },
};

/** The big stone of the drawn shot (`SeedTrigger` "drawn"): a wide soft ivory glow and a broad short tail. A power shot is gold. */
const DRAWN: Pick<Look, "halo" | "trail"> = {
  halo: { color: new Color("#ffeec2"), size: 4.2, opacity: 0.8 },
  trail: { color: new Color("#fff0c8"), length: 6, width: 2.1, opacity: 0.85 },
};

/** The stones of the rapid fire get a thin amber tail while the gun is warm: longer with the warmth, with a weak halo. */
function warmOf(heat: number): Pick<Look, "halo" | "trail"> {
  return {
    halo: { color: new Color("#ff9a3c"), size: 2.8, opacity: 0.15 + 0.25 * heat },
    trail: {
      color: new Color("#ffa040"),
      length: 2.5 + 4 * heat,
      width: 1.1,
      opacity: 0.25 + 0.45 * heat,
    },
  };
}

/**
 * A stone that the rubber ring (a talisman) sent back: smaller, with a light blue glow and no flame. A red stone that comes down
 * looks as a danger.
 */
const BACK: Pick<Look, "halo" | "trail" | "core"> = {
  halo: { color: new Color("#8fdcff"), size: 4, opacity: 0.6 },
  trail: { color: new Color("#7fd4ff"), length: 5, width: 1.3, opacity: 0.6 },
  core: null,
};
const BACK_SIZE = 0.82;
/** A stone of the whirl spring looks larger by this factor. Its hit area stays the same. */
const SPUN_SIZE = 1.6;

/** A shot of the little firefly: a small ball of warm light with a short tail. */
const FRIEND: Look = {
  body: new Color("#fff0a0").multiplyScalar(1.8),
  halo: { color: new Color("#ffd24a"), size: 5.5, opacity: 0.7 },
  trail: { color: new Color("#ffcf5a"), length: 6, width: 1.6, opacity: 0.7 },
  core: null,
  shine: false,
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
 * The look of a stone: the color of its kind or of its coating, and what the drum adds to it. The flame of the chili stays,
 * but not behind a stone that came back.
 */
function lookOf({ kind, coat, finale, glow, back, drawn }: Seed): Look {
  const plain = { body: SHAPES[kind].body, halo: null, trail: null, core: null, shine: false };
  const look: Look = coat === undefined ? plain : COATS[coat];
  if (back === true) return { ...look, ...BACK };
  if (finale) return { ...look, ...FINALE, trail: look.trail ?? FINALE.trail };
  if (drawn === true) return { ...look, ...DRAWN, trail: look.trail ?? DRAWN.trail };
  if (glow === undefined) return look;
  if (glow.kind === "friend") return FRIEND;
  if (glow.kind === "power") return { ...look, ...POWER };
  if (glow.kind === "warm") {
    // The coating keeps its own light: the warmth is only for a plain stone.
    const { halo, trail } = warmOf(glow.heat);
    return { ...look, halo: look.halo ?? halo, trail: look.trail ?? trail };
  }
  const { halo, trail } = glow.kind === "fresh" ? FRESH : emberOf(glow.heat);
  return { ...look, halo, trail: look.trail ?? trail };
}

/** The outline of a spike from its foot to its point, at its right side: round below, and a long straight point. */
const SPIKE = [
  new Vector2(0, -1),
  new Vector2(0.55, -0.88),
  new Vector2(0.9, -0.6),
  new Vector2(1, -0.3),
  new Vector2(0.8, 0.12),
  new Vector2(0.42, 0.58),
  new Vector2(0, 1),
];

/** Joins two shapes into one, and frees the two. */
function join(parts: BufferGeometry[]): BufferGeometry {
  const joined = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return joined;
}

/** The shapes of the stones, each about one unit in radius, with its point up. */
function createShapes(): Record<Seed["kind"], BufferGeometry> {
  const slim = () => new SphereGeometry(1, 12, 10).scale(0.5, 1, 0.7);
  /** One half of a split stone: its tip leans out, away from the gap. */
  const half = (side: 1 | -1) =>
    slim()
      .scale(0.84, 1, 1)
      .rotateZ(-side * 0.2)
      .translate(side * 0.56, 0, 0);
  return {
    stone: new SphereGeometry(1, 14, 10),
    piercer: new LatheGeometry(SPIKE, 14),
    splitter: join([half(-1), half(1)]),
    splinter: slim(),
  };
}

/** The plane of a trail, or two slim ones side by side: one behind each half of a splitting stone. */
function createTrails(): Record<1 | 2, BufferGeometry> {
  const slim = (x: number) => new PlaneGeometry(0.62, 1).translate(x, 0, 0);
  return { 1: new PlaneGeometry(1, 1), 2: join([slim(-0.3), slim(0.3)]) };
}

export function createSeedsView(): SeedsView {
  const object = new Group();
  object.name = "seeds";
  object.position.z = LAYER.shots;

  const shapes = createShapes();
  const trails = createTrails();
  const ball = shapes.stone;
  const plane = trails[1];
  const glowTexture = createGlowTexture();
  const flameTexture = createFlameTexture();
  const bodies = new Map(
    [...Object.values(SHAPES), ...Object.values(COATS), FRIEND].map(({ body }) => [
      body,
      new MeshBasicMaterial({ color: body }),
    ]),
  );
  const additive = (map: typeof glowTexture) =>
    new MeshBasicMaterial({
      map,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    });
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
    return { group, shape, body, outline, halo, trail, core, shine: spark };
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
        picture.group.scale.setScalar(
          seed.radius * (seed.back === true ? BACK_SIZE : 1) * (seed.spun === true ? SPUN_SIZE : 1),
        );
        picture.group.rotation.z = -Math.atan2(seed.speedX, seed.speedY);
        const { wide, long, flames } = SHAPES[seed.kind];
        picture.shape.scale.set(wide, long, wide);
        picture.body.geometry = shapes[seed.kind];
        picture.outline.geometry = picture.body.geometry;
        picture.trail.geometry = trails[flames];
        picture.core.geometry = picture.trail.geometry;
        const special = seed.finale ? finaleBody : null;
        picture.body.material = special ?? bodies.get(look.body) ?? picture.body.material;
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
      for (const shape of [...Object.values(shapes), ...Object.values(trails)]) shape.dispose();
      glowTexture.dispose();
      flameTexture.dispose();
      shine.dispose();
      finaleBody.dispose();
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
