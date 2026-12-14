import {
  AdditiveBlending,
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  type ColorRepresentation,
  type Texture,
} from "three";
import { POPCORN, type KernelSize } from "../content/popcorn.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { burstReach, kernelBodyOf, muffinsOf, panShake, popBurstsOf } from "../sim/popcorn.ts";
import type { GameState, Kernel } from "../sim/state.ts";
import { between } from "./between.ts";
import { shadowOf, textureOf } from "./canvas-of.ts";
import { createChainNumbers } from "./chain-numbers.ts";
import { createGlowTexture } from "./glow-texture.ts";
import {
  paintBurst,
  paintGrill,
  paintMuffin,
  paintPan,
  paintPiece,
  paintPuff,
  paintTargetRing,
  PIECE_FORMS,
  POPCORN_PICTURE,
} from "./popcorn-painter.ts";
import { createPieces, type Puff } from "./popcorn-pieces.ts";
import { LAYER } from "./stage.ts";

/**
 * The popcorn level (`sim/popcorn.ts`): the grill with the pan at the top, the five muffins at the bottom with a pink ring
 * that closes while a kernel falls to them, the glow and the smoke of the kernels, the bursts with their reach, the
 * popcorn that lies around, and the number of each chain.
 */
export type PopcornView = {
  /** On the cloth: the grill, the muffins and the popcorn. Under the kernels: their glow and their smoke. */
  floor: Group;
  /** Over the kernels: the bursts and the numbers. */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  /** Takes the popcorn and the smoke away. For a new game. */
  reset: () => void;
  dispose: () => void;
};

const DANGER = "#ff4f7d";
const MOST = { pieces: 240, puffs: 520, glows: 70, bursts: 40 };
/** A kernel leaves so many puffs of smoke in a second, a burnt muffin fewer. */
const SMOKE = { perSecond: 17, life: 0.95, burntPerSecond: 5, burntLife: 1.7 };
/** The popcorn of each size of kernel: the number of its pieces, the size of the largest one, and their speed. */
const POPPED: Record<KernelSize, { pieces: number; size: number; speed: number }> = {
  small: { pieces: 3, size: 78, speed: 210 },
  split: { pieces: 4, size: 86, speed: 240 },
  big: { pieces: 7, size: 122, speed: 340 },
  giant: { pieces: 34, size: 190, speed: 900 },
};
/** The muffins drop in one after the other at the start. */
const DROP_IN = { first: 0.15, next: 0.13, seconds: 0.5 };
/** The ring of a muffin shows in the last part of the flight of a kernel. */
const RING_FROM = 0.45;

const SMOKE_LIGHT = new Color("#9a8d94");
const SMOKE_DARK = new Color("#3a2e36");

/** A piece that lies on the cloth gets darker: the kernels and the pollen in the air are easier to see over it. */
const LYING = new Color("#a39f9c");
const WHITE = new Color("#ffffff");

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

type Plane = Mesh<PlaneGeometry, MeshBasicMaterial>;

