import {
  type BufferGeometry,
  type CanvasTexture,
  CircleGeometry,
  type Color,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  Vector3,
} from "three";
import { VISIT } from "../sim/lesson.ts";
import { traceRounded } from "./picnic-things.ts";
import { canvasTexture, liftScale, withPerspective } from "./tree-perspective.ts";

/**
 * The front of the shop of the mechanic, on the trunk of the tall tree (`shop-tree.ts`), seen from above with the
 * perspective of the tree:
 * - A small entrance in the bark: an arch with a warm light in it. The mechanic stands in it.
 * - A deck of planks around the front of the trunk, as at a tree house, with a round mark where Seven lands.
 * - A sign that leans on the bark next to the entrance: a gear and a wrench. It has no words: it is the same in each
 *   language.
 * The front faces the middle of the view: we see the deck from above, and the entrance and the sign at a slant.
 */
export type ShopFront = { object: Group; dispose: () => void };

/** The direction of the front from the middle of the trunk (radians, 0 is to the right): to the left, a little down. */
export const FACING = Math.PI * 1.11;

/**
 * The deck: the height of its top and its thickness. The mechanic stands `spiderOut` out of the bark, at the entrance.
 * The deck reaches `margin` past the mark where Seven lands.
 */
export const DECK = { lift: 260, thickness: 22, spiderOut: 30, margin: 60 };

/** The entrance in the bark over the deck: its width and its height (field units). */
const ENTRANCE = { width: 100, height: 190 };

/**
 * The sign: its size, how far it leans back (radians from upright) and its direction from the front (radians). Its
 * top touches the bark; Seven lands on the other side of the front.
 */
const SIGN = { width: 104, height: 80, lean: 0.62, turn: -0.48 };

/** The radius of the mark where Seven lands. */
const MARK_RADIUS = 46;

/** The direction of the front and the direction along the bark (to the left of the front), on the ground. */
const FRONT = new Vector3(Math.cos(FACING), Math.sin(FACING), 0);
const ALONG = new Vector3(-Math.sin(FACING), Math.cos(FACING), 0);

/** Traces a box with round corners (the canvas of the tests has no `roundRect`). */
function roundBox(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const corners = [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height },
  ];
  context.beginPath();
  traceRounded(context, corners, radius);
}

/** The planks of the deck, seen from above: 4 planks in 256 units, along the bark, with nails at their ends. */
function planksTexture(): CanvasTexture {
  const texture = canvasTexture(256, 256, (context) => {
    const plank = 64;
    for (let index = 0; index < 4; index++) {
      const x = index * plank;
      const wood = context.createLinearGradient(x, 0, x + plank, 0);
      wood.addColorStop(0, "#b88a56");
      wood.addColorStop(0.5, "#c99a62");
      wood.addColorStop(1, "#a97b4a");
      context.fillStyle = wood;
      context.fillRect(x, 0, plank, 256);
      // The grain runs along the plank.
      context.strokeStyle = "rgba(110, 72, 38, 0.35)";
      context.lineWidth = 1.5;
      for (let line = 0; line < 4; line++) {
        const at = x + 10 + line * 13;
        context.beginPath();
        context.moveTo(at, 0);
        context.bezierCurveTo(at + 4, 80, at - 4, 170, at, 256);
        context.stroke();
      }
      // The gap to the next plank.
      context.fillStyle = "#3a2616";
      context.fillRect(x, 0, 4, 256);
      // The nails.
      context.fillStyle = "#4a3a30";
      for (const y of [40, 216]) {
        for (const dx of [16, 48]) {
          context.beginPath();
          context.arc(x + dx, y, 3, 0, Math.PI * 2);
          context.fill();
        }
      }
    }
  });
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  // The deck gives its places in field units: one picture for each 256 units.
  texture.repeat.set(1 / 256, 1 / 256);
  return texture;
}

