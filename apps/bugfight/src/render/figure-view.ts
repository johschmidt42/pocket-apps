import type { BufferGeometry, MeshToonMaterial, ShaderMaterial } from "three";
import {
  BackSide,
  Box3,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type Material,
  type Matrix4,
  type Object3D,
} from "three";
import type { Figure, FigureInput, FigurePose, Part, Shape } from "../models/model.ts";
import { ease, mixPoses } from "../models/pose.ts";
import { leafGeometry } from "./leaf-geometry.ts";
import { pictureTexture } from "./pictures.ts";
import { fadingOutlineMaterial, outlineMaterial } from "./outline.ts";
import { shineOf, toonMaterial } from "./toon.ts";
import { createThornsLook, thornsGeometry, type ThornsLook } from "./thorn-cover.ts";
import { ONE_PASS } from "./stage.ts";

/** What the game knows about a figure at each picture. The view adds the times. */
export type LiveInput = Pick<
  FigureInput,
  | "lean"
  | "look"
  | "spots"
  | "weapon"
  | "ammo"
  | "ammoFull"
  | "barrel"
  | "barrelStep"
  | "top"
  | "trigger"
  | "triggerPull"
  | "triggerTurn"
  | "swivel"
  | "level"
  | "pressure"
  | "locked"
  | "switched"
  | "cap"
  | "plates"
  | "wear"
  | "angry"
  | "light"
>;

/** The picture of one figure: three.js objects, built from the data of the figure. */
export type FigureView = {
  object: Group;
  /** Starts a motion. A motion with a length goes back to the base motion at its end. */
  play: (motion: string) => void;
  /** The motion that runs. */
  motion: () => string;
  /** Moves the figure on by this time. */
  update: (seconds: number, live: LiveInput) => void;
  /** Shows the pose of an exact moment, with no blend from the motion before. */
  show: (input: FigureInput) => void;
  /**
   * Makes the whole figure clear (1, as built) or see-through, down to 0: a figure that comes out of the dark. A part
   * that is see-through as built (a wing) gets more see-through by the same factor.
   */
  fade: (opacity: number) => void;
  /** Takes the figure under water, from 0 (over it) to 1 (deep): its colors go to the dark teal of the pond. */
  sink: (depth: number) => void;
  /**
   * Puts the figure into the dark of the cellar, from 0 (in the light) to 1: its colors get darker. A part that `shines`
   * (an eye) keeps its color.
   */
  shade: (dark: number) => void;
  /**
   * Gives the figure another color, softly in about `seconds`: a crab spider takes the color of its petal. The light and
   * the dark parts stay so. A part that `shines` (an eye) keeps its color. The first color comes at once.
   */
  dye: (color: Color, seconds: number) => void;
  /** Hides a part and its children for the rest of the life of the figure: a leg or a wing that a hit tore off. */
  lose: (name: string) => void;
  /**
   * Where a part is in the field now: the place of its joint, its turn in the plane of the screen and its size. `null`
   * for a name that the figure does not have.
   */
  placeOf: (name: string) => PartPlace | null;
  /**
   * The place, the turn in all directions and the size of a part in the field now, for a thing that hangs on it. The
   * matrix is the one of the part: read it at once and do not change it. `null` for a name that the figure does not have.
   */
  matrixOf: (name: string) => Matrix4 | null;
  /**
   * How large the figure looks now, in field units: the mean of the width and the height of its body and its wings.
   * Not its legs and its feelers: they are thin. A part that the figure hides does not count. 0 with nothing to see.
   */
  bodySize: () => number;
  /**
   * Frees nothing on purpose. The materials hold no memory on the graphics chip, and the garbage collector frees them.
   * But a disposed material makes three.js delete its program when no other material uses it. The next figure of the
   * kind (a new enemy, a piece of the remains) then compiles it again, in the middle of a fight: a stutter on a slow
   * device. See "Compile the shaders" in PERFORMANCE.md.
   */
  dispose: () => void;
};

