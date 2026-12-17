import {
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  type Texture,
  AdditiveBlending,
  NormalBlending,
} from "three";
import { ONE_PASS } from "./stage.ts";

/**
 * Many small painted pictures in one draw call: the whirligig beetles, their bubbles, the foam and the spouts of the pond.
 * All pictures of a batch come from one sheet with `frames` pictures side by side. Each frame of the game, the caller puts
 * all pictures in again: `begin()`, `add()` for each one, `end()`.
 */
export type Sprite = {
  x: number;
  y: number;
  /** Half its width and half its height, in field units. */
  wide: number;
  high: number;
  /** Its turn in radians, to the left. */
  turn?: number;
  /** The number of its picture on the sheet. */
  frame?: number;
  /** How clear it is, from 0 to 1. Without it, 1. */
  alpha?: number;
  /** A pink glow around it: it hurts. From 0 to 1. */
  glow?: number;
  /** A white flash on it, from 0 to 1. */
  flash?: number;
  /** How deep it is under the water: its colors get dark and green, from 0 to 1. */
  sink?: number;
  /** How pink its colors are: it will hurt soon. From 0 to 1. */
  danger?: number;
  /** How deep it is in the dark of the cellar: its colors get dark and blue, from 0 to 1. */
  dark?: number;
};

export type SpriteBatch = {
  object: InstancedMesh;
  begin: () => void;
  add: (sprite: Sprite) => void;
  end: () => void;
  dispose: () => void;
};

const VERTEX = /* glsl */ `
  attribute vec4 look;
  attribute vec3 more;
  varying vec2 vPlace;
  varying vec2 vTurned;
  varying vec4 vLook;
  varying vec3 vMore;
  void main() {
    vPlace = position.xy;
    vLook = look;
    vMore = more;
    vTurned = normalize( instanceMatrix[ 0 ].xy + vec2( 0.00001, 0.0 ) );
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 );
  }
`;

// `look`: the picture, the clearness, the pink glow, the white flash. `more`: the depth under the water, how
// pink it is, and the dark of the cellar.
const FRAGMENT = /* glsl */ `
  uniform sampler2D sheet;
  uniform float frames;
  uniform float gloss;
  varying vec2 vPlace;
  varying vec2 vTurned;
  varying vec4 vLook;
  varying vec3 vMore;
  void main() {
    vec2 uv = vec2( ( vLook.x + vPlace.x * 0.5 + 0.5 ) / frames, vPlace.y * 0.5 + 0.5 );
    vec4 paint = texture2D( sheet, uv );
    vec3 body = paint.rgb;
    // The glint of the lacquer stays on the side of the light, also when the picture turns.
    vec2 world = vec2( vPlace.x * vTurned.x - vPlace.y * vTurned.y, vPlace.x * vTurned.y + vPlace.y * vTurned.x );
    vec2 spot = ( world - vec2( -0.1, 0.15 ) ) * vec2( 1.0, 1.5 );
    float glint = smoothstep( 0.17, 0.1, length( spot ) ) * gloss * ( 1.0 - vMore.x );
    float shade = smoothstep( -0.05, -0.5, world.y + world.x * 0.4 ) * gloss * 0.35;
    body = mix( body, vec3( 0.0, 0.01, 0.04 ), shade );
    body = mix( body, vec3( 0.82, 0.93, 1.0 ), glint * 0.95 );
    body = mix( body, vec3( 0.01, 0.07, 0.09 ), vMore.x * 0.74 );
    body = mix( body, body * vec3( 1.3, 0.36, 0.6 ), vMore.y );
    body = mix( body, vec3( 0.003, 0.004, 0.014 ), vMore.z );
    body = mix( body, vec3( 1.0, 0.97, 0.95 ), vLook.w * 0.85 );
    float halo = vLook.z * pow( max( 1.0 - length( vPlace ), 0.0 ), 1.5 );
    float alpha = paint.a + halo * ( 1.0 - paint.a );
    vec3 pink = vec3( 1.25, 0.06, 0.33 );
    vec3 color = mix( pink, body, paint.a / max( alpha, 0.001 ) );
    alpha *= vLook.y;
    if ( alpha < 0.01 ) discard;
    gl_FragColor = vec4( color, alpha );
    #include <colorspace_fragment>
  }
`;

export function createSpriteBatch({
  name,
  sheet,
  frames = 1,
  most,
  gloss = 0,
  light = false,
}: {
  name: string;
  sheet: Texture;
  frames?: number;
  most: number;
  /** The glint of lacquer on the pictures, from 0 to 1. */
  gloss?: number;
  /** True for pictures of light: they make what is under them brighter. */
  light?: boolean;
}): SpriteBatch {
  // A square from -1 to 1. The size and the turn are in the matrix of each picture.
  const geometry = new PlaneGeometry(2, 2);
  const look = new InstancedBufferAttribute(new Float32Array(most * 4), 4);
  const more = new InstancedBufferAttribute(new Float32Array(most * 3), 3);
  look.setUsage(DynamicDrawUsage);
  more.setUsage(DynamicDrawUsage);
  geometry.setAttribute("look", look);
  geometry.setAttribute("more", more);
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    // A picture with a negative width is the mirror picture.
    side: DoubleSide,
    ...ONE_PASS,
    blending: light ? AdditiveBlending : NormalBlending,
    uniforms: { sheet: { value: sheet }, frames: { value: frames }, gloss: { value: gloss } },
  });
  const object = new InstancedMesh(geometry, material, most);
  object.name = name;
  object.instanceMatrix.setUsage(DynamicDrawUsage);
  object.frustumCulled = false;
  const matrix = new Matrix4();
  const size = new Vector3();
  let count = 0;

  const add = (sprite: Sprite) => {
    if (count >= most) return;
    const { x, y, wide, high, turn = 0, frame = 0, alpha = 1, glow = 0 } = sprite;
    matrix.makeRotationZ(turn);
    matrix.scale(size.set(wide, high, 1));
    matrix.setPosition(x, y, 0);
    object.setMatrixAt(count, matrix);
    look.setXYZW(count, frame, alpha, glow, sprite.flash ?? 0);
    more.setXYZ(count, sprite.sink ?? 0, sprite.danger ?? 0, sprite.dark ?? 0);
    count += 1;
  };
  const end = () => {
    // With no picture, it draws one of size 0: the graphics card gets ready at the start, not in the fight.
    if (count === 0) add({ x: 0, y: 0, wide: 0, high: 0 });
    object.count = count;
    object.instanceMatrix.needsUpdate = true;
    look.needsUpdate = true;
    more.needsUpdate = true;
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
      geometry.dispose();
      material.dispose();
      object.dispose();
    },
  };
}
