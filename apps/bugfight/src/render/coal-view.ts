import {
  AdditiveBlending,
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type CanvasTexture,
  type ColorRepresentation,
  type Texture,
} from "three";
import { COAL, FOSSILS, type FossilName } from "../content/coal.ts";
import { wakeParts } from "../sim/coal-fossils.ts";
import { BURST_TICKS, chuteMouth, chutesNow, lumpBodyOf } from "../sim/coal.ts";
import { lumpsOf } from "../sim/coal-lumps.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { lightAt, nearestLamp } from "../sim/lamps.ts";
import type { GameState, Lump } from "../sim/state.ts";
import { between } from "./between.ts";
import { shadowOf, textureOf } from "./canvas-of.ts";
import { createCoalCreatures } from "./coal-creatures.ts";
import { brickShape, lumpShape } from "./coal-geometry.ts";
import { createLumpMesh, FLAT, type LumpLook } from "./coal-lump-mesh.ts";
import {
  COAL_PICTURE,
  paintBlast,
  paintBoot,
  paintBubble,
  paintChute,
  paintCracks,
  paintPrint,
} from "./coal-painter.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { LAYER } from "./stage.ts";

/**
 * The coal chute (`sim/coal.ts`): the chutes of sheet iron at the edge, the lumps that roll with their shade and their trail
 * of dust, the prints in them, the free slabs in their bubbles, the bursts of the briquettes, and the creatures that Seven
 * wakes.
 */
export type CoalView = {
  /** On the floor: the dust, the shades and the glow. Over them: the lumps. */
  floor: Group;
  /** Over the lumps: the chutes, the bursts, the slabs and the creatures. */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  /** Forgets the dust and the turns of the lumps. For a new game. */
  reset: () => void;
  dispose: () => void;
};

const MOST = {
  lumps: 130,
  puffs: 900,
  glows: 40,
  bursts: 12,
  prints: 10,
  slabs: 4,
  chutes: 3,
  boots: 2,
};
/** The forms of a lump of coal. */
const FORMS = 5;

const look = (body: string, rim: string, shine: number, metal = 0): LumpLook => ({
  body: new Color(body),
  rim: new Color(rim),
  shine,
  metal,
});
const LOOKS = {
  coal: look("#303b57", "#93a8d2", 0.6),
  briquette: look("#30262c", "#ff9a4a", 0.15),
  anthracite: look("#27406b", "#a9dcff", 1.1),
  pyrite: look("#3a4358", "#c3ccb2", 0.8, 0.5),
  rock: look("#6f6a70", "#b9b3ac", 0.05),
  // The last lump of a load: it glows in gold, as the pollen that it gives.
  last: look("#4d4a52", "#ffd765", 1),
};

/** A lump leaves dust behind it: so many puffs in a second, for each length that it rolls in it. */
const TRAIL = { gap: 13, life: 0.95 };
const FLASH_SECONDS = 0.07;

type Plane = Mesh<PlaneGeometry, MeshBasicMaterial>;
type Puff = { x: number; y: number; age: number; size: number };
/** What the picture knows of a lump: how it lies, and how far it rolled since its last puff. */
type Rolling = { turn: Quaternion; spin: number; way: number; flash: number; seen: boolean };

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

