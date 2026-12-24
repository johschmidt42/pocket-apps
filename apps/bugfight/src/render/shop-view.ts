import { createSoftShade, type SoftShade } from "./soft-shade.ts";
import {
  CanvasTexture,
  CircleGeometry,
  type Color,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PointLight,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { antSpider } from "../models/antspider.ts";
import type { Figure } from "../models/model.ts";
import { scarab } from "../models/scarab.ts";
import { HEAD_TURN, spider } from "../models/spider.ts";
import type { ShopStand } from "../content/campaign.ts";
import { secondsSinceLeft, SPOTS, spotOf, VISIT } from "../sim/lesson.ts";
import type { GameState } from "../sim/state.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { context2d } from "./paint-canvas.ts";
import { markTexture } from "./shop-front.ts";
import { arrivalLeft } from "../sim/arrival.ts";
import { WARMTHS } from "./mound-painter.ts";
import { createMoundView } from "./mound-view.ts";
import { createShopTree, departGone } from "./shop-tree.ts";
import { LAYER } from "./stage.ts";
import { SIGN_Z } from "./tree-perspective.ts";
import { TICK_SECONDS } from "../sim/field.ts";

/**
 * The shop of the mechanic in the level of a workshop (the user's ideas, 2026-12-04): a short scene, seen from above,
 * the player controls nothing. We fly to a tall tree (`shop-tree.ts`): the flight gets fast and brakes, and the foot
 * of the tree comes in with the ground. The jumping spider stands in the entrance of her shop at the foot of the
 * tree, waves to Seven, and a "!" bobs over her. Seven notices her: a "?" shows over his head. Then he turns to her
 * and flies to her (`sceneInput()` in `sim/lesson.ts`), and the workshop opens. In the ant nest, her sister stands on
 * a high mound (`mound-view.ts`) in the place of the tree. A workshop without a shop (`stand` "mark") shows only the
 * round mark where Seven lands. All of them come with the ground.
 */
export type ShopView = {
  object: Group;
  /** `haze` is the color of the haze of the scene: the foot of the tree gets it as the ground around it. */
  update: (state: GameState, seconds: number, haze: Color) => void;
  reset: () => void;
  dispose: () => void;
};

/**
 * How far the mechanic is turned from standing (0: her face to the camera) to lying (a quarter turn: her back to the
 * camera). The user wanted a middle (2026-12-09): from the front, she did not fit the view from above, and fully from
 * above, her face and her goggles did not show. A jumping spider rears up when it looks at a thing.
 */
const REAR = Math.PI / 4;

/**
 * The soft shade of the mechanic: its size and its place from her (field units on the floor, larger with her), and its
 * depth: under her figure (her lowest parts are about 45 under her middle), over the deck and the top of the mound.
 */
const MECHANIC_SHADE = { wide: 96, high: 72, offset: { x: 18, y: -22 }, z: -70 };

/** The spider is this many times the size of her figure in the gallery, on the ground (on her deck she looks larger). */
const SPIDER_SIZE = 1.3;
/**
 * She stands turned to the place where Seven lands: he comes from there. Only her head follows him, at most as far as
 * her model turns it (`HEAD_TURN`), and it turns in this time about two thirds of the way. (Her whole body turned
 * after him on the spot: the user found it did not look good, 2026-12-09.)
 */
const HEAD_SECONDS = 0.25;

/** The size of the signs. */
const MARK_SIZE = 104;
/**
 * The signs stand over the figure, as in a comic (the user's rule: always over the head, never over the figure). They
 * stand above its picture, with a small gap, and to the side where its head is: they go to the side with the head
 * when the figure turns. They stay upright and a little slanted: we read them. For each figure: from its middle to the
 * top of its picture (`top`) and to its head (`head`), in field units on the ground (the deck makes the mechanic
 * larger), and the half height of its sign (`half`).
 */
const BANG = { top: 46, head: 30, half: 40, turn: -0.18 };
const QUESTION = { top: 58, head: 30, half: 36, turn: -0.18 };

/** The radius of the mark of a workshop without a shop, and how fast and how much it shines brighter and less. */
const MARK = { radius: 54, beat: 3, dimmest: 0.7 };

/** The gap between a figure and its sign, and how far the sign stands to the right of the head (field units). */
const MARK_GAP = { above: 6, right: 12 };

/** The place of a sign over a figure at `at` that looks in the direction `look` (a unit vector). */
function overHead(
  at: { x: number; y: number },
  look: { x: number; y: number },
  place: { top: number; head: number; half: number },
  scale: number,
): { x: number; y: number } {
  return {
    x: at.x + look.x * place.head * scale + MARK_GAP.right,
    y: at.y + place.top * scale + MARK_GAP.above + place.half,
  };
}

/** The "?" at Seven shows from his surprise until he flies. */
const QUESTION_TIME = {
  from: VISIT.surpriseSeconds,
  seconds: VISIT.flight.from - VISIT.surpriseSeconds,
};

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

/**
 * The shop of a mechanic: the tree of the first workshop with its deck, or the mound of earth in the ant nest. It
 * puts the mechanic at her place (`place`, with her size: on the deck she looks larger), and it moves its own things
 * (`update`: the leaves, the light of a lantern).
 */
type Stand = {
  object: Object3D;
  /**
   * Optional. A warm light of the shop that falls on the figures: its place from the mechanic, in the height of the
   * figures, its color, its strength and how far it reaches.
   */
  warmth?: { x: number; y: number; height: number; color: string; strength: number; reach: number };
  place: (shop: { x: number; y: number }, left: number) => { x: number; y: number; scale: number };
  update: (time: number, haze: Color) => void;
  dispose: () => void;
};

/** The shops with a mechanic, and the mechanic of each: the jumping spider, or her sister in the ant nest. */
type MechanicStand = Exclude<ShopStand, "mark">;

function createStand(kind: MechanicStand): Stand {
  switch (kind) {
    case "tree": {
      const tree = createShopTree();
      return {
        object: tree.object,
        place: tree.place,
        update(time, haze) {
          tree.haze.copy(haze);
          tree.update(time);
        },
        dispose: tree.dispose,
      };
    }
    case "mound":
    case "stump":
    case "basket":
    case "raft":
    case "barrel":
    case "pot":
    case "flower":
    case "geode":
    case "pumpkin":
    case "brood": {
      const moundKind = kind === "mound" ? "tunnels" : kind;
      const mound = createMoundView(moundKind);
      return {
        object: mound.object,
        warmth: WARMTHS[moundKind],
        place: mound.place,
        update(time, haze) {
          mound.haze.copy(haze);
          mound.update(time);
        },
        dispose: mound.dispose,
      };
    }
  }
}

const MECHANICS = {
  tree: spider,
  mound: antSpider,
  brood: antSpider,
  stump: spider,
  basket: spider,
  raft: spider,
  barrel: spider,
  pot: spider,
  flower: spider,
  geode: spider,
  pumpkin: spider,
};

/** Who waits at a shop: the figure, what it does until Seven lands, and what it does then. */
type Host = {
  figure: Figure;
  greet: string;
  joy: string;
  /** Its size, as a factor of the size of the mechanic. */
  size: number;
  /** How much of the turn to the landing place its body makes. */
  turns: number;
  /** Its turn from standing to lying (`REAR`). */
  rear: number;
  /** Its "!" stands this much more to the right (field units). */
  bangRight: number;
};

/**
 * The old scarab waits with a gift. He raises his arm as an old teacher, and he laughs when Seven lands. He stands on two legs:
 * turned and laid back as far as the spider, he looked as if he lay there, and his face
 * did not show.
 */
const MENTOR: Host = {
  figure: scarab,
  greet: "advise",
  joy: "laugh",
  size: 1.3,
  turns: 0.3,
  rear: REAR * 0.2,
  bangRight: 84,
};

/** The mechanic waves, and she jumps for joy when Seven lands: she is a jumping spider. */
const hostOf = (kind: MechanicStand, mentor: boolean): Host =>
  mentor
    ? MENTOR
    : {
        figure: MECHANICS[kind],
        greet: "wave",
        joy: "jump",
        size: 1,
        turns: 1,
        rear: REAR,
        bangRight: 0,
      };

/** The mark of a workshop without a shop: a flat circle on the floor. */
function createMark(): Picture {
  const texture = markTexture();
  const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
  const mesh = new Mesh(new CircleGeometry(MARK.radius, 40), material);
  mesh.name = "landing-mark";
  return { mesh, material, texture };
}

export function createShopView(prepare: (object: Object3D) => void): ShopView {
  const object = new Group();
  object.name = "shop";
  object.visible = false;
  let parts: {
    kind: MechanicStand;
    mentor: boolean;
    host: Host;
    object: Group;
    figure: FigureView;
    /** The mechanic is built standing, with her face to the front: this holder shows her from above, turned to Seven. */
    holder: Group;
    /** Her soft shade on the deck or on the top of the mound. */
    shade: SoftShade;
    stand: Stand;
    /** The warm light of the shop (`Stand.warmth`), or null. */
    warm: PointLight | null;
    bang: Picture;
    question: Picture;
  } | null = null;
  let mark: Picture | null = null;
  let time = 0;
  /** The turn of the head of the mechanic from her body, to Seven (radians). */
  let look = 0;

  const build = (kind: MechanicStand, mentor: boolean) => {
    const host = hostOf(kind, mentor);
    const stand = createStand(kind);
    const figure = createFigureView(host.figure);
    const bang = picture(paintMark("!"), MARK_SIZE, MARK_SIZE);
    const question = picture(paintMark("?"), MARK_SIZE * 0.9, MARK_SIZE * 0.9);
    bang.mesh.name = "bang";
    question.mesh.name = "question";
    // The shop, the mechanic and her signs are one group: a workshop with only a mark hides it.
    const group = new Group();
    group.name = "shop-stand";
    // The figure is built as she stands, seen from the front (+y up, +z her face). The game is seen from above: she
    // rears up to Seven, as a jumping spider does when it looks at a thing (`REAR`): the camera sees her back and her
    // face. The holder turns her to Seven: the figure sets the turn of its own root in each frame.
    const lying = new Group();
    lying.rotation.x = host.rear;
    lying.add(figure.object);
    const holder = new Group();
    holder.name = "mechanic";
    holder.add(lying);
    const shade = createSoftShade("mechanic-shade");
    shade.setDarkness(1);
    group.add(stand.object, shade.object, holder, bang.mesh, question.mesh);
    // The warm light of the shop on the figures: on her, and on Seven when he lands.
    let warm: PointLight | null = null;
    if (stand.warmth !== undefined) {
      const { color, strength, reach } = stand.warmth;
      warm = new PointLight(color, strength, reach, 1);
      warm.name = "shop-warmth";
      group.add(warm);
    }
    object.add(group);
    // The shop is built far away, out of the view: its programs and pictures now, not in the frame that shows it.
    prepare(group);
    return {
      kind,
      mentor,
      host,
      object: group,
      figure,
      holder,
      shade,
      stand,
      warm,
      bang,
      question,
    };
  };

  /** Frees the shop and its mechanic. */
  const freeParts = () => {
    if (parts === null) return;
    object.remove(parts.object);
    parts.figure.dispose();
    parts.shade.dispose();
    parts.stand.dispose();
    for (const one of [parts.bang, parts.question]) free(one);
    parts = null;
  };

  /** The mark at the place where Seven lands, `left` field units further up: it comes with the ground. */
  const showMark = (spot: { x: number; y: number }, left: number) => {
    if (mark === null) {
      mark = createMark();
      object.add(mark.mesh);
    }
    mark.mesh.position.set(spot.x, spot.y + left, LAYER.mark);
    // It shines brighter and less: here he lands.
    mark.material.opacity =
      MARK.dimmest + (1 - MARK.dimmest) * (0.5 + 0.5 * Math.sin(time * MARK.beat));
  };

  return {
    object,
    update(state, seconds, haze) {
      const place = state.tick > 0 ? state.lesson?.shop : null;
      if (place === null || place === undefined) {
        object.visible = false;
        time = 0;
        return;
      }
      object.visible = true;
      time += seconds;
      // The shop lies on the ground: it comes with the ground, as far as the flight still goes.
      // In the journey, the shop goes down with the ground when Seven left it.
      const since = secondsSinceLeft(state);
      const left =
        arrivalLeft(state.tick * TICK_SECONDS) - (since === null ? 0 : departGone(since));
      // Only one shows: a shop with its mechanic, or the mark.
      if (parts !== null) parts.object.visible = place.stand !== "mark";
      if (mark !== null) mark.mesh.visible = place.stand === "mark";
      if (place.stand === "mark") {
        showMark(spotOf(place), left);
        return;
      }
      // Another kind of shop than the last one, or another host: a new shop and a new figure.
      if (parts !== null && (parts.kind !== place.stand || parts.mentor !== place.mentor))
        freeParts();
      parts ??= build(place.stand, place.mentor);
      const spiderAt = parts.stand.place(place, left);
      parts.stand.update(time, haze);
      // She waves in the entrance while Seven comes to her (the step "visit"); then she waits.
      const step = state.lesson?.steps[state.lesson.step];
      const waiting = step?.kind === "visit";
      const { greet, joy, size: tall, turns } = parts.host;
      if (waiting && parts.figure.motion() !== greet) parts.figure.play(greet);
      if (!waiting && parts.figure.motion() === greet) parts.figure.play(joy);
      // Her face is at the bottom of her figure. Her body faces the place where Seven lands, her head follows him.
      const spot = SPOTS[place.stand];
      const ahead = Math.atan2(spot.y, spot.x) + Math.PI / 2;
      const facing = turns * Math.atan2(Math.sin(ahead), Math.cos(ahead));
      const { player } = state;
      const toSeven = Math.atan2(player.y - spiderAt.y, player.x - spiderAt.x) + Math.PI / 2;
      const away = Math.atan2(Math.sin(toSeven - facing), Math.cos(toSeven - facing));
      const wanted = Math.min(Math.max(away, -HEAD_TURN), HEAD_TURN);
      look += (wanted - look) * Math.min(seconds / HEAD_SECONDS, 1);
      parts.figure.update(seconds, { lean: [0, 0], look: [look / HEAD_TURN, 0], spots: 0 });
      parts.holder.scale.setScalar(SPIDER_SIZE * tall * spiderAt.scale);
      parts.holder.position.set(spiderAt.x, spiderAt.y, 0);
      parts.holder.rotation.z = facing;
      // Her shade lies under her, to the bottom right (the light comes from the top left). It stays on the deck when
      // she jumps.
      const size = tall * spiderAt.scale;
      parts.shade.object.scale.set(MECHANIC_SHADE.wide * size, MECHANIC_SHADE.high * size, 1);
      parts.shade.object.position.set(
        spiderAt.x + MECHANIC_SHADE.offset.x * size,
        spiderAt.y + MECHANIC_SHADE.offset.y * size,
        MECHANIC_SHADE.z,
      );
      const warmth = parts.stand.warmth;
      if (warmth !== undefined) {
        parts.warm?.position.set(spiderAt.x + warmth.x, spiderAt.y + warmth.y, warmth.height);
      }
      parts.bang.mesh.visible = waiting;
      const bang = overHead(
        spiderAt,
        { x: Math.sin(facing + look), y: -Math.cos(facing + look) },
        BANG,
        size,
      );
      parts.bang.mesh.position.set(
        bang.x + parts.host.bangRight,
        bang.y + Math.sin(time * 5) * 4,
        SIGN_Z,
      );
      parts.bang.mesh.rotation.z = BANG.turn;
      parts.question.mesh.visible =
        waiting && time >= QUESTION_TIME.from && time < QUESTION_TIME.from + QUESTION_TIME.seconds;
      // Seven looks up at the heading 0; a larger heading turns him to the left.
      const question = overHead(
        player,
        { x: -Math.sin(player.heading), y: Math.cos(player.heading) },
        QUESTION,
        1,
      );
      parts.question.mesh.position.set(question.x, question.y, SIGN_Z);
      parts.question.mesh.rotation.z = QUESTION.turn;
    },
    reset() {
      object.visible = false;
      time = 0;
      look = 0;
    },
    dispose() {
      if (mark !== null) free(mark);
      freeParts();
    },
  };
}
