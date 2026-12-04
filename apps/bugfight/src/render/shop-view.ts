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
import type { GameState } from "../sim/state.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { context2d } from "./paint-canvas.ts";

/**
 * The shop of the mechanic in the level of a workshop (the user's idea, 2026-12-04): the jumping spider stands at her
 * shop with a sign. While she waits for Seven (the step "visit" of the lesson), a "!" bobs over her head and she waves
 * to him. A moment after the start, Seven notices her: a "?" shows over his head for a short time. When Seven is at
 * her shop, the "!" goes and she stands still: the workshop opens.
 */
export type ShopView = {
  object: Group;
  update: (state: GameState, seconds: number) => void;
  reset: () => void;
  dispose: () => void;
};

/** The spider is this many times the size of her figure in the gallery. */
const SPIDER_SIZE = 2.4;
/** The sign stands at this place next to the spider, and it is this large (field units). */
const SIGN = { x: 175, y: -30, width: 150, height: 138 };
/** The bubbles: their size, the "!" over the spider, the "?" over Seven. */
const BUBBLE_SIZE = 64;
const BANG_Y = 175;
const QUESTION_Y = 72;
/** The "?" over Seven shows from this time after the start for this time. */
const QUESTION = { from: 0.8, seconds: 2.2 };
/** The shop grows in at the start of the level in this time. */
const GROW_SECONDS = 0.35;

/** Paints a round speech bubble with a sign in it: "!" or "?". */
function paintBubble(sign: string, color: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = context2d(canvas);
  context.fillStyle = "#1a0d10";
  context.beginPath();
  context.moveTo(52, 104);
  context.lineTo(64, 124);
  context.lineTo(76, 104);
  context.fill();
  context.beginPath();
  context.arc(64, 58, 52, 0, 2 * Math.PI);
  context.fill();
  context.fillStyle = "#fff6d8";
  context.beginPath();
  context.arc(64, 58, 45, 0, 2 * Math.PI);
  context.fill();
  context.fillStyle = color;
  context.font = "900 72px sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(sign, 64, 62);
  return canvas;
}

/**
 * Paints the sign of the shop: a board of wood on a post, with the mark of the mechanic (a needle with a teal thread
 * and a small gear). The wood is round: light at its top left, darker at its bottom right, with no outline.
 */
function paintSign(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 220;
  const context = context2d(canvas);
  // The post, with a soft shade on the ground.
  context.fillStyle = "rgba(10, 20, 8, 0.35)";
  context.beginPath();
  context.ellipse(124, 206, 30, 9, 0, 0, 2 * Math.PI);
  context.fill();
  const post = context.createLinearGradient(108, 0, 132, 0);
  post.addColorStop(0, "#8a6440");
  post.addColorStop(1, "#4e3420");
  context.fillStyle = post;
  context.fillRect(110, 100, 22, 106);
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
  const shop = new Group();
  object.add(shop);
  let parts: { figure: FigureView; sign: Picture; bang: Picture; question: Picture } | null = null;
  let time = 0;

  const build = () => {
    const figure = createFigureView(spider);
    const sign = picture(paintSign(), SIGN.width, SIGN.height);
    sign.mesh.position.set(SIGN.x, SIGN.y, -5);
    const bang = picture(paintBubble("!", "#e0431f"), BUBBLE_SIZE, BUBBLE_SIZE);
    const question = picture(paintBubble("?", "#2b6fd6"), BUBBLE_SIZE * 0.85, BUBBLE_SIZE * 0.85);
    shop.add(sign.mesh, figure.object, bang.mesh);
    object.add(question.mesh);
    return { figure, sign, bang, question };
  };

  return {
    object,
    update(state, seconds) {
      const place = state.tick > 0 ? state.lesson?.shop : null;
      if (place === null || place === undefined) {
        object.visible = false;
        time = 0;
        return;
      }
      parts ??= build();
      object.visible = true;
      time += seconds;
      // She waits and waves while Seven flies to her (the step "visit"); then she stands still.
      const step = state.lesson?.steps[state.lesson.step];
      const waiting = step?.kind === "visit";
      if (waiting && parts.figure.motion() !== "wave") parts.figure.play("wave");
      if (!waiting && parts.figure.motion() === "wave") parts.figure.play("idle");
      parts.figure.update(seconds, { lean: [0, 0], look: [0, 0], spots: 0 });
      parts.figure.object.scale.setScalar(SPIDER_SIZE);
      const grow = Math.min(time / GROW_SECONDS, 1);
      shop.scale.setScalar(0.6 + 0.4 * (1 - (1 - grow) ** 3));
      shop.position.set(place.x, place.y, 0);
      parts.bang.mesh.visible = waiting;
      parts.bang.mesh.position.set(0, BANG_Y + Math.sin(time * 5) * 6, 10);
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
      for (const mesh of [parts.sign, parts.bang, parts.question]) free(mesh);
    },
  };
}