export function createPopcornView(): PopcornView {
  const floor = new Group();
  floor.name = "popcornFloor";
  const over = new Group();
  over.name = "popcornOver";
  const numbers = createChainNumbers();
  over.add(numbers.object);
  const plane = new PlaneGeometry(1, 1);
  const materials: MeshBasicMaterial[] = [];
  const pieces = createPieces(MOST.pieces, PIECE_FORMS);
  const puffs: Puff[] = [];
  let nextPuff = 0;
  let smokeDue = 0;
  let burntDue = 0;
  let time = 0;
  /** The seconds since a muffin changed: it springs. */
  let springs: number[] = POPCORN.muffins.map(() => 9);
  const spot = new Object3D();
  const color = new Color();
  /** Painted when the level first shows: most games have no popcorn. */
  let pictures: ReturnType<typeof paint> | null = null;

  const flat = (map: Texture, tint: ColorRepresentation = "#ffffff"): MeshBasicMaterial => {
    const material = new MeshBasicMaterial({
      map,
      color: tint,
      transparent: true,
      depthWrite: false,
    });
    materials.push(material);
    return material;
  };
  const many = (material: MeshBasicMaterial, count: number, z: number): InstancedMesh => {
    const mesh = new InstancedMesh(plane, material, count);
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.position.z = z;
    floor.add(mesh);
    return mesh;
  };

  const paint = () => {
    const pieceCanvases = Array.from({ length: PIECE_FORMS }, (_, form) => paintPiece(form));
    const maps = {
      grill: textureOf(paintGrill()),
      pan: textureOf(paintPan()),
      fresh: textureOf(paintMuffin("fresh")),
      burnt: textureOf(paintMuffin("burnt")),
      saved: textureOf(paintMuffin("saved")),
      burst: textureOf(paintBurst()),
      ring: textureOf(paintTargetRing()),
      puff: textureOf(paintPuff()),
      glow: createGlowTexture(),
    };
    const grill: Plane = new Mesh(plane, flat(maps.grill));
    grill.scale.setScalar(POPCORN_PICTURE.grill);
    grill.position.set(POPCORN.pan.x, POPCORN.pan.y + 30, LAYER.mark - 8);
    const heat: Plane = new Mesh(plane, flat(maps.glow, "#ff5a1c"));
    heat.material.blending = AdditiveBlending;
    heat.position.set(POPCORN.pan.x, POPCORN.pan.y, LAYER.mark - 7);
    const pan: Plane = new Mesh(plane, flat(maps.pan));
    pan.scale.set(POPCORN_PICTURE.pan.width, POPCORN_PICTURE.pan.height, 1);
    const muffins = POPCORN.muffins.map(() => {
      const muffin: Plane = new Mesh(plane, flat(maps.fresh));
      const ring: Plane = new Mesh(plane, flat(maps.ring, DANGER));
      floor.add(muffin, ring);
      return { muffin, ring };
    });
    floor.add(grill, heat, pan);
    const pieceMeshes = pieceCanvases.map((canvas) => {
      const map = textureOf(canvas);
      const shade = textureOf(shadowOf(canvas, "#0b0a24", 24));
      const shadowMaterial = flat(shade);
      shadowMaterial.opacity = 0.36;
      return {
        map,
        shade,
        shadows: many(shadowMaterial, MOST.pieces, LAYER.mark + 6),
        pieces: many(flat(map), MOST.pieces, LAYER.mark + 8),
      };
    });
    const glowMaterial = flat(maps.glow, "#ff5a1c");
    glowMaterial.blending = AdditiveBlending;
    const smokeMaterial = flat(maps.puff);
    smokeMaterial.opacity = 0.5;
    const smoke = many(smokeMaterial, MOST.puffs, -60);
    const glows = many(glowMaterial, MOST.glows, -50);
    const bursts = Array.from({ length: MOST.bursts }, () => {
      const burst: Plane = new Mesh(plane, flat(maps.burst));
      burst.visible = false;
      over.add(burst);
      return burst;
    });
    return { maps, heat, pan, muffins, pieceMeshes, smoke, glows, bursts };
  };
  type Pictures = ReturnType<typeof paint>;

  const puff = (one: Puff) => {
    if (puffs.length < MOST.puffs) puffs.push(one);
    else puffs[nextPuff % MOST.puffs] = one;
    nextPuff += 1;
  };

  const hear = (events: readonly SimEvent[], state: GameState) => {
    for (const event of events) {
      if (event.type === "kernel-pop") {
        const { pieces: count, size, speed } = POPPED[event.size];
        pieces.jump(event.x, event.y, count, size, speed);
      }
      if (event.type === "muffin-burnt" || event.type === "muffin-saved") {
        const nearest = POPCORN.muffins.reduce(
          (best, { x }, index) =>
            Math.abs(x - event.x) < Math.abs((POPCORN.muffins[best]?.x ?? 0) - event.x)
              ? index
              : best,
          0,
        );
        springs[nearest] = 0;
      }
    }
    for (const { chain, number, x, y, ticks } of popBurstsOf(state)) {
      if (ticks <= 2 && number === chain.length && number > 1) numbers.show(chain.id, number, x, y);
    }
  };

  const showMuffins = ({ maps, muffins }: Pictures, state: GameState, kernels: Kernel[]) => {
    const since = (state.tick - state.round.startTick) / TICKS_PER_SECOND;
    const now = muffinsOf(state);
    muffins.forEach(({ muffin, ring }, index) => {
      const at = POPCORN.muffins[index] ?? { x: 0, y: 0 };
      const look = now[index] ?? "fresh";
      muffin.material.map = maps[look];
      // It drops in at the start.
      const part = clamp((since - DROP_IN.first - index * DROP_IN.next) / DROP_IN.seconds);
      const landed = since - DROP_IN.first - index * DROP_IN.next - DROP_IN.seconds;
      const spring = Math.min(springs[index] ?? 9, landed < 0 ? 9 : landed);
      const dent = 0.24 * Math.exp(-spring * 7) * Math.cos(spring * 24);
      const breath = look === "burnt" ? 0 : 0.018 * Math.sin(time * 4 + index * 1.7);
      const size = POPCORN_PICTURE.muffin * (1 + 1.3 * (1 - part) * (1 - part));
      muffin.scale.set(size * (1 + dent + breath), size * (1 - dent + breath), 1);
      muffin.material.opacity = clamp(part * 3);
      muffin.position.set(at.x, at.y, LAYER.mark + 10);
      muffin.rotation.z = 0.06 * Math.sin(index * 5);
      // The ring shows the kernel that lands here next.
      const near = kernels
        .filter(({ muffin: goal }) => goal === index)
        .reduce((most, { way }) => Math.max(most, way), 0);
      const close = clamp((near - RING_FROM) / (1 - RING_FROM));
      ring.visible = close > 0;
      ring.position.set(at.x, at.y, LAYER.mark + 9);
      ring.scale.setScalar(178 * (2.1 - 1.1 * close));
      ring.rotation.z = time * 1.4;
      ring.material.opacity = 0.25 + 0.7 * close;
    });
  };

  const showSmoke = ({ smoke, glows }: Pictures, kernels: Kernel[], alpha: number) => {
    for (let index = puffs.length - 1; index >= 0; index--) {
      const one = puffs[index];
      if (one === undefined) continue;
      const part = one.age / one.life;
      const size = part >= 1 ? 0 : one.size * (0.5 + 1.1 * part) * Math.min((1 - part) * 2.2, 1);
      spot.rotation.z = 0;
      spot.position.set(one.x + part * 10, one.y + part * 26, 0);
      spot.scale.set(size, size, 1);
      spot.updateMatrix();
      smoke.setMatrixAt(index, spot.matrix);
      smoke.setColorAt(index, color.lerpColors(SMOKE_LIGHT, SMOKE_DARK, one.dark));
    }
    smoke.count = puffs.length;
    smoke.instanceMatrix.needsUpdate = true;
    if (smoke.instanceColor !== null) smoke.instanceColor.needsUpdate = true;
    const shining = kernels.slice(0, MOST.glows);
    shining.forEach((kernel, index) => {
      const { x, y } = between(kernel, alpha);
      const size = kernelBodyOf(kernel.size).radius * (5.4 + 0.5 * Math.sin(time * 13 + kernel.id));
      spot.position.set(x, y, 0);
      spot.scale.set(size, size, 1);
      spot.updateMatrix();
      glows.setMatrixAt(index, spot.matrix);
    });
    glows.count = shining.length;
    glows.instanceMatrix.needsUpdate = true;
  };

  const addSmoke = (kernels: Kernel[], state: GameState, seconds: number, alpha: number) => {
    for (const one of puffs) one.age += seconds;
    smokeDue += seconds * SMOKE.perSecond;
    burntDue += seconds * SMOKE.burntPerSecond;
    if (smokeDue >= 1) {
      smokeDue %= 1;
      for (const kernel of kernels) {
        const { x, y } = between(kernel, alpha);
        const size = kernelBodyOf(kernel.size).radius * 1.45;
        puff({ x, y, age: 0, life: SMOKE.life, size, dark: 0.35 });
      }
    }
    if (burntDue < 1) return;
    burntDue %= 1;
    muffinsOf(state).forEach((muffin, index) => {
      const at = POPCORN.muffins[index];
      if (muffin !== "burnt" || at === undefined) return;
      const x = at.x + 26 * Math.sin(time * 7 + index);
      puff({ x, y: at.y + 14, age: 0, life: SMOKE.burntLife, size: 46, dark: 0.85 });
    });
  };

  const showPieces = ({ pieceMeshes }: Pictures) => {
    pieceMeshes.forEach((meshes, form) => {
      let count = 0;
      for (const piece of pieces.list) {
        if (piece.form !== form) continue;
        spot.rotation.z = piece.turn;
        spot.scale.setScalar(piece.size);
        spot.position.set(piece.x + 5 + piece.high * 46, piece.y - 7 - piece.high * 70, 0);
        spot.updateMatrix();
        meshes.shadows.setMatrixAt(count, spot.matrix);
        spot.scale.setScalar(piece.size * (1 + 0.7 * piece.high));
        spot.position.set(piece.x, piece.y, 0);
        spot.updateMatrix();
        meshes.pieces.setMatrixAt(count, spot.matrix);
        color.lerpColors(WHITE, LYING, piece.quiet);
        meshes.pieces.setColorAt(count, color);
        count += 1;
      }
      for (const mesh of [meshes.shadows, meshes.pieces]) {
        mesh.count = count;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
      }
    });
    spot.rotation.z = 0;
  };

  const showBursts = ({ bursts }: Pictures, state: GameState) => {
    const now = popBurstsOf(state);
    bursts.forEach((mesh, index) => {
      const burst = now[index];
      mesh.visible = burst !== undefined;
      if (burst === undefined) return;
      const { growSeconds, staySeconds, giantSeconds } = POPCORN.burst;
      const grow = burst.size === "giant" ? giantSeconds : growSeconds;
      const age = burst.ticks / TICKS_PER_SECOND;
      mesh.position.set(burst.x, burst.y, LAYER.shots - 40);
      mesh.scale.setScalar(Math.max(burstReach(burst), 1) * 2.06);
      // The burst of the giant one fills the field: it is only a thin veil, so that the player sees everything.
      mesh.material.opacity =
        (burst.size === "giant" ? 0.22 : 0.8) * clamp((grow + staySeconds - age) / staySeconds);
    });
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const show = state.wave.popcorn !== undefined;
      floor.visible = show;
      over.visible = show;
      if (!show) return;
      pictures ??= paint();
      time += seconds;
      springs = springs.map((age) => age + seconds);
      const kernels = state.enemies.filter((enemy): enemy is Kernel => enemy.kind === "kernel");
      hear(events, state);
      const shake = panShake(state);
      const { pan, heat } = pictures;
      pan.position.set(
        POPCORN.pan.x + Math.sin(time * 61) * 8 * shake,
        POPCORN.pan.y + Math.cos(time * 53) * 7 * shake,
        LAYER.mark - 6,
      );
      pan.rotation.z = Math.sin(time * 47) * 0.045 * shake;
      pan.scale.setScalar(POPCORN_PICTURE.pan.width * (1 + 0.03 * shake * Math.sin(time * 37)));
      heat.scale.setScalar(620 + 60 * Math.sin(time * 3.1) + 160 * shake);
      heat.material.opacity = 0.3 + 0.35 * shake;
      showMuffins(pictures, state, kernels);
      addSmoke(kernels, state, seconds, alpha);
      showSmoke(pictures, kernels, alpha);
      pieces.move(seconds);
      showPieces(pictures);
      showBursts(pictures, state);
      numbers.update(seconds);
    },
    reset() {
      pieces.clear();
      puffs.length = 0;
      nextPuff = 0;
      springs = POPCORN.muffins.map(() => 9);
      numbers.reset();
    },
    dispose() {
      plane.dispose();
      numbers.dispose();
      for (const material of materials) material.dispose();
      if (pictures === null) return;
      for (const map of Object.values(pictures.maps)) map.dispose();
      for (const one of pictures.pieceMeshes) {
        one.map.dispose();
        one.shade.dispose();
        one.shadows.dispose();
        one.pieces.dispose();
      }
      pictures.smoke.dispose();
      pictures.glows.dispose();
    },
  };
}