/** The thin parts that `bodySize()` leaves out: the legs and the feelers, with their children. */
const THIN = /^(leg|antenna|feeler)/;

/** The place of a part of a figure in the field (see `FigureView.placeOf`). */
export type PartPlace = { x: number; y: number; turn: number; size: number };

/** A change of the motion blends from the old pose to the new one in this time. */
const BLEND_SECONDS = 0.1;

const FRONT = new Vector3(0, 0, 1);

/** The color of a thing deep in the pond, and the most part of it in the color of a figure. */
const DEEP = new Color("#0b3138");
const DEEP_PART = 0.82;
/** The color of a figure in the dark of the cellar, and the most part of it: the figure stays easy to see. */
const NIGHT = new Color("#0a0d1c");
const NIGHT_PART = 0.8;
/** The part of the color of `dye()`, and the light of the darkest part of a dyed figure. */
const DYE_PART = 0.84;
const DYE_DARKEST = 0.2;

/** The shapes are the same for all figures. A map keeps one geometry for each shape. */
const geometries = new Map<string, BufferGeometry>();

function geometryOf(shape: Shape): BufferGeometry {
  // A ball, a half ball and a shell have the size 1: the mesh scales them. A shell differs only in its wrap.
  const key =
    shape.kind === "sphere" || shape.kind === "half"
      ? shape.kind
      : shape.kind === "shell"
        ? `shell ${String(shape.wrap)}`
        : JSON.stringify(shape);
  let geometry = geometries.get(key);
  if (geometry === undefined) {
    switch (shape.kind) {
      case "sphere":
        geometry = new SphereGeometry(1, 28, 18);
        break;
      case "half":
        geometry = new SphereGeometry(1, 16, 18, Math.PI / 2, Math.PI);
        break;
      case "shell":
        geometry = new SphereGeometry(1, 16, 18, Math.PI / 2, Math.PI * shape.wrap);
        break;
      case "capsule":
        geometry = new CapsuleGeometry(shape.radius, shape.length, 6, 14);
        break;
      case "cone":
        geometry = new ConeGeometry(shape.radius, shape.length, 20);
        break;
      case "cylinder":
        geometry = new CylinderGeometry(shape.radius, shape.radius, shape.length, 20);
        break;
      case "torus":
        geometry = new TorusGeometry(shape.radius, shape.tube, 10, 28);
        break;
      case "leaf":
        geometry = leafGeometry(shape);
        break;
      case "picture":
        geometry = new PlaneGeometry(shape.width, shape.height);
        break;
      case "globe":
        geometry = new SphereGeometry(shape.radius, 40, 26);
        break;
      case "thorns":
        geometry = thornsGeometry(shape.part);
        break;
    }
    geometries.set(key, geometry);
  }
  return geometry;
}

type Joint = { group: Group; restAt: Vector3; restTurn: Quaternion };

