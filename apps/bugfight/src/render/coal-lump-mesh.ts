import type { Color, Quaternion } from "three";
import {
  BackSide,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  ShaderMaterial,
  type BufferGeometry,
  type Side,
} from "three";

/**
 * Many lumps of one shape (`coal-geometry.ts`) in three draw calls: the stone with its flat faces, its dark outline, and a
 * light rim around it. The rim is why the player sees the dark coal on the dark floor. A face that turns to the light
 * flashes: thus a rolling lump glitters.
 */
export type LumpMesh = {
  object: Group;
  begin: () => void;
  add: (copy: LumpCopy) => void;
  end: () => void;
  dispose: () => void;
};

export type LumpCopy = {
  x: number;
  y: number;
  z: number;
  radius: number;
  turn: Quaternion;
  look: LumpLook;
  /** The way to the nearest lamp (a unit vector), and how much light falls on the lump, from 0 to 1. */
  lamp: { x: number; y: number; light: number };
  /** A white flash after a hit, and the heat of a briquette, each from 0 to 1. */
  flash: number;
  heat: number;
};

/** The colors of a stuff. `shine`: how bright a face flashes. `metal`: the part of its faces that are pale metal. */
export type LumpLook = { body: Color; rim: Color; shine: number; metal: number };

/** A lump is flat, so that also the block stays under the shots. */
export const FLAT = 0.4;

const PLACE = /* glsl */ `
  // The size of a lump along the axes of the screen, and its turn without it.
  mat3 both = mat3( instanceMatrix );
  mat3 across = transpose( both );
  vec3 size = vec3( length( across[ 0 ] ), length( across[ 1 ] ), length( across[ 2 ] ) );
  vec3 small = max( size, vec3( 0.0001 ) );
`;

const VERTEX = /* glsl */ `
  attribute float face;
  attribute vec3 edge;
  attribute vec3 tint;
  attribute vec3 lamp;
  attribute vec4 look;
  varying vec3 vNormal;
  varying vec3 vEdge;
  varying vec3 vTint;
  varying vec3 vLamp;
  varying vec4 vLook;
  varying vec3 vAt;
  varying float vFace;
  void main() {
    ${PLACE}
    vNormal = ( both * normal ) / small;
    vEdge = edge * size.x;
    vTint = tint;
    vLamp = lamp;
    vLook = look;
    vFace = face;
    vAt = position;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 );
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vEdge;
  varying vec3 vTint;
  varying vec3 vLamp;
  varying vec4 vLook;
  varying vec3 vAt;
  varying float vFace;
  void main() {
    vec3 n = normalize( vNormal );
    float flash = vLook.x;
    float heat = vLook.y;
    float shine = vLook.z;
    float metal = step( vFace, vLook.w );
    // The cold light of the hatch from the top left, in three steps.
    float key = dot( n, vec3( -0.48, 0.62, 0.62 ) );
    float light = 0.36 + 0.42 * smoothstep( 0.22, 0.27, key ) + 0.75 * smoothstep( 0.6, 0.66, key ) + 0.9 * smoothstep( 0.86, 0.9, key );
    // Strokes of the brush on each face.
    float stroke = sin( dot( vAt, vec3( 9.0, 13.0, 7.0 ) ) + vFace * 40.0 ) * sin( dot( vAt, vec3( -5.0, 3.0, 11.0 ) ) + vFace * 17.0 );
    light *= 0.8 + 0.42 * vFace + 0.12 * smoothstep( 0.1, 0.3, stroke );
    vec3 base = mix( vTint, vec3( 0.62, 0.66, 0.5 ), metal );
    vec3 color = base * light;
    // The warm light of the nearest lamp on the faces that look at it.
    float warm = dot( n, normalize( vec3( vLamp.xy, 0.5 ) ) );
    color += ( base * 0.9 + 0.05 ) * vec3( 1.0, 0.93, 0.7 ) * vLamp.z * smoothstep( 0.66, 0.74, warm ) * 0.8;
    // A face that mirrors the light flashes as a whole, with a diagonal streak.
    float mirror = dot( n, normalize( vec3( -0.3, 0.42, 0.86 ) ) );
    float streak = 0.55 + 0.45 * smoothstep( -0.2, 0.0, sin( vAt.x * 6.0 + vAt.y * 8.0 + vAt.z * 5.0 + vFace * 30.0 ) );
    color += vec3( 0.66, 0.8, 1.0 ) * shine * streak * smoothstep( 0.968, 0.984, mirror );
    // The light line on the edges of the faces.
    float near = min( vEdge.x, min( vEdge.y, vEdge.z ) );
    float line = 1.0 - smoothstep( 0.7, 1.9, near );
    color = mix( color, base * 1.7 + vec3( 0.12, 0.16, 0.22 ), line * 0.85 * smoothstep( 0.3, 0.75, key ) );
    // The heat of a briquette glows out of its edges and its inside.
    vec3 fire = mix( vec3( 1.0, 0.24, 0.03 ), vec3( 1.0, 0.72, 0.25 ), heat );
    color = mix( color, fire * ( 0.8 + 0.9 * heat ), heat * mix( 0.12 + 0.95 * line + 0.5 * smoothstep( 0.35, 0.7, stroke ), 0.9, smoothstep( 0.7, 1.0, heat ) ) );
    color += flash * vec3( 0.28, 0.32, 0.4 );
    gl_FragColor = vec4( color, 1.0 );
    #include <colorspace_fragment>
  }
`;

