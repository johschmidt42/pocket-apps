import {
  AdditiveBlending,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
} from "three";
import { BULLET_ANT, GIANT_CUTTER } from "../content/minibosses.ts";
import { sprintMark } from "../sim/bulletant.ts";
import { cutMark, whirlPieces } from "../sim/giantcutter.ts";
import type { GameState } from "../sim/state.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { GLOW, LAYER } from "./stage.ts";

/**
 * The marks of the attacks of the two prototypes of mini bosses:
 * - the line of the cut of the giant leafcutter: a pink band on the floor that gets brighter while she aims, then a
 *   bright slash along it while the cut hurts;
 * - the pieces of leaf that circle around her in her whirl;
 * - the lane of the sprint of the bullet ant: a pink band on the floor from her place to the end of her sprint, and a
 *   line in it that grows to the end while she aims.
 * The pink is the color of all enemy shots: the player knows that it hurts.
 */
export type BossMarksView = {
  object: Group;
  update: (state: GameState) => void;
  dispose: () => void;
};

/** The color of all enemy shots (see `drops-view.ts`). */
const HOT_PINK = "#ff2e88";
/** The colors of a piece of leaf of her whirl (see the leaf of `drops-view.ts`). */
const LEAF = "#6aa83d";
const LEAF_RIM = "#2c4a1c";
const LEAF_VEIN = "#c4e89a";

/** The most pieces of leaf in her whirl, in any phase. */
const MOST_PIECES = Math.max(...Object.values(GIANT_CUTTER.phases).map((phase) => phase.pieces));

/** Puts a plane of size 1 along a line: from a point, in a direction, this long and this wide. */
function alongLine(
  mesh: Mesh,
  from: { x: number; y: number },
  aimX: number,
  aimY: number,
  length: number,
  width: number,
): void {
  mesh.position.x = from.x + (aimX * length) / 2;
  mesh.position.y = from.y + (aimY * length) / 2;
  mesh.rotation.z = Math.atan2(aimY, aimX);
  mesh.scale.set(Math.max(length, 0.01), width, 1);
}

