import {
  AdditiveBlending,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type CanvasTexture,
} from "three";
import { MANTIS } from "../content/mantis.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import type { SimEvent } from "../sim/events.ts";
import { mantisOf } from "../sim/mantis-lanes.ts";
import type { GameState, Mantis } from "../sim/state.ts";
import { between } from "./between.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { LAYER } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";

/**
 * The marks of the praying mantis (`sim/mantis.ts`):
 * - the stems of the crown on which she waits: they come from the root of the plant over the field, they come with the
 *   ground in her entrance, and they go with it after her death. They sway a little;
 * - the lane of her strike while her arms are open: a soft shadow on the leaves, and two pink lines for her two arms,
 *   that fade in. When her aim is fixed, they flash;
 * - the trace of her strike: a pale streak along the lane, that fades;
 * - her shadow in a leap, and the place where she lands.
 */
export type MantisMarksView = {
  object: Group;
  /** `left`: the way that the ground went on after her death. */
  update: (
    state: GameState,
    events: SimEvent[],
    seconds: number,
    alpha: number,
    left: number,
  ) => void;
  /** Takes the crown away: a new game. */
  reset: () => void;
  dispose: () => void;
};

/** The color of all enemy shots and dangers (see `drops-view.ts`). */
const HOT_PINK = "#ff2e88";
/** The root of the crown: all stems come from it. */
const ROOT = { x: 0, y: 1150 };
/** A stem goes this far beyond the place where she sits. */
const BEYOND = 230;
const STEM_WIDTH = 30;
/** The stems are out of the picture after the ground went on for this way. */
const GONE = 1600;
/** The shadow of her body in a leap is this far from her when she is highest: the light comes from the top left. */
const SHADOW_OFF = { x: 40, y: -56 };
/** Her lane fades in for this time. */
const FADE_SECONDS = 0.12;
/** The trace of a strike fades in this time. */
const TRACE_SECONDS = 0.35;

/** The picture of a stem: green, round in the light from the top left, with two small leaves at a node. */
const STEM_PICTURE = { width: 64, height: 768 };

export function paintStem(context: CanvasRenderingContext2D): void {
  const { width, height } = STEM_PICTURE;
  const middle = width / 2;
  const shape = (offset: number) => {
    context.beginPath();
    context.moveTo(middle - 7 + offset, 0);
    context.lineTo(middle + 7 + offset, 0);
    context.lineTo(middle + 12 + offset, height);
    context.lineTo(middle - 12 + offset, height);
    context.closePath();
  };
  // Its soft shadow, to the bottom right. The filter runs once, when the picture is painted.
  context.filter = "blur(4px)";
  context.fillStyle = "rgba(14, 24, 10, 0.32)";
  shape(7);
  context.fill();
  context.filter = "none";
  const across = context.createLinearGradient(middle - 12, 0, middle + 12, 0);
  across.addColorStop(0, "#7d9450");
  across.addColorStop(0.45, "#566e36");
  across.addColorStop(1, "#33441f");
  context.fillStyle = across;
  shape(0);
  context.fill();
  // The fine stripes along it.
  context.strokeStyle = "rgba(170, 190, 120, 0.25)";
  context.lineWidth = 1.5;
  for (const x of [-4, 3]) {
    context.beginPath();
    context.moveTo(middle + x * 0.6, 0);
    context.lineTo(middle + x, height);
    context.stroke();
  }
  // A node with two small leaves.
  for (const side of [-1, 1]) {
    context.fillStyle = side < 0 ? "#6a8240" : "#435a28";
    context.beginPath();
    const y = height * 0.38;
    context.moveTo(middle, y);
    context.quadraticCurveTo(middle + side * 30, y - 40, middle + side * 26, y - 92);
    context.quadraticCurveTo(middle + side * 6, y - 46, middle, y);
    context.fill();
  }
}

type Fading = { mesh: Mesh; material: MeshBasicMaterial };

