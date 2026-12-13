import type { Color } from "three";
import { CanvasTexture, type Material, type Mesh, SRGBColorSpace, Vector2 } from "three";
import { FIELD } from "../sim/field.ts";
import { SCENE_SCALE } from "./background.ts";
import { HAZE_OF } from "./glsl.ts";
import { context2d } from "./paint-canvas.ts";
import { LAYER } from "./stage.ts";

/**
 * The view of a tall thing in the garden (the user's choice of the prototype of 2026-12-04: 3D with a perspective).
 * The camera looks down on the garden. A tall thing is nearer to the camera at its top: it looks larger there and leans
 * away from the middle of the view, more and more as we fly to it (as the houses of GTA 2). A shader gives each point
 * this view (`withPerspective()`): a camera that looks straight down from the height `CAMERA_HEIGHT`. At the height 0
 * it is the flat view of the painted lawn, so the foot of a tall thing lies exactly on it.
 */

/** The height of the camera over the ground, in field units: a lower camera gives a stronger perspective. */
export const CAMERA_HEIGHT = 1800;

/** The depth of the ground under a tall thing: on the lawn, under the plants. Its higher parts are nearer. */
export const GROUND_Z = LAYER.treeRoots;

/**
 * The depth of the foot of a tall thing: in front of the haze, the dust and the blurred leaves of the scene (the scene
 * is 1.05 times its size, its dust at -210). Its top (1500 high) is at -10, behind the figures (at 0).
 */
export const FRONT_Z = -190;

/**
 * Seven and the enemies fly under this height (Seven lands on the deck of the shop, 260 high). The parts of a tall
 * thing over it are over them, nearer to the camera: they hide a figure under them, for example the crown of the tree
 * when Seven flies under it. Their depth starts at `OVER.z`: in front of the figure of Seven (it is at 300, with its
 * thickness), behind the flash of a lightning (450).
 */
const OVER = { lift: 450, z: 360 };

/** The signs over the heads of the figures ("!", "?") are in front of the high parts of a tall thing. */
export const SIGN_Z = 445;

/**
 * The ground of the scene lies under a dark haze (see `background.ts`). A tall thing is in front of the haze, so it
 * gets the haze itself: its foot exactly as the ground around it, less and less up to this height. Thus the foot has
 * no edge to the ground, and the top is clear, near to the camera.
 */
const HAZE_HEIGHT = 700;

/** How many times larger a thing at this height looks than on the ground. */
export function liftScale(lift: number): number {
  return CAMERA_HEIGHT / (CAMERA_HEIGHT - lift);
}

/**
 * The scene draws the clear things from far to near, by the place of each mesh. A tall thing stands on the ground
 * (`GROUND_Z`), but it shows in front of the haze (`FRONT_Z`). This puts the mesh at `FRONT_Z` and its shape as deep
 * under it: a clear part of it (a foot that gets clear to the ground) shows the haze and the dust behind it.
 */
export function drawnInFront<T extends Mesh>(mesh: T): T {
  mesh.geometry.translate(0, 0, GROUND_Z - FRONT_Z);
  mesh.position.z += FRONT_Z - GROUND_Z;
  return mesh;
}

/**
 * Makes a material draw with the perspective: the height of a point is its z over the ground of the tree. With `footFade`,
 * the foot gets clear up to this height. With `footCut` (0 to 1), the parts that are clearer than this are not drawn at
 * all: a nearly clear part still hides the haze and the light that the scene draws later, and on a pale floor its
 * outline shows.
 */
export function withPerspective<M extends Material>(
  material: M,
  haze: Color,
  footFade = 0,
  footCut = 0,
): M {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uHeight = { value: CAMERA_HEIGHT };
    shader.uniforms.uGround = { value: GROUND_Z };
    shader.uniforms.uFront = { value: FRONT_Z };
    shader.uniforms.uOver = { value: new Vector2(OVER.lift, OVER.z) };
    shader.uniforms.uScene = {
      value: new Vector2(FIELD.width, FIELD.height).multiplyScalar(SCENE_SCALE),
    };
    shader.uniforms.uHazeColor = { value: haze };
    shader.uniforms.uHazeHeight = { value: HAZE_HEIGHT };
    shader.uniforms.uFootFade = { value: footFade };
    shader.uniforms.uFootCut = { value: footCut };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uHeight;
        uniform float uGround;
        uniform float uFront;
        uniform vec2 uOver;
        uniform vec2 uScene;
        varying float vLift;
        varying vec2 vSceneUv;`,
      )
      .replace(
        "#include <project_vertex>",
        `vec4 localPoint = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          localPoint = instanceMatrix * localPoint;
        #endif
        vec4 worldPoint = modelMatrix * localPoint;
        float lift = worldPoint.z - uGround;
        float k = uHeight / max( uHeight - lift, 1.0 );
        worldPoint.xy *= k;
        vLift = lift;
        vSceneUv = worldPoint.xy / uScene + 0.5;
        // The tree rises to the camera: it is in front of the haze and the blurred leaves of the scene (else the
        // haze covers its lower part, with an edge where it crosses the haze), and behind the figures. Its parts over
        // the height of the figures are in front of them (OVER).
        worldPoint.z = lift > uOver.x ? uOver.y + (lift - uOver.x) * 0.08 : uFront + lift * 0.12;
        vec4 mvPosition = viewMatrix * worldPoint;
        gl_Position = projectionMatrix * mvPosition;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform vec3 uHazeColor;
        uniform float uHazeHeight;
        uniform float uFootFade;
        uniform float uFootCut;
        varying float vLift;
        varying vec2 vSceneUv;
        ${HAZE_OF}`,
      )
      .replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>
        // The same haze as the ground at this place of the picture, less and less with the height.
        float hazeAmount = hazeOf(vSceneUv) * (1.0 - smoothstep(0.0, uHazeHeight, vLift));
        vec3 hazeLight = linearToOutputTexel(vec4(uHazeColor * hazeAmount, 1.0)).rgb;
        gl_FragColor.rgb = gl_FragColor.rgb * (1.0 - hazeAmount) + hazeLight;
        if (uFootFade > 0.0) gl_FragColor.a *= smoothstep(0.0, uFootFade, vLift);
        if (gl_FragColor.a < uFootCut) discard;`,
      );
  };
  material.customProgramCacheKey = () => "bugfight-shop-tree";
  return material;
}

/** A canvas, `width` x `height` pixels, and its texture. */
export function canvasTexture(
  width: number,
  height: number,
  paint: (context: CanvasRenderingContext2D) => void,
): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(context2d(canvas));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
