import {
  AdditiveBlending,
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { EGG_THIEVES } from "../content/egg-thieves.ts";
import { eggsOf } from "../sim/egg-thieves.ts";
import type { Egg, GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { paintClutchLeaf, paintEgg, paintOpenEgg } from "./egg-painter.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { LAYER } from "./stage.ts";

/**
 * The eggs of the ladybugs in the level of the egg thieves (`sim/egg-thieves.ts`): three leaves at the bottom with golden
 * eggs on them, the eggs in the jaws of the thieves, the eggs on the ground and those that hang behind Seven. An egg on
 * the ground shines and blinks: the player must see it at once.
 */
export type EggsView = {
  /** The leaves, and the eggs on them and on the ground: under the enemies. */
  floor: Group;
  /** The eggs that a thief or Seven carries: over the enemies. */
  carried: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

/** The size of the pictures in the field. */
const LEAF = { width: 270, height: 150 };
const EGG = { width: 34, height: 44 };
const GLOW = 150;

/** Each egg of a clutch leans a little to its own side. */
const leanOf = (id: number) => ((id * 5) % 7) / 10 - 0.3;

function textureOf(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The meshes of one egg. */
type EggPicture = { egg: Mesh; glow: Mesh; glowMaterial: MeshBasicMaterial; turn: number };

export function createEggsView(): EggsView {
  const floor = new Group();
  floor.name = "eggs";
  const carried = new Group();
  carried.name = "carriedEggs";
  carried.position.z = LAYER.shots - 20;
  const plane = new PlaneGeometry(1, 1);
  let time = 0;
  /** Painted when the first level with eggs shows: most games have none. */
  let pictures: ReturnType<typeof paint> | null = null;

  const paint = () => {
    const flat = (canvas: HTMLCanvasElement) =>
      new MeshBasicMaterial({ map: textureOf(canvas), transparent: true, depthWrite: false });
    const leaves = EGG_THIEVES.leaves.map(({ x, y }, index) => {
      const material = flat(paintClutchLeaf(index));
      const mesh = new Mesh(plane, material);
      mesh.scale.set(LEAF.width, LEAF.height, 1);
      mesh.position.set(x, y, LAYER.mark);
      floor.add(mesh);
      return material;
    });
    const whole = flat(paintEgg());
    const open = flat(paintOpenEgg());
    const glowMap = createGlowTexture();
    const eggs = EGG_THIEVES.homes.map((): EggPicture => {
      const glowMaterial = new MeshBasicMaterial({
        map: glowMap,
        color: "#ffd23a",
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
      });
      const glow = new Mesh(plane, glowMaterial);
      glow.scale.setScalar(GLOW);
      const egg = new Mesh(plane, whole);
      egg.scale.set(EGG.width, EGG.height, 1);
      return { egg, glow, glowMaterial, turn: 0 };
    });
    return { leaves, whole, open, glowMap, eggs };
  };

  /** An egg now: its place, its layer, its turn and its shine. */
  const showEgg = (picture: EggPicture, egg: Egg, alpha: number, seconds: number) => {
    const { egg: mesh, glow, glowMaterial } = picture;
    const held = egg.state === "stolen" || egg.state === "carried" || egg.state === "returning";
    const parent = held ? carried : floor;
    if (mesh.parent !== parent) parent.add(glow, mesh);
    mesh.visible = egg.state !== "lost";
    glow.visible = mesh.visible;
    const { x, y } = between(egg, alpha);
    const z = held ? 0 : LAYER.mark + 3 + egg.id * 0.1;
    mesh.position.set(x, y, z);
    glow.position.set(x, y, z - 0.05);
    const pulse = 0.5 + 0.5 * Math.sin(time * 7 + egg.id);
    const lying = egg.state === "lying";
    // On the ground, it rocks and blinks; on its way home, it spins.
    if (egg.state === "returning") picture.turn += seconds * 14;
    else if (lying) picture.turn = 0.5 * Math.sin(time * 5 + egg.id);
    else picture.turn = leanOf(egg.id);
    mesh.rotation.z = picture.turn;
    const grow = lying ? 1.12 + 0.12 * pulse : 1;
    mesh.scale.set(EGG.width * grow, EGG.height * grow, 1);
    glowMaterial.opacity =
      egg.state === "open" ? 0 : lying ? 0.35 + 0.45 * pulse : held ? 0.35 : 0.12;
  };

  return {
    floor,
    carried,
    update(state, alpha, seconds) {
      const eggs = eggsOf(state);
      const show = eggs.length > 0;
      floor.visible = show;
      carried.visible = show;
      if (!show) return;
      pictures ??= paint();
      time += seconds;
      for (const egg of eggs) {
        const picture = pictures.eggs[egg.id];
        if (picture === undefined) continue;
        picture.egg.material = egg.state === "open" ? pictures.open : pictures.whole;
        showEgg(picture, egg, alpha, seconds);
      }
    },
    dispose() {
      plane.dispose();
      if (pictures === null) return;
      for (const material of [...pictures.leaves, pictures.whole, pictures.open]) {
        material.map?.dispose();
        material.dispose();
      }
      pictures.glowMap.dispose();
      for (const { glowMaterial } of pictures.eggs) glowMaterial.dispose();
    },
  };
}