/** The hull of a lump, this much wider than the stone. It lies behind it. */
const HULL_VERTEX = /* glsl */ `
  attribute vec3 out3;
  attribute vec3 rim;
  uniform float width;
  uniform float behind;
  varying vec3 vRim;
  void main() {
    ${PLACE}
    vec3 away = ( both * out3 ) / small;
    vec4 place = modelViewMatrix * instanceMatrix * vec4( position, 1.0 );
    place.xy += away.xy / max( length( away ), 0.001 ) * width * step( 0.001, size.x );
    place.z -= behind;
    vRim = rim;
    gl_Position = projectionMatrix * place;
  }
`;

function material(
  vertexShader: string,
  fragmentShader: string,
  width = 0,
  behind = 0,
  side?: Side,
): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { width: { value: width }, behind: { value: behind } },
    ...(side === undefined ? {} : { side }),
  });
}

export function createLumpMesh(name: string, shape: BufferGeometry, most: number): LumpMesh {
  const object = new Group();
  object.name = name;
  const list = (size: number) => {
    const attribute = new InstancedBufferAttribute(new Float32Array(most * size), size);
    attribute.setUsage(DynamicDrawUsage);
    return attribute;
  };
  const lists = { tint: list(3), rim: list(3), lamp: list(3), look: list(4) };
  for (const [key, attribute] of Object.entries(lists)) shape.setAttribute(key, attribute);
  const stone = new InstancedMesh(shape, material(VERTEX, FRAGMENT), most);
  const line = new InstancedMesh(
    shape,
    material(
      HULL_VERTEX,
      "void main() { gl_FragColor = vec4( 0.004, 0.005, 0.012, 1.0 ); }",
      2.6,
      1,
      BackSide,
    ),
    most,
  );
  const rim = new InstancedMesh(
    shape,
    material(
      HULL_VERTEX,
      "varying vec3 vRim; void main() { gl_FragColor = vec4( vRim, 1.0 );\n#include <colorspace_fragment>\n}",
      5,
      4,
      BackSide,
    ),
    most,
  );
  stone.instanceMatrix.setUsage(DynamicDrawUsage);
  // All three read the same list of places.
  line.instanceMatrix = stone.instanceMatrix;
  rim.instanceMatrix = stone.instanceMatrix;
  const meshes = [rim, line, stone];
  for (const mesh of meshes) {
    mesh.frustumCulled = false;
    object.add(mesh);
  }
  const matrix = new Matrix4();
  const flat = new Matrix4();
  let count = 0;

  const add = ({ x, y, z, radius, turn, look, lamp, flash, heat }: LumpCopy) => {
    if (count >= most) return;
    // First its turn, then it gets flat along the way to the eye.
    matrix.makeRotationFromQuaternion(turn);
    matrix.premultiply(flat.makeScale(radius, radius, radius * FLAT)).setPosition(x, y, z);
    stone.setMatrixAt(count, matrix);
    lists.tint.setXYZ(count, look.body.r, look.body.g, look.body.b);
    lists.rim.setXYZ(count, look.rim.r, look.rim.g, look.rim.b);
    lists.lamp.setXYZ(count, lamp.x, lamp.y, lamp.light);
    lists.look.setXYZW(count, flash, heat, look.shine, look.metal);
    count += 1;
  };

  return {
    object,
    begin() {
      count = 0;
    },
    add,
    end() {
      for (const mesh of meshes) mesh.count = count;
      stone.instanceMatrix.needsUpdate = true;
      for (const attribute of Object.values(lists)) attribute.needsUpdate = true;
    },
    dispose() {
      shape.dispose();
      for (const mesh of meshes) {
        mesh.material.dispose();
        mesh.dispose();
      }
    },
  };
}