/** `startTime` shifts the motion that repeats. Give each figure of a group another value, or they all move together. */
export function createFigureView(figure: Figure, startTime = 0): FigureView {
  const joints = new Map<string, Joint>();
  /** Each figure has its own materials, so that a flash changes only this figure. */
  const materials = new Map<string, Material>();
  const toons: MeshToonMaterial[] = [];
  /** The materials of the parts that shine in the dark. */
  const shining = new Set<Material>();
  /** The meshes of the outline: a fade gives them an outline of their own. */
  const outlines: Mesh[] = [];
  /** The outline of this figure while it fades, or `null`: then it has the shared outline. */
  let fadingOutline: ShaderMaterial | null = null;
  const outlineOpacity = { value: 1 };
  /** Only the Thorn King: his spines and the leaves over him. */
  const thorns: ThornsLook[] = [];
  /** The parts that the figure lost (`lose`). */
  const lost = new Set<Group>();

  const materialOf = (part: Part): Material => {
    if (part.shape?.kind === "thorns") {
      const look = createThornsLook(part.shape.part);
      thorns.push(look);
      return look.material;
    }
    const surface = part.surface ?? "toon";
    const color = part.color ?? "#ff00ff";
    // A leaf has the colors of its veins on its points.
    const vertexColors = part.shape?.kind === "leaf";
    const flashes = part.flash !== false;
    const shine = shineOf(part, figure.spec.shine);
    const globe = part.shape?.kind === "globe";
    const picture =
      part.shape?.kind === "picture" || part.shape?.kind === "globe" ? part.shape.picture : null;
    const key = `${surface} ${color} ${String(vertexColors)} ${String(flashes)} ${String(shine)} ${String(picture)} ${String(part.shines === true)} ${String(part.inside === true)}`;
    let material = materials.get(key);
    if (material === undefined) {
      if (picture !== null) {
        // A painted picture: the light of the figures falls on its colors, with no steps of light on a flat plane. The
        // picture around a globe is not see-through.
        const toon = toonMaterial("#ffffff", { soft: true, shine: 0 });
        toon.map = pictureTexture(picture);
        toon.transparent = !globe;
        toon.depthWrite = globe;
        if (flashes) toons.push(toon);
        material = toon;
      } else if (surface === "toon" || surface === "soft") {
        const toon = toonMaterial(color, { soft: surface === "soft", vertexColors, shine });
        // The hollow of a shell: three.js turns the surface directions of the inner side, so its light is that of a
        // hollow.
        if (part.inside === true) toon.side = BackSide;
        if (flashes) toons.push(toon);
        material = toon;
      } else if (surface === "flat") {
        material = new MeshBasicMaterial({ color });
      } else {
        material = new MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.42,
          side: DoubleSide,
          ...ONE_PASS,
          depthWrite: false,
        });
      }
      materials.set(key, material);
      if (part.shines === true) shining.add(material);
    }
    return material;
  };

  /** The shapes of the parts, for `bodySize()`. Not the outlines. */
  const shapes: { mesh: Mesh; geometry: BufferGeometry }[] = [];
  /** True if the player sees a shape: it and its parts show, and none of them is thin (`THIN`). */
  const shows = (mesh: Mesh) => {
    for (let at: Object3D | null = mesh; at !== null && at !== object.parent; at = at.parent) {
      if (!at.visible || THIN.test(at.name)) return false;
    }
    return true;
  };
  const build = (part: Part): Group => {
    const group = new Group();
    group.name = part.name;
    if (part.at !== undefined) group.position.set(...part.at);
    if (part.face !== undefined) {
      group.quaternion.setFromUnitVectors(FRONT, new Vector3(...part.face).normalize());
    } else if (part.turn !== undefined) {
      group.quaternion.setFromEuler(new Euler(...part.turn));
    }
    joints.set(part.name, {
      group,
      restAt: group.position.clone(),
      restTurn: group.quaternion.clone(),
    });

    if (part.shape !== undefined) {
      const { shape } = part;
      const place = (mesh: Mesh) => {
        if (part.shapeAt !== undefined) mesh.position.set(...part.shapeAt);
        if (part.shapeTurn !== undefined) mesh.rotation.set(...part.shapeTurn);
        if (shape.kind === "sphere" || shape.kind === "half" || shape.kind === "shell")
          mesh.scale.set(...shape.size);
        // A shape never moves in its joint: only the joints move. Its matrix is made once, not in each frame (a wave of
        // ants has about 2,500 shapes).
        mesh.matrixAutoUpdate = false;
        mesh.updateMatrix();
        group.add(mesh);
      };
      const geometry = geometryOf(shape);
      const mesh = new Mesh(geometry, materialOf(part));
      shapes.push({ mesh, geometry });
      place(mesh);
      // A painted picture has no outline: the painted scenes have none.
      const outlined =
        shape.kind !== "picture" &&
        shape.kind !== "thorns" &&
        (part.outline ?? (part.surface ?? "toon") !== "wing");
      if (outlined) {
        const outline = new Mesh(geometryOf(shape), outlineMaterial());
        outlines.push(outline);
        place(outline);
      }
    }
    for (const child of part.parts ?? []) group.add(build(child));
    return group;
  };

  const object = build(figure.spec.root);
  const base = figure.motions[0]?.name ?? "";
  const lengths = new Map(figure.motions.map((motion) => [motion.name, motion.seconds]));

  const turn = new Quaternion();
  /** The turn and the place of a joint in this pose, before they go to the joint. */
  const posed = new Quaternion();
  const moved = new Vector3();
  const euler = new Euler();
  const where = new Vector3();
  const facing = new Quaternion();
  const size = new Vector3();
  const bounds = new Box3();
  const partBounds = new Box3();
  const apply = (pose: FigurePose) => {
    for (const [name, joint] of joints) {
      const part = pose.parts[name];
      const { group } = joint;
      moved.copy(joint.restAt);
      posed.copy(joint.restTurn);
      if (part?.move !== undefined) {
        const [x, y, z] = part.move;
        moved.x += x;
        moved.y += y;
        moved.z += z;
      }
      if (part?.turn !== undefined) posed.multiply(turn.setFromEuler(euler.set(...part.turn)));
      group.position.copy(moved);
      // Each change of the turn of an object makes three.js compute its angles again (a matrix and some arc tangents).
      // Most joints keep their turn from one frame to the next.
      if (!group.quaternion.equals(posed)) group.quaternion.copy(posed);
      if (typeof part?.grow === "number") group.scale.setScalar(part.grow);
      else if (part?.grow !== undefined) group.scale.set(...part.grow);
      else group.scale.setScalar(1);
    }
    // A part with no size is not drawn: three.js draws a mesh with the scale 0 all the same. The weapons that Seven
    // does not carry are such parts. In software WebGL, each draw costs time. The root stays as it is: the views of
    // the figures show and hide it.
    for (const { group } of joints.values()) {
      if (group !== object)
        group.visible =
          !lost.has(group) && group.scale.x !== 0 && group.scale.y !== 0 && group.scale.z !== 0;
    }
    for (const toon of toons) toon.emissive.setScalar(pose.flash);
    if (pose.thorns !== undefined) for (const look of thorns) look.show(pose.thorns, pose.flash);
  };

  /** The opacity and the see-through of each material as built: a fade starts from them. */
  const built = new Map(
    [...materials.values()].map((material) => [
      material,
      { opacity: material.opacity, transparent: material.transparent },
    ]),
  );
  let faded = 1;
  /** The colors as built: a dive starts from them. */
  const dry = [...materials.values()].flatMap((material) =>
    "color" in material && material.color instanceof Color
      ? [{ now: material.color, built: material.color.clone(), shines: shining.has(material) }]
      : [],
  );
  let sunk = 0;
  let shaded = 0;
  /** The color of `dye()` now, or `null` for a figure as built. */
  let dyed: Color | null = null;
  const lightOf = ({ r, g, b }: Color) => 0.3 * r + 0.59 * g + 0.11 * b;
  const lightest = Math.max(0.01, ...dry.map(({ built: first }) => lightOf(first)));
  const tone = new Color();
  const recolor = () => {
    for (const { now, built: first, shines } of dry) {
      now.copy(first);
      if (dyed !== null && !shines) {
        const light = DYE_DARKEST + (1 - DYE_DARKEST) * Math.sqrt(lightOf(first) / lightest);
        now.lerp(tone.copy(dyed).multiplyScalar(light), DYE_PART);
      }
      now.lerp(DEEP, sunk * DEEP_PART);
      if (!shines) now.lerp(NIGHT, shaded * NIGHT_PART);
    }
  };

  let time = startTime;
  /** The time of the last step of `dye()`. */
  let dyedAt = startTime;
  let motion = base;
  let motionTime = 0;
  /** The motion before the last change. It runs on while the blend lasts. */
  let before: { motion: string; motionTime: number } | null = null;
  let blend = 0;

  const view: FigureView = {
    object,
    play(next) {
      before = { motion, motionTime };
      blend = 0;
      motion = next;
      motionTime = 0;
    },
    motion: () => motion,
    update(seconds, live) {
      time += seconds;
      motionTime += seconds;
      blend += seconds;
      const length = lengths.get(motion);
      if (typeof length === "number" && motionTime >= length) view.play(base);

      const now = figure.pose({ ...live, time, motion, motionTime });
      if (before === null || blend >= BLEND_SECONDS) {
        before = null;
        apply(now);
        return;
      }
      before.motionTime += seconds;
      const old = figure.pose({ ...live, time, ...before });
      apply({
        parts: mixPoses(old.parts, now.parts, ease(blend / BLEND_SECONDS)),
        flash: now.flash,
        ...(now.thorns === undefined ? {} : { thorns: now.thorns }),
      });
    },
    show(input) {
      apply(figure.pose(input));
    },
    fade(opacity) {
      if (opacity === faded) return;
      faded = opacity;
      if (opacity < 1) {
        fadingOutline ??= fadingOutlineMaterial(outlineOpacity);
        // The dark lines come last: a veil has no sharp edges.
        outlineOpacity.value = opacity ** 3;
      }
      const outline = opacity < 1 && fadingOutline !== null ? fadingOutline : outlineMaterial();
      // The material of the fade stays for the next fade: see `FigureView.dispose`.
      for (const mesh of outlines) mesh.material = outline;
      for (const [material, base] of built) {
        material.opacity = base.opacity * opacity;
        // The parts keep their depth: else the dark outlines behind them cover the whole figure.
        const transparent = base.transparent || opacity < 1;
        if (material.transparent !== transparent) {
          material.transparent = transparent;
          material.needsUpdate = true;
        }
      }
    },
    sink(depth) {
      if (depth === sunk) return;
      sunk = depth;
      recolor();
    },
    shade(dark) {
      if (dark === shaded) return;
      shaded = dark;
      recolor();
    },
    dye(color, seconds) {
      if (dyed === null) dyed = color.clone();
      else if (dyed.equals(color)) return;
      else dyed.lerp(color, 1 - Math.exp((-3 * (time - dyedAt)) / seconds));
      dyedAt = time;
      recolor();
    },
    lose(name) {
      const joint = joints.get(name);
      if (joint === undefined || joint.group === object) return;
      lost.add(joint.group);
      joint.group.visible = false;
    },
    placeOf(name) {
      const joint = joints.get(name);
      if (joint === undefined) return null;
      object.updateMatrixWorld(true);
      joint.group.matrixWorld.decompose(where, facing, size);
      euler.setFromQuaternion(facing, "ZYX");
      return { x: where.x, y: where.y, turn: euler.z, size: Math.abs(size.x) };
    },
    matrixOf(name) {
      const joint = joints.get(name);
      if (joint === undefined) return null;
      joint.group.updateWorldMatrix(true, false);
      return joint.group.matrixWorld;
    },
    bodySize() {
      object.updateMatrixWorld(true);
      bounds.makeEmpty();
      for (const { mesh, geometry } of shapes) {
        if (!shows(mesh)) continue;
        if (geometry.boundingBox === null) geometry.computeBoundingBox();
        if (geometry.boundingBox !== null)
          bounds.union(partBounds.copy(geometry.boundingBox).applyMatrix4(mesh.matrixWorld));
      }
      if (bounds.isEmpty()) return 0;
      bounds.getSize(size);
      return (size.x + size.y) / 2;
    },
    dispose() {
      // See `FigureView.dispose`: the programs of the materials stay.
    },
  };
  view.show({ time: 0, motion: base, motionTime: 0, lean: [0, 0], look: [0, 0], spots: 7 });
  return view;
}
