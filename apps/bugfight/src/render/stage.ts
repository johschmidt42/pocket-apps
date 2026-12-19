import {
  HalfFloatType,
  Mesh,
  Material,
  type Object3D,
  OrthographicCamera,
  RGBFormat,
  Scene,
  ShaderMaterial,
  Texture,
  UnsignedInt101111Type,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import type { DrawTime } from "../game/self-test.ts";
import { FIELD } from "../sim/field.ts";
import { GlowPass } from "./glow-pass.ts";
import { OutputSmoothingPass } from "./output-smoothing.ts";
import {
  createResolution,
  edgeSamples,
  fixedResolution,
  nextResolution,
  type Resolution,
} from "./resolution.ts";

/** The test options of the picture. The game reads them from the address (`readOptions` in `src/game/game.ts`). */
export type PictureOptions = {
  /** `?pixels=0.5`: fixes the factor of the pixels, from 0.25 to 1. Then the picture never changes them. */
  pixels?: number;
  /**
   * `?bloom=0`: false turns the glow effect off. A test: how much of a frame does the glow cost on the graphics chip?
   * It blurs the bright parts of the picture about 10 times at smaller sizes (`glow-pass.ts`).
   */
  bloom?: boolean;
  /**
   * `?hide=seeds,effects`: the view does not draw these layers (`SCENE_ORDER` in `view.ts`), `shake` keeps the
   * camera still, and `all` draws no picture. A test: which part of the picture costs the time on a device? The layers still move: only the work of
   * the graphics chip goes away. The stage itself does not read it.
   */
  hide?: readonly string[];
  /**
   * `?ground=0.5`: the part of the pixels in each direction for all that is behind the large blurred leaves: the
   * painted ground, its plants, the haze and the small things between them. A test: the ground has five layers over
   * the whole field, and on the tablet it costs about 10 frames per second. It is a blurred painting: with fewer
   * pixels it may look the same. The figures, the shots and the effects keep all pixels.
   */
  ground?: number;
};

/**
 * The cut of the scene for `?ground`, as a distance from the camera: all that is farther than the large blurred leaves
 * (`LAYER.leaves`, 1,250 from the camera) is the ground. The dust (`LAYER.dust`, 1,200) is in front of the cut.
 */
const GROUND_CUT = 1225;
/** The nearest and the farthest distance from the camera that it shows. The camera is at 1,000 over the field. */
const NEAR = 1;
const FAR = 2000;

/** The canvas, the camera and the scene. The picture always has the shape of the field (16:9). */
export type Stage = {
  scene: Scene;
  canvas: HTMLCanvasElement;
  /** Moves the camera away from the center of the field, in field units. For the screen shake. */
  setCameraOffset: (x: number, y: number) => void;
  render: () => void;
  /**
   * Makes the shader programs of `object` and sends its pictures to the graphics card now. Without it, three.js does
   * this in the first frame that shows `object`: for the shop, that frame took up to 100 ms (measured 2026-12-18).
   * Call it when `object` is in the scene, so that the programs get the lights of the scene.
   */
  prepare: (object: Object3D) => void;
  /**
   * Gives the work that must run before each picture, after three.js updated the matrices: the batches of the figures
   * (`figure-batch.ts`). With `?ground`, it runs only for the main pass: no figure is behind the cut.
   */
  beforeDraw: (work: () => void) => void;
  /**
   * Changes the picture while the game runs (the settings of the graphics): `pixels` fixes the factor of the pixels,
   * null lets it follow the speed of the device; `glow` turns the glow effect on or off.
   */
  setPicture: (picture: { pixels: number | null; glow: boolean }) => void;
  /** The factor of the pixels that the picture draws now: 1 is the full resolution. */
  pixelFactor: () => number;
  /** True if the browser can make many draws with one call (`WEBGL_multi_draw`). */
  multiDraw: boolean;
  /**
   * Draws some pictures one after the other and waits until the graphics chip is done: the time of one picture in
   * milliseconds (the self-test, `game/self-test.ts`). `before` runs before each picture. Nothing else can tell this in
   * Safari: a frame of the screen waits for the screen, and WebKit has no timer of the graphics chip.
   */
  timePictures: (pictures: number, before: () => void) => DrawTime;
  dispose: () => void;
};

/** The pictures of a material: in its fields (`map`) and, in a shader, in its uniforms. */
function texturesOf(material: unknown): Texture[] {
  if (!(material instanceof Material)) return [];
  const values: unknown[] = Object.values(material);
  if (material instanceof ShaderMaterial) {
    for (const uniform of Object.values(material.uniforms)) values.push(uniform.value);
  }
  return values.filter((value): value is Texture => value instanceof Texture);
}

/** The distances of the layers from the camera. A higher z is nearer to the camera. */
export const LAYER = {
  /** The ground of the scene. */
  background: -500,
  /** The roots of the tree in the arena of the big caterpillar lie on the ground, under the plants. */
  treeRoots: -470,
  /** The plants of the scene are in front of the ground. */
  plants: -440,
  /** The small worker ants that walk on the floor of the ant nest, over the things that lie on it. */
  workers: -420,
  /** The court of the queen of the ants stands on the floor of her hall, over the workers on the trails. */
  court: -415,
  /**
   * The small insects that fly low over the ground (the dragonflies of the pond, the moths at the lantern), with their
   * shadows. They are higher than the walkers and lower than the near layer: its reeds and leaves pass over them.
   */
  fliers: -400,
  /** Dark blades and leaves at the edges, nearer to the camera than the plants. */
  nearPlants: -380,
  /** A still dark haze over the scene, and a dark frame. */
  haze: -300,
  /** Large blurred leaves pass in front of the haze. */
  leaves: -250,
  dust: -200,
  /**
   * The mark where Seven lands at a workshop without a shop (`shop-view.ts`) lies on the floor, but over the haze and
   * the dust: it shines in the dark nest. The veil of a passage covers it.
   */
  mark: -170,
  /** The shade of the clouds of a shower of rain lies over the background, under the gas and the enemies. */
  weather: -150,
  /** The dark veil of a passage to the next picture of a place in a journey (`passage-view.ts`): over the floor. */
  passage: -140,
  /** The gas of Seven is behind the enemies (at 0), so that it never hides an enemy or a shot. */
  gas: -100,
  /**
   * The bough of the tree over the arena of the big caterpillar: near to the camera, in front of the enemies, so that
   * what hangs from it comes from under it. It covers only a strip at the top edge, and the shots are in front of it.
   */
  bough: 150,
  /** Enemy shots are in front of the enemies (at 0) and of the gas. */
  shots: 200,
  /** Sparks and splinters are in front of the shots. */
  particles: 250,
  /** Seven is always in front of all other objects. */
  player: 300,
  /**
   * The workbench of the workshop (`workbench-view.ts`) covers the whole picture, Seven too: the workshop is a scene of
   * its own.
   */
  workbench: 420,
  /** The flash of a lightning lights up the whole picture. */
  flash: 450,
  /** Under the tree, the light of a lightning falls through the gaps of the crown, over the whole picture. */
  crownLight: 460,
  debug: 600,
};

/**
 * Give this to each material that is see-through and has two sides (`DoubleSide`): three.js then draws it in one pass.
 * Else it draws it two times, first the back and then the front, and before each pass it checks the shader of the
 * material again (measured on 2026-12-17: about 12 % of the time of a frame in a level with many wings). Our materials
 * of this kind are flat, in one color, or add light: in one pass they look the same.
 */
export const ONE_PASS = { forceSinglePass: true } as const;

/**
 * A color with this factor is brighter than white. Only such colors glow.
 * Use it for enemy shots, sparks and flashes: `new Color(hex).multiplyScalar(GLOW)`.
 */
export const GLOW = 3;

/**
 * Puts a canvas into `container` and keeps it as large as possible with the shape of the field.
 * The camera has no perspective and looks straight at the field: one field unit has the same size at each place.
 * After the picture, a glow effect (bloom) adds light around all that is brighter than white.
 * On a slow device (under 50 frames per second), the picture gets fewer pixels (see `resolution.ts`). Its size on the
 * page stays the same. On a sharp screen, the edges are not smoothed (`edgeSamples`): a frame then takes about half the
 * time.
 * `picture` has the test options of the picture (`?pixels=0.5`, `?bloom=0`).
 */
export function createStage(container: HTMLElement, picture: PictureOptions = {}): Stage {
  const { pixels } = picture;
  // No smoothing of the edges in the canvas: the chain of effects draws the picture into its own target, and only
  // a full rectangle comes to the canvas. The smoothing there cost about 10 % of a frame and did nothing.
  const renderer = new WebGLRenderer({ antialias: false });
  const fullPixelRatio = Math.min(window.devicePixelRatio, 2);
  let resolution = pixels === undefined ? createResolution() : fixedResolution(pixels);
  renderer.setPixelRatio(fullPixelRatio * resolution.factor);
  const canvas = renderer.domElement;
  container.append(canvas);

  const scene = new Scene();
  /** The work before each picture (`beforeDraw`), and true while the ground pass of `?ground` draws. */
  let work: () => void = () => undefined;
  let drawsGround = false;
  scene.onBeforeRender = () => {
    if (!drawsGround) work();
  };
  const camera = new OrthographicCamera(
    -FIELD.width / 2,
    FIELD.width / 2,
    FIELD.height / 2,
    -FIELD.height / 2,
    NEAR,
    FAR,
  );
  camera.position.z = 1000;

  // The picture keeps values over 1 (brighter than white) until the glow effect used them.
  // The edges are smoothed in this target, but not on a sharp screen (see `edgeSamples`).
  // A pixel with three small numbers (11, 11 and 10 bits) takes 4 bytes, and 8 bytes with four numbers of 16 bits: each
  // pass then moves half as much memory, which is slow on a tablet (a frame of the graphics chip: 1.29 to 1.07 ms on an
  // M3 Pro, 2026-12-19). The colors change by one step of 255 at most places: nobody sees it. No part of the picture reads
  // the alpha of this target. A graphics chip that cannot draw into this format gets the 16 bits.
  const colors = renderer.extensions.has("EXT_color_buffer_float")
    ? ({ type: UnsignedInt101111Type, format: RGBFormat } as const)
    : { type: HalfFloatType };
  const target = new WebGLRenderTarget(1, 1, {
    samples: edgeSamples(window.devicePixelRatio),
    ...colors,
  });
  // With `?ground`, the ground goes into its own smaller picture first. The main pass then shows it as the background
  // of the scene, and draws only what is in front of the cut.
  const ground =
    picture.ground === undefined
      ? null
      : { share: picture.ground, target: new WebGLRenderTarget(1, 1, colors) };
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(fullPixelRatio * resolution.factor);
  composer.addPass(new RenderPass(scene, camera));
  // Without MSAA, the edges of the 3D shapes showed steps (the user saw them, 2026-12-09). A cheap smoothing of the
  // finished picture (FXAA) takes its place: in full screen, it costs a little of the time that MSAA cost. Since 87.3 it
  // also makes the colors for the screen, and since 87.4 it adds the glow: two full passes less (`output-smoothing.ts`).
  const smoothing = edgeSamples(window.devicePixelRatio) === 0 ? new OutputSmoothingPass() : null;
  const glow = new GlowPass(smoothing === null);
  // A pass that is off costs nothing: the composer skips it. The last pass must then not add its old picture.
  const showGlow = (shows: boolean) => {
    glow.enabled = shows;
    smoothing?.setGlow(shows ? glow.light : null);
  };
  showGlow(picture.bloom !== false);
  composer.addPass(glow);
  composer.addPass(smoothing ?? new OutputPass());

  const fit = () => {
    const scale = Math.min(
      container.clientWidth / FIELD.width,
      container.clientHeight / FIELD.height,
    );
    const width = Math.max(Math.floor(FIELD.width * scale), 1);
    const height = Math.max(Math.floor(FIELD.height * scale), 1);
    renderer.setSize(width, height);
    composer.setSize(width, height);
    if (ground !== null) {
      const size = renderer.getDrawingBufferSize(new Vector2());
      ground.target.setSize(
        Math.max(Math.round(size.x * ground.share), 1),
        Math.max(Math.round(size.y * ground.share), 1),
      );
    }
  };
  const observer = new ResizeObserver(fit);
  observer.observe(container);
  fit();

  const change = (next: Resolution) => {
    if (next.factor !== resolution.factor) {
      renderer.setPixelRatio(fullPixelRatio * next.factor);
      composer.setPixelRatio(fullPixelRatio * next.factor);
      fit();
    }
    resolution = next;
  };

  /** The time of the last picture, in milliseconds. `null` before the first picture. */
  let lastRender: number | null = null;
  /** Measures the time from the last picture. After many slow or fast frames, it changes the pixels. */
  const measure = () => {
    const now = performance.now();
    if (lastRender !== null) {
      change(nextResolution(resolution, now - lastRender));
    }
    lastRender = now;
  };

  const draw = () => {
    if (ground === null) {
      composer.render();
      return;
    }
    // The ground: only what is behind the cut, with no background, and without the work before a picture.
    drawsGround = true;
    scene.background = null;
    camera.near = GROUND_CUT;
    camera.far = FAR;
    camera.updateProjectionMatrix();
    renderer.setRenderTarget(ground.target);
    renderer.render(scene, camera);
    // The rest: only what is in front of the cut, over the ground. The matrices are new from the ground pass.
    drawsGround = false;
    scene.background = ground.target.texture;
    camera.near = NEAR;
    camera.far = GROUND_CUT;
    camera.updateProjectionMatrix();
    scene.matrixWorldAutoUpdate = false;
    composer.render();
    scene.matrixWorldAutoUpdate = true;
  };

  return {
    scene,
    canvas,
    setCameraOffset(x, y) {
      camera.position.x = x;
      camera.position.y = y;
    },
    render: () => {
      measure();
      draw();
    },
    timePictures(pictures, before) {
      const context = renderer.getContext();
      // The browser waits for the graphics chip when the page reads a pixel.
      const wait = () => {
        context.readPixels(0, 0, 1, 1, context.RGBA, context.UNSIGNED_BYTE, new Uint8Array(4));
      };
      wait();
      const start = performance.now();
      for (let picture = 0; picture < pictures; picture++) {
        before();
        draw();
      }
      const sent = performance.now();
      wait();
      return {
        done: (performance.now() - start) / pictures,
        sent: (sent - start) / pictures,
      };
    },
    beforeDraw(next) {
      work = next;
    },
    prepare(object) {
      // The scene is drawn into the target of the effects, not into the canvas: a program for the canvas has another
      // color space, and the frame that shows `object` would make its programs again.
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.compile(object, camera, scene);
      renderer.setRenderTarget(before);
      const textures = new Set<Texture>();
      object.traverse((part) => {
        if (!(part instanceof Mesh)) return;
        const materials: unknown = part.material;
        for (const material of [materials].flat()) {
          for (const texture of texturesOf(material)) textures.add(texture);
        }
      });
      for (const texture of textures) renderer.initTexture(texture);
    },
    setPicture({ pixels: fixed, glow: shows }) {
      showGlow(shows);
      // The same choice keeps its resolution: the auto resolution keeps what it counted.
      const same =
        fixed === null ? !resolution.fixed : resolution.fixed && resolution.factor === fixed;
      if (!same) change(fixed === null ? createResolution() : fixedResolution(fixed));
    },
    pixelFactor: () => resolution.factor,
    multiDraw: renderer.extensions.has("WEBGL_multi_draw"),
    dispose() {
      observer.disconnect();
      glow.dispose();
      smoothing?.dispose();
      composer.dispose();
      target.dispose();
      ground?.target.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