export function createBossMarksView(): BossMarksView {
  const object = new Group();
  object.name = "boss-marks";
  const plane = new PlaneGeometry(1, 1);
  const ball = new SphereGeometry(1, 14, 10);
  const square = new PlaneGeometry(2, 2);
  const glowTexture = createGlowTexture();
  const band = new MeshBasicMaterial({ color: HOT_PINK, transparent: true, depthWrite: false });
  const core = new MeshBasicMaterial({ color: HOT_PINK, transparent: true, depthWrite: false });
  const slash = new MeshBasicMaterial({
    color: new Color("#ffe3f0").multiplyScalar(GLOW),
    transparent: true,
    depthWrite: false,
  });
  const glow = new MeshBasicMaterial({
    map: glowTexture,
    color: HOT_PINK,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const leafBody = new MeshBasicMaterial({ color: LEAF });
  const leafRim = new MeshBasicMaterial({ color: LEAF_RIM });
  const leafVein = new MeshBasicMaterial({ color: LEAF_VEIN });

  // The cut: a band on the floor, a line in its middle, and the slash over the field.
  const cutBand = new Mesh(plane, band);
  const cutCore = new Mesh(plane, core);
  const cutSlash = new Mesh(plane, slash);
  cutBand.position.z = LAYER.mark;
  cutCore.position.z = LAYER.mark + 1;
  cutSlash.position.z = LAYER.shots;
  // The lane of the sprint: a band on the floor, and the line that grows in it.
  const laneBand = new Mesh(plane, band);
  const laneCore = new Mesh(plane, core);
  laneBand.position.z = LAYER.mark;
  laneCore.position.z = LAYER.mark + 1;
  // The pieces of the whirl.
  const pieces = Array.from({ length: MOST_PIECES }, () => {
    const piece = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.setScalar(2.2);
    halo.position.z = -2;
    const outline = new Mesh(ball, leafRim);
    outline.scale.set(0.78, 1.38, 1);
    outline.position.z = -1;
    const body = new Mesh(ball, leafBody);
    body.scale.set(0.66, 1.25, 0.5);
    const vein = new Mesh(ball, leafVein);
    vein.scale.set(0.08, 1.05, 0.1);
    vein.position.z = 1;
    piece.add(halo, outline, body, vein);
    piece.position.z = LAYER.shots;
    return piece;
  });
  object.add(cutBand, cutCore, cutSlash, laneBand, laneCore, ...pieces);
  for (const child of object.children) child.visible = false;

  /** The cut of the giant leafcutter. */
  const showCut = (state: GameState) => {
    const boss = state.enemies.find((enemy) => enemy.kind === "giantcutter");
    const mark = boss === undefined ? null : cutMark(boss);
    cutBand.visible = mark !== null && !mark.cutting;
    cutCore.visible = cutBand.visible;
    cutSlash.visible = mark?.cutting === true;
    if (mark === null) return;
    const width = GIANT_CUTTER.cut.width * 2;
    alongLine(cutBand, mark, mark.aimX, mark.aimY, mark.length, width);
    alongLine(cutCore, mark, mark.aimX, mark.aimY, mark.length, 3 + 5 * mark.part);
    alongLine(cutSlash, mark, mark.aimX, mark.aimY, mark.length, width * 0.7);
    // The warning pulses faster near its end.
    const pulse = 0.5 + 0.5 * Math.sin(state.tick * (0.15 + 0.35 * mark.part));
    band.opacity = 0.1 + 0.2 * mark.part;
    core.opacity = 0.35 + 0.5 * mark.part * (0.6 + 0.4 * pulse);
    slash.opacity = 1;
  };

  /** The pieces of the whirl of the giant leafcutter. */
  const showWhirl = (state: GameState) => {
    const boss = state.enemies.find((enemy) => enemy.kind === "giantcutter");
    const circles = boss === undefined ? [] : whirlPieces(boss);
    pieces.forEach((piece, index) => {
      const circle = circles[index];
      piece.visible = circle !== undefined && boss !== undefined && boss.ring > 0.05;
      if (circle === undefined || boss === undefined) return;
      piece.position.x = circle.x;
      piece.position.y = circle.y;
      piece.scale.setScalar(circle.radius * boss.ring);
      // Each piece lies across its circle: it cuts as it flies around her.
      piece.rotation.z = Math.atan2(circle.y - boss.y, circle.x - boss.x);
    });
  };

  /** The lane of the sprint of the bullet ant. */
  const showLane = (state: GameState) => {
    const boss = state.enemies.find((enemy) => enemy.kind === "bulletant");
    const mark = boss === undefined ? null : sprintMark(boss);
    const dx = mark === null ? 0 : mark.to.x - mark.from.x;
    const dy = mark === null ? 0 : mark.to.y - mark.from.y;
    const length = Math.hypot(dx, dy);
    // A lane of no length (she is at its end already) shows nothing.
    laneBand.visible = mark !== null && !mark.sprinting && length >= 1;
    laneCore.visible = laneBand.visible;
    if (mark === null || !laneBand.visible) return;
    const aimX = dx / length;
    const aimY = dy / length;
    alongLine(laneBand, mark.from, aimX, aimY, length, BULLET_ANT.radius * 1.6);
    alongLine(laneCore, mark.from, aimX, aimY, length * mark.part, 6);
    band.opacity = Math.max(band.opacity, 0.12 + 0.18 * mark.part);
    core.opacity = Math.max(core.opacity, 0.5 + 0.4 * mark.part);
  };

  return {
    object,
    update(state) {
      band.opacity = 0;
      core.opacity = 0;
      showCut(state);
      showWhirl(state);
      showLane(state);
    },
    dispose() {
      plane.dispose();
      ball.dispose();
      square.dispose();
      glowTexture.dispose();
      for (const material of [band, core, slash, glow, leafBody, leafRim, leafVein])
        material.dispose();
    },
  };
}
