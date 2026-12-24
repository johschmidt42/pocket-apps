import {
  BackSide,
  CapsuleGeometry,
  Color,
  DynamicDrawUsage,
  Euler,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type InstancedBufferAttribute,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Part, Shape } from "../models/model.ts";
import { toonMaterial } from "./toon.ts";

/**
 * Many copies of one small part of a figure in two draw calls (the part and its dark outline): the beads of the millipedes
 * and their hundreds of legs. All shapes of the part are one mesh, with their colors on its points. Each frame of the game,
 * the caller puts all copies in again: `begin()`, `add()` for each one, `end()`.
 */
export type PartBatch = {
  object: Group;
  begin: () => void;
  add: (copy: PartCopy) => void;
  end: () => void;
  dispose: () => void;
};

export type PartCopy = {
  x: number;
  y: number;
  z: number;
  /** Its turn in the plane of the screen, in radians. */
  turn: number;
  /** True for the mirror picture at the left side: it is turned over, not mirrored, so its outline stays right. */
  over?: boolean;
  /** Its size: one factor, or one along each axis. */
  size?: number | readonly [number, number, number];
  /** How far its colors are in the dark of the cellar, from 0 to 1. */
  dark?: number;
  /** A white flash on it, from 0 to 1. */
  flash?: number;
};

/** Each point of a ball and of a capsule costs time, many times over: `detail` 1 is for a small thing, 2 for a bead. */
function shapeOf(shape: Shape, detail: 1 | 2): BufferGeometry {
  switch (shape.kind) {
    case "sphere":
      return new SphereGeometry(1, 10 * detail, 6 * detail).scale(...shape.size);
    case "capsule":
      return new CapsuleGeometry(shape.radius, shape.length, 2 * detail, 7 * detail);
    case "half":
    case "shell":
    case "cone":
    case "cylinder":
    case "torus":
    case "leaf":
    case "picture":
    case "globe":
    case "thorns":
      throw new Error(`A part batch has no shape "${shape.kind}".`);
  }
}

/** The shapes of a part and its children, each one at its place, with its color on its points. */
function piecesOf(part: Part, at: Matrix4, detail: 1 | 2, outlined: boolean): BufferGeometry[] {
  const turn = new Quaternion().setFromEuler(new Euler(...(part.turn ?? [0, 0, 0])));
  const joint = at
    .clone()
    .multiply(new Matrix4().compose(new Vector3(...(part.at ?? [0, 0, 0])), turn, ONE));
  const pieces = (part.parts ?? []).flatMap((child) => piecesOf(child, joint, detail, outlined));
  if (part.shape === undefined || (outlined && part.outline === false)) return pieces;
  const geometry = shapeOf(part.shape, detail);
  if (part.shapeAt !== undefined) geometry.translate(...part.shapeAt);
  geometry.applyMatrix4(joint);
  const { r, g, b } = new Color(part.color);
  const points = geometry.getAttribute("position").count;
  const colors = new Float32Array(points * 3);
  for (let point = 0; point < points; point++) colors.set([r, g, b], point * 3);
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return [...pieces, geometry];
}

const ONE = new Vector3(1, 1, 1);

/** The outline of `outline.ts` for a mesh with many copies. */
function outlineOfCopies(): ShaderMaterial {
  return new ShaderMaterial({
    side: BackSide,
    uniforms: { width: { value: 1.8 }, color: { value: new Color("#1a0d10") } },
    vertexShader: /* glsl */ `
      uniform float width;
      void main() {
        vec4 place = modelViewMatrix * instanceMatrix * vec4( position, 1.0 );
        // The size of a copy can differ along its axes: its normals turn the other way.
        mat3 turned = mat3( instanceMatrix );
        vec3 size = vec3( dot( turned[ 0 ], turned[ 0 ] ), dot( turned[ 1 ], turned[ 1 ] ), dot( turned[ 2 ], turned[ 2 ] ) );
        vec3 away = normalize( normalMatrix * ( turned * ( normal / max( size, vec3( 0.0001 ) ) ) ) );
        place.xyz += away * width * step( 0.0001, size.x );
        gl_Position = projectionMatrix * place;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      void main() { gl_FragColor = vec4( color, 1.0 ); }
    `,
  });
}

/** In the dark, a copy has this color of light; with a flash, it is this much brighter. */
const NIGHT = new Color(0.2, 0.21, 0.34);
const FLASH = 9;

export function createPartBatch({
  name,
  part,
  most,
  shine = 0,
  detail = 1,
  flat = false,
}: {
  name: string;
  part: Part;
  most: number;
  shine?: number;
  detail?: 1 | 2;
  /** True for a part of pure color with no light and no outline: it glows. */
  flat?: boolean;
}): PartBatch {
  const object = new Group();
  object.name = name;
  const merge = (outlined: boolean) => {
    const pieces = piecesOf(part, new Matrix4(), detail, outlined);
    const merged = mergeGeometries(pieces);
    for (const piece of pieces) piece.dispose();
    return merged;
  };
  const material = flat
    ? new MeshBasicMaterial({ vertexColors: true })
    : toonMaterial("#ffffff", { vertexColors: true, shine });
  const body = new InstancedMesh(merge(false), material, most);
  // The first color makes the list of the colors.
  body.setColorAt(0, new Color());
  const outline = flat ? null : new InstancedMesh(merge(true), outlineOfCopies(), most);
  // Both meshes read the same list of places.
  if (outline !== null) outline.instanceMatrix = body.instanceMatrix;
  body.instanceMatrix.setUsage(DynamicDrawUsage);
  const meshes = outline === null ? [body] : [body, outline];
  for (const mesh of meshes) {
    mesh.frustumCulled = false;
    object.add(mesh);
  }

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const euler = new Euler();
  const place = new Vector3();
  const size = new Vector3();
  const color = new Color();
  let count = 0;

  const add = (copy: PartCopy) => {
    if (count >= most) return;
    // Turned over around its y axis first, then in the plane of the screen.
    turn.setFromEuler(euler.set(0, copy.over === true ? Math.PI : 0, copy.turn, "ZYX"));
    if (typeof copy.size === "object") size.set(...copy.size);
    else size.setScalar(copy.size ?? 1);
    body.setMatrixAt(count, matrix.compose(place.set(copy.x, copy.y, copy.z), turn, size));
    color.setScalar(1).lerp(NIGHT, copy.dark ?? 0);
    body.setColorAt(count, color.multiplyScalar(1 + FLASH * (copy.flash ?? 0)));
    count += 1;
  };
  const fresh = (list: InstancedBufferAttribute | null) => {
    if (list !== null) list.needsUpdate = true;
  };
  const end = () => {
    // With no copy, it draws one of size 0: the graphics card gets ready at the start, not in the fight.
    if (count === 0) add({ x: 0, y: 0, z: 0, turn: 0, size: 0 });
    for (const mesh of meshes) mesh.count = count;
    fresh(body.instanceMatrix);
    fresh(body.instanceColor);
  };
  end();

  return {
    object,
    begin() {
      count = 0;
    },
    add,
    end,
    dispose() {
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      material.dispose();
      if (outline !== null) {
        const { material: dark } = outline;
        dark.dispose();
      }
    },
  };
}
