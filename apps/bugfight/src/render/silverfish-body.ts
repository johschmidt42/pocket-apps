import {
  BufferGeometry,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Mesh,
  ShaderMaterial,
} from "three";
import { EYES, paintSilverfishSkins, SKIN } from "./silverfish-painter.ts";
import { sendFirst } from "./send-first.ts";

/**
 * The bodies of all silverfish in one mesh: each body is a band with its painted skin, and it bends on the way of its
 * shoal. Each frame of the game: `begin()`, `add()` for each fish, `end()`.
 */
export type BodyPoint = { x: number; y: number; sideX: number; sideY: number };
export type BodyLook = {
  dull: boolean;
  /** A white flash, and how pink it is: it will hurt soon. From 0 to 1. */
  flash: number;
  danger: number;
  /** How deep it is in the dark of the cellar, from 0 to 1. */
  dark: number;
  alpha: number;
  /** The place of the gleam that runs over its silver, from 0 (head) to 1 (tail). Out of it: no gleam. */
  gleam: number;
};
export type SilverfishBodies = {
  object: Mesh;
  begin: () => void;
  /** `points`: from the head to the tail, always `BODY_POINTS`. `sideX`, `sideY`: from the middle to its right edge. */
  add: (points: BodyPoint[], look: BodyLook) => void;
  end: () => void;
  dispose: () => void;
};

export const BODY_POINTS = 15;
/** The numbers of one corner: place (3), place on the skin (2), look (4), look (2). */
const VERTEX = /* glsl */ `
  attribute vec4 look;
  attribute vec2 more;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vMore;
  void main() {
    vUv = uv;
    vLook = look;
    vMore = more;
    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  }
`;

// `look`: dull, the white flash, the danger, the dark. `more`: the clearness, the place of the gleam.
const FRAGMENT = /* glsl */ `
  uniform sampler2D skins;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vMore;
  void main() {
    vec2 place = vec2( ( vUv.x + step( 0.5, vLook.x ) ) * 0.5, 1.0 - vUv.y );
    vec4 paint = texture2D( skins, place );
    vec3 body = paint.rgb;
    float light = dot( body, vec3( 0.33 ) );
    float gleam = exp( -pow( ( vUv.y - vMore.y + ( vUv.x - 0.5 ) * 0.12 ) / 0.055, 2.0 ) );
    body = mix( body, vec3( 0.95, 0.99, 1.0 ), gleam * 0.85 * step( 0.06, light ) * ( 1.0 - step( 0.5, vLook.x ) ) );
    body = mix( body, body * vec3( 1.35, 0.42, 0.66 ), vLook.z );
    vec2 eye = vec2( ( abs( vUv.x - 0.5 ) - ${EYES.x.toFixed(3)} ) * ${(SKIN.wide / SKIN.long).toFixed(3)}, vUv.y - ${EYES.y.toFixed(3)} );
    float eyes = 1.0 - smoothstep( ${(EYES.radius * 0.45).toFixed(3)}, ${(EYES.radius * 0.6).toFixed(3)}, length( eye ) );
    body = mix( body, vec3( 0.003, 0.004, 0.014 ), vLook.w * ( 1.0 - 0.92 * eyes ) );
    body = mix( body, vec3( 1.0, 0.98, 0.98 ), vLook.y * 0.88 );
    float alpha = paint.a * vMore.x;
    if ( alpha < 0.01 ) discard;
    gl_FragColor = vec4( body, alpha );
    #include <colorspace_fragment>
  }
`;

export function createSilverfishBodies(most: number): SilverfishBodies {
  const skins = paintSilverfishSkins();
  const corners = most * BODY_POINTS * 2;
  const geometry = new BufferGeometry();
  const buffer = (size: number) => {
    const attribute = new Float32BufferAttribute(new Float32Array(corners * size), size);
    attribute.setUsage(DynamicDrawUsage);
    return attribute;
  };
  const places = buffer(3);
  const uvs = buffer(2);
  const looks = buffer(4);
  const more = buffer(2);
  geometry.setAttribute("position", places);
  geometry.setAttribute("uv", uvs);
  geometry.setAttribute("look", looks);
  geometry.setAttribute("more", more);
  const index: number[] = [];
  for (let fish = 0; fish < most; fish++) {
    for (let point = 0; point < BODY_POINTS - 1; point++) {
      const left = (fish * BODY_POINTS + point) * 2;
      index.push(left, left + 2, left + 1, left + 1, left + 2, left + 3);
    }
  }
  geometry.setIndex(index);
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: { skins: { value: skins } },
  });
  const object = new Mesh(geometry, material);
  object.name = "silverfish-bodies";
  object.frustumCulled = false;
  let count = 0;

  return {
    object,
    begin() {
      count = 0;
    },
    add(points, look) {
      if (count >= most) return;
      points.forEach(({ x, y, sideX, sideY }, number) => {
        const left = (count * BODY_POINTS + number) * 2;
        const part = number / (BODY_POINTS - 1);
        places.setXYZ(left, x - sideX, y - sideY, 0);
        places.setXYZ(left + 1, x + sideX, y + sideY, 0);
        uvs.setXY(left, 0, part);
        uvs.setXY(left + 1, 1, part);
        for (const corner of [left, left + 1]) {
          looks.setXYZW(corner, Number(look.dull), look.flash, look.danger, look.dark);
          more.setXY(corner, look.alpha, look.gleam);
        }
      });
      count += 1;
    },
    end() {
      geometry.setDrawRange(0, count * (BODY_POINTS - 1) * 6);
      for (const attribute of [places, uvs, looks, more]) {
        sendFirst(attribute, count * BODY_POINTS * 2);
      }
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      skins.dispose();
    },
  };
}
