import { BufferGeometry, Group, LineBasicMaterial, LineLoop, Vector3 } from "three";
import { bodyOf, STINK, STINKBUG, WEAVER } from "../content/enemies.ts";
import { FRONT_FIELD, SIDE_FIELD, type Field } from "../sim/field.ts";
import { PLAYER_HIT_RADIUS, PLAYER_MARGIN, type GameState } from "../sim/state.ts";
import { LAYER } from "./stage.ts";

/** Lines that show what the sim knows: the hit areas and the limits of the field. */
export type DebugOverlay = {
  object: Group;
  update: (state: GameState, visible: boolean) => void;
  dispose: () => void;
};

type Circle = { x: number; y: number; radius: number };

/** A circle with the radius 1. The scale of its object gives the real radius. */
function circle(): BufferGeometry {
  const points = Array.from({ length: 48 }, (_, index) => {
    const angle = (index / 48) * 2 * Math.PI;
    return new Vector3(Math.cos(angle), Math.sin(angle), 0);
  });
  return new BufferGeometry().setFromPoints(points);
}

/** The limits of the center of Seven in a field. */
function limitsOf({ left, right, top, bottom }: Field): BufferGeometry {
  return new BufferGeometry().setFromPoints([
    new Vector3(left + PLAYER_MARGIN, bottom + PLAYER_MARGIN, 0),
    new Vector3(right - PLAYER_MARGIN, bottom + PLAYER_MARGIN, 0),
    new Vector3(right - PLAYER_MARGIN, top - PLAYER_MARGIN, 0),
    new Vector3(left + PLAYER_MARGIN, top - PLAYER_MARGIN, 0),
  ]);
}

export function createDebugOverlay(): DebugOverlay {
  const object = new Group();
  object.position.z = LAYER.debug;
  object.visible = false;

  const circleGeometry = circle();
  const limits = { front: limitsOf(FRONT_FIELD), side: limitsOf(SIDE_FIELD) };
  const materials: LineBasicMaterial[] = [];
  const line = (color: string, opacity = 1) => {
    const material = new LineBasicMaterial({
      color,
      depthTest: false,
      transparent: opacity < 1,
      opacity,
    });
    materials.push(material);
    return material;
  };

  /** A list of circles in one color. It grows when the sim has more objects. */
  const circles = (color: string) => {
    const material = line(color);
    const loops: LineLoop[] = [];
    return (list: Circle[]) => {
      while (loops.length < list.length) {
        const loop = new LineLoop(circleGeometry, material);
        loops.push(loop);
        object.add(loop);
      }
      loops.forEach((loop, index) => {
        const item = list[index];
        loop.visible = item !== undefined;
        if (item === undefined) return;
        loop.position.set(item.x, item.y, 0);
        loop.scale.setScalar(item.radius);
      });
    };
  };
  const showPlayer = circles("#3df2ff");
  const showPuffs = circles("#fff04a");
  const showEnemies = circles("#ffffff");
  const showDrops = circles("#ff2e88");
  const showSeeds = circles("#9dff5a");
  const showLoot = circles("#ffcf3a");
  const showStink = circles("#c9d145");
  // The webs: an ellipse for each finished web. The stones stick in it.
  const webMaterial = line("#e4e9ec");
  const webLoops: LineLoop[] = [];
  const showWebs = (webs: GameState["webs"]) => {
    while (webLoops.length < webs.length) {
      const loop = new LineLoop(circleGeometry, webMaterial);
      webLoops.push(loop);
      object.add(loop);
    }
    webLoops.forEach((loop, index) => {
      const web = webs[index];
      loop.visible = web !== undefined && web.built >= 1;
      if (web === undefined) return;
      loop.position.set(web.x, web.y, 0);
      loop.rotation.z = web.tilt;
      loop.scale.set(WEAVER.webHalfWidth, WEAVER.webHalfHeight, 1);
    });
  };
  // The center of Seven cannot leave this rectangle.
  const limit = new LineLoop(limits.front, line("#ffffff", 0.6));
  object.add(limit);

  return {
    object,
    update(state, visible) {
      object.visible = visible;
      if (!visible) return;
      limit.geometry = limits[state.field.view];
      showPlayer([{ x: state.player.x, y: state.player.y, radius: PLAYER_HIT_RADIUS }]);
      showPuffs(state.puffs);
      showEnemies(
        state.enemies
          .filter((enemy) => enemy.state !== "waiting")
          .map((enemy) => ({ x: enemy.x, y: enemy.y, radius: bodyOf(enemy.kind).radius })),
      );
      showDrops(state.drops);
      showSeeds(state.seeds);
      showLoot(state.loot);
      // A cloud hurts Seven when his circle touches its circle.
      showStink([
        ...state.clouds.map((cloud) => ({ ...cloud, radius: cloud.radius * STINK.harmPart })),
        ...state.stinkBombs.map((bomb) => ({ ...bomb, radius: STINKBUG.bombRadius })),
      ]);
      showWebs(state.webs);
    },
    dispose() {
      for (const material of materials) material.dispose();
      circleGeometry.dispose();
      limits.front.dispose();
      limits.side.dispose();
    },
  };
}
