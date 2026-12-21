import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { LEAF_NYMPH, WALKING_LEAF } from "../content/walkingleaf.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import type { GameState, LeafNymph } from "../sim/state.ts";
import { eggHeight } from "../sim/walkingleaf-brood.ts";
import { glideMark, walkingLeafOf } from "../sim/walkingleaf.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { GLOW, LAYER } from "./stage.ts";

/**
 * The marks of the attacks of the Walking Leaf on the floor:
 * - the mark of her glide: her soft shadow at the place where she lands. It follows Seven, and it gets smaller and
 *   darker while she sails down. A ring of pink dots shows the reach of her landing. When the mark is fixed, the dots
 *   stop their pulse and burn bright;
 * - the shadow of each egg in its flight, at the place where it lands.
 */
export type WalkingLeafMarksView = {
  object: Group;
  update: (state: GameState) => void;
  dispose: () => void;
};

/** The color of all enemy shots (see `drops-view.ts`). */
const HOT_PINK = "#ff2e88";
/** The dots of the ring of her landing. */
const RING_DOTS = 14;
/** The most eggs in the air at one time: one clutch. */
const MOST_EGGS = Math.max(...Object.values(WALKING_LEAF.phases).map((phase) => phase.eggs));

export function createWalkingLeafMarksView(): WalkingLeafMarksView {
  const object = new Group();
  object.name = "walkingleaf-marks";
  const square = new PlaneGeometry(2, 2);
  const glowTexture = createGlowTexture();
  // A soft shadow: the glow texture in black. Her shadow is a long oval, as her leaf.
  const shade = new MeshBasicMaterial({
    map: glowTexture,
    color: "#000000",
    transparent: true,
    depthWrite: false,
  });
  const eggShade = new MeshBasicMaterial({
    map: glowTexture,
    color: "#000000",
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const dotGlow = new MeshBasicMaterial({
    map: glowTexture,
    color: new Color(HOT_PINK).multiplyScalar(GLOW * 0.8),
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const shadow = new Mesh(square, shade);
  shadow.position.z = LAYER.mark;
  const dots = Array.from({ length: RING_DOTS }, () => {
    const dot = new Mesh(square, dotGlow);
    dot.position.z = LAYER.mark + 2;
    return dot;
  });
  const eggShadows = Array.from({ length: MOST_EGGS }, () => {
    const egg = new Mesh(square, eggShade);
    egg.position.z = LAYER.mark;
    return egg;
  });
  object.add(shadow, ...dots, ...eggShadows);
  for (const child of object.children) child.visible = false;

  /** The mark of her glide. */
  const showGlide = (state: GameState) => {
    const boss = walkingLeafOf(state);
    const mark = boss === undefined ? null : glideMark(boss);
    shadow.visible = mark !== null && boss !== undefined;
    for (const dot of dots) dot.visible = shadow.visible;
    if (mark === null || boss === undefined) return;
    const { radius } = WALKING_LEAF;
    const { reach } = WALKING_LEAF.glide;
    shadow.position.x = mark.x;
    shadow.position.y = mark.y;
    // Her shadow turns with her: its long side along her body.
    shadow.rotation.z = Math.atan2(boss.aimY, boss.aimX);
    const grow = 1.5 - 0.5 * mark.part;
    shadow.scale.set(radius * 1.6 * grow, radius * 0.75 * grow, 1);
    shade.opacity = 0.15 + 0.5 * mark.part;
    // The dots pulse while the mark follows Seven; when it is fixed, they burn bright and still.
    const time = state.tick * TICK_SECONDS;
    const pulse = mark.locked ? 1 : 0.6 + 0.4 * Math.sin(time * 14);
    dotGlow.opacity = (0.2 + 0.6 * mark.part) * pulse;
    dots.forEach((dot, index) => {
      const angle = (index / RING_DOTS) * 2 * Math.PI + time * 0.5;
      dot.position.x = mark.x + Math.cos(angle) * reach;
      dot.position.y = mark.y + Math.sin(angle) * reach;
      dot.scale.setScalar(mark.locked ? 9 : 7);
    });
  };

  /** The shadows of her eggs in their flight. */
  const showEggs = (state: GameState) => {
    const flying = state.enemies.filter(
      (enemy): enemy is LeafNymph => enemy.kind === "leafnymph" && enemy.state === "flying",
    );
    eggShadows.forEach((shadow, index) => {
      const egg = flying[index];
      shadow.visible = egg !== undefined;
      if (egg === undefined) return;
      shadow.position.x = egg.toX;
      shadow.position.y = egg.toY;
      // The shadow gets smaller and sharper while the egg comes down.
      shadow.scale.setScalar(LEAF_NYMPH.eggRadius * (1.2 + 0.8 * eggHeight(egg)));
    });
  };

  return {
    object,
    update(state) {
      showGlide(state);
      showEggs(state);
    },
    dispose() {
      square.dispose();
      glowTexture.dispose();
      for (const material of [shade, eggShade, dotGlow]) material.dispose();
    },
  };
}
