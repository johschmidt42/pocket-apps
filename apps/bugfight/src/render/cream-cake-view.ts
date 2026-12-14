import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture } from "three";
import { FLYLORD } from "../content/flylord.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { flylordOf } from "../sim/flylord.ts";
import type { GameState } from "../sim/state.ts";
import { CAKE_PICTURE, paintCreamCake, type CakeStage } from "./cream-cake-painter.ts";
import { LAYER } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";

/**
 * The giant cream cake of the Lord of the Flies (`sim/flylord.ts`): the thing of his arena. It lies at the top of the
 * field, comes with the ground in the arrival, and stays when he is dead. At each new phase he sucks in a big piece: then
 * the next picture shows. All pictures are painted when the cake shows the first time, so that no picture of the fight
 * waits for them.
 */
export type CreamCakeView = {
  object: Group;
  /** `arrival`: the way of the ground that is still to come, in field units. */
  update: (state: GameState, arrival: number) => void;
  /** A new game: the cake is whole again. */
  reset: () => void;
  dispose: () => void;
};

const STAGES: readonly CakeStage[] = [0, 1, 2];

/** The piece is gone when he sucked it in: in the second part of his cry of rage. */
function stageOf(state: GameState): CakeStage | null {
  const boss = flylordOf(state);
  if (boss === undefined) return null;
  const { rageSeconds, gorgeFrom } = FLYLORD;
  const holds =
    boss.state === "raging" && boss.stateTicks < ticksOf(rageSeconds * (gorgeFrom + 0.15));
  const phase = holds ? boss.phase - 1 : boss.phase;
  return phase >= 3 ? 2 : phase === 2 ? 1 : 0;
}

export function createCreamCakeView(): CreamCakeView {
  const object = new Group();
  object.name = "cream-cake";
  object.visible = false;
  object.position.set(FLYLORD.cake.x, FLYLORD.cake.y, LAYER.mark - 8);
  let picture: {
    plane: PlaneGeometry;
    stages: { texture: CanvasTexture; material: MeshBasicMaterial; mesh: Mesh }[];
  } | null = null;
  /** The last stage of this game. The dead boss is not in the field any more: the cake stays as it is. */
  let stage: CakeStage = 0;
  /** The stages that the graphics card has already. A picture goes to the card when it shows the first time: that takes time. */
  let sent = 0;

  const paint = () => {
    const { width, height, units } = CAKE_PICTURE;
    const plane = new PlaneGeometry(units, units);
    const stages = STAGES.map((each) => {
      const texture = canvasTexture(width, height, (context) => {
        paintCreamCake(context, each);
      });
      const material = new MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
      });
      const mesh = new Mesh(plane, material);
      mesh.position.z = -each * 0.1;
      object.add(mesh);
      return { texture, material, mesh };
    });
    return { plane, stages };
  };

  return {
    object,
    update(state, arrival) {
      // The waiting boss of a new game behind the map of the campaign brings no cake.
      const boss = flylordOf(state);
      object.visible = state.wave.flylord !== undefined && boss?.state !== "waiting";
      if (!object.visible) return;
      picture ??= paint();
      stage = stageOf(state) ?? stage;
      object.position.y = FLYLORD.cake.y + arrival;
      // While the cake comes into the field, each next picture shows for one frame under the whole cake. Then no frame of
      // the fight waits for it.
      picture.stages.forEach(({ mesh }, index) => {
        mesh.visible = index === stage || index === sent;
      });
      if (sent < STAGES.length) sent += 1;
    },
    reset() {
      stage = 0;
    },
    dispose() {
      if (picture === null) return;
      picture.plane.dispose();
      for (const { texture, material } of picture.stages) {
        texture.dispose();
        material.dispose();
      }
    },
  };
}
