import {
  AdditiveBlending,
  PlaneGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
} from "three";
import { DROP_KINDS, DROPS, type DropKind } from "../content/drops.ts";
import { LOOT } from "../content/tuning.ts";
import { SPECIAL_WEAPONS, type SpecialWeapon } from "../content/weapons.ts";
import { heartbeat } from "../sim/antqueen.ts";
import type { Loot } from "../sim/state.ts";
import { paintBubble, paintContent } from "./drop-painter.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { outlineMaterial } from "./outline.ts";
import { LAYER } from "./stage.ts";
import { between } from "./between.ts";

/**
 * The pictures of what Seven collects: golden pollen, alone or as a clump, and the drops (`content/drops.ts`). A drop
 * floats in a soap bubble with a soft halo (`drop-painter.ts`): what it holds shows in it. A charge shows the special
 * weapon of Seven (`special`).
 */
export type LootView = {
  object: Group;
  /** `turn`: the angle at which the pictures in the bubbles stand upright on the screen. */
  update: (
    loot: Loot[],
    alpha: number,
    seconds: number,
    special: SpecialWeapon,
    turn?: number,
  ) => void;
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
/** The bubble wobbles a little, this many times per second: a soap film is soft. */
const WOBBLES_PER_SECOND = 1.3;
/** The halo around the bubble: a soft glow, its radius in units of the bubble, its light and its pulse. */
const HALO_SIZE = 1.9;
const HALO_OPACITY = 0.55;
const HALO_PULSE = 0.2;
/** What a bubble holds is this part of the bubble. */
const CONTENT_SIZE = 0.62;
/**
 * The heart of an end boss fills its bubble (`content`) and floats over the film, so that its red is clear. It beats: two
 * short thumps each `seconds`, and it grows by `beat`. Its halo is golden and larger.
 */
const HEART = { content: 0.92, beat: 0.16, seconds: 0.9, halo: "#ffc24a", haloSize: 2.6 };
/** The bubble is this much larger than the area where Seven catches it: it must stand out, as the capsule did. */
const BUBBLE_SIZE = 1.5;

/** The key of the picture of what a drop holds: a charge has one picture for each special weapon. */
type ContentKey = Exclude<DropKind, "charge"> | `charge-${SpecialWeapon}`;

function contentKey(kind: DropKind, special: SpecialWeapon): ContentKey {
  return kind === "charge" ? `charge-${special}` : kind;
}

export function createLootView(): LootView {
  const object = new Group();
  object.name = "loot";
  object.position.z = LAYER.shots;

  const ball = new SphereGeometry(1, 16, 12);
  // Gold that is a little brighter than white in its red part: the glow effect makes it shine softly.
  const gold = new MeshBasicMaterial({ color: new Color("#ffcf3a").multiplyScalar(1.7) });
  const shine = new MeshBasicMaterial({ color: "#fff6c4" });
  // The bubble, its halo and what it holds: flat pictures that look to the camera.
  const plane = new PlaneGeometry(2, 2);
  const glowTexture = createGlowTexture();
  const haloMaterial = new MeshBasicMaterial({
    map: glowTexture,
    color: new Color("#b8ecff"),
    transparent: true,
    opacity: HALO_OPACITY,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const heartHalo = haloMaterial.clone();
  heartHalo.color.set(HEART.halo);
  const bubbleTexture = paintBubble();
  const bubbleMaterial = new MeshBasicMaterial({
    map: bubbleTexture,
    transparent: true,
    depthWrite: false,
  });
  const contents = new Map<ContentKey, MeshBasicMaterial>();
  for (const kind of DROP_KINDS) {
    for (const special of SPECIAL_WEAPONS) {
      const key = contentKey(kind, special);
      if (contents.has(key)) continue;
      contents.set(
        key,
        new MeshBasicMaterial({
          map: paintContent(kind, special),
          transparent: true,
          depthWrite: false,
        }),
      );
    }
  }
  /** One picture per piece of loot. The list grows when the sim has more pieces. */
  const pictures: { group: Group; grains: Group[]; drop: Group; glow: Mesh; content: Mesh }[] = [];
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
    const drop = new Group();
    drop.name = "drop";
    // The halo behind, what it holds in the middle, and the clear bubble over it.
    const glow = new Mesh(plane, haloMaterial);
    glow.name = "halo";
    glow.scale.setScalar(HALO_SIZE);
    glow.position.z = -1.2;
    const content = new Mesh(plane, contents.get("rush"));
    content.name = "content";
    content.scale.setScalar(CONTENT_SIZE);
    const bubble = new Mesh(plane, bubbleMaterial);
    bubble.name = "bubble";
    bubble.position.z = 0.5;
    drop.add(glow, content, bubble);
    drop.scale.setScalar(DROPS.radius * BUBBLE_SIZE);
    group.add(drop);
    object.add(group);
    const picture = { group, grains, drop, glow, content };
    pictures.push(picture);
    return picture;
  };

  return {
    object,
    update(loot, alpha, seconds, special, turn = 0) {
      time += seconds;
      while (pictures.length < loot.length) create();
      pictures.forEach(({ group, grains, drop, glow, content }, index) => {
        const piece = loot[index];
        if (piece === undefined) {
          group.visible = false;
          return;
        }
        const resting = piece.kind === "pollen" && piece.restTicks > 0;
        // The pollen of a boss does not go away: it does not blink.
        const goes = resting && piece.stays !== true;
        const blinks = goes && Math.floor(time * BLINKS_PER_SECOND * 2) % 2 === 1;
        group.visible = !blinks;
        const at = between(piece, alpha);
        group.position.set(at.x, at.y, 0);
        drop.visible = piece.kind === "drop";
        if (piece.kind === "drop") {
          group.rotation.z = turn;
          content.material = contents.get(contentKey(piece.drop, special)) ?? content.material;
          // A soft film: the bubble gets a little wider and a little less high, and back.
          const wave = Math.sin((time + index * 0.37) * WOBBLES_PER_SECOND * 2 * Math.PI);
          const size = piece.radius * BUBBLE_SIZE;
          const isHeart = piece.drop === "heart";
          glow.material = isHeart ? heartHalo : haloMaterial;
          const beats = isHeart || piece.drop === "little-heart";
          const beat = beats ? HEART.beat * heartbeat((time / HEART.seconds) % 1) : 0;
          content.scale.setScalar((isHeart ? HEART.content : CONTENT_SIZE) * (1 + beat));
          content.position.z = isHeart ? 0.8 : 0;
          glow.scale.setScalar(isHeart ? HEART.haloSize : HALO_SIZE);
          drop.scale.set(size * (1 + 0.04 * wave), size * (1 - 0.04 * wave), size);
          haloMaterial.opacity = HALO_OPACITY * (1 + HALO_PULSE * wave);
        } else {
          // Each clump starts at another angle.
          group.rotation.z = resting ? 0 : time * TURNS_PER_SECOND * 2 * Math.PI + index;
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
      plane.dispose();
      gold.dispose();
      shine.dispose();
      glowTexture.dispose();
      haloMaterial.dispose();
      heartHalo.dispose();
      bubbleTexture.dispose();
      bubbleMaterial.dispose();
      for (const material of contents.values()) {
        material.map?.dispose();
        material.dispose();
      }
    },
  };
}
