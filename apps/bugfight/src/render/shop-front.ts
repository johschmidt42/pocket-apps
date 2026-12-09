import {
  AdditiveBlending,
  BoxGeometry,
  type BufferGeometry,
  type CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  type Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  TubeGeometry,
  Vector3,
} from "three";
import { VISIT } from "../sim/lesson.ts";
import { traceRounded } from "./picnic-things.ts";
import { canvasTexture, liftScale, withPerspective } from "./tree-perspective.ts";

/**
 * The front of the shop of the mechanic, on the trunk of the tall tree (`shop-tree.ts`), seen from above with the
 * perspective of the tree:
 * - A small entrance in the bark: a round knothole with a thick lip of bark and a warm light deep in it. The mechanic
 *   stands in front of it. (It was an arch with straight sides: from above, the user saw a rectangle, 2026-12-09.)
 * - A deck of planks around the front of the trunk, as at a tree house, with a rail at its edge and a round mark
 *   where Seven lands.
 * - A lantern next to the entrance: its warm light flickers on the deck. The light of the shop falls out of the
 *   entrance onto the planks too. From above, the lights show where the shop is.
 * - Things of the mechanic on the deck: a crate with a spool of silk on it, and tools on the planks.
 * - A shop sign at the entrance: a round board that hangs from an arm out of the bark (`SIGN`), with a gear and a
 *   wrench. It has no words: it is the same in each language. (It stood on the deck first: the user wanted a normal
 *   sign that hangs over the door, 2026-12-09.)
 * The front faces the middle of the view: we see the deck from above, and the entrance and the sign at a slant.
 */
export type ShopFront = {
  object: Group;
  /** Lets the lights live: the lantern flickers. `time` is the time of the scene in seconds. */
  update: (time: number) => void;
  dispose: () => void;
};

/** The direction of the front from the middle of the trunk (radians, 0 is to the right): to the left, a little down. */
export const FACING = Math.PI * 1.11;

/**
 * The deck: the height of its top and its thickness. The mechanic stands `spiderOut` out of the bark, at the entrance.
 * The deck reaches `margin` past the mark where Seven lands.
 */
export const DECK = { lift: 260, thickness: 22, spiderOut: 30, margin: 50 };

/** The rail at the edge of the deck: its height and the space between its posts (field units). */
const RAIL = { height: 46, space: 64 };

/**
 * The lantern: its direction from the front (radians, to the side of Seven), how far out of the bark it stands, its
 * height over the deck, and the radius of its light on the deck.
 */
const LANTERN = { turn: 0.5, out: 26, height: 84, light: 130 };

/** The entrance in the bark over the deck: its width and its height (field units). */
const ENTRANCE = { width: 100, height: 190 };

/**
 * The sign over the entrance, as a shop sign over a door (the user's wish, 2026-12-09): an arm of wood juts out of the
 * bark over the door (its height, its length), and a round board hangs from it on two ropes (its radius, its
 * thickness, the length of the ropes). A board that hangs straight down shows only its edge from above: it hangs
 * turned to the camera by `lean` (radians), as the mechanic rears up to Seven. It is round: its gear and wrench stand
 * upright in the view, whatever the turn of the trunk. It hangs a little around the trunk from the door (`turn`, to
 * the top of the view), as a sign on the side of a door: straight over the door, it covered the mechanic in front of it.
 */
const SIGN = {
  arm: { lift: 520, length: 46, thickness: 9 },
  turn: -0.6,
  radius: 34,
  thickness: 7,
  rope: 14,
  lean: 0.8,
};

/** The deck reaches this far around the trunk to the side away from Seven (radians from the front). */
const DECK_OTHER_SIDE = -0.5;

/** The crate with the spool of silk on it: its direction from the front, its distance from the trunk, its size. */
const CRATE = { turn: 0.62, distance: 252, size: 46, height: 36, spool: 15 };

/** The tools on the planks: their direction from the front, their distance from the trunk, their size. */
const TOOLS = { turn: -0.25, distance: 292, width: 72, height: 48 };

/** The round corners of the deck (field units). */
const DECK_CORNER = 30;

/** The soft edge of the deck (field units). */
const DECK_BEVEL = 4;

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

/**
 * The entrance: a round knothole, a little higher than wide, with a thick, uneven lip of bark around it (light at its
 * top left, dark at its bottom right), dark in it, and the warm light of a lamp deep in the shop at its bottom. Out of
 * the lip, the picture is see-through: the bark of the trunk shows.
 */