/** The meshes of this view. They are made when the boss comes: most games have none. */
function createParts(object: Group) {
  const plane = new PlaneGeometry(1, 1);
  const glowTexture = createGlowTexture();
  const stemTexture: CanvasTexture = canvasTexture(
    STEM_PICTURE.width,
    STEM_PICTURE.height,
    paintStem,
  );
  const stemLook = new MeshBasicMaterial({
    map: stemTexture,
    transparent: true,
    depthWrite: false,
  });
  const own = (color: string, additive: boolean, depth: number): Fading => {
    const material = new MeshBasicMaterial({
      ...{ map: glowTexture, color, transparent: true, depthWrite: false },
      ...(additive ? { blending: AdditiveBlending } : {}),
    });
    const mesh = new Mesh(plane, material);
    mesh.position.z = LAYER.mark + depth;
    mesh.visible = false;
    object.add(mesh);
    return { mesh, material };
  };
  const stems = MANTIS.perches.map(() => {
    const mesh = new Mesh(plane, stemLook);
    mesh.position.z = LAYER.mark - 12;
    object.add(mesh);
    return mesh;
  });
  return {
    plane,
    glowTexture,
    stemTexture,
    stemLook,
    stems,
    shade: own("#06120a", false, -2),
    arms: [own(HOT_PINK, true, 2), own(HOT_PINK, true, 2)],
    tip: own(HOT_PINK, true, 3),
    trace: own("#e6f2c4", true, 1),
    shadow: own("#02030a", false, 0),
    landing: own("#02030a", false, -1),
  };
}

type Parts = ReturnType<typeof createParts>;

/** Puts a plane of size 1 along a line: from a point, in a direction, this long and this wide. */
function alongLine(
  mesh: Mesh,
  from: { x: number; y: number },
  aim: { x: number; y: number },
  length: number,
  width: number,
): void {
  mesh.position.x = from.x + (aim.x * length) / 2;
  mesh.position.y = from.y + (aim.y * length) / 2;
  mesh.rotation.z = Math.atan2(aim.y, aim.x);
  mesh.scale.set(Math.max(length, 0.01), width, 1);
}

/** The offset of the crown on the screen: it comes with the ground in her entrance, and it goes with it after her death. */
function crownOffset(boss: Mantis | undefined, left: number): number {
  if (boss === undefined) return -left;
  if (boss.state === "waiting" || boss.state === "entering") return boss.y - MANTIS.entrance.floorY;
  return 0;
}

