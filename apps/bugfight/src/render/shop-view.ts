import {
  CanvasTexture,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { spider } from "../models/spider.ts";
import { VISIT } from "../sim/lesson.ts";
import type { GameState } from "../sim/state.ts";
import { PACE_SECONDS } from "./background.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { context2d } from "./paint-canvas.ts";
import { paintHollowLip, paintShopTree } from "./shop-painter.ts";

/**
 * The shop of the mechanic in the level of a workshop (the user's idea, 2026-12-04): a short scene, the player controls
 * nothing. A tree comes in at the right edge while the flight stops (as in the arena of a boss). Where its branch
 * leaves the trunk, it has a hollow: the shop. The jumping spider sits in it, waves to Seven, and a "!" bobs over the
 * hollow. A sign with her mark hangs on the trunk under it. Seven notices her: a "?" shows over his head. Then he
 * flies to her by himself (`sceneInput()` in `sim/lesson.ts`), and the workshop opens. The pictures are
 * `shop-painter.ts`.
 */
export type ShopView = {
  object: Group;
  /** `pace`: the pace of the flight now (0 to 1): the tree comes in with it, as the bough of the arena does. */
  update: (state: GameState, seconds: number, pace: number) => void;
  reset: () => void;
  dispose: () => void;
};

/** The spider is this many times the size of her figure in the gallery: she fits in the hollow. */
const SPIDER_SIZE = 1.7;
/** She sits a little low in the hollow: the lip hides her lower legs. */
const SPIDER_DROP = -10;
/** The sign hangs on the trunk at this place under the hollow, and it is this large (field units). */
const SIGN = { x: 130, y: -20, width: 100, height: 60 };
/** The signs: their size, the "!" over the hollow, the "?" over Seven. */
const MARK_SIZE = 104;
const BANG_Y = 115;
const QUESTION_Y = 72;
/** The "?" over Seven shows from his surprise for this time: until he flies. */
const QUESTION = {
  from: VISIT.surpriseSeconds,
  seconds: VISIT.waitSeconds - VISIT.surpriseSeconds,
};
/** The speed of the tree at full pace, in field units per second: it is near to the camera. */
const TREE_SPEED = 260;
/** The seed of the pictures of the tree: it looks the same each time. */
const SEED = 61;

/**
 * Paints a sign ("!" or "?") in the look of the titles of the game: heavy slanted letters (`ACTION_FONT` in
 * `ui/action-font.ts`) with the colors of fire, from a pale yellow at the top to a dark red at the bottom, a dark edge
 * and a dark shade under them.
 */
function paintMark(mark: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 160;
  const context = context2d(canvas);
  context.font = "128px Impact, Haettenschweiler, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  // The letters slant as the titles do.
  context.setTransform(1, 0, -0.12, 1, 10, 0);
  context.lineJoin = "round";
  context.fillStyle = "#1a0508";
  context.fillText(mark, 82, 90);
  context.strokeStyle = "#1a0508";
  context.lineWidth = 14;
  context.strokeText(mark, 80, 84);
  const fire = context.createLinearGradient(0, 30, 0, 140);
  fire.addColorStop(0, "#fff9c9");
  fire.addColorStop(0.32, "#ffd83a");
  fire.addColorStop(0.58, "#ff7a1a");
  fire.addColorStop(0.78, "#d0122a");
  fire.addColorStop(1, "#5a0717");
  context.fillStyle = fire;
  context.fillText(mark, 80, 84);
  return canvas;
}

/**
 * Paints the sign of the shop: a board of wood with two nails, with the mark of the mechanic (a needle with a teal
 * thread and a small gear). The wood is round: light at its top left, darker at its bottom right, with no outline.
 */
function paintSign(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 144;
  const context = context2d(canvas);
  // The board.
  const board = context.createLinearGradient(20, 14, 220, 130);
  board.addColorStop(0, "#c8955c");
  board.addColorStop(1, "#7d5430");
  context.fillStyle = board;
  context.beginPath();
  context.moveTo(36, 14);
  context.arcTo(222, 14, 222, 126, 18);
  context.arcTo(222, 126, 18, 126, 18);
  context.arcTo(18, 126, 18, 14, 18);
  context.arcTo(18, 14, 222, 14, 18);
  context.fill();
  context.strokeStyle = "rgba(70, 40, 20, 0.35)";
  context.lineWidth = 2;
  for (const y of [42, 70, 98]) {
    context.beginPath();
    context.moveTo(30, y);
    context.bezierCurveTo(90, y - 6, 150, y + 6, 210, y - 2);
    context.stroke();
  }
  // The gear.
  context.fillStyle = "#2f8f8a";
  context.beginPath();
  for (let tooth = 0; tooth < 16; tooth++) {
    const angle = (tooth / 16) * 2 * Math.PI;
    const radius = tooth % 2 === 0 ? 30 : 23;
    context.lineTo(160 + Math.cos(angle) * radius, 70 + Math.sin(angle) * radius);
  }
  context.fill();
  context.fillStyle = "#a6744a";
  context.beginPath();
  context.arc(160, 70, 10, 0, 2 * Math.PI);
  context.fill();
  // The needle with its thread.
  context.strokeStyle = "#e8eef0";
  context.lineWidth = 7;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(56, 108);
  context.lineTo(104, 30);
  context.stroke();
  context.strokeStyle = "#2f8f8a";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(101, 36);
  context.bezierCurveTo(130, 30, 70, 90, 110, 104);
  context.stroke();
  // Two nails.
  context.fillStyle = "#3a3f44";
  for (const x of [34, 206]) {
    context.beginPath();
    context.arc(x, 30, 5, 0, 2 * Math.PI);
    context.fill();
  }
  return canvas;
}

/** A flat picture as a plane, with its material and its texture, so that the view can free them. */
type Picture = { mesh: Mesh; material: MeshBasicMaterial; texture: CanvasTexture };

function picture(canvas: HTMLCanvasElement, width: number, height: number): Picture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
  return { mesh: new Mesh(new PlaneGeometry(width, height), material), material, texture };
}