export function createCoalView(): CoalView {
  const floor = new Group();
  floor.name = "coalFloor";
  const over = new Group();
  over.name = "coalOver";
  const plane = new PlaneGeometry(1, 1);
  const materials: MeshBasicMaterial[] = [];
  const rollings = new Map<number, Rolling>();
  const puffs: Puff[] = [];
  let nextPuff = 0;
  let time = 0;
  const spot = new Object3D();
  const color = new Color();
  const axis = new Vector3();
  const step = new Quaternion();
  /** Made when the level first shows: most games have no coal. */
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
  const pool = (count: number, map: Texture, parent: Group): Plane[] =>
    Array.from({ length: count }, () => {
      const one: Plane = new Mesh(plane, flat(map));
      one.visible = false;
      parent.add(one);
      return one;
    });

  const paint = () => {
    const boot = paintBoot();
    const prints = new Map<FossilName, CanvasTexture>(
      FOSSILS.map((name) => [name, textureOf(paintPrint(name))]),
    );
    const maps = {
      glow: createGlowTexture(),
      burst: textureOf(paintBlast()),
      chute: textureOf(paintChute()),
      bubble: textureOf(paintBubble()),
      cracks: textureOf(paintCracks()),
      boot: textureOf(boot),
      bootShade: textureOf(shadowOf(boot, "#050716", 24)),
    };
    const meshes = {
      coal: Array.from({ length: FORMS }, (_, form) =>
        createLumpMesh(`coal-${String(form)}`, lumpShape(form, 15 + form, 0.9), MOST.lumps),
      ),
      anthracite: createLumpMesh("anthracite", lumpShape(21, 12, 0.35), 12),
      briquette: createLumpMesh("briquette", brickShape(), 12),
      block: createLumpMesh("block", lumpShape(30, 46, 0.5), 2),
      rock: createLumpMesh("rock", lumpShape(41, 30, 0.75), 4),
    };
    const all = [...meshes.coal, meshes.anthracite, meshes.briquette, meshes.block, meshes.rock];
    for (const mesh of all) floor.add(mesh.object);
    const dustMaterial = flat(maps.glow);
    dustMaterial.opacity = 0.26;
    const dust = many(dustMaterial, MOST.puffs, LAYER.mark + 4);
    const shadeMaterial = flat(maps.glow, "#03040f");
    shadeMaterial.opacity = 0.95;
    const shades = many(shadeMaterial, MOST.lumps, LAYER.mark + 8);
    const glowMaterial = flat(maps.glow);
    glowMaterial.blending = AdditiveBlending;
    const glows = many(glowMaterial, MOST.glows, LAYER.mark + 10);
    const creatures = createCoalCreatures();
    over.add(creatures.object);
    const chutes = pool(MOST.chutes, maps.chute, over);
    const firstPrint = prints.get("fern") ?? maps.bubble;
    return {
      ...{ maps, prints, meshes, all, dust, shades, glows, creatures, chutes },
      bursts: pool(MOST.bursts, maps.burst, over),
      lumpPrints: pool(MOST.prints, firstPrint, floor),
      slabs: pool(MOST.slabs, firstPrint, over),
      bubbles: pool(MOST.slabs, maps.bubble, over),
      cracks: pool(1, maps.cracks, floor),
      boots: pool(MOST.boots, maps.boot, floor),
      bootShades: pool(MOST.boots, maps.bootShade, floor),
    };
  };
  type Pictures = ReturnType<typeof paint>;

  const rollingOf = (lump: Lump): Rolling => {
    const known = rollings.get(lump.id);
    if (known !== undefined) return known;
    // Each lump starts at its own side. The number of the lump is its dice.
    const turn = new Quaternion().setFromAxisAngle(
      axis
        .set(Math.sin(lump.id * 2.4), Math.cos(lump.id * 1.7), Math.sin(lump.id * 5.1))
        .normalize(),
      lump.id * 2.1,
    );
    const rolling = { turn, spin: lump.id * 1.3, way: 0, flash: 0, seen: true };
    if (slides(lump)) turn.identity();
    rollings.set(lump.id, rolling);
    return rolling;
  };

  /** A lump with a print slides with its print up: the player sees it. The block, the rock and the bricks slide too. */
  const slides = ({ stuff, size, fossil }: Lump) =>
    fossil !== null ||
    size === "block" ||
    stuff === "rock" ||
    stuff === "briquette" ||
    stuff === "boot";

  const roll = (lump: Lump, rolling: Rolling, seconds: number) => {
    const { radius } = lumpBodyOf(lump);
    const fast = Math.hypot(lump.speedX, lump.speedY);
    if (fast < 1) return;
    if (slides(lump)) {
      const lazy = lump.size === "block" || lump.stuff === "rock" ? 0.12 : 0.5;
      rolling.spin += (seconds * lazy * fast * (lump.id % 2 === 0 ? 1 : -1)) / radius;
      rolling.turn.setFromAxisAngle(axis.set(0, 0, 1), rolling.spin);
    } else {
      step.setFromAxisAngle(
        axis.set(-lump.speedY / fast, lump.speedX / fast, 0),
        (fast * seconds) / radius,
      );
      rolling.turn.premultiply(step).normalize();
    }
    rolling.way += fast * seconds;
  };

  const showLumps = (shown: Pictures, state: GameState, alpha: number, seconds: number) => {
    const { meshes, all, shades, lumpPrints, boots, bootShades, prints, glows } = shown;
    const [cracks] = shown.cracks;
    for (const mesh of all) mesh.begin();
    for (const one of [...lumpPrints, ...boots, ...bootShades, ...shown.cracks])
      one.visible = false;
    for (const rolling of rollings.values()) rolling.seen = false;
    let shade = 0;
    let glow = 0;
    let print = 0;
    let boot = 0;
    const addGlow = (x: number, y: number, size: number, hex: string, strong: number) => {
      if (glow >= MOST.glows) return;
      spot.rotation.z = 0;
      spot.position.set(x, y, 0);
      spot.scale.set(size, size, 1);
      spot.updateMatrix();
      glows.setMatrixAt(glow, spot.matrix);
      glows.setColorAt(glow, color.set(hex).multiplyScalar(strong));
      glow += 1;
    };
    for (const lump of lumpsOf(state)) {
      const rolling = rollingOf(lump);
      rolling.seen = true;
      rolling.flash = Math.max(rolling.flash - seconds / FLASH_SECONDS, 0);
      roll(lump, rolling, seconds);
      const { x, y } = between(lump, alpha);
      const { radius } = lumpBodyOf(lump);
      if (rolling.way > TRAIL.gap) {
        rolling.way = 0;
        puff({
          x: x + (Math.random() - 0.5) * radius,
          y: y - radius * 0.2,
          age: 0,
          size: 22 + radius * (1.1 + 0.8 * Math.random()),
        });
      }
      if (shade < MOST.lumps) {
        spot.rotation.z = 0;
        spot.position.set(x + 4 + radius * 0.1, y - 5 - radius * 0.2, 0);
        spot.scale.set(radius * 3.1, radius * 2.9, 1);
        spot.updateMatrix();
        shades.setMatrixAt(shade, spot.matrix);
        shade += 1;
      }
      if (lump.stuff === "boot") {
        const [sprite, dark] = [boots[boot], bootShades[boot]];
        boot += 1;
        if (sprite === undefined || dark === undefined) continue;
        const size = COAL_PICTURE.boot * (1 + 0.16 * rolling.flash);
        sprite.visible = true;
        sprite.position.set(x, y, 10);
        sprite.rotation.z = rolling.spin;
        sprite.scale.setScalar(size);
        dark.visible = true;
        dark.position.set(x + 7, y - 11, LAYER.mark + 9);
        dark.rotation.z = rolling.spin;
        dark.scale.setScalar(size * 1.06);
        dark.material.opacity = 0.5;
        continue;
      }
      const lamp = nearestLamp(state, lump);
      const light = lightAt(state, x, y);
      const far = lamp === null ? 1 : Math.max(Math.hypot(lamp.x - x, lamp.y - y), 1);
      const heat = heatOf(lump);
      const mesh =
        lump.stuff === "rock" || lump.stuff === "briquette" || lump.stuff === "anthracite"
          ? meshes[lump.stuff]
          : lump.size === "block"
            ? meshes.block
            : meshes.coal[lump.id % FORMS];
      mesh?.add({
        ...{ x, y, radius, heat },
        // A lump that came later lies a little higher: two lumps that touch do not cut each other in half.
        z: (lump.id % 40) * 0.3 - (lump.size === "block" ? 20 : 0),
        turn: rolling.turn,
        look: lump.last ? LOOKS.last : LOOKS[lump.stuff],
        lamp: {
          x: lamp === null ? 0 : (lamp.x - x) / far,
          y: lamp === null ? 0 : (lamp.y - y) / far,
          light: state.wave.lamps === undefined ? 0.5 : light,
        },
        flash: lump.size === "block" ? rolling.flash * 0.16 : rolling.flash,
      });
      if (lump.stuff === "briquette")
        addGlow(x, y, radius * (5 + 2 * heat), "#ff6a1e", 0.5 + 0.9 * heat);
      if (lump.last) addGlow(x, y, radius * (7 + Math.sin(time * 8)), "#ffcf52", 1.1);
      if (lump.fossil === null) continue;
      // The print lies on its top. It breathes in a pale light.
      addGlow(x, y, radius * 3.6, "#8fd8ff", 0.35 + 0.12 * Math.sin(time * 3));
      const decal = lumpPrints[print];
      print += 1;
      if (decal === undefined) continue;
      decal.visible = true;
      decal.material.map = prints.get(lump.fossil) ?? null;
      decal.material.color.setScalar(
        0.85 + 0.25 * light + 0.5 * rolling.flash * (lump.size === "block" ? 0.16 : 1),
      );
      decal.position.set(x, y, radius * FLAT + 14);
      decal.rotation.z = rolling.spin;
      decal.scale.setScalar(radius * (lump.size === "block" ? 1.2 : 1.72));
      if (lump.size !== "block" || cracks === undefined) continue;
      cracks.visible = true;
      cracks.material.opacity = clamp(1.15 * (1 - lump.hitPoints / lumpBodyOf(lump).hitPoints));
      cracks.position.set(x, y, radius * FLAT + 13);
      cracks.rotation.z = rolling.spin;
      cracks.scale.setScalar(radius * 1.86);
    }
    for (const mesh of all) mesh.end();
    shades.count = shade;
    shades.instanceMatrix.needsUpdate = true;
    glows.count = glow;
    glows.instanceMatrix.needsUpdate = true;
    if (glows.instanceColor !== null) glows.instanceColor.needsUpdate = true;
    for (const [id, { seen }] of rollings) if (!seen) rollings.delete(id);
  };

  /** A briquette glows calmly. Near the end of its fuse, it blinks faster and faster. */
  const heatOf = ({ stuff, fuseTicks }: Lump): number => {
    if (stuff !== "briquette") return 0;
    const left = fuseTicks / TICKS_PER_SECOND;
    const { warnSeconds } = COAL.briquette;
    if (left > warnSeconds) return 0.62 + 0.08 * Math.sin(time * 5);
    const part = 1 - Math.max(left, 0) / warnSeconds;
    return Math.sin((4 + 9 * part) * part * warnSeconds * 5) > 0 ? 1 : 0.4;
  };

  const puff = (one: Puff) => {
    if (puffs.length < MOST.puffs) puffs.push(one);
    else puffs[nextPuff % MOST.puffs] = one;
    nextPuff += 1;
  };

  const showDust = ({ dust }: Pictures, seconds: number) => {
    puffs.forEach((one, index) => {
      one.age += seconds;
      const part = one.age / TRAIL.life;
      const size = part >= 1 ? 0 : one.size * (0.55 + 0.75 * part) * Math.min((1 - part) * 2.4, 1);
      spot.rotation.z = index;
      spot.position.set(one.x, one.y + part * 9, 0);
      spot.scale.set(size, size, 1);
      spot.updateMatrix();
      dust.setMatrixAt(index, spot.matrix);
      dust.setColorAt(index, DUST);
    });
    dust.count = puffs.length;
    dust.instanceMatrix.needsUpdate = true;
    if (dust.instanceColor !== null) dust.instanceColor.needsUpdate = true;
  };

  const showChutes = ({ chutes }: Pictures, state: GameState) => {
    const now = chutesNow(state);
    chutes.forEach((mesh, index) => {
      const chute = now[index];
      mesh.visible = chute !== undefined && chute.out > 0;
      if (chute === undefined) return;
      const { at, out } = chuteMouth(chute);
      const { width, height } = COAL_PICTURE.chute;
      // It comes out of the wall with a swing, and it goes back.
      const way = chute.out * chute.out * (3 - 2 * chute.out);
      const depth = height * (way - 0.5) - height * 0.16;
      const shake = {
        x: Math.sin(time * 67) * 5 * chute.shake,
        y: Math.cos(time * 59) * 5 * chute.shake,
      };
      mesh.position.set(at.x + out.x * depth + shake.x, at.y + out.y * depth + shake.y, 96 + index);
      mesh.rotation.z =
        Math.atan2(out.y, out.x) + Math.PI / 2 + Math.sin(time * 51) * 0.02 * chute.shake;
      mesh.scale.set((width * (chute.wide + 70)) / 196, height, 1);
    });
  };

  const showSlabs = ({ slabs, bubbles, prints }: Pictures, state: GameState, alpha: number) => {
    const free = state.attacks.lump.slabs;
    slabs.forEach((mesh, index) => {
      const slab = free[index];
      const bubble = bubbles[index];
      mesh.visible = slab !== undefined;
      if (bubble !== undefined) bubble.visible = slab !== undefined;
      if (slab === undefined || bubble === undefined) return;
      const { x, y } = between(slab, alpha);
      const age = slab.ticks / TICKS_PER_SECOND;
      const pop = 1 + 0.5 * Math.exp(-age * 5) * Math.cos(age * 16);
      mesh.material.map = prints.get(slab.fossil) ?? null;
      mesh.position.set(x, y, LAYER.shots - 12);
      mesh.rotation.z = 0.18 * Math.sin(time * 1.7);
      mesh.scale.setScalar(COAL.slab.radius * 2.05 * pop);
      bubble.position.set(x, y, LAYER.shots - 10);
      bubble.scale.set(
        COAL.slab.radius * (3.1 + 0.12 * Math.sin(time * 4)) * pop,
        COAL.slab.radius * (3.1 - 0.12 * Math.sin(time * 4)) * pop,
        1,
      );
    });
  };

  const showBursts = ({ bursts }: Pictures, state: GameState) => {
    bursts.forEach((mesh, index) => {
      const burst = state.attacks.lump.bursts[index];
      mesh.visible = burst !== undefined;
      if (burst === undefined) return;
      const part = burst.ticks / BURST_TICKS;
      const grow = 1 - (1 - clamp(part * 4)) ** 3;
      mesh.position.set(burst.x, burst.y, LAYER.shots - 40);
      mesh.scale.setScalar(COAL.briquette.radius * 2.15 * Math.max(grow, 0.05));
      mesh.rotation.z = burst.x;
      mesh.material.opacity = 0.85 * clamp((1 - part) / 0.6);
    });
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const show = state.wave.coal !== undefined;
      floor.visible = show;
      over.visible = show;
      if (!show) return;
      pictures ??= paint();
      time += seconds;
      for (const event of events) {
        if (event.type !== "enemy-hit") continue;
        const rolling = rollings.get(event.id);
        if (rolling !== undefined) rolling.flash = 1;
      }
      showLumps(pictures, state, alpha, seconds);
      showDust(pictures, seconds);
      showChutes(pictures, state);
      showSlabs(pictures, state, alpha);
      showBursts(pictures, state);
      pictures.creatures.update(
        state.attacks.lump.wakes.map((one) => ({ one, parts: wakeParts(one, alpha) })),
        time,
      );
    },
    reset() {
      rollings.clear();
      puffs.length = 0;
      nextPuff = 0;
    },
    dispose() {
      plane.dispose();
      for (const material of materials) material.dispose();
      if (pictures === null) return;
      for (const map of [...Object.values(pictures.maps), ...pictures.prints.values()])
        map.dispose();
      for (const mesh of pictures.all) mesh.dispose();
      for (const mesh of [pictures.dust, pictures.shades, pictures.glows]) mesh.dispose();
      pictures.creatures.dispose();
    },
  };
}

/** The dust of the coal is pale: a dark lump stands out against it. */
const DUST = new Color("#8d9bbd");
