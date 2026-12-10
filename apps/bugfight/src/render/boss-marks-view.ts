import {
  AdditiveBlending,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
} from "three";
import { ANT_QUEEN } from "../content/enemies.ts";
import { GIANT_CUTTER } from "../content/minibosses.ts";
import { smashMark, whirlWarning } from "../sim/antqueen.ts";
import { sprintMark } from "../sim/bulletant.ts";
import { throwMark, whirlPieces } from "../sim/giantcutter.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import type { GameState } from "../sim/state.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { GLOW, LAYER } from "./stage.ts";

/**
 * The marks of the attacks of the mini bosses and of the queen of the ants:
 * - the mark of the throw of the giant leafcutter: a shadow on the floor at the place of Seven, and a ring of small leaf
 *   blades that closes on it while she fans out her blades (the place where her blades meet);
 * - the pieces of leaf that circle around her in her whirl;
 * - the lane of the sprint of the bullet ant: the shadow of her way darkens on the floor from edge to edge, and a row of
 *   glowing chevrons in the color of her sting runs ahead of her along it. When the lane locks, all chevrons flash;
 * - the mark of the smash of the queen of the ants: a shadow on the floor where she stops, and a ring of glowing dots
 *   around it, in the color of the acid drops, as wide as her ring is a moment after it bursts. When her aim is fixed,
 *   the dots stop their pulse and burn bright;
 * - the warning of her whirl: three faint glowing lines from her back part, where her jets start. They get brighter
 *   while her back part swells.
 */
export type BossMarksView = {
  object: Group;
  update: (state: GameState) => void;
  dispose: () => void;
};

/** The color of all enemy shots (see `drops-view.ts`): the glow of the leaves that hurt. */
const HOT_PINK = "#ff2e88";
/** The colors of a piece of leaf (see the leaf of `drops-view.ts`). */
const LEAF = "#6aa83d";
const LEAF_RIM = "#2c4a1c";
const LEAF_VEIN = "#c4e89a";
/** The glow of the chevrons of the bullet ant: the hot red of her sting, and their dark outline. */
const EMBER = "#ff5a1f";
const EMBER_HOT = "#ffd08a";
const SOOT = "#1a0806";

/** The most pieces of leaf in her whirl, in any phase. */
const MOST_PIECES = Math.max(...Object.values(GIANT_CUTTER.phases).map((phase) => phase.pieces));
/** The leaf blades in the ring of the mark of her throw. */
const MARK_BLADES = 8;
/** One chevron in each `CHEVRON_GAP` units of the lane, at most `MOST_CHEVRONS`. */
const CHEVRON_GAP = 80;
const MOST_CHEVRONS = 26;
/** The width of the shadow of the lane. */
const LANE_WIDTH = 110;
/**
 * The dots of the ring around the mark of her smash: two for each drop of her ring. They are small and close: a dotted
 * ring on the floor, not drops.
 */