/** Frees the geometry, the material and the texture of a picture. */
function free({ mesh, material, texture }: Picture): void {
  mesh.geometry.dispose();
  material.dispose();
  texture.dispose();
}

export function createShopView(): ShopView {
  const object = new Group();
  object.name = "shop";
  object.visible = false;
  /** The tree, the hollow, the spider in it and the sign: they come in together. */
  const shop = new Group();
  object.add(shop);
  let parts: {
    figure: FigureView;
    tree: Picture;
    lip: Picture;
    sign: Picture;
    bang: Picture;
    question: Picture;
    hollow: { x: number; y: number };
  } | null = null;
  let time = 0;

  const build = (hollow: { x: number; y: number }) => {
    const random = cosmeticRandom(SEED);
    const treePicture = paintShopTree(random, hollow);
    const tree = picture(treePicture.canvas, treePicture.width, treePicture.height);
    tree.mesh.position.set(treePicture.middle.x - hollow.x, treePicture.middle.y - hollow.y, -40);
    const lipPicture = paintHollowLip(hollow);
    const lip = picture(lipPicture.canvas, lipPicture.width, lipPicture.height);
    lip.mesh.position.set(0, 0, 60);
    const figure = createFigureView(spider);
    const sign = picture(paintSign(), SIGN.width, SIGN.height);
    sign.mesh.position.set(SIGN.x, SIGN.y, -30);
    const bang = picture(paintMark("!"), MARK_SIZE, MARK_SIZE);
    const question = picture(paintMark("?"), MARK_SIZE * 0.9, MARK_SIZE * 0.9);
    shop.add(tree.mesh, sign.mesh, figure.object, lip.mesh, bang.mesh);
    object.add(question.mesh);
    return { figure, tree, lip, sign, bang, question, hollow };
  };

  return {
    object,
    update(state, seconds, pace) {
      const place = state.tick > 0 ? state.lesson?.shop : null;
      if (place === null || place === undefined) {
        object.visible = false;
        time = 0;
        return;
      }
      parts ??= build(place);
      object.visible = true;
      // The way that the flight still goes until it stops: the pace falls as `paceToward()` lets it fall. The flight
      // stops at the shop and does not start again: the workshop opens there.
      const ahead = PACE_SECONDS * pace;
      time += seconds;
      // She waves while Seven comes to her (the step "visit"); then she waits.
      const step = state.lesson?.steps[state.lesson.step];
      const waiting = step?.kind === "visit";
      if (waiting && parts.figure.motion() !== "wave") parts.figure.play("wave");
      if (!waiting && parts.figure.motion() === "wave") parts.figure.play("idle");
      parts.figure.update(seconds, { lean: [0, 0], look: [0, 0], spots: 0 });
      parts.figure.object.scale.setScalar(SPIDER_SIZE);
      parts.figure.object.position.set(0, SPIDER_DROP, 0);
      shop.position.set(place.x, place.y + TREE_SPEED * ahead, 0);
      parts.bang.mesh.visible = waiting;
      parts.bang.mesh.position.set(0, BANG_Y + Math.sin(time * 5) * 6, 80);
      const { player } = state;
      parts.question.mesh.visible =
        waiting && time >= QUESTION.from && time < QUESTION.from + QUESTION.seconds;
      parts.question.mesh.position.set(player.x, player.y + QUESTION_Y, 400);
    },
    reset() {
      object.visible = false;
      time = 0;
    },
    dispose() {
      if (parts === null) return;
      parts.figure.dispose();
      for (const one of [parts.tree, parts.lip, parts.sign, parts.bang, parts.question]) free(one);
    },
  };
}