function entranceTexture(): CanvasTexture {
  return canvasTexture(128, 200, (context) => {
    const center = { x: 64, y: 112 };
    // An uneven oval: the radius changes a little around it.
    const hole = (radiusX: number, radiusY: number) => {
      context.beginPath();
      for (let step = 0; step <= 48; step++) {
        const angle = (step / 48) * Math.PI * 2;
        const wobble = 1 + 0.05 * Math.sin(3 * angle + 0.7) + 0.03 * Math.sin(7 * angle + 2);
        const x = center.x + Math.cos(angle) * radiusX * wobble;
        const y = center.y + Math.sin(angle) * radiusY * wobble;
        if (step === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.closePath();
    };
    // The lip of bark: a soft ring, lit at its top left.
    const lip = context.createLinearGradient(10, 20, 118, 200);
    lip.addColorStop(0, "#9a7552");
    lip.addColorStop(0.5, "#5e4128");
    lip.addColorStop(1, "#2e1d10");
    context.filter = "blur(2px)";
    context.fillStyle = lip;
    hole(60, 86);
    context.fill();
    context.filter = "none";
    // Rings of the wood in the lip, as around a knot.
    context.strokeStyle = "rgba(40, 24, 12, 0.45)";
    context.lineWidth = 2;
    for (const grow of [0.92, 0.84]) {
      hole(60 * grow, 86 * grow);
      context.stroke();
    }
    // The hole: dark, with the warm light deep in it, at its bottom.
    const dark = context.createRadialGradient(
      center.x,
      center.y + 50,
      6,
      center.x,
      center.y + 10,
      80,
    );
    dark.addColorStop(0, "#c27a2c");
    dark.addColorStop(0.3, "#5a3212");
    dark.addColorStop(0.65, "#160b05");
    dark.addColorStop(1, "#070403");
    context.fillStyle = dark;
    hole(44, 70);
    context.fill();
    // The shade of the lip on the inside, at its top.
    context.filter = "blur(4px)";
    context.fillStyle = "rgba(4, 2, 1, 0.7)";
    context.beginPath();
    context.ellipse(center.x - 6, center.y - 46, 36, 20, 0, 0, Math.PI * 2);
    context.fill();
    context.filter = "none";
  });
}

/** The sign: a dark board with a light frame and four nails, a light gear and wrench on it. */
function signTexture(): CanvasTexture {
  return canvasTexture(256, 256, (context) => {
    // A round board: a rim of light wood, a dark middle, and four nails.
    context.fillStyle = "#c79a5c";
    context.beginPath();
    context.arc(128, 128, 126, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = SIGN_BOARD;
    context.beginPath();
    context.arc(128, 128, 110, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#c79a5c";
    for (let nail = 0; nail < 4; nail++) {
      const angle = Math.PI / 4 + (nail * Math.PI) / 2;
      context.beginPath();
      context.arc(128 + Math.cos(angle) * 96, 128 + Math.sin(angle) * 96, 6, 0, Math.PI * 2);
      context.fill();
    }
    paintGearAndWrench(context, 128, 132, 0.85);
  });
}

/** The dark board of the sign, and the light gear and wrench on it. */
const SIGN_BOARD = "#4a2e19";
const SIGN_LIGHT = "#f1dcae";

/** A gear with a wrench across it, with its middle at (`x`, `y`), `size` times its first size. */
function paintGearAndWrench(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
): void {
  context.save();
  context.translate(x, y);
  context.scale(size, size);
  context.fillStyle = SIGN_LIGHT;
  for (let tooth = 0; tooth < 8; tooth++) {
    context.rotate(Math.PI / 4);
    context.fillRect(-10, -56, 20, 22);
  }
  context.beginPath();
  context.arc(0, 0, 42, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = SIGN_BOARD;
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
  context.fillStyle = SIGN_BOARD;
  wrench(7);
  context.fillStyle = SIGN_LIGHT;
  wrench(0);
  // The open jaw at its head.
  context.fillStyle = SIGN_BOARD;
  context.fillRect(-9, -92, 18, 32);
  context.restore();
}

/**
 * The mark where Seven lands, painted on the planks: a light ring of dashes and a dot in the middle. A workshop without
 * a shop has only this mark (`shop-view.ts`).
 */
export function markTexture(): CanvasTexture {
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
  const { outer, from, to } = deckArc(landing);
  const inner = radius - 12;
  const corner = DECK_CORNER / outer;
  const at = (distance: number, angle: number): [number, number] => [
    Math.cos(angle) * distance,
    Math.sin(angle) * distance,
  ];
  const shape = new Shape();
  shape.moveTo(...at(inner, from));
  shape.lineTo(...at(outer - DECK_CORNER, from));
  shape.quadraticCurveTo(...at(outer, from), ...at(outer, from + corner));
  shape.absarc(0, 0, outer, from + corner, to - corner, false);
  shape.quadraticCurveTo(...at(outer, to), ...at(outer - DECK_CORNER, to));
  shape.lineTo(...at(inner, to));
  shape.absarc(0, 0, inner, to, from, true);
  shape.closePath();
  return shape;
}

/**
 * The outer edge of the deck: its radius, and the angles (from the front) where it starts and ends: past the sign, past
 * the mark where Seven lands and past the lantern.
 */
function deckArc(landing: { out: number; along: number }): {
  outer: number;
  from: number;
  to: number;
} {
  const reach = (angle: number) => Math.abs(angle) + 0.32;
  return {
    outer: Math.hypot(landing.out, landing.along) + DECK.margin,
    from: -reach(DECK_OTHER_SIDE),
    to: Math.max(reach(Math.atan2(landing.along, landing.out)), reach(LANTERN.turn)),
  };
}

/** A point at this distance from the middle of the trunk, in this direction from the front, at this height. */
function around(distance: number, turn: number, lift: number): Vector3 {
  return new Vector3(Math.cos(FACING + turn) * distance, Math.sin(FACING + turn) * distance, lift);
}

/** The parts of the rail: posts along the outer edge of the deck, and a bar over them. */
function railGeometry(landing: { out: number; along: number }): BufferGeometry[] {
  const { outer, from, to } = deckArc(landing);
  const distance = outer - 9;
  const posts = Math.ceil(((to - from) * distance) / RAIL.space);
  const parts: BufferGeometry[] = [];
  const points: Vector3[] = [];
  for (let index = 0; index <= posts; index++) {
    const turn = from + 0.1 + ((to - from - 0.2) * index) / posts;
    const at = around(distance, turn, DECK.lift + RAIL.height / 2);
    parts.push(
      new CylinderGeometry(4, 5, RAIL.height, 8).rotateX(Math.PI / 2).translate(at.x, at.y, at.z),
    );
    points.push(at.setZ(DECK.lift + RAIL.height));
  }
  parts.push(new TubeGeometry(new CatmullRomCurve3(points), posts * 4, 5, 6, false));
  return parts;
}

/** The top of the crate, seen from above: boards in a frame, with nails. */
function crateTexture(): CanvasTexture {
  return canvasTexture(128, 128, (context) => {
    context.fillStyle = "#7a5230";
    context.fillRect(0, 0, 128, 128);
    for (let board = 0; board < 4; board++) {
      context.fillStyle = board % 2 === 0 ? "#b07d48" : "#a5733f";
      context.fillRect(14, 14 + board * 25, 100, 22);
    }
    context.fillStyle = "#3e2a18";
    for (const [x, y] of [
      [8, 8],
      [120, 8],
      [8, 120],
      [120, 120],
    ] as const) {
      context.beginPath();
      context.arc(x, y, 4, 0, Math.PI * 2);
      context.fill();
    }
  });
}

/** Tools on the planks, seen from above: a wrench, two nuts and a few screws. Clear around them. */
function toolsTexture(): CanvasTexture {
  return canvasTexture(192, 128, (context) => {
    const metal = "#b9c0c4";
    const edge = "#3b4045";
    // The wrench, slanted.
    context.save();
    context.translate(70, 64);
    context.rotate(-0.5);
    context.fillStyle = edge;
    roundBox(context, -54, -10, 108, 20, 10);
    context.fill();
    context.beginPath();
    context.arc(-56, 0, 20, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = metal;
    roundBox(context, -52, -6, 104, 12, 6);
    context.fill();
    context.beginPath();
    context.arc(-56, 0, 16, 0, Math.PI * 2);
    context.fill();
    // The open jaw: cut out of the head.
    context.globalCompositeOperation = "destination-out";
    context.fillRect(-80, -6, 26, 12);
    context.globalCompositeOperation = "source-over";
    context.restore();
    // Two nuts: hexagons with a hole.
    for (const [x, y] of [
      [150, 40],
      [168, 80],
    ] as const) {
      context.fillStyle = edge;
      context.beginPath();
      for (let corner = 0; corner < 6; corner++) {
        const angle = (corner / 6) * Math.PI * 2;
        context.lineTo(x + Math.cos(angle) * 13, y + Math.sin(angle) * 13);
      }
      context.closePath();
      context.fill();
      context.fillStyle = metal;
      context.beginPath();
      context.arc(x, y, 9, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = edge;
      context.beginPath();
      context.arc(x, y, 4, 0, Math.PI * 2);
      context.fill();
    }
    // Screws.
    context.strokeStyle = edge;
    context.lineWidth = 4;
    for (const [x, y, turn] of [
      [128, 100, 0.4],
      [142, 112, -0.8],
    ] as const) {
      context.beginPath();
      context.moveTo(x - Math.cos(turn) * 9, y - Math.sin(turn) * 9);
      context.lineTo(x + Math.cos(turn) * 9, y + Math.sin(turn) * 9);
      context.stroke();
    }
  });
}

/** The spool of silk, seen from above: thread wound round and round, a wooden middle, and a loose end. */
function spoolTexture(): CanvasTexture {
  return canvasTexture(128, 128, (context) => {
    context.fillStyle = "#f4f0e6";
    context.beginPath();
    context.arc(64, 64, 64, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "rgba(150, 140, 125, 0.55)";
    context.lineWidth = 2;
    for (let ring = 0; ring < 7; ring++) {
      context.beginPath();
      context.arc(64, 64, 24 + ring * 6, ring * 0.9, ring * 0.9 + Math.PI * 1.6);
      context.stroke();
    }
    context.fillStyle = "#8a5e36";
    context.beginPath();
    context.arc(64, 64, 16, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#3e2a18";
    context.beginPath();
    context.arc(64, 64, 6, 0, Math.PI * 2);
    context.fill();
  });
}

/** A round light: warm in the middle, clear at its edge. */
function glowTexture(): CanvasTexture {
  return canvasTexture(128, 128, (context) => {
    const glow = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, "rgba(255, 200, 110, 1)");
    glow.addColorStop(0.35, "rgba(255, 160, 60, 0.45)");
    glow.addColorStop(1, "rgba(255, 140, 40, 0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, 128, 128);
  });
}

/**
 * A picture on the bark (the entrance, the sign) is drawn after the bark and a little in front of it: the bark is
 * see-through at its foot, so it is drawn with the see-through things, and with the same depth it covered the sign.
 */
function onTheBark(mesh: Mesh): void {
  mesh.renderOrder = 1;
  const material = mesh.material;
  if (Array.isArray(material)) return;
  material.polygonOffset = true;
  material.polygonOffsetFactor = -2;
  material.polygonOffsetUnits = -2;
}

/** Bends a plane onto the bark: its x goes around the trunk, its y up. */
function onBark(
  geometry: PlaneGeometry,
  radius: (lift: number) => number,
  bottom: number,
  height: number,
): void {
  const positions = geometry.getAttribute("position");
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

/**
 * The sign over the entrance (`SIGN`): the arm out of the bark, the two ropes and the round board, turned to the
 * camera. `add` adds the painted face of the board; `addWood` adds a part of plain wood.
 */
function addHangingSign(
  radius: (lift: number) => number,
  wood: Material,
  add: (
    name: string,
    geometry: BufferGeometry,
    texture: CanvasTexture,
    transparent: boolean,
  ) => Mesh,
  addWood: (mesh: Mesh) => void,
): void {
  const { arm } = SIGN;
  const bark = radius(arm.lift);
  const up = new Vector3(0, 0, 1);
  // The directions out of the bark and along it at the place of the sign.
  const out = new Vector3(Math.cos(FACING + SIGN.turn), Math.sin(FACING + SIGN.turn), 0);
  const along = new Vector3(-out.y, out.x, 0);
  // The arm: from in the bark out over the door.
  const armGeometry = new BoxGeometry(arm.length + 12, arm.thickness, arm.thickness).applyMatrix4(
    new Matrix4()
      .makeBasis(out, along, up)
      .setPosition(around(bark + arm.length / 2 - 6, SIGN.turn, arm.lift)),
  );
  addWood(new Mesh(armGeometry, wood));
  // The board: its face looks out and up, to the camera. Its picture stands upright in the view.
  const face = out
    .clone()
    .multiplyScalar(Math.cos(SIGN.lean))
    .addScaledVector(up, Math.sin(SIGN.lean));
  const viewUp = new Vector3(0, 1, 0);
  const pictureUp = viewUp.clone().addScaledVector(face, -face.dot(viewUp)).normalize();
  const pictureAcross = new Vector3().crossVectors(pictureUp, face);
  // Its top hangs under the end of the arm on the ropes, and it swings out to the camera.
  const hang = new Vector3().crossVectors(face, along).normalize();
  const top = around(bark + arm.length - 8, SIGN.turn, arm.lift - arm.thickness / 2 - SIGN.rope);
  const middle = top.clone().addScaledVector(hang, -SIGN.radius);
  const board = new CylinderGeometry(SIGN.radius, SIGN.radius, SIGN.thickness, 40).applyMatrix4(
    new Matrix4()
      .makeBasis(pictureAcross, face, new Vector3().crossVectors(pictureAcross, face))
      .setPosition(middle),
  );
  addWood(new Mesh(board, wood));
  const picture = new CircleGeometry(SIGN.radius * 0.98, 40).applyMatrix4(
    new Matrix4()
      .makeBasis(pictureAcross, pictureUp, face)
      .setPosition(middle.clone().addScaledVector(face, SIGN.thickness / 2 + 0.6)),
  );
  onTheBark(add("sign", picture, signTexture(), true));
  // The two ropes, from the arm to the top of the board.
  for (const side of [-1, 1]) {
    const from = around(
      bark + arm.length - 8,
      SIGN.turn,
      arm.lift - arm.thickness / 2,
    ).addScaledVector(along, side * 15);
    const to = middle
      .clone()
      .addScaledVector(hang, SIGN.radius * 0.86)
      .addScaledVector(along, side * 15);
    const rope = new TubeGeometry(new CatmullRomCurve3([from, to]), 2, 1.4, 5, false);
    addWood(new Mesh(rope, wood));
  }
}

/** Makes the front of the shop on a trunk with this radius at each height. `haze` is the haze of the scene. */
export function createShopFront(radius: (lift: number) => number, haze: Color): ShopFront {
  const object = new Group();
  object.name = "shop-front";
  const geometries: BufferGeometry[] = [];
  const textures: CanvasTexture[] = [];
  const materials: Material[] = [];
  const add = (
    name: string,
    geometry: BufferGeometry,
    texture: CanvasTexture,
    transparent: boolean,
  ) => {
    const material = withPerspective(
      new MeshLambertMaterial({ map: texture, transparent, side: DoubleSide }),
      haze,
    );
    geometries.push(geometry);
    textures.push(texture);
    materials.push(material);
    const mesh = new Mesh(geometry, material);
    mesh.name = name;
    object.add(mesh);
    return mesh;
  };

  // Plain wood for the rail, the posts, the crate and the back of the sign.
  const wood = withPerspective(new MeshLambertMaterial({ color: "#8a5e36" }), haze);
  materials.push(wood);

  const deckRadius = radius(DECK.lift);
  const landing = landingOnDeck(deckRadius);
  const deck = new ExtrudeGeometry(deckShape(deckRadius, landing), {
    depth: DECK.thickness - 2 * DECK_BEVEL,
    // A soft edge: the light falls on it in another way than on the top.
    bevelEnabled: true,
    bevelThickness: DECK_BEVEL,
    bevelSize: DECK_BEVEL,
    bevelSegments: 2,
  });
  deck.rotateZ(FACING);
  deck.translate(0, 0, DECK.lift - DECK.thickness + DECK_BEVEL);
  const planks = planksTexture();
  // Its top has planks. Its edge is dark, cut wood: the deck has a thickness.
  const deckMaterials = [
    withPerspective(new MeshLambertMaterial({ map: planks }), haze),
    withPerspective(new MeshLambertMaterial({ color: "#5a3a20" }), haze),
  ];
  geometries.push(deck);
  textures.push(planks);
  materials.push(...deckMaterials);
  const deckMesh = new Mesh(deck, deckMaterials);
  deckMesh.name = "deck";
  object.add(deckMesh);

  const mark = new CircleGeometry(MARK_RADIUS, 32);
  const markAt = FRONT.clone()
    .multiplyScalar(landing.out)
    .addScaledVector(ALONG, landing.along)
    .setZ(DECK.lift + 0.5);
  mark.rotateZ(FACING).translate(markAt.x, markAt.y, markAt.z);
  add("landing-mark", mark, markTexture(), true);

  const entrance = new PlaneGeometry(ENTRANCE.width, ENTRANCE.height, 10, 1);
  onBark(entrance, radius, DECK.lift, ENTRANCE.height);
  onTheBark(add("entrance", entrance, entranceTexture(), true));

  for (const part of railGeometry(landing)) {
    geometries.push(part);
    object.add(new Mesh(part, wood));
  }

  addHangingSign(radius, wood, add, (mesh) => {
    geometries.push(mesh.geometry);
    object.add(mesh);
  });

  // The lantern on its post, its glow, and its light on the planks. The lights add to the picture.
  const lanternFoot = around(deckRadius + LANTERN.out, LANTERN.turn, DECK.lift);
  const post = new CylinderGeometry(3.5, 4.5, LANTERN.height, 8)
    .rotateX(Math.PI / 2)
    .translate(lanternFoot.x, lanternFoot.y, DECK.lift + LANTERN.height / 2);
  geometries.push(post);
  object.add(new Mesh(post, wood));
  const lamp = new CylinderGeometry(9, 11, 20, 10)
    .rotateX(Math.PI / 2)
    .translate(lanternFoot.x, lanternFoot.y, DECK.lift + LANTERN.height + 6);
  const lampMaterial = withPerspective(new MeshBasicMaterial({ color: "#ffd77a" }), haze);
  geometries.push(lamp);
  materials.push(lampMaterial);
  const lampMesh = new Mesh(lamp, lampMaterial);
  lampMesh.name = "lantern";
  object.add(lampMesh);
  const glow = glowTexture();
  textures.push(glow);
  const light = (at: Vector3, size: number, opacity: number) => {
    const geometry = new PlaneGeometry(size, size).translate(at.x, at.y, at.z);
    const material = withPerspective(
      new MeshBasicMaterial({
        map: glow,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
      haze,
    );
    geometries.push(geometry);
    materials.push(material);
    object.add(new Mesh(geometry, material));
    return material;
  };
  const lanternLights = [
    { material: light(lanternFoot.clone().setZ(DECK.lift + 1), LANTERN.light * 2, 0.4), full: 0.4 },
    {
      material: light(lanternFoot.clone().setZ(DECK.lift + LANTERN.height + 8), 90, 0.85),
      full: 0.85,
    },
  ];
  // The light of the shop falls out of the entrance onto the planks.
  light(around(deckRadius + 30, 0, DECK.lift + 1), 190, 0.45);

  // The crate, and the spool of silk on it.
  const crateAt = around(CRATE.distance, CRATE.turn, DECK.lift + CRATE.height / 2);
  const crate = new BoxGeometry(CRATE.size, CRATE.size, CRATE.height)
    .rotateZ(FACING + CRATE.turn + 0.3)
    .translate(crateAt.x, crateAt.y, crateAt.z);
  const crateTop = crateTexture();
  const crateTopMaterial = withPerspective(new MeshLambertMaterial({ map: crateTop }), haze);
  geometries.push(crate);
  textures.push(crateTop);
  materials.push(crateTopMaterial);
  // A box has six sides: the fifth one is its top.
  object.add(new Mesh(crate, [wood, wood, wood, wood, crateTopMaterial, wood]));
  const spool = new CylinderGeometry(CRATE.spool, CRATE.spool, 20, 16)
    .rotateX(Math.PI / 2)
    .translate(crateAt.x, crateAt.y, DECK.lift + CRATE.height + 10);
  const silk = withPerspective(new MeshLambertMaterial({ color: "#e9e4d8" }), haze);
  const spoolTop = spoolTexture();
  const spoolTopMaterial = withPerspective(new MeshLambertMaterial({ map: spoolTop }), haze);
  geometries.push(spool);
  textures.push(spoolTop);
  materials.push(silk, spoolTopMaterial);
  // A cylinder has its side, its top and its bottom. It lies along z: its top looks to the camera.
  object.add(new Mesh(spool, [silk, spoolTopMaterial, silk]));

  // The tools lie on the planks.
  const toolsAt = around(TOOLS.distance, TOOLS.turn, DECK.lift + 0.5);
  const tools = new PlaneGeometry(TOOLS.width, TOOLS.height)
    .rotateZ(FACING + TOOLS.turn + 1.2)
    .translate(toolsAt.x, toolsAt.y, toolsAt.z);
  add("tools", tools, toolsTexture(), true);

  return {
    object,
    update(time) {
      // A flame: two slow waves and a fast one.
      const flicker =
        0.88 +
        0.06 * Math.sin(time * 7.3) +
        0.04 * Math.sin(time * 12.9 + 1) +
        0.02 * Math.sin(time * 31);
      for (const { material, full } of lanternLights) material.opacity = full * flicker;
    },
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      for (const texture of textures) texture.dispose();
    },
  };
}