const SMASH_DOTS = 2 * ANT_QUEEN.smashShots;
/** The ring of dots is as wide as her ring of acid this long after it bursts. */
const SMASH_RING_SECONDS = 0.45;
/** The shadow of the mark of her smash: as wide as her body. */
const SMASH_SHADOW = ANT_QUEEN.radius;
/** The lines of the warning of her whirl: this long and this wide. */
const JET_LENGTH = 900;
const JET_WIDTH = 10;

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
  // A soft round shadow: the glow texture in black.
  const shade = new MeshBasicMaterial({
    map: glowTexture,
    color: "#000000",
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
  const leafBody = new MeshBasicMaterial({ color: LEAF, transparent: true, depthWrite: false });
  const leafRim = new MeshBasicMaterial({ color: LEAF_RIM, transparent: true, depthWrite: false });
  const leafVein = new MeshBasicMaterial({
    color: LEAF_VEIN,
    transparent: true,
    depthWrite: false,
  });
  const soot = new MeshBasicMaterial({ color: SOOT, transparent: true, depthWrite: false });
  const ember = new MeshBasicMaterial({
    color: new Color(EMBER).multiplyScalar(GLOW * 0.6),
    transparent: true,
    depthWrite: false,
  });
  const hot = new MeshBasicMaterial({
    color: new Color(EMBER_HOT).multiplyScalar(GLOW),
    transparent: true,
    depthWrite: false,
  });

  /** A piece of leaf: a pointed green oval with a dark rim and a pale midrib, on a pink glow (`halo`). */
  const leafPiece = (halo: boolean): Group => {
    const piece = new Group();
    if (halo) {
      const light = new Mesh(square, glow);
      light.scale.setScalar(2.2);
      light.position.z = -2;
      piece.add(light);
    }
    const outline = new Mesh(ball, leafRim);
    outline.scale.set(0.78, 1.38, 1);
    outline.position.z = -1;
    const body = new Mesh(ball, leafBody);
    body.scale.set(0.66, 1.25, 0.5);
    const vein = new Mesh(ball, leafVein);
    vein.scale.set(0.08, 1.05, 0.1);
    vein.position.z = 1;
    piece.add(outline, body, vein);
    return piece;
  };

  // The mark of the throw: a shadow on the floor and a ring of blades that closes on it.
  const markShadow = new Mesh(square, shade);
  markShadow.position.z = LAYER.mark;
  const markBlades = Array.from({ length: MARK_BLADES }, () => {
    const blade = leafPiece(false);
    blade.position.z = LAYER.mark + 2;
    return blade;
  });
  // The pieces of the whirl.
  const pieces = Array.from({ length: MOST_PIECES }, () => {
    const piece = leafPiece(true);
    piece.position.z = LAYER.shots;
    return piece;
  });
  // The lane of the sprint: its shadow, and the chevrons (each two strokes on a dark outline).
  const laneShade = new MeshBasicMaterial({
    color: "#000000",
    transparent: true,
    depthWrite: false,
  });
  const laneShadow = new Mesh(plane, laneShade);
  laneShadow.position.z = LAYER.mark;
  /** The glowing strokes of all chevrons: they burn hot when the lane locks. */
  const strokes: Mesh[] = [];
  const chevrons = Array.from({ length: MOST_CHEVRONS }, () => {
    const chevron = new Group();
    for (const side of [1, -1]) {
      const outline = new Mesh(plane, soot);
      outline.scale.set(46, 15, 1);
      outline.position.set(-14, side * 14, 0);
      // The two strokes meet at the front: the chevron points along the lane.
      outline.rotation.z = -side * 0.75;
      const stroke = new Mesh(plane, ember);
      stroke.scale.set(40, 8, 1);
      stroke.position.set(-14, side * 14, 1);
      stroke.rotation.z = -side * 0.75;
      strokes.push(stroke);
      chevron.add(outline, stroke);
    }
    chevron.position.z = LAYER.mark + 3;
    return chevron;
  });
  // The mark of the smash of the queen: a shadow, and a ring of glowing dots around it.
  const smashShade = new MeshBasicMaterial({
    map: glowTexture,
    color: "#000000",
    transparent: true,
    depthWrite: false,
  });
  const smashShadow = new Mesh(square, smashShade);
  smashShadow.position.z = LAYER.mark;
  const acidGlow = new MeshBasicMaterial({
    map: glowTexture,
    color: new Color(HOT_PINK).multiplyScalar(GLOW * 0.8),
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const smashDots = Array.from({ length: SMASH_DOTS }, () => {
    const dot = new Mesh(square, acidGlow);
    dot.position.z = LAYER.mark + 2;
    return dot;
  });
  // The warning of her whirl: faint glowing lines along her jets, on a dark outline.
  const jetShade = new MeshBasicMaterial({ color: SOOT, transparent: true, depthWrite: false });
  const jetGlow = new MeshBasicMaterial({
    color: new Color(HOT_PINK).multiplyScalar(GLOW * 0.7),
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const jets = Array.from({ length: ANT_QUEEN.whirlJets }, () => {
    const outline = new Mesh(plane, jetShade);
    outline.position.z = LAYER.mark + 1;
    const line = new Mesh(plane, jetGlow);
    line.position.z = LAYER.mark + 2;
    return { outline, line };
  });
  object.add(
    markShadow,
    ...markBlades,
    ...pieces,
    laneShadow,
    ...chevrons,
    smashShadow,
    ...smashDots,
    ...jets.flatMap((jet) => [jet.outline, jet.line]),
  );
  for (const child of object.children) child.visible = false;

  /** The mark of the throw of the giant leafcutter. */
  const showThrow = (state: GameState) => {
    const boss = state.enemies.find((enemy) => enemy.kind === "giantcutter");
    const mark = boss === undefined ? null : throwMark(boss);
    markShadow.visible = mark !== null;
    for (const blade of markBlades) blade.visible = mark !== null;
    if (mark === null) return;
    const { markRadius } = GIANT_CUTTER.throw;
    markShadow.position.x = mark.x;
    markShadow.position.y = mark.y;
    markShadow.scale.setScalar(markRadius * (0.6 + 0.8 * mark.part));
    shade.opacity = 0.35 + 0.45 * mark.part;
    const reach = markRadius * (2.2 - 1.2 * mark.part);
    markBlades.forEach((blade, index) => {
      const angle = (index / MARK_BLADES) * 2 * Math.PI + mark.part * 0.8;
      blade.position.x = mark.x + Math.cos(angle) * reach;
      blade.position.y = mark.y + Math.sin(angle) * reach;
      // Each blade points to the middle: the blades meet there.
      blade.rotation.z = angle + Math.PI / 2;
      blade.scale.set(9, 16, 1);
    });
    leafBody.opacity = 0.5 + 0.5 * mark.part;
    leafRim.opacity = leafBody.opacity;
    leafVein.opacity = leafBody.opacity;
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
    if (circles.length > 0) {
      leafBody.opacity = 1;
      leafRim.opacity = 1;
      leafVein.opacity = 1;
    }
  };

  /** The lane of the sprint of the bullet ant. */
  const showLane = (state: GameState) => {
    const boss = state.enemies.find((enemy) => enemy.kind === "bulletant");
    const mark = boss === undefined ? null : sprintMark(boss);
    const dx = mark === null ? 0 : mark.to.x - mark.from.x;
    const dy = mark === null ? 0 : mark.to.y - mark.from.y;
    const length = Math.hypot(dx, dy);
    // A lane of no length (she is at its end already) shows nothing.
    const shown = mark !== null && !mark.sprinting && length >= 1;
    laneShadow.visible = shown;
    chevrons.forEach((chevron) => {
      chevron.visible = false;
    });
    if (mark === null || !shown) return;
    const aimX = dx / length;
    const aimY = dy / length;
    alongLine(laneShadow, mark.from, aimX, aimY, length, LANE_WIDTH);
    laneShade.opacity = 0.18 + 0.32 * mark.part;
    // The chevrons run ahead of her: they reach farther along the lane as her aim goes on. A wave of light runs along
    // them. When the lane locks, they all burn hot.
    const count = Math.min(Math.floor(length / CHEVRON_GAP), MOST_CHEVRONS);
    const reach = Math.min(mark.part * 1.6, 1) * count;
    const time = state.tick * TICK_SECONDS;
    for (const stroke of strokes) stroke.material = mark.locked ? hot : ember;
    chevrons.forEach((chevron, index) => {
      if (index >= count || index > reach) return;
      chevron.visible = true;
      const along = (index + 1) * CHEVRON_GAP;
      chevron.position.x = mark.from.x + aimX * along;
      chevron.position.y = mark.from.y + aimY * along;
      chevron.rotation.z = Math.atan2(aimY, aimX);
      const wave = 0.5 + 0.5 * Math.sin(time * 14 - index * 0.7);
      chevron.scale.setScalar(mark.locked ? 1.15 : 0.8 + 0.2 * wave);
    });
    ember.opacity = 0.55 + 0.45 * mark.part;
    soot.opacity = 0.5 + 0.3 * mark.part;
  };

  /** The mark of the smash of the queen of the ants. */
  const showSmash = (state: GameState) => {
    const queen = state.enemies.find((enemy) => enemy.kind === "antqueen");
    const mark = queen === undefined ? null : smashMark(queen);
    smashShadow.visible = mark !== null;
    for (const dot of smashDots) dot.visible = mark !== null;
    if (mark === null) return;
    smashShadow.position.x = mark.x;
    smashShadow.position.y = mark.y;
    smashShadow.scale.setScalar(SMASH_SHADOW * (0.7 + 0.5 * mark.part));
    smashShade.opacity = 0.45 + 0.45 * mark.part;
    // The dots pulse while she aims; when her aim is fixed, they burn bright and still.
    const time = state.tick * TICK_SECONDS;
    const pulse = mark.locked ? 1 : 0.6 + 0.4 * Math.sin(time * 16);
    acidGlow.opacity = (0.3 + 0.5 * mark.part) * pulse;
    const reach = ANT_QUEEN.smashSpeed * SMASH_RING_SECONDS * (0.6 + 0.4 * mark.part);
    smashDots.forEach((dot, index) => {
      const angle = (index / SMASH_DOTS) * 2 * Math.PI + time * 0.6;
      dot.position.x = mark.x + Math.cos(angle) * reach;
      dot.position.y = mark.y + Math.sin(angle) * reach;
      dot.scale.setScalar(mark.locked ? 9 : 7);
    });
  };

  /** The warning of the whirl of the queen of the ants. */
  const showJets = (state: GameState) => {
    const queen = state.enemies.find((enemy) => enemy.kind === "antqueen");
    const warning = queen === undefined ? null : whirlWarning(queen);
    jets.forEach(({ outline, line }, index) => {
      const angle = warning?.angles[index];
      outline.visible = warning !== null && angle !== undefined;
      line.visible = outline.visible;
      if (warning === null || angle === undefined) return;
      const aimX = Math.cos(angle);
      const aimY = Math.sin(angle);
      alongLine(outline, warning, aimX, aimY, JET_LENGTH, JET_WIDTH * 1.6);
      alongLine(line, warning, aimX, aimY, JET_LENGTH, JET_WIDTH * (0.3 + 0.5 * warning.part));
    });
    if (warning === null) return;
    jetShade.opacity = 0.2 + 0.25 * warning.part;
    jetGlow.opacity = 0.15 + 0.5 * warning.part;
  };

  return {
    object,
    update(state) {
      showThrow(state);
      showWhirl(state);
      showLane(state);
      showSmash(state);
      showJets(state);
    },
    dispose() {
      plane.dispose();
      ball.dispose();
      square.dispose();
      glowTexture.dispose();
      for (const material of [
        shade,
        smashShade,
        acidGlow,
        jetShade,
        jetGlow,
        laneShade,
        glow,
        leafBody,
        leafRim,
        leafVein,
        soot,
        ember,
        hot,
      ]) {
        material.dispose();
      }
    },
  };
}