export function createMantisMarksView(): MantisMarksView {
  const object = new Group();
  object.name = "mantis-marks";
  object.visible = false;
  let parts: Parts | null = null;
  let time = 0;
  /** True after her first entrance in this game: the crown stays after her death, and goes with the ground. */
  let seen = false;
  /** The time since her aim was fixed, and since her strike, in seconds. */
  let locked = Infinity;
  let struck = Infinity;
  /** The trace of the last strike: where it went. */
  let trace = { x: 0, y: 0, aimX: 0, aimY: -1, length: 0 };

  const showStems = (now: Parts) => {
    now.stems.forEach((mesh, index) => {
      const perch = MANTIS.perches[index];
      if (perch === undefined) return;
      const length = Math.hypot(perch.x - ROOT.x, perch.y - ROOT.y) + BEYOND;
      const sway = 0.005 * Math.sin(time * 0.6 + index * 1.7);
      const angle = Math.atan2(perch.aimY, perch.aimX) + sway;
      // The picture stands upright: its top is at the root.
      mesh.position.x = ROOT.x + (Math.cos(angle) * length) / 2;
      mesh.position.y = ROOT.y + (Math.sin(angle) * length) / 2;
      mesh.rotation.z = angle + Math.PI / 2;
      mesh.scale.set(STEM_WIDTH, length, 1);
    });
  };

  const showLane = (now: Parts, boss: Mantis | undefined) => {
    const lane = boss?.lane ?? null;
    const on = boss !== undefined && lane !== null && boss.state === "cocking";
    for (const { mesh } of [now.shade, ...now.arms, now.tip]) mesh.visible = on;
    if (!on) return;
    const fade = Math.min((boss.stateTicks * TICK_SECONDS) / FADE_SECONDS, 1);
    const flash = Math.max(1 - locked / 0.18, 0);
    const aim = { x: lane.aimX, y: lane.aimY };
    const side = { x: -lane.aimY, y: lane.aimX };
    const { width } = MANTIS.strike;
    alongLine(now.shade.mesh, lane, aim, lane.length, width * 3);
    now.shade.material.opacity = 0.42 * fade;
    now.arms.forEach(({ mesh, material }, index) => {
      const offset = (index === 0 ? -1 : 1) * width * 0.55;
      alongLine(
        mesh,
        { x: lane.x + side.x * offset, y: lane.y + side.y * offset },
        aim,
        lane.length,
        22 + 14 * flash,
      );
      material.opacity = (locked < Infinity ? 0.95 : 0.55 + 0.12 * Math.sin(time * 18)) * fade;
    });
    now.tip.mesh.position.x = lane.x + aim.x * lane.length;
    now.tip.mesh.position.y = lane.y + aim.y * lane.length;
    now.tip.mesh.scale.setScalar(width * (2.4 + 1.2 * flash));
    now.tip.material.opacity = 0.6 * fade;
  };

  const showTrace = (now: Parts) => {
    const on = struck < TRACE_SECONDS;
    now.trace.mesh.visible = on;
    if (!on) return;
    const part = struck / TRACE_SECONDS;
    alongLine(
      now.trace.mesh,
      trace,
      { x: trace.aimX, y: trace.aimY },
      trace.length,
      MANTIS.strike.width * 2.2,
    );
    now.trace.material.opacity = 0.45 * (1 - part) ** 2;
  };

  const showLeap = (now: Parts, boss: Mantis | undefined, alpha: number) => {
    const up = boss !== undefined && boss.air > 0.02;
    now.shadow.mesh.visible = up;
    now.landing.mesh.visible = boss?.state === "leaping";
    if (boss === undefined) return;
    const at = between(boss, alpha);
    const size = 4.2 * MANTIS.radius * (1 + 0.15 * boss.air);
    now.shadow.mesh.position.x = at.x + SHADOW_OFF.x * boss.air;
    now.shadow.mesh.position.y = at.y + SHADOW_OFF.y * boss.air;
    now.shadow.mesh.scale.set(size, size * 0.8, 1);
    now.shadow.material.opacity = 0.5 * (1 - 0.4 * boss.air);
    now.landing.mesh.position.x = boss.toX;
    now.landing.mesh.position.y = boss.toY;
    const part = Math.min((boss.stateTicks * TICK_SECONDS) / MANTIS.leap.seconds, 1);
    now.landing.mesh.scale.setScalar(size * part);
    now.landing.material.opacity = 0.35 * part;
  };

  const readEvents = (boss: Mantis | undefined, events: SimEvent[]) => {
    for (const event of events) {
      if (event.type === "mantis-cock") locked = Infinity;
      if (event.type === "mantis-lock") locked = 0;
      if (event.type === "mantis-strike" && boss !== undefined && boss.lane !== null) {
        struck = 0;
        locked = Infinity;
        trace = { ...boss.lane };
      }
    }
  };

  return {
    object,
    update(state, events, seconds, alpha, left) {
      const boss = mantisOf(state);
      if (boss !== undefined) seen = true;
      object.position.y = crownOffset(boss, left);
      object.visible = seen && object.position.y > -GONE;
      if (!object.visible) return;
      parts ??= createParts(object);
      time += seconds;
      locked += seconds;
      struck += seconds;
      readEvents(boss, events);
      showStems(parts);
      showLane(parts, boss);
      showTrace(parts);
      showLeap(parts, boss, alpha);
    },
    reset() {
      seen = false;
      struck = Infinity;
      locked = Infinity;
    },
    dispose() {
      if (parts === null) return;
      parts.plane.dispose();
      parts.glowTexture.dispose();
      parts.stemTexture.dispose();
      parts.stemLook.dispose();
      for (const { material } of [
        parts.shade,
        ...parts.arms,
        parts.tip,
        parts.trace,
        parts.shadow,
        parts.landing,
      ])
        material.dispose();
    },
  };
}