/** The entrance: an arch with a rim of worn wood, dark in it, with the warm light of a lamp deep in the shop. */
function entranceTexture(): CanvasTexture {
  return canvasTexture(128, 200, (context) => {
    const arch = (inset: number) => {
      context.beginPath();
      context.moveTo(inset, 200);
      context.lineTo(inset, 64);
      context.arc(64, 64, 64 - inset, Math.PI, 0);
      context.lineTo(128 - inset, 200);
      context.closePath();
    };
    context.fillStyle = "#8a6a48";
    arch(0);
    context.fill();
    context.fillStyle = "#4e3826";
    arch(6);
    context.fill();
    const dark = context.createRadialGradient(64, 190, 8, 64, 150, 120);
    dark.addColorStop(0, "#c27a2c");
    dark.addColorStop(0.25, "#5a3212");
    dark.addColorStop(0.6, "#160b05");
    dark.addColorStop(1, "#070403");
    context.fillStyle = dark;
    arch(14);
    context.fill();
  });
}

/** The sign: a dark board with a light frame and four nails, a light gear and wrench on it. */
function signTexture(): CanvasTexture {
  const light = "#f1dcae";
  const board = "#4a2e19";
  return canvasTexture(256, 196, (context) => {
    context.fillStyle = "#c79a5c";
    roundBox(context, 0, 0, 256, 196, 22);
    context.fill();
    context.fillStyle = board;
    roundBox(context, 12, 12, 232, 172, 12);
    context.fill();
    context.fillStyle = "#c79a5c";
    for (const [x, y] of [
      [28, 28],
      [228, 28],
      [28, 168],
      [228, 168],
    ] as const) {
      context.beginPath();
      context.arc(x, y, 6, 0, Math.PI * 2);
      context.fill();
    }
    // The gear in the middle.
    context.fillStyle = light;
    context.save();
    context.translate(128, 98);
    for (let tooth = 0; tooth < 8; tooth++) {
      context.rotate(Math.PI / 4);
      context.fillRect(-10, -56, 20, 22);
    }
    context.beginPath();
    context.arc(0, 0, 42, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = board;
    context.beginPath();
    context.arc(0, 0, 16, 0, Math.PI * 2);
    context.fill();
    // The wrench across it, from the bottom left to the top right, with a dark edge: it lies on the gear.
    context.rotate(Math.PI / 4);
    const wrench = (grow: number) => {
      roundBox(context, -9 - grow, -54, 18 + grow * 2, 124 + grow, 9 + grow);
      context.fill();
      context.beginPath();
      context.arc(0, -62, 24 + grow, 0, Math.PI * 2);
      context.fill();
    };
    context.fillStyle = board;
    wrench(7);
    context.fillStyle = light;
    wrench(0);
    // The open jaw at its head.
    context.fillStyle = board;
    context.fillRect(-9, -92, 18, 32);
    context.restore();
  });
}

/** The mark where Seven lands, painted on the planks: a light ring of dashes and a dot in the middle. */
function markTexture(): CanvasTexture {
  return canvasTexture(128, 128, (context) => {
    context.strokeStyle = "rgba(246, 230, 190, 0.9)";
    context.lineWidth = 9;
    // Twelve dashes around the ring.
    for (let dash = 0; dash < 12; dash++) {
      const from = (dash / 12) * Math.PI * 2;
      context.beginPath();
      context.arc(64, 64, 54, from, from + Math.PI * 0.11);
      context.stroke();
    }
    context.fillStyle = "rgba(246, 230, 190, 0.9)";
    context.beginPath();
    context.arc(64, 64, 10, 0, Math.PI * 2);
    context.fill();
  });
}

/**
 * The outline of the deck, in field units: x out of the trunk (to the front), y along the bark. It is a part of a ring
 * around the trunk: its inner edge is in the trunk. It reaches past the sign and past the mark where Seven lands.
 */
function deckShape(radius: number, landing: { out: number; along: number }): Shape {
  const outer = Math.hypot(landing.out, landing.along) + DECK.margin;
  const reach = (angle: number) => Math.abs(angle) + 0.32;
  const from = -reach(SIGN.turn);
  const to = reach(Math.atan2(landing.along, landing.out));
  const shape = new Shape();
  shape.absarc(0, 0, outer, from, to, false);
  shape.absarc(0, 0, radius - 12, to, from, true);
  shape.closePath();
  return shape;
}

/** Bends a plane onto the bark: its x goes around the trunk, its y up. */
function onBark(geometry: PlaneGeometry, radius: (lift: number) => number, bottom: number): void {
  const positions = geometry.getAttribute("position");
  const height = ENTRANCE.height;
  for (let index = 0; index < positions.count; index++) {
    const lift = bottom + height / 2 + positions.getY(index);
    const out = radius(lift) + 2;
    const angle = FACING + positions.getX(index) / out;
    positions.setXYZ(index, Math.cos(angle) * out, Math.sin(angle) * out, lift);
  }
  geometry.computeVertexNormals();
}

/** Where Seven lands on the deck: the place of `VISIT.spot` (in the view, from the mechanic) on the deck. */
function landingOnDeck(radius: number): { out: number; along: number } {
  const scale = liftScale(DECK.lift);
  const spot = new Vector3(VISIT.spot.x / scale, VISIT.spot.y / scale, 0);
  return { out: radius + DECK.spiderOut + spot.dot(FRONT), along: spot.dot(ALONG) };
}

/** The place of the mechanic on the deck, from the middle of the trunk (field units on the ground). */
export function spiderOnDeck(radius: number): { x: number; y: number } {
  const out = radius + DECK.spiderOut;
  return { x: FRONT.x * out, y: FRONT.y * out };
}

/** Makes the front of the shop on a trunk with this radius at each height. `haze` is the haze of the scene. */
export function createShopFront(radius: (lift: number) => number, haze: Color): ShopFront {
  const object = new Group();
  object.name = "shop-front";
  const geometries: BufferGeometry[] = [];
  const textures: CanvasTexture[] = [];
  const materials: MeshLambertMaterial[] = [];
  const add = (geometry: BufferGeometry, texture: CanvasTexture, transparent: boolean) => {
    const material = withPerspective(
      new MeshLambertMaterial({ map: texture, transparent, side: DoubleSide }),
      haze,
    );
    geometries.push(geometry);
    textures.push(texture);
    materials.push(material);
    const mesh = new Mesh(geometry, material);
    object.add(mesh);
    return mesh;
  };

  const deckRadius = radius(DECK.lift);
  const landing = landingOnDeck(deckRadius);
  const deck = new ExtrudeGeometry(deckShape(deckRadius, landing), {
    depth: DECK.thickness,
    bevelEnabled: false,
  });
  deck.rotateZ(FACING);
  deck.translate(0, 0, DECK.lift - DECK.thickness);
  const planks = planksTexture();
  // Its top has planks. Its edge is dark, cut wood: the deck has a thickness.
  const deckMaterials = [
    withPerspective(new MeshLambertMaterial({ map: planks }), haze),
    withPerspective(new MeshLambertMaterial({ color: "#5a3a20" }), haze),
  ];
  geometries.push(deck);
  textures.push(planks);
  materials.push(...deckMaterials);
  object.add(new Mesh(deck, deckMaterials));

  const mark = new CircleGeometry(MARK_RADIUS, 32);
  const markAt = FRONT.clone()
    .multiplyScalar(landing.out)
    .addScaledVector(ALONG, landing.along)
    .setZ(DECK.lift + 0.5);
  mark.rotateZ(FACING).translate(markAt.x, markAt.y, markAt.z);
  add(mark, markTexture(), true);

  const entrance = new PlaneGeometry(ENTRANCE.width, ENTRANCE.height, 10, 1);
  onBark(entrance, radius, DECK.lift);
  add(entrance, entranceTexture(), true);

  // The sign leans on the bark: its foot stands on the deck, its top touches the bark, and its face looks up and out.
  const sign = new PlaneGeometry(SIGN.width, SIGN.height);
  const out = new Vector3(Math.cos(FACING + SIGN.turn), Math.sin(FACING + SIGN.turn), 0);
  const across = new Vector3(-out.y, out.x, 0);
  const up = new Vector3(0, 0, Math.cos(SIGN.lean)).addScaledVector(out, -Math.sin(SIGN.lean));
  const face = new Vector3().crossVectors(across, up);
  const foot = out
    .clone()
    .multiplyScalar(radius(DECK.lift + SIGN.height) + SIGN.height * Math.sin(SIGN.lean))
    .setZ(DECK.lift);
  const center = foot.addScaledVector(up, SIGN.height / 2);
  sign.applyMatrix4(new Matrix4().makeBasis(across, up, face).setPosition(center));
  add(sign, signTexture(), false);

  return {
    object,
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      for (const texture of textures) texture.dispose();
    },
  };
}
