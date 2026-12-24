import { NEST_FORMS } from "../content/scenes.ts";
import type * as Three from "three";
import type {
  BufferGeometry,
  InstancedMesh,
  Light,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  Object3D,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  Texture,
} from "three";
import { Vector3 } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BEETLE,
  LEAF,
  MORTAR,
  NEST,
  ROOF,
  WEAVER,
  type EnemyKindName,
} from "../content/enemies.ts";
import type { SceneName } from "../content/scenes.ts";
import { BOSS_WAVES, WAVES } from "../content/waves.ts";
import { createBot } from "../sim/bot.ts";
import type { SimEvent } from "../sim/events.ts";
import { pushDrop } from "../sim/drops.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "../sim/field.ts";
import { ARRIVAL } from "../content/tuning.ts";
import { NO_INPUT } from "../sim/input.ts";
import {
  createState,
  type Beetle,
  type Bombardier,
  type Caterpillar,
  type DropLoot,
  type Earwig,
  type FireAnt,
  type Firefly,
  type GameState,
  type Mosquito,
  type Pollen,
  type Stinkbug,
  type Nest,
  type Wasp,
  type Weaver,
  type Seed,
} from "../sim/state.ts";
import { ant } from "../models/ant.ts";
import { beetle } from "../models/beetle.ts";
import { bombardier } from "../models/bombardier.ts";
import type { Figure } from "../models/model.ts";
import { startLesson, VISIT } from "../sim/lesson.ts";
import { step } from "../sim/step.ts";
import { runUntil } from "../sim/testing.ts";
import { paceToward, SCENE_SCALE } from "./background.ts";
import { LAYER, type PictureOptions } from "./stage.ts";
import { cellAt } from "../sim/webs.ts";
import { PICNIC_ARTS } from "./picnic-forms.ts";
import { GlowPass } from "./glow-pass.ts";
import { OutputSmoothingPass } from "./output-smoothing.ts";
import { PART_PLACES } from "./tree-painter.ts";
import { webglViewFactory, type View } from "./view.ts";
import { SEED_SHOOTER, SNOWBERRIES } from "../content/weapons.ts";
import { TALISMAN } from "../content/talismans.ts";
import { DROPS } from "../content/drops.ts";
import type { Workbench } from "./workbench-view.ts";

// Some tests build all scenes or all figures. The computers of the CI need more than the 5 seconds of the default.
vi.setConfig({ testTimeout: 30_000 });

// jsdom has no WebGL. These fakes replace only the parts that talk to the GPU:
// the renderer and the chain of effects after the render. All other objects are real three.js.
const gpu = vi.hoisted(() => ({
  renderers: [] as {
    domElement: HTMLCanvasElement;
    setPixelRatio: ReturnType<typeof vi.fn>;
    compile: ReturnType<typeof vi.fn>;
    render: ReturnType<typeof vi.fn>;
    setRenderTarget: ReturnType<typeof vi.fn>;
    initTexture: ReturnType<typeof vi.fn>;
    dispose: ReturnType<typeof vi.fn>;
  }[],
  composers: [] as {
    addPass: ReturnType<typeof vi.fn>;
    render: ReturnType<typeof vi.fn>;
    setSize: ReturnType<typeof vi.fn>;
    setPixelRatio: ReturnType<typeof vi.fn>;
  }[],
  renderPasses: [] as { scene: Scene; camera: OrthographicCamera }[],
}));

vi.mock("three", async (importOriginal) => ({
  ...(await importOriginal<typeof Three>()),
  WebGLRenderer: class {
    domElement = document.createElement("canvas");
    extensions = { has: () => true };
    getContext = () => ({ readPixels: vi.fn() });
    setPixelRatio = vi.fn();
    setSize = vi.fn();
    compile = vi.fn();
    render = vi.fn();
    getDrawingBufferSize = vi.fn((size: { set: (x: number, y: number) => unknown }) =>
      size.set(2360, 1326),
    );
    getRenderTarget = vi.fn(() => null);
    setRenderTarget = vi.fn();
    initTexture = vi.fn();
    dispose = vi.fn();
    constructor() {
      gpu.renderers.push(this);
    }
  },
  WebGLRenderTarget: class {
    texture = { fake: "picture of a target" };
    setSize = vi.fn();
    dispose = vi.fn();
  },
}));
vi.mock("three/addons/postprocessing/EffectComposer.js", () => ({
  EffectComposer: class {
    setPixelRatio = vi.fn();
    addPass = vi.fn();
    render = vi.fn();
    setSize = vi.fn();
    dispose = vi.fn();
    constructor() {
      gpu.composers.push(this);
    }
  },
}));
vi.mock("three/addons/postprocessing/RenderPass.js", () => ({
  RenderPass: class {
    readonly fake = true;
    constructor(scene: Scene, camera: OrthographicCamera) {
      gpu.renderPasses.push({ scene, camera });
    }
  },
}));
vi.mock("three/addons/postprocessing/OutputPass.js", () => ({
  OutputPass: class {
    readonly fake = true;
  },
}));

/** jsdom has no 2D canvas. The scenes paint into this fake. `webgl` says if the browser has WebGL 2. */
function fakeCanvas(webgl = false) {
  const context2d = {
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    arcTo: vi.fn(),
    fill: vi.fn(),
    scale: vi.fn(),
    createRadialGradient: () => ({ addColorStop: vi.fn() }),
    // The painters of the scenes call these.
    setTransform: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    quadraticCurveTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    ellipse: vi.fn(),
    closePath: vi.fn(),
    drawImage: vi.fn(),
    // The vaulted cellar draws its things turned and cut to their outlines.
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    clip: vi.fn(),
    rect: vi.fn(),
    roundRect: vi.fn(),
    setLineDash: vi.fn(),
    createLinearGradient: () => ({ addColorStop: vi.fn() }),
    // The signs over the mechanic and over Seven: letters with an edge.
    fillText: vi.fn(),
    strokeText: vi.fn(),
  };
  const loseContext = vi.fn();
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((
    kind: string,
  ) => {
    if (kind === "2d") return context2d;
    return webgl ? { getExtension: () => ({ loseContext }) } : null;
  }) as never);
  return { context2d, loseContext, getContext };
}

function createView(
  painted: SceneName = "garden",
  picture?: PictureOptions,
): {
  view: View;
  container: HTMLElement;
  scene: Scene;
  camera: OrthographicCamera;
} {
  const container = document.createElement("div");
  document.body.append(container);
  const view = webglViewFactory.create(container, painted, picture);
  const pass = gpu.renderPasses.at(-1)!;
  return { view, container, scene: pass.scene, camera: pass.camera };
}

/** Lets the bot play and shows each fourth tick, with all events since the last picture. */
function play(view: View, state: GameState, ticks: number, hitAreas = false): SimEvent[] {
  const bot = createBot();
  const all: SimEvent[] = [];
  let events: SimEvent[] = [];
  for (let tick = 1; tick <= ticks; tick++) {
    events.push(...step(state, bot(state)));
    if (tick % 4 !== 0) continue;
    view.update(state, { seconds: 4 * TICK_SECONDS, alpha: 0.5, events, hitAreas });
    all.push(...events);
    events = [];
  }
  return all;
}

/** Shows the same state for some time, with these events in the first picture. */
function show(view: View, state: GameState, seconds: number, events: SimEvent[] = []): void {
  view.update(state, { seconds: 0.05, alpha: 1, events, hitAreas: false });
  for (let time = 0.05; time < seconds; time += 0.05) {
    view.update(state, { seconds: 0.05, alpha: 1, events: [], hitAreas: false });
  }
}

/** A broken nest throws more paper scraps than this. */
const NEST_PAPER = 50;

/** The figures in the scene: each figure has a top part with the name "body". */
const figures = (scene: Scene) => scene.getObjectsByProperty("name", "body");
const seven = (scene: Scene) => figures(scene).find((figure) => figure.getObjectByName("tank"))!;

function instanced(scene: Scene, attribute: string): InstancedMesh {
  let found: Object3D | undefined;
  scene.traverse((object) => {
    if ("isInstancedMesh" in object && (object as InstancedMesh).geometry.hasAttribute(attribute)) {
      found = object;
    }
  });
  return found as InstancedMesh;
}

/** The lights of the picture, in their order. */
function lightsOf(scene: Scene): Light[] {
  const found: Light[] = [];
  scene.traverse((object) => {
    if ("isLight" in object) found.push(object as Light);
  });
  return found;
}

type GardenLayer = Mesh<BufferGeometry, ShaderMaterial>;

/** The layers of the garden, from far to near. Only their shader has the value "scroll". */
function sceneLayers(scene: Scene): GardenLayer[] {
  const found: GardenLayer[] = [];
  scene.traverse((object) => {
    const { material } = object as Partial<GardenLayer>;
    if (material !== undefined && "uniforms" in material && "scroll" in material.uniforms) {
      found.push(object as GardenLayer);
    }
  });
  return found.sort((first, second) => first.position.z - second.position.z);
}

/** The most fliers and shadows in the field at one time, in 40 seconds of the background. */
function seenFliers(view: View, fliers: InstancedMesh): number {
  let most = 0;
  for (let second = 0; second < 40; second++) {
    view.update(createState(), { seconds: 1, alpha: 1, events: [], hitAreas: false });
    most = Math.max(most, fliers.count);
  }
  return most;
}

/** How far a layer of the garden moved down, in field units. */
function movedDown(layer: GardenLayer): number {
  const scroll = layer.material.uniforms.scroll!.value as { x: number; y: number };
  // x is the part of the tile that the field shows, y is the way in tiles.
  return (scroll.y * FIELD.height) / scroll.x;
}

/** The sim and the picture run together for `seconds`, in pictures of 0.1 seconds. */
function live(view: View, state: GameState, seconds: number): void {
  for (let picture = 0; picture < Math.round(seconds * 10); picture++) {
    for (let tick = 0; tick < TICKS_PER_SECOND / 10; tick++) step(state, NO_INPUT);
    view.update(state, { seconds: 0.1, alpha: 1, events: [], hitAreas: false });
  }
}

describe("the picture of the game", () => {
  beforeEach(() => {
    fakeCanvas();
  });

  it("moves the four layers of the garden down, a near layer faster than a far layer", () => {
    const { view, scene } = createView();
    const layers = sceneLayers(scene);
    expect(layers).toHaveLength(4);
    expect(layers.map(movedDown)).toEqual([0, 0, 0, 0]);
    // The lawn ants walk on the lawn, in front of the plants.
    const ants = scene.getObjectByName("workers") as InstancedMesh;
    expect(ants.position.z).toBeGreaterThan(layers[1]!.position.z);
    // The garden is behind the figures (at 0).
    for (const layer of layers) expect(layer.position.z).toBeLessThan(0);

    view.update(createState(), { seconds: 2, alpha: 1, events: [], hitAreas: false });
    const [ground, plants, near, leaves] = layers.map(movedDown);
    expect(ground).toBeCloseTo(60, 6);
    // The plants grow in the lawn: they move with it and do not slide over it.
    expect(plants).toBeCloseTo(ground!, 6);
    expect(near).toBeCloseTo(170, 6);
    expect(leaves).toBeCloseTo(380, 6);
  });

  it("flies into the arena of a boss: the ground goes the way of the arrival and stops, and flies on when the boss is gone", () => {
    const { view, scene } = createView();
    const [ground, plants, near] = sceneLayers(scene);
    const fight = createState(1, BOSS_WAVES.bigcaterpillar);
    // While the boss waits (behind the map of the campaign), the flight goes on.
    view.update(fight, { seconds: 1, alpha: 1, events: [], hitAreas: false });
    expect(movedDown(ground!)).toBeCloseTo(30, 0);
    const before = movedDown(ground!);
    // The arrival: the sim and the picture run together. The ground goes about the way of the arrival, then it stops.
    live(view, fight, ARRIVAL.seconds + 0.5);
    const stopped = movedDown(ground!);
    expect(stopped - before).toBeGreaterThan(ARRIVAL.distance * 0.9);
    expect(stopped - before).toBeLessThan(ARRIVAL.distance * 1.1);
    // Then all layers stand still: the plants and the near blades too.
    const still = [plants, near].map((layer) => movedDown(layer!));
    live(view, fight, 1);
    expect(movedDown(ground!)).toBeCloseTo(stopped, 0);
    [plants, near].forEach((layer, index) => {
      expect(movedDown(layer!)).toBeCloseTo(still[index]!, 0);
    });
    // Without the boss, the flight starts again.
    for (let index = 0; index < 50; index++) {
      view.update(createState(), { seconds: 0.1, alpha: 1, events: [], hitAreas: false });
    }
    expect(movedDown(ground!)).toBeGreaterThan(stopped + 80);
    // A new game starts at full speed.
    view.reset();
    view.update(fight, { seconds: 0.1, alpha: 1, events: [], hitAreas: false });
    view.dispose();
  });

  it("moves the floor on the screen exactly as far as the things of the arena in the arrival: they do not slide on it", () => {
    const { view, scene } = createView();
    const [ground] = sceneLayers(scene);
    const fight = createState(1, BOSS_WAVES.bigcaterpillar);
    view.update(fight, { seconds: 1, alpha: 1, events: [], hitAreas: false });
    const before = movedDown(ground!);
    live(view, fight, ARRIVAL.seconds + 0.5);
    // The painting of the floor is larger than the field by SCENE_SCALE. On the screen, it goes the way of the arrival.
    // Before the fix, it went 5 % farther, and the hill of the queen slid off its base.
    expect((movedDown(ground!) - before) * SCENE_SCALE).toBeCloseTo(ARRIVAL.distance, -1);
    view.dispose();
  });

  it("ends the flight to a boss with the cake or the grill of the picnic in the middle, at each time", () => {
    const { view, scene } = createView();
    view.setScene("picnic", "cake");
    const [ground] = sceneLayers(scene);
    const fight = () => createState(1, BOSS_WAVES.seedcracker);
    /** The place of the floor in the middle of the field (y in its tile of 3200). */
    const middle = () => (3200 + 3200 - FIELD.height / 2 - movedDown(ground!)) % 3200;
    // The player looks at the map for some time: the floor flies on behind it.
    show(view, fight(), 7);
    const first = fight();
    live(view, first, ARRIVAL.seconds + 1);
    expect(Math.abs(middle() - PICNIC_ARTS.cake.arena!)).toBeLessThan(30);
    // After a death, the fight goes on in the same place: the floor does not jump.
    view.reset();
    const again = fight();
    again.round.again = true;
    live(view, again, 1);
    expect(Math.abs(middle() - PICNIC_ARTS.cake.arena!)).toBeLessThan(60);
    view.dispose();
  });

  it("moves the floor to the arena of a boss in a journey, in the dark, also when the picture stays the same", () => {
    const { view, scene } = createView();
    view.setScene("picnic", "cake");
    const [ground] = sceneLayers(scene);
    const middle = () => (3200 + 3200 - FIELD.height / 2 - movedDown(ground!)) % 3200;
    // The level before: the flight goes on over the picture of the arena.
    live(view, createState(1), 7);
    view.passTo("picnic", "cake");
    expect(scene.getObjectByName("passage")!.visible).toBe(false);
    view.passTo("picnic", "cake", true);
    expect(scene.getObjectByName("passage")!.visible).toBe(true);
    live(view, createState(1, BOSS_WAVES.seedcracker), ARRIVAL.seconds + 1);
    expect(Math.abs(middle() - PICNIC_ARTS.cake.arena!)).toBeLessThan(30);
    view.dispose();
  });

  it("puts the fight with the big caterpillar under an old tree: roots, a bough, and light through the crown", () => {
    const { view, scene } = createView();
    const [ground, plants] = sceneLayers(scene);
    const parts = ["tree", "bough", "crown-light"].map((name) => scene.getObjectByName(name)!);
    const frame = (state: GameState, events: SimEvent[] = []) => {
      view.update(state, { seconds: 0.1, alpha: 1, events, hitAreas: false });
    };
    // No tree in a game with waves.
    frame(createState());
    expect(parts.every((part) => !part.visible)).toBe(true);
    // No tree while the caterpillar waits: the map of the campaign shows a new game of the boss fight behind it.
    const fight = createState(1, BOSS_WAVES.bigcaterpillar);
    for (let index = 0; index < 50; index++) frame(fight);
    expect(parts.every((part) => !part.visible)).toBe(true);
    // The tree comes with the entrance of the caterpillar: Seven flies to it. It shows at once, far up, out of the
    // field, and comes with the ground: nothing fades in (the user's wish, 2026-12-09).
    const boss = fight.enemies[0]!;
    runUntil(fight, () => boss.state === "entering");
    const floor = scene.getObjectByName("joined-floor")!;
    expect(floor.visible).toBe(true);
    frame(fight);
    expect(parts.every((part) => part.visible)).toBe(true);
    // Its roots lie on the lawn and under the plants: the two are no longer joined.
    expect(floor.visible).toBe(false);
    // The tree paints its parts the first time that it shows.
    const [roots, bough, light] = parts.map((part) => part.children[0]);
    const opacity = () => (roots as Mesh<BufferGeometry, MeshBasicMaterial>).material.opacity;
    expect(opacity()).toBe(1);
    const start = roots!.position.y;
    expect(start).toBeGreaterThan(FIELD.height / 2);
    live(view, fight, ARRIVAL.seconds);
    const still = bough!.position.y;
    expect(start - roots!.position.y).toBeGreaterThan(ARRIVAL.distance * 0.9);
    // The bough stops at its place over the top edge.
    const top = still + PART_PLACES.bough.height / 2;
    expect(Math.abs(top - PART_PLACES.bough.top)).toBeLessThan(20);
    live(view, fight, 0.2);
    expect(bough!.position.y).toBeCloseTo(still, 0);
    const rootsStill = roots!.position.y;
    // The roots lie on the ground, under the plants. The bough is in front of the enemies, behind their shots.
    expect(roots!.position.z * 1.05).toBeGreaterThan(ground!.position.z);
    expect(roots!.position.z * 1.05).toBeLessThan(plants!.position.z);
    expect(bough!.position.z).toBeGreaterThan(0);
    expect(bough!.position.z).toBeLessThan(LAYER.shots);
    // The light through the crown shows only in the flash of a lightning.
    expect(light!.visible).toBe(false);
    frame(fight, [{ type: "lightning" }]);
    frame(fight);
    expect(light!.visible).toBe(true);
    for (let index = 0; index < 10; index++) frame(fight);
    expect(light!.visible).toBe(false);
    // After the fight, the tree moves away with the flight and fades. A new game has no tree.
    frame(createState());
    const fading = opacity();
    expect(fading).toBeGreaterThan(0);
    expect(fading).toBeLessThan(1);
    expect(roots!.position.y).toBeLessThan(rootsStill);
    for (let index = 0; index < 20; index++) frame(createState());
    expect(parts.every((part) => !part.visible)).toBe(true);
    view.reset();
    expect(parts.every((part) => !part.visible)).toBe(true);
    view.dispose();
  });

  it("gives Seven a soft shade when he sits on a shop, and takes it away when he takes off", () => {
    const { view, scene } = createView("antnest");
    const shade = scene.getObjectByName("perch-shade")!;
    const oval = shade.children[0] as Mesh<BufferGeometry, MeshBasicMaterial>;
    const state = createState();
    const frames = (count: number) => {
      for (let index = 0; index < count; index++) {
        view.update(state, { seconds: 0.1, alpha: 1, events: [], hitAreas: false });
      }
    };
    // In the flight, he has no shade.
    frames(3);
    expect(shade.visible).toBe(false);
    state.player.perched = true;
    frames(1);
    const coming = oval.material.opacity;
    expect(coming).toBeGreaterThan(0);
    frames(5);
    expect(oval.material.opacity).toBeGreaterThan(coming);
    expect(shade.visible).toBe(true);
    // Under him, to the bottom right, and under his figure.
    expect(shade.position.x).toBeGreaterThan(state.player.x);
    expect(shade.position.y).toBeLessThan(state.player.y);
    expect(shade.position.z).toBeLessThan(LAYER.player);
    state.player.perched = false;
    frames(5);
    expect(shade.visible).toBe(false);
    view.dispose();
  });

  /** How far the back of Seven turns away from the camera at least in each trick (1: not at all). */
  const BACK_AWAY = { flip: -0.5, twist: 1 };
  it.each(["flip", "twist"] as const)(
    "Seven flies the trick %s before he lands at a workshop: a somersault, high and large",
    (trick) => {
      const { view, scene } = createView("antnest");
      const state = createState();
      show(view, state, 0.1);
      const body = seven(scene);
      const back = () => new Vector3(0, 0, 1).applyQuaternion(body.quaternion).z;
      // In flight, his head is a little higher than his feet.
      const before = back();
      show(view, state, 0.05, [{ type: "seven-trick", trick }]);
      // In the trick, he turns far, and he is higher: larger. In the flip, his back turns away from the camera. (In
      // the twist, the turn around his long axis brings his back up again at half way.)
      let farthest = 0;
      let lowest = 1;
      let largest = 0;
      for (let index = 0; index < 20; index++) {
        show(view, state, 0.05);
        farthest = Math.max(farthest, 2 * Math.acos(Math.min(Math.abs(body.quaternion.w), 1)));
        lowest = Math.min(lowest, back());
        largest = Math.max(largest, body.scale.x);
      }
      expect(farthest).toBeGreaterThan(2.5);
      expect(lowest).toBeLessThan(BACK_AWAY[trick]);
      expect(largest).toBeGreaterThan(1.2);
      // After it, he flies on as before.
      for (let index = 0; index < 10; index++) show(view, state, 0.1);
      expect(back()).toBeCloseTo(before, 2);
      view.dispose();
    },
  );

  it("prepares the programs of the whole scene when it is made and after a change of the place", () => {
    const { view, scene } = createView("antnest");
    const renderer = gpu.renderers.at(-1)!;
    // The seeds and the pollen are in the scene before the first one shows: their programs come now.
    expect(renderer.compile).toHaveBeenCalledWith(
      scene,
      expect.objectContaining({ isOrthographicCamera: true }),
      scene,
    );
    renderer.compile.mockClear();
    view.setScene("garden");
    expect(renderer.compile).toHaveBeenCalledTimes(1);
    expect(renderer.compile).toHaveBeenCalledWith(scene, expect.anything(), scene);
    view.dispose();
  });

  it("prepares the programs and the pictures of a shop once, when it is built far away", () => {
    const { view, scene } = createView("antnest");
    const renderer = gpu.renderers.at(-1)!;
    // Only the calls for the shop count: the view prepared its whole scene when it was made.
    renderer.compile.mockClear();
    renderer.setRenderTarget.mockClear();
    renderer.initTexture.mockClear();
    const state = createState();
    startLesson(state, [{ kind: "visit", x: 480, y: 110, stand: "mound", trick: "flip" }]);
    const frame = () => {
      state.tick += 12;
      view.update(state, { seconds: 0.1, alpha: 1, events: [], hitAreas: false });
    };
    frame();
    const stand = scene.getObjectByName("shop-stand")!;
    // With the lights of the scene: the warm light of the mound is one of them.
    expect(renderer.compile).toHaveBeenCalledWith(
      stand,
      expect.objectContaining({ isOrthographicCamera: true }),
      scene,
    );
    // For the target of the effects, not for the canvas: after it, the canvas is the target again.
    expect(renderer.setRenderTarget.mock.calls.map(([target]) => target === null)).toEqual([
      false,
      true,
    ]);
    // The painted pictures of the mound and of the sister.
    const textures = renderer.initTexture.mock.calls.map(([texture]) => texture as Texture);
    expect(textures.length).toBeGreaterThan(3);
    expect(new Set(textures).size).toBe(textures.length);
    expect(textures).toContain(
      (stand.getObjectByName("mound-sign-picture") as Mesh<BufferGeometry, MeshBasicMaterial>)
        .material.map,
    );
    for (let index = 0; index < 5; index++) frame();
    expect(renderer.compile).toHaveBeenCalledTimes(1);
    view.dispose();
  });

  it("shows the mound of the ant nest with the sister of the mechanic on its top: it comes with the ground, and the lantern flickers", () => {
    const { view, scene } = createView("antnest");
    const shop = scene.getObjectByName("shop")!;
    const state = createState();
    startLesson(state, [{ kind: "visit", x: 480, y: 110, stand: "mound", trick: "flip" }]);
    const frame = () => {
      state.tick += 12;
      view.update(state, { seconds: 0.1, alpha: 1, events: [], hitAreas: false });
    };
    frame();
    const mound = shop.getObjectByName("workshop-mound")!;
    // The sign of the workshop: the round shop sign, stuck in a heap of earth.
    for (const part of [
      "mound-foot",
      "mound-slope",
      "mound-top",
      "lantern-light",
      "mound-sign-heap",
      "mound-sign-picture",
    ]) {
      expect(mound.getObjectByName(part)).toBeDefined();
    }
    // The sister has her disguise: a headband with false antennas.
    expect(shop.getObjectByName("headband")).toBeDefined();
    // The mound stands on the floor and comes with it: far away at first.
    expect(mound.position.y).toBeGreaterThan(300);
    const light = mound.getObjectByName("lantern-light") as Mesh<BufferGeometry, MeshBasicMaterial>;
    const flicker = new Set<number>();
    for (let index = 0; index < 60; index++) {
      frame();
      flicker.add(Math.round(light.material.opacity * 100));
    }
    expect(flicker.size).toBeGreaterThan(1);
    // On its high top, she looks larger than on the floor, and she stands at the place of the shop.
    const sister = shop.getObjectByName("mechanic")!;
    expect(sister.position.x).toBeCloseTo(480, 6);
    expect(sister.position.y).toBeCloseTo(110, 6);
    expect(sister.scale.x).toBeGreaterThan(1.3 * 1.1);
    // Her soft shade lies under her, to the bottom right, and under her figure.
    const shade = shop.getObjectByName("mechanic-shade")!;
    expect(shade.visible).toBe(true);
    expect(shade.position.x).toBeGreaterThan(sister.position.x);
    expect(shade.position.y).toBeLessThan(sister.position.y);
    expect(shade.position.z).toBeLessThan(sister.position.z);
    // A level with the tree after it: the tree and the mechanic take the place of the mound and the sister.
    const garden = createState();
    startLesson(garden, [{ kind: "visit", x: 410, y: 120 }]);
    garden.tick = 12;
    view.update(garden, { seconds: 0.1, alpha: 1, events: [], hitAreas: false });
    expect(shop.getObjectByName("workshop-mound")).toBeUndefined();
    expect(shop.getObjectByName("headband")).toBeUndefined();
    expect(shop.getObjectByName("shop-tree")).toBeDefined();
    view.dispose();
  });

  it("shows a tree stump in the forest with the jumping spider of the tutorial on it, not her sister", () => {
    const { view, scene } = createView("forest");
    const shop = scene.getObjectByName("shop")!;
    const state = createState();
    startLesson(state, [{ kind: "visit", x: 480, y: 110, stand: "stump" }]);
    state.tick = 12;
    view.update(state, { seconds: 0.1, alpha: 1, events: [], hitAreas: false });
    const stump = shop.getObjectByName("workshop-mound")!;
    for (const part of ["mound-foot", "mound-slope", "mound-top", "mound-sign", "lantern-light"]) {
      expect(stump.getObjectByName(part)).toBeDefined();
    }
    expect(stump.getObjectByName("mound-pupa-case")).toBeUndefined();
    expect(shop.getObjectByName("headband")).toBeUndefined();
    view.dispose();
  });

  it("shows a picnic basket at the picnic with the jumping spider of the tutorial on it", () => {
    const { view, scene } = createView("picnic");
    const shop = scene.getObjectByName("shop")!;
    const state = createState();
    startLesson(state, [{ kind: "visit", x: 480, y: 110, stand: "basket" }]);
    state.tick = 12;
    view.update(state, { seconds: 0.1, alpha: 1, events: [], hitAreas: false });
    const basket = shop.getObjectByName("workshop-mound")!;
    for (const part of ["mound-foot", "mound-slope", "mound-top", "mound-sign", "lantern-light"]) {
      expect(basket.getObjectByName(part)).toBeDefined();
    }
    expect(shop.getObjectByName("headband")).toBeUndefined();
    view.dispose();
  });

  it("shows the old scarab at a workshop with a gift, and the mechanic there as soon as Seven has it", () => {
    const { view, scene } = createView("picnic");
    const shop = scene.getObjectByName("shop")!;
    const state = createState();
    startLesson(state, [{ kind: "visit", x: 480, y: 110, stand: "basket", mentor: true }]);
    state.tick = 12;
    const frame = () => {
      view.update(state, { seconds: 0.1, alpha: 1, events: [], hitAreas: false });
    };
    frame();
    expect(shop.getObjectByName("crown")).toBeDefined();
    state.lesson!.shop!.mentor = false;
    frame();
    expect(shop.getObjectByName("crown")).toBeUndefined();
    expect(shop.getObjectByName("mechanic")).toBeDefined();
    view.dispose();
  });

  it("shows a wine barrel in the cellar, with the bench of the jumping spider on it", () => {
    const { view, scene } = createView("cellar");
    const shop = scene.getObjectByName("shop")!;
    const state = createState();
    startLesson(state, [{ kind: "visit", x: 480, y: 110, stand: "barrel" }]);
    state.tick = 12;
    view.update(state, { seconds: 0.1, alpha: 1, events: [], hitAreas: false });
    const barrel = shop.getObjectByName("workshop-mound")!;
    for (const part of ["mound-foot", "mound-slope", "mound-top", "mound-sign", "lantern-light"]) {
      expect(barrel.getObjectByName(part)).toBeDefined();
    }
    expect(shop.getObjectByName("mechanic")).toBeDefined();
    expect(shop.getObjectByName("headband")).toBeUndefined();
    view.dispose();
  });

  it("shows a clay pot in the greenhouse, with the bench of the jumping spider on its soil in a calm sun", () => {
    const { view, scene } = createView("greenhouse");
    const shop = scene.getObjectByName("shop")!;
    const state = createState();
    startLesson(state, [{ kind: "visit", x: 480, y: 110, stand: "pot" }]);
    state.tick = 12;
    const show = () => {
      view.update(state, { seconds: 0.05, alpha: 1, events: [], hitAreas: false });
    };
    show();
    const pot = shop.getObjectByName("workshop-mound")!;
    for (const part of ["mound-foot", "mound-slope", "mound-top", "mound-sign", "lantern-light"]) {
      expect(pot.getObjectByName(part)).toBeDefined();
    }
    expect(shop.getObjectByName("mechanic")).toBeDefined();
    expect(shop.getObjectByName("headband")).toBeUndefined();
    // The sun through the glass does not flicker as a lantern: it changes only a little in a second.
    const sun = pot.getObjectByName("lantern-light") as Three.Mesh<
      Three.BufferGeometry,
      Three.MeshBasicMaterial
    >;
    const strengths = Array.from({ length: 20 }, () => {
      show();
      return sun.material.opacity;
    });
    expect(Math.max(...strengths) - Math.min(...strengths)).toBeLessThan(0.01);
    view.dispose();
  });

  it("shows a giant sunflower in the field that sways a little, with the bench of the jumping spider on its disc", () => {
    const { view, scene } = createView("sunflowers");
    const shop = scene.getObjectByName("shop")!;
    const state = createState();
    startLesson(state, [{ kind: "visit", x: 480, y: 110, stand: "flower" }]);
    state.tick = 12;
    const show = () => {
      view.update(state, { seconds: 0.5, alpha: 1, events: [], hitAreas: false });
    };
    show();
    const flower = shop.getObjectByName("workshop-mound")!;
    for (const part of ["mound-foot", "mound-slope", "mound-top", "mound-sign", "lantern-light"]) {
      expect(flower.getObjectByName(part)).toBeDefined();
    }
    expect(shop.getObjectByName("mechanic")).toBeDefined();
    const deck = flower.getObjectByName("mound-deck")!;
    const before = deck.rotation.z;
    show();
    expect(deck.rotation.z).not.toBe(before);
    expect(Math.abs(deck.rotation.z)).toBeLessThan(0.05);
    view.dispose();
  });

  it.each([
    ["geode", "cave"],
    ["pumpkin", "autumn"],
  ] as const)(
    "shows the stand %s in its scene (%s), with the bench of the jumping spider, and its light breathes",
    (stand, place) => {
      const { view, scene } = createView(place);
      const shop = scene.getObjectByName("shop")!;
      const state = createState();
      startLesson(state, [{ kind: "visit", x: 480, y: 110, stand }]);
      state.tick = 12;
      const show = () => {
        view.update(state, { seconds: 0.4, alpha: 1, events: [], hitAreas: false });
      };
      show();
      const mound = shop.getObjectByName("workshop-mound")!;
      for (const part of ["mound-foot", "mound-slope", "mound-top", "mound-sign"]) {
        expect(mound.getObjectByName(part)).toBeDefined();
      }
      expect(shop.getObjectByName("mechanic")).toBeDefined();
      // It stands still: it does not rock as the raft does.
      expect(mound.getObjectByName("mound-deck")).toBeUndefined();
      // The shards and the lid lie over the plants: three.js draws the shapes by the depth of this middle.
      const foot = mound.getObjectByName("mound-foot") as Three.Mesh;
      const slope = mound.getObjectByName("mound-slope") as Three.Mesh;
      expect(foot.geometry.boundingSphere?.center.z).toBe(0);
      expect(foot.position.z).toBe(slope.position.z);
      const light = mound.getObjectByName("lantern-light") as Three.Mesh<
        Three.BufferGeometry,
        Three.MeshBasicMaterial
      >;
      const strengths = Array.from({ length: 20 }, () => {
        show();
        return light.material.opacity;
      });
      expect(Math.max(...strengths) - Math.min(...strengths)).toBeGreaterThan(0.02);
      expect(Math.max(...strengths)).toBeLessThan(0.25);
      view.dispose();
    },
  );

  it("shows a raft on the pond that rocks a little, and the mechanic rocks with it", () => {
    const { view, scene } = createView("pond");
    const shop = scene.getObjectByName("shop")!;
    const state = createState();
    startLesson(state, [{ kind: "visit", x: 480, y: 110, stand: "raft" }]);
    state.tick = 12;
    const show = () => {
      view.update(state, { seconds: 0.5, alpha: 1, events: [], hitAreas: false });
    };
    show();
    const raft = shop.getObjectByName("workshop-mound")!;
    const deck = raft.getObjectByName("mound-deck")!;
    for (const part of ["mound-slope", "mound-top", "mound-sign", "lantern-light"]) {
      expect(deck.getObjectByName(part)).toBeDefined();
    }
    // The lily pads under it do not go with it.
    expect(raft.getObjectByName("mound-foot")).toBeDefined();
    expect(deck.getObjectByName("mound-foot")).toBeUndefined();
    const mechanic = shop.getObjectByName("mechanic")!;
    const places = Array.from({ length: 40 }, () => {
      show();
      return { x: mechanic.position.x, lean: deck.rotation.x, turn: deck.rotation.z };
    });
    const spread = (values: number[]) => Math.max(...values) - Math.min(...values);
    // It shows, but Seven stands on it: it goes only a few units.
    expect(spread(places.map(({ x }) => x))).toBeGreaterThan(2);
    expect(spread(places.map(({ x }) => x))).toBeLessThan(6);
    expect(spread(places.map(({ lean }) => lean))).toBeGreaterThan(0.05);
    expect(spread(places.map(({ turn }) => turn))).toBeLessThan(0.04);
    view.dispose();
  });

  it("shows the mound in the brood chambers with the empty pupa case on its top, and a warmer light", () => {
    const { view, scene } = createView("antnest");
    const shop = scene.getObjectByName("shop")!;
    const state = createState();
    startLesson(state, [{ kind: "visit", x: 480, y: 80, stand: "brood", trick: "twist" }]);
    state.tick = 12;
    view.update(state, { seconds: 0.1, alpha: 1, events: [], hitAreas: false });
    const mound = shop.getObjectByName("workshop-mound")!;
    for (const part of [
      "mound-pupa-case",
      "mound-pupa-curtain",
      "mound-sign-heap",
      "lantern-light",
    ]) {
      expect(mound.getObjectByName(part)).toBeDefined();
    }
    expect(shop.getObjectByName("headband")).toBeDefined();
    // The same sister, above the place of this shop: the mound still comes with the ground.
    const sister = shop.getObjectByName("mechanic")!;
    expect(sister.position.x).toBeCloseTo(480, 6);
    expect(sister.position.y).toBeGreaterThan(80);
    // The first mound has no pupa case.
    const tunnels = createState();
    startLesson(tunnels, [{ kind: "visit", x: 480, y: 110, stand: "mound", trick: "flip" }]);
    tunnels.tick = 12;
    view.update(tunnels, { seconds: 0.1, alpha: 1, events: [], hitAreas: false });
    expect(shop.getObjectByName("mound-pupa-case")).toBeUndefined();
    expect(shop.getObjectByName("workshop-mound")).toBeDefined();
    view.dispose();
  });

  it("shows only a mark at a workshop without a shop: it comes with the ground and shines where Seven lands", () => {
    const { view, scene } = createView("antnest");
    const shop = scene.getObjectByName("shop")!;
    const state = createState();
    startLesson(state, [{ kind: "visit", x: 170, y: 110, stand: "mark", trick: "flip" }]);
    const frame = () => {
      state.tick += 12;
      view.update(state, { seconds: 0.1, alpha: 1, events: [], hitAreas: false });
    };
    frame();
    expect(shop.visible).toBe(true);
    // No tree, no mechanic, no signs: they are not even built.
    expect(shop.getObjectByName("shop-stand")).toBeUndefined();
    const mark = shop.getObjectByName("landing-mark")!;
    expect(mark.visible).toBe(true);
    // It lies on the floor, over the haze, and it comes with the ground: far away at first.
    expect(mark.position.z).toBe(LAYER.mark);
    expect(mark.position.y).toBeGreaterThan(110 + 300);
    const shines = new Set<number>();
    for (let index = 0; index < 60; index++) {
      frame();
      shines.add(
        Math.round(
          (mark as Three.Mesh<Three.BufferGeometry, Three.MeshBasicMaterial>).material.opacity * 10,
        ),
      );
    }
    expect(mark.position.x).toBeCloseTo(170, 6);
    expect(mark.position.y).toBeCloseTo(110, 6);
    // It shines brighter and less.
    expect(shines.size).toBeGreaterThan(1);
    view.dispose();
  });

  it("hides the shop while the workbench covers the picture, and the camera stands still over it", () => {
    fakeCanvas();
    const { view, scene, camera } = createView();
    const shop = scene.getObjectByName("shop")!;
    const state = createState();
    startLesson(state, [{ kind: "visit", x: 410, y: 120 }]);
    state.tick = 12;
    const moment = { seconds: 0.1, alpha: 1, events: [], hitAreas: false };
    view.update(state, moment);
    expect(shop.visible).toBe(true);
    const workbench: Workbench = {
      layout: "shop",
      items: ["strength", "magazine", "spot"],
      taken: null,
      spots: 4,
      hover: null,
      friend: null,
      helper: "spider",
      companion: null,
      seven: "black-yellow",
      look: "new",
      cap: false,
      talismans: [],
      weapon: { barrel: "single", top: "none", level: 1 },
    };
    // A hit shakes the camera. The things on the bench lie under the buttons of the screen: they do not shake.
    view.update(state, { ...moment, events: [{ type: "player-hit" }] });
    view.update(state, { ...moment, seconds: 0, benchSeconds: 0.1, workbench });
    expect(shop.visible).toBe(false);
    expect([camera.position.x, camera.position.y]).toEqual([0, 0]);
    // Nothing of the fight shows over the bench, and all of it is back after it.
    const over = ["mealmoths", "silverfish", "catchSigns", "weather"].map((name) =>
      scene.getObjectByName(name)!,
    );
    expect(over.map((layer) => layer.visible)).toEqual([false, false, false, false]);
    view.update(state, moment);
    expect(over.map((layer) => layer.visible)).toEqual([true, true, true, true]);
    expect(shop.visible).toBe(true);
  });

  it("shows the shop on a tall tree: the mechanic waves in its entrance on a deck, Seven shows a ?", () => {
    const { view, scene } = createView();
    const shop = scene.getObjectByName("shop")!;
    const state = createState();
    startLesson(state, [{ kind: "visit", x: 410, y: 120 }]);
    // On the map, the game of the level waits at its first tick: no shop yet.
    view.update(state, { seconds: 0.1, alpha: 1, events: [], hitAreas: false });
    expect(shop.visible).toBe(false);
    const frame = () => {
      state.tick += 12;
      view.update(state, { seconds: 0.1, alpha: 1, events: [], hitAreas: false });
    };
    frame();
    expect(shop.visible).toBe(true);
    const [tree, spider, bang, question] = ["shop-tree", "mechanic", "bang", "question"].map(
      (name) => shop.getObjectByName(name),
    );
    expect(tree!.name).toBe("shop-tree");
    // The front of the shop: the deck, its mark for Seven, the entrance, the sign and the lantern.
    const front = tree!.getObjectByName("shop-front")!;
    for (const part of ["deck", "landing-mark", "entrance", "sign", "lantern"]) {
      expect(front.getObjectByName(part)).toBeDefined();
    }
    // The foot of the tree comes with the ground: far away at first.
    const far = spider!.position.y;
    expect(far).toBeGreaterThan(120 + 300);
    expect(bang!.visible).toBe(true);
    expect(question!.visible).toBe(false);
    for (let index = 0; index < 30; index++) frame();
    // Seven notices her: she is in the field then.
    expect(question!.visible).toBe(true);
    expect(spider!.position.y).toBeLessThan(FIELD.height / 2 - 40);
    // Over him, never over his picture: he still looks up.
    expect(question!.position.x).toBeGreaterThan(state.player.x);
    expect(question!.position.y).toBeGreaterThan(state.player.y + 80);
    // It goes to the side with his head when he turns: to the left. It stays over him.
    state.player.heading = Math.PI / 2;
    frame();
    expect(question!.position.x).toBeLessThan(state.player.x - 10);
    expect(question!.position.y).toBeGreaterThan(state.player.y + 80);
    state.player.heading = 0;
    for (let index = 0; index < 20; index++) frame();
    expect(question!.visible).toBe(false);
    // The flight stopped: the mechanic stands at the shop. On her deck, high on the tree, she looks larger.
    expect(spider!.position.x).toBeCloseTo(410, 6);
    expect(spider!.position.y).toBeCloseTo(120, 6);
    expect(spider!.scale.x).toBeGreaterThan(1.3);
    // The game is seen from above: she rears up to Seven, and the camera sees her back and her face (the user,
    // 2026-12-09).
    expect(spider!.children[0]!.rotation.x).toBeGreaterThan(0.5);
    expect(spider!.children[0]!.rotation.x).toBeLessThan(Math.PI / 2 - 0.5);
    // Her body faces the place where Seven lands: her face is at the bottom of her figure. Only her head follows him.
    const toSpot = Math.atan2(VISIT.spot.y, VISIT.spot.x) + Math.PI / 2;
    expect(Math.cos(spider!.rotation.z - toSpot)).toBeCloseTo(1, 6);
    // Her head turns to Seven: to one side when he is at her left, to the other side when he is at her right.
    const head = spider!.getObjectByName("carapace")!;
    const headTurn = (x: number) => {
      state.player.x = x;
      state.player.y = spider!.position.y - 200;
      for (let index = 0; index < 10; index++) frame();
      return head.quaternion.y;
    };
    const atLeft = headTurn(spider!.position.x - 400);
    const atRight = headTurn(spider!.position.x + 400);
    expect(Math.abs(atLeft - atRight)).toBeGreaterThan(0.1);
    // Her body stays turned to the place where Seven lands.
    expect(Math.cos(spider!.rotation.z - toSpot)).toBeCloseTo(1, 6);
    // The "!" is over her, never over her picture, and to the side of her head: she looks to the left, to Seven.
    expect(bang!.position.y).toBeGreaterThan(spider!.position.y + 90);
    expect(bang!.position.x).toBeLessThan(spider!.position.x);
    // Seven is at her shop: the "!" goes.
    state.lesson!.step = 1;
    frame();
    expect(bang!.visible).toBe(false);
    view.reset();
    expect(shop.visible).toBe(false);
    view.dispose();
  });

  it("brakes and starts the flight softly", () => {
    expect(paceToward(1, 0, 0)).toBe(1);
    expect(paceToward(1, 0, 1.2)).toBeCloseTo(Math.exp(-1), 6);
    expect(paceToward(0, 1, 100)).toBeCloseTo(1, 6);
  });

  it("shows the same garden after a long time: a layer starts again after one tile", () => {
    const { view, scene } = createView();
    const [ground] = sceneLayers(scene);
    const tile = FIELD.height / (ground!.material.uniforms.scroll!.value as { x: number }).x;
    // The ground moves 30 units per second. After one tile and 30 units more, it shows the place of 30 units.
    view.update(createState(), { seconds: tile / 30 + 1, alpha: 1, events: [], hitAreas: false });
    expect(movedDown(ground!)).toBeCloseTo(30, 4);
  });

  it("frees the painted layers of the garden at the end", () => {
    const { view, scene } = createView();
    const paintings = sceneLayers(scene).map((layer) =>
      vi.spyOn(layer.material.uniforms.map!.value as { dispose: () => void }, "dispose"),
    );
    view.dispose();
    for (const dispose of paintings) expect(dispose).toHaveBeenCalledOnce();
  });

  it("paints the garden fast also on a computer without a graphics card", () => {
    const { getContext } = fakeCanvas();
    const { scene } = createView();
    // The painter asks for canvases that paint on the CPU. With WebGL in software, this is seven times faster.
    const onCpu = getContext.mock.calls.filter(
      ([kind, options]) =>
        kind === "2d" && JSON.stringify(options) === '{"willReadFrequently":true}',
    );
    expect(onCpu.length).toBeGreaterThanOrEqual(4);
    // The layers need no smaller copies (mipmaps): the field shows them at about their own size.
    for (const layer of sceneLayers(scene)) {
      expect(layer.material.uniforms.map!.value).toHaveProperty("generateMipmaps", false);
    }
  });

  it("moves the four layers of the pond down: the deep water slower than the lawn of the garden", () => {
    const { view, scene } = createView("pond");
    const layers = sceneLayers(scene);
    expect(layers).toHaveLength(4);
    for (const layer of layers) expect(layer.position.z).toBeLessThan(0);
    view.update(createState(), { seconds: 2, alpha: 1, events: [], hitAreas: false });
    const [water, surface, reeds, leaves] = layers.map(movedDown);
    expect(water).toBeCloseTo(48, 6);
    expect(surface).toBeCloseTo(100, 6);
    expect(reeds).toBeCloseTo(170, 6);
    expect(leaves).toBeCloseTo(380, 6);
    // Dragonflies fly over the surface, under the reeds. Their shadows fall on the surface.
    const dragonflies = scene.getObjectByName("fliers") as InstancedMesh;
    expect(dragonflies.position.z).toBeGreaterThan(layers[1]!.position.z);
    expect(dragonflies.position.z).toBeLessThan(layers[2]!.position.z);
    expect(seenFliers(view, dragonflies)).toBeGreaterThanOrEqual(2);
    // Water striders row on the surface, in front of it.
    const striders = scene.getObjectByName("workers") as InstancedMesh;
    expect(striders.position.z).toBeGreaterThan(layers[1]!.position.z);
    view.dispose();
  });

  it("has fliers over the ground of each place above the ground, and none under the ground", () => {
    // The most fliers and shadows in the field at one time: each flier has a shadow.
    const least: Partial<Record<SceneName, number>> = {
      // 4 moths at the lantern.
      night: 4,
      // 3 cabbage whites and 3 house flies on the dropping of a hedgehog.
      garden: 6,
      // Speckled woods, a column of gnats, and 2 house flies on a heap of pellets: not all of them at the start.
      forest: 4,
      // 2 bumblebees on the heads.
      sunflowers: 2,
      // 2 bumblebees at the tomato plants.
      greenhouse: 2,
      // 3 house flies on the heap of pellets at the start; 3 more on the food later.
      picnic: 4,
      // 2 house flies under the lamp.
      cellar: 2,
      // 2 red admirals at the two sides.
      autumn: 1,
    };
    for (const [place, count] of Object.entries(least)) {
      const { view, scene } = createView(place as SceneName);
      const fliers = scene.getObjectByName("fliers") as InstancedMesh;
      expect(seenFliers(view, fliers)).toBeGreaterThanOrEqual(count);
      view.dispose();
    }
    // The ant nest and the cave are under the ground.
    for (const place of ["cave", "antnest"] as const) {
      const other = createView(place);
      expect(other.scene.getObjectByName("fliers")).toBeUndefined();
      other.view.dispose();
    }
  });

  it("moves the four layers of the sunflower field down: the earth is far below the heads", () => {
    const { getContext } = fakeCanvas();
    const { view, scene } = createView("sunflowers");
    const layers = sceneLayers(scene);
    expect(layers).toHaveLength(4);
    for (const layer of layers) {
      expect(layer.position.z).toBeLessThan(0);
      expect(layer.material.uniforms.map!.value).toHaveProperty("generateMipmaps", false);
    }
    // The field paints on the CPU too.
    const onCpu = getContext.mock.calls.filter(
      ([kind, options]) =>
        kind === "2d" && JSON.stringify(options) === '{"willReadFrequently":true}',
    );
    expect(onCpu.length).toBeGreaterThanOrEqual(4);
    view.update(createState(), { seconds: 2, alpha: 1, events: [], hitAreas: false });
    const [earth, heads, stalks, leaves] = layers.map(movedDown);
    expect(earth).toBeCloseTo(52, 6);
    expect(heads).toBeCloseTo(100, 6);
    expect(stalks).toBeCloseTo(170, 6);
    expect(leaves).toBeCloseTo(380, 6);
    view.dispose();
  });

  it("moves the four layers of the autumn garden down, and paints them on the CPU", () => {
    const { getContext } = fakeCanvas();
    const { view, scene } = createView("autumn");
    const layers = sceneLayers(scene);
    expect(layers).toHaveLength(4);
    for (const layer of layers) {
      expect(layer.position.z).toBeLessThan(0);
      expect(layer.material.uniforms.map!.value).toHaveProperty("generateMipmaps", false);
    }
    const onCpu = getContext.mock.calls.filter(
      ([kind, options]) =>
        kind === "2d" && JSON.stringify(options) === '{"willReadFrequently":true}',
    );
    expect(onCpu.length).toBeGreaterThanOrEqual(4);
    // The earth lies under a thin layer of leaves: a little slower than the lawn.
    view.update(createState(), { seconds: 2, alpha: 1, events: [], hitAreas: false });
    const [earth, leaves, twigs, falling] = layers.map(movedDown);
    expect(earth).toBeCloseTo(56, 6);
    // The fallen leaves lie on the earth: they move with it and do not float over it.
    expect(leaves).toBeCloseTo(earth!, 6);
    expect(twigs).toBeCloseTo(170, 6);
    expect(falling).toBeCloseTo(380, 6);
    view.dispose();
  });

  it("shows only the background after hideFigures: no figure, no shot and no effect", () => {
    const { view, scene } = createView();
    view.hideFigures();
    view.update(createState(), { seconds: 1, alpha: 1, events: [], hitAreas: false });
    expect(scene.getObjectByName("player")?.visible ?? false).toBe(false);
    for (const name of ["joined-floor", "joined-front"])
      expect(scene.getObjectByName(name)?.visible).toBe(true);
    view.dispose();
  });

  it("moves the four layers of the forest floor down, with the wood ants on their trails", () => {
    fakeCanvas();
    const { view, scene } = createView("forest");
    const layers = sceneLayers(scene);
    expect(layers).toHaveLength(4);
    view.update(createState(), { seconds: 2, alpha: 1, events: [], hitAreas: false });
    const [floor, things, near, blur] = layers.map(movedDown);
    expect(floor).toBeCloseTo(56, 6);
    expect(things).toBeCloseTo(floor!, 6);
    expect(near).toBeCloseTo(170, 6);
    expect(blur).toBeCloseTo(380, 6);
    const ants = scene.getObjectByName("workers") as InstancedMesh;
    expect(ants.position.z).toBeGreaterThan(layers[1]!.position.z);
    view.dispose();
  });

  it("moves the four layers of the cave down: the stones and the webs move with the floor", () => {
    fakeCanvas();
    const { view, scene } = createView("cave");
    const layers = sceneLayers(scene);
    expect(layers).toHaveLength(4);
    view.update(createState(), { seconds: 2, alpha: 1, events: [], hitAreas: false });
    const [floor, things, near, blur] = layers.map(movedDown);
    // The floor is deep below the roof: slower than the lawn of the garden.
    expect(floor).toBeCloseTo(52, 6);
    expect(things).toBeCloseTo(floor!, 6);
    expect(near).toBeCloseTo(170, 6);
    expect(blur).toBeCloseTo(380, 6);
    // The small spiders run alone over the floor, in front of the things on it.
    const spiders = scene.getObjectByName("workers") as InstancedMesh;
    expect(spiders.position.z).toBeGreaterThan(layers[1]!.position.z);
    view.dispose();
  });

  it("moves the four layers of the picnic down: the things move with the blanket", () => {
    fakeCanvas();
    const { view, scene } = createView("picnic");
    const layers = sceneLayers(scene);
    expect(layers).toHaveLength(4);
    view.update(createState(), { seconds: 2, alpha: 1, events: [], hitAreas: false });
    const [blanket, things, near, blur] = layers.map(movedDown);
    expect(blanket).toBeCloseTo(60, 6);
    // The plates and the cups lie on the blanket: they move with it and do not float over it.
    expect(things).toBeCloseTo(blanket!, 6);
    expect(near).toBeCloseTo(170, 6);
    expect(blur).toBeCloseTo(380, 6);
    // The ants walk from their holes in the lawn to the food: on the ground, in front of the things.
    const workers = scene.getObjectByName("workers") as InstancedMesh;
    expect(workers.position.z).toBeGreaterThan(layers[1]!.position.z);
    expect(workers.count).toBeGreaterThan(50);
    view.dispose();
  });

  it("moves the four layers of the vaulted cellar down, and paints them on the CPU", () => {
    const { getContext } = fakeCanvas();
    const { view, scene } = createView("cellar");
    const layers = sceneLayers(scene);
    expect(layers).toHaveLength(4);
    for (const layer of layers) {
      expect(layer.position.z).toBeLessThan(0);
      expect(layer.material.uniforms.map!.value).toHaveProperty("generateMipmaps", false);
    }
    const onCpu = getContext.mock.calls.filter(
      ([kind, options]) =>
        kind === "2d" && JSON.stringify(options) === '{"willReadFrequently":true}',
    );
    expect(onCpu.length).toBeGreaterThanOrEqual(4);
    // The floor is far below the tops of the shelves: a little slower than the lawn.
    view.update(createState(), { seconds: 2, alpha: 1, events: [], hitAreas: false });
    const [floor, things, shelves, dust] = layers.map(movedDown);
    expect(floor).toBeCloseTo(56, 6);
    // The crates and barrels stand on the floor: they move with it and do not float over it.
    expect(things).toBeCloseTo(floor!, 6);
    expect(shelves).toBeCloseTo(170, 6);
    expect(dust).toBeCloseTo(380, 6);
    // The cool light of a window and the warm light of the lamp.
    expect(lightsOf(scene).map((light) => light.type)).toEqual([
      "DirectionalLight",
      "DirectionalLight",
      "AmbientLight",
    ]);
    view.dispose();
  });

  it("moves the four layers of the ant nest down, and paints them on the CPU", () => {
    const { getContext } = fakeCanvas();
    const { view, scene } = createView("antnest");
    const layers = sceneLayers(scene);
    expect(layers).toHaveLength(4);
    for (const layer of layers) {
      expect(layer.position.z).toBeLessThan(0);
      expect(layer.material.uniforms.map!.value).toHaveProperty("generateMipmaps", false);
    }
    const onCpu = getContext.mock.calls.filter(
      ([kind, options]) =>
        kind === "2d" && JSON.stringify(options) === '{"willReadFrequently":true}',
    );
    expect(onCpu.length).toBeGreaterThanOrEqual(4);
    // The floor is deep below the roof: it moves slower than the lawn.
    view.update(createState(), { seconds: 2, alpha: 1, events: [], hitAreas: false });
    const [floor, things, walls, trickle] = layers.map(movedDown);
    expect(floor).toBeCloseTo(52, 6);
    // The brood, the seeds and the stones lie on the floor: they move with it and do not float over it.
    expect(things).toBeCloseTo(floor!, 6);
    expect(walls).toBeCloseTo(170, 6);
    expect(trickle).toBeCloseTo(380, 6);
    // The small workers walk on the floor in one mesh: in front of the things on the floor, behind the walls.
    const workers = scene.getObjectByName("workers") as InstancedMesh;
    expect(workers.position.z).toBeGreaterThan(layers[1]!.position.z);
    expect(workers.position.z).toBeLessThan(layers[2]!.position.z);
    expect(workers.count).toBeGreaterThan(100);
    // The light from the holes above, and the light from all sides.
    expect(lightsOf(scene).map((light) => light.type)).toEqual([
      "DirectionalLight",
      "AmbientLight",
    ]);
    view.dispose();
  });

  it("moves the four layers of the greenhouse down, and paints them on the CPU", () => {
    const { getContext } = fakeCanvas();
    const { view, scene } = createView("greenhouse");
    const layers = sceneLayers(scene);
    expect(layers).toHaveLength(4);
    for (const layer of layers) {
      expect(layer.position.z).toBeLessThan(0);
      expect(layer.material.uniforms.map!.value).toHaveProperty("generateMipmaps", false);
    }
    const onCpu = getContext.mock.calls.filter(
      ([kind, options]) =>
        kind === "2d" && JSON.stringify(options) === '{"willReadFrequently":true}',
    );
    expect(onCpu.length).toBeGreaterThanOrEqual(4);
    // The floor is far below the tops of the tomato plants: it moves slower than the lawn.
    view.update(createState(), { seconds: 2, alpha: 1, events: [], hitAreas: false });
    const [floor, benches, roof, steam] = layers.map(movedDown);
    expect(floor).toBeCloseTo(52, 6);
    expect(benches).toBeCloseTo(100, 6);
    expect(roof).toBeCloseTo(170, 6);
    expect(steam).toBeCloseTo(380, 6);
    // The sun through the glass, and the light from all sides.
    expect(lightsOf(scene).map((light) => light.type)).toEqual([
      "DirectionalLight",
      "AmbientLight",
    ]);
    view.dispose();
  });

  it("moves the four layers of the garden at night down, and paints them on the CPU", () => {
    const { getContext } = fakeCanvas();
    const { view, scene } = createView("night");
    const layers = sceneLayers(scene);
    expect(layers).toHaveLength(4);
    for (const layer of layers) {
      expect(layer.position.z).toBeLessThan(0);
      expect(layer.material.uniforms.map!.value).toHaveProperty("generateMipmaps", false);
    }
    const onCpu = getContext.mock.calls.filter(
      ([kind, options]) =>
        kind === "2d" && JSON.stringify(options) === '{"willReadFrequently":true}',
    );
    expect(onCpu.length).toBeGreaterThanOrEqual(4);
    // The lawn at night is the lawn of the garden: it has the same speed. The plants grow in it.
    view.update(createState(), { seconds: 2, alpha: 1, events: [], hitAreas: false });
    const [lawn, plants, near, leaves] = layers.map(movedDown);
    expect(lawn).toBeCloseTo(60, 6);
    expect(plants).toBeCloseTo(lawn!, 6);
    expect(near).toBeCloseTo(170, 6);
    expect(leaves).toBeCloseTo(380, 6);
    view.dispose();
  });

  it("lights the figures with the sun in each scene of the day, and with the moon and the lantern at night", () => {
    for (const day of ["garden", "pond", "sunflowers", "autumn"] as const) {
      const { view, scene } = createView(day);
      const lights = lightsOf(scene);
      // Exactly the light that the game had before it had a night: one white sun and white light from all sides.
      expect(
        lights.map((light) => [light.type, light.color.getHexString(), light.intensity]),
      ).toEqual([
        ["DirectionalLight", "ffffff", 2.2],
        ["AmbientLight", "ffffff", 0.9],
      ]);
      expect(lights[0]!.position.toArray()).toEqual([-0.6, 0.8, 1]);
      view.dispose();
    }
    const { view, scene } = createView("night");
    expect(lightsOf(scene).map((light) => light.type)).toEqual([
      "DirectionalLight",
      "DirectionalLight",
      "AmbientLight",
    ]);
    // No light of the night is white: the moon is cool, the lantern is warm.
    for (const light of lightsOf(scene)) expect(light.color.getHexString()).not.toBe("ffffff");
    view.dispose();
  });

  it("paints each form of the ant nest, each with its own lights; the same form twice paints nothing new", () => {
    const { view, scene } = createView();
    for (const form of NEST_FORMS) {
      view.setScene("antnest", form);
      expect(lightsOf(scene)).toHaveLength(2);
    }
    // The pit of the pupae has a warm evening light.
    view.setScene("antnest", "nursery");
    expect(lightsOf(scene)[0]?.color.getHexString()).toBe("ffe9d6");
    const before = [...scene.children];
    view.setScene("antnest", "nursery");
    expect(scene.children.every((child, index) => child === before[index])).toBe(true);
    view.setScene("antnest", "hollow");
    expect(scene.children.every((child, index) => child === before[index])).toBe(false);
    view.setScene("antnest", "nursery");
    // The nest of the free play has no form: it is another picture.
    view.setScene("antnest");
    expect(lightsOf(scene)[0]?.color.getHexString()).toBe("fff6ea");
  });

  it("shows the hall of the queen (her hill, her road, her court) only in her own form of the nest", () => {
    fakeCanvas();
    const { view, scene } = createView();
    const state = createState(1, BOSS_WAVES.antqueen);
    step(state, NO_INPUT);
    const court = () => scene.getObjectByName("court")!;
    view.setScene("antnest");
    show(view, state, 0.1);
    expect(court().visible).toBe(false);
    view.setScene("antnest", "anthill");
    show(view, state, 0.1);
    expect(court().visible).toBe(true);
    view.dispose();
  });

  it("lets the hill of the queen go with the ground when the flight goes on after her death", () => {
    fakeCanvas();
    const { view, scene } = createView();
    view.setScene("antnest", "anthill");
    const state = createState(1, BOSS_WAVES.antqueen);
    state.round.again = true;
    step(state, NO_INPUT);
    const height = () => scene.getObjectByName("court")!.position.y;
    show(view, state, 0.1);
    expect(height()).toBe(0);
    state.enemies = [];
    show(view, state, 1);
    const after = height();
    expect(after).toBeLessThan(0);
    show(view, state, 1);
    expect(height()).toBeLessThan(after);
    view.dispose();
  });

  it("passes softly to another picture of the nest in a journey: dark first, then the new picture", () => {
    const { view, scene } = createView("antnest");
    const state = createState(1);
    const passage = () => scene.getObjectByName("passage")!;
    view.setScene("antnest", "nursery");
    const lights = lightsOf(scene)[0]?.color.getHexString();
    view.passTo("antnest", "nursery");
    expect(passage().visible).toBe(false);
    view.passTo("antnest", "hollow");
    show(view, state, 0.1);
    expect(passage().visible).toBe(true);
    // Still dark: the old picture.
    expect(lightsOf(scene)[0]?.color.getHexString()).toBe(lights);
    show(view, state, 2);
    expect(passage().visible).toBe(false);
    expect(lightsOf(scene)[0]?.color.getHexString()).not.toBe(lights);
    // A picture at once ends a passage, with no change after it.
    view.passTo("antnest", "nursery");
    view.setScene("antnest", "trails");
    show(view, state, 2);
    expect(passage().visible).toBe(false);
    view.dispose();
  });

  it("changes the lights with the scene, also for the figure of the gallery", () => {
    const { view, scene } = createView();
    expect(lightsOf(scene)).toHaveLength(2);
    view.setScene("night");
    expect(lightsOf(scene)).toHaveLength(3);
    // The gallery shows its figure in the same picture: the moon lights it too.
    view.update(createState(), {
      seconds: 0.1,
      alpha: 1,
      events: [],
      hitAreas: false,
      gallery: { figure: ant, motion: "hover", speed: 1, turnX: 0, turnY: 0 },
    });
    expect(scene.getObjectByName("gallery")!.children).toHaveLength(1);
    expect(lightsOf(scene)).toHaveLength(3);
    view.setScene("pond");
    expect(lightsOf(scene).map((light) => light.color.getHexString())).toEqual([
      "ffffff",
      "ffffff",
    ]);
    view.dispose();
  });

  it("shows the dots of dust fainter at night", () => {
    // On a dark ground, a dot shows more: it must not look like a thing to collect.
    const dustOf = (scene: Scene) => {
      let opacity = 0;
      scene.traverse((object) => {
        if ("isInstancedMesh" in object && object.position.z === LAYER.dust) {
          opacity = ((object as InstancedMesh).material as MeshBasicMaterial).opacity;
        }
      });
      return opacity;
    };
    const day = createView("garden");
    const night = createView("night");
    expect(dustOf(day.scene)).toBe(0.2);
    expect(dustOf(night.scene)).toBeLessThanOrEqual(0.1);
    day.view.dispose();
    night.view.dispose();
  });

  it("changes the scene at once, and frees the layers of the scene before", () => {
    const { getContext } = fakeCanvas();
    const { view, scene } = createView();
    const garden = sceneLayers(scene);
    const paintings = garden.map((layer) =>
      vi.spyOn(layer.material.uniforms.map!.value as { dispose: () => void }, "dispose"),
    );
    const callsBefore = getContext.mock.calls.length;

    view.setScene("pond");
    for (const dispose of paintings) expect(dispose).toHaveBeenCalledOnce();
    const pond = sceneLayers(scene);
    expect(pond).toHaveLength(4);
    for (const layer of pond) expect(garden).not.toContain(layer);
    // The pond paints on the CPU too.
    const onCpu = getContext.mock.calls
      .slice(callsBefore)
      .filter(([, options]) => JSON.stringify(options) === '{"willReadFrequently":true}');
    expect(onCpu.length).toBeGreaterThanOrEqual(4);
    for (const layer of pond) {
      expect(layer.material.uniforms.map!.value).toHaveProperty("generateMipmaps", false);
    }

    // The same scene again paints nothing new.
    view.setScene("pond");
    expect(sceneLayers(scene)).toEqual(pond);

    // The new layers move, and the view frees them at the end.
    view.update(createState(), { seconds: 1, alpha: 1, events: [], hitAreas: false });
    expect(movedDown(pond[0]!)).toBeCloseTo(24, 6);
    const last = pond.map((layer) =>
      vi.spyOn(layer.material.uniforms.map!.value as { dispose: () => void }, "dispose"),
    );
    view.dispose();
    for (const dispose of last) expect(dispose).toHaveBeenCalledOnce();
  });

  it("puts a canvas into the container, draws through the glow effect, and cleans up", () => {
    const { view, container } = createView();
    const renderer = gpu.renderers.at(-1)!;
    expect(container).toContainElement(view.canvas);
    expect(view.canvas).toBe(renderer.domElement);

    view.draw();
    expect(gpu.composers.at(-1)!.render).toHaveBeenCalledOnce();

    view.dispose();
    expect(container).toBeEmptyDOMElement();
    expect(renderer.dispose).toHaveBeenCalledOnce();
  });

  it("joins the painted layers of the ground, but not with ?ground=apart", () => {
    const shown = (picture?: PictureOptions) => {
      const { view, scene } = createView("garden", picture);
      show(view, createState(), 0.05);
      const floor = scene.getObjectByName("joined-floor")!.visible;
      const front = scene.getObjectByName("joined-front")!.visible;
      const apart = sceneLayers(scene).map((layer) => layer.visible);
      view.dispose();
      return { floor, front, apart };
    };
    expect(shown()).toEqual({ floor: true, front: true, apart: [false, false, false, false] });
    expect(shown({ ground: "apart" })).toEqual({
      floor: false,
      front: false,
      apart: [true, true, true, true],
    });
  });

  it("ends with one pass for the colors and the smoothing on a sharp screen, else with the output of three.js", () => {
    const lastPass = (ratio: number) => {
      vi.spyOn(window, "devicePixelRatio", "get").mockReturnValue(ratio);
      const container = document.createElement("div");
      document.body.append(container);
      const view = webglViewFactory.create(container, "garden");
      const composer = gpu.composers.at(-1)!;
      const last: unknown = composer.addPass.mock.calls.at(-1)?.[0];
      view.dispose();
      return last;
    };
    expect(lastPass(2)).toBeInstanceOf(OutputSmoothingPass);
    expect(lastPass(1)).toMatchObject({ fake: true });
  });

  it("has the glow effect, none with ?bloom=0, and changes the glow and the pixels with the settings", () => {
    const create = (picture?: { bloom: boolean }) => {
      const container = document.createElement("div");
      document.body.append(container);
      const view = webglViewFactory.create(container, "garden", picture);
      const composer = gpu.composers.at(-1)!;
      const passes: unknown[] = composer.addPass.mock.calls.map(([pass]: unknown[]) => pass);
      const bloom = passes.find((pass) => pass instanceof GlowPass)!;
      return { view, bloom, passes };
    };
    const off = create({ bloom: false });
    expect(off.bloom.enabled).toBe(false);
    off.view.dispose();

    const { view, bloom } = create();
    const renderer = gpu.renderers.at(-1)!;
    expect(bloom.enabled).toBe(true);
    expect(view.pixelFactor()).toBe(1);
    // The setting "Half": half the pixels in each direction (jsdom has a pixel ratio of 1), and no glow.
    view.setPicture({ pixels: 0.5, glow: false });
    expect(bloom.enabled).toBe(false);
    expect(view.pixelFactor()).toBe(0.5);
    expect(renderer.setPixelRatio).toHaveBeenLastCalledWith(0.5);
    // The same choice again changes nothing.
    renderer.setPixelRatio.mockClear();
    view.setPicture({ pixels: 0.5, glow: false });
    expect(renderer.setPixelRatio).not.toHaveBeenCalled();
    // "Auto" again: the full pixels, and the glow.
    view.setPicture({ pixels: null, glow: true });
    expect(view.pixelFactor()).toBe(1);
    expect(bloom.enabled).toBe(true);
    view.setPicture({ pixels: null, glow: true });
    expect(view.pixelFactor()).toBe(1);
    // On this screen, the glow pass adds its light itself.
    expect(bloom.blendMaterial.visible).toBe(true);
    view.dispose();

    // On a sharp screen, the last pass adds the light. With the glow off, it must not add the last light again.
    vi.stubGlobal("devicePixelRatio", 2);
    const sharp = create();
    const last = sharp.passes.find((pass) => pass instanceof OutputSmoothingPass)!;
    expect(sharp.bloom.blendMaterial.visible).toBe(false);
    expect(last.uniforms.glow?.value).toBe(sharp.bloom.light);
    sharp.view.setPicture({ pixels: null, glow: false });
    expect(last.uniforms.glow?.value).toBeNull();
    sharp.view.dispose();
  });

  it("draws with fewer pixels when many frames one after the other are slow", () => {
    const { view } = createView();
    const renderer = gpu.renderers.at(-1)!;
    const composer = gpu.composers.at(-1)!;
    // jsdom has a pixel ratio of 1. Each frame takes 200 milliseconds, as in software on a slow computer: a block of half
    // a second has 3 frames, and 3 slow blocks make a step. The first picture only starts the clock.
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => (now += 200));
    for (let frame = 0; frame < 9; frame++) view.draw();
    expect(renderer.setPixelRatio).toHaveBeenLastCalledWith(1);
    view.draw();
    expect(renderer.setPixelRatio).toHaveBeenLastCalledWith(0.8);
    expect(composer.setPixelRatio).toHaveBeenLastCalledWith(0.8);
    view.dispose();
  });

  it("shows Seven at the place of the sim, with his 7 spots and his weapon on his back", () => {
    const { view, scene } = createView();
    // These parts and colors are the ones of the new look. The classic look is the default (the user, 2026-12-21).
    view.setSevenLook("new");
    const state = createState();
    state.player.x = 120;
    state.player.y = -80;
    show(view, state, 0.1);
    const figure = seven(scene);
    // A group carries Seven to his place (and turns him in a scene).
    const place = figure.getWorldPosition(new Vector3());
    expect(place.x).toBeCloseTo(120, 0);
    expect(place.y).toBeCloseTo(-80, 0);
    expect(figure.getObjectByName("spot-center-right")!.scale.x).toBe(1);
    // Seven starts with the drum of the "Kernspucker" on his back, the default primary weapon.
    expect(figure.getObjectByName("drum")!.scale.x).toBe(1);
    expect(figure.getObjectByName("lens")!.scale.x).toBe(0);
    expect(figure.getObjectByName("tank")!.scale.x).toBe(0);
    // A part with no size is not drawn at all: it costs no time in software WebGL.
    expect(figure.getObjectByName("tank")!.visible).toBe(false);
    expect(figure.getObjectByName("clock")!.visible).toBe(false);
    expect(figure.getObjectByName("drum")!.visible).toBe(true);

    // The "Brennglas" in front of his head. A new weapon pops up, then it settles.
    state.player.weapon = "lens";
    show(view, state, 0.1);
    expect(figure.getObjectByName("lens")!.scale.x).not.toBe(1);
    show(view, state, 0.5);
    expect(figure.getObjectByName("lens")!.scale.x).toBe(1);
    expect(figure.getObjectByName("lens")!.visible).toBe(true);
    expect(figure.getObjectByName("drum")!.visible).toBe(false);
    expect(figure.getObjectByName("drum")!.scale.x).toBe(0);

    // The gas tank shows on his back, and a lost spot is gone.
    state.player.weapon = "spray";
    state.player.spots = 6;
    show(view, state, 0.5);
    expect(figure.getObjectByName("tank")!.scale.x).toBe(1);
    expect(figure.getObjectByName("drum")!.scale.x).toBe(0);
    expect(figure.getObjectByName("lens")!.scale.x).toBe(0);
    expect(figure.getObjectByName("spot-right-3")!.scale.x).toBe(0);
  });

  it("gives Seven the color of the settings, and keeps his place, his spots and his weapon", () => {
    const { view, scene } = createView();
    // These parts and colors are the ones of the new look. The classic look is the default (the user, 2026-12-21).
    view.setSevenLook("new");
    const state = createState();
    state.player.x = 120;
    state.player.spots = 6;
    show(view, state, 0.1);
    const colorOf = (name: string) => {
      const mesh = seven(scene)
        .getObjectByName(name)!
        .children.find((child) => "isMesh" in child) as Mesh;
      return `#${(mesh.material as MeshToonMaterial).color.getHexString()}`;
    };
    expect(colorOf("elytron-right")).toBe("#c62a22");
    expect(colorOf("spot-center-right")).toBe("#1c1b1f");

    view.setSevenColor("black-yellow");
    expect(figures(scene).filter((figure) => figure.getObjectByName("tank"))).toHaveLength(1);
    expect(colorOf("elytron-right")).toBe("#1c1b1f");
    expect(colorOf("spot-center-right")).toBe("#f2b81c");
    show(view, state, 0.1);
    expect(seven(scene).getWorldPosition(new Vector3()).x).toBeCloseTo(120, 0);
    expect(seven(scene).getObjectByName("spot-right-3")!.scale.x).toBe(0);
    expect(seven(scene).getObjectByName("drum")!.scale.x).toBe(1);
    view.dispose();
  });

  it("gives Seven the look of the settings, in his color, and keeps his place, his spots and his weapon", () => {
    const { view, scene } = createView();
    // These parts and colors are the ones of the new look. The classic look is the default (the user, 2026-12-21).
    view.setSevenLook("new");
    const state = createState();
    state.player.x = 120;
    state.player.spots = 6;
    show(view, state, 0.1);
    // Only the classic look has the feed tube from the drum to the barrel, and only the new one a belly with lines.
    expect(seven(scene).getObjectByName("belly-line-1-1")).toBeDefined();
    view.setSevenColor("black-yellow");
    view.setSevenLook("classic");
    expect(figures(scene).filter((figure) => figure.getObjectByName("tank"))).toHaveLength(1);
    expect(seven(scene).getObjectByName("feed")).toBeDefined();
    expect(seven(scene).getObjectByName("belly-line-1-1")).toBeUndefined();
    const mesh = seven(scene)
      .getObjectByName("elytron-right")!
      .children.find((child) => "isMesh" in child) as Mesh;
    // The classic look keeps its own black.
    expect(`#${(mesh.material as MeshToonMaterial).color.getHexString()}`).toBe("#1b1b22");
    show(view, state, 0.1);
    expect(seven(scene).getWorldPosition(new Vector3()).x).toBeCloseTo(120, 0);
    expect(seven(scene).getObjectByName("spot-right-3")!.scale.x).toBe(0);
    expect(seven(scene).getObjectByName("drum")!.scale.x).toBe(1);
    view.dispose();
  });

  it("shows one figure for each ant in the field, and the gas of Seven", () => {
    const { view, scene } = createView();
    const state = createState();
    state.player.weapon = "spray";
    play(view, state, 240, true);
    const inField = state.enemies.filter((enemy) => enemy.state !== "waiting");
    expect(inField.length).toBeGreaterThan(5);
    expect(inField.length).toBeLessThan(40);

    // A fight: the bot sprays, ants die, sparks fly.
    const events = play(view, state, 900);
    const died = events.filter((event) => event.type === "enemy-died").length;
    expect(died).toBeGreaterThan(0);
    expect(state.enemies).toHaveLength(40 - died);
    // Each living ant and Seven have a figure. A dead ant has one for a moment more.
    expect(figures(scene).length).toBeGreaterThanOrEqual(state.enemies.length + 1);
    expect(figures(scene).length).toBeLessThanOrEqual(state.enemies.length + 1 + 6);
    expect(instanced(scene, "puff").count).toBe(state.puffs.length);
    expect(events.some((event) => event.type === "tank-empty") || state.puffs.length > 0).toBe(
      true,
    );

    // After some time with no new death, only the living ants and Seven have a figure.
    show(view, state, 1);
    expect(figures(scene)).toHaveLength(state.enemies.length + 1);
  });

  it("turns each mosquito so that its sting points at its target", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.mosquitoes);
    state.player.immortal = true;
    const mosquito = state.enemies.find((enemy): enemy is Mosquito => enemy.kind === "mosquito")!;
    /** The direction of the sting of the figure on the screen, as a vector. */
    const stingOf = () => {
      const figure = figures(scene).find((one) => one.getObjectByName("sting"))!;
      const angle = figure.rotation.z + Math.PI / 2;
      return { x: Math.cos(angle), y: Math.sin(angle) };
    };
    const ticks = (count: number) => {
      for (let tick = 0; tick < count; tick++) step(state, NO_INPUT);
    };
    // Only one mosquito: the figures of the others do not matter here.
    state.enemies = [mosquito];

    ticks(200);
    show(view, state, 1);
    // The figure turned to Seven, slowly, in the time of the pictures.
    expect(stingOf().x).toBeCloseTo(mosquito.aimX, 1);
    expect(stingOf().y).toBeCloseTo(mosquito.aimY, 1);

    // In the attack, the figure turns at once to its fixed direction.
    mosquito.state = "diving";
    mosquito.aimX = 1;
    mosquito.aimY = 0;
    view.update(state, { seconds: 0.01, alpha: 1, events: [], hitAreas: false });
    expect(stingOf().x).toBeCloseTo(1, 5);

    // A dead mosquito keeps its direction while it dies. The sim removes it in the tick of its death.
    state.enemies = [];
    view.update(state, {
      seconds: 0.05,
      alpha: 1,
      events: [
        { type: "enemy-died", id: mosquito.id, kind: "mosquito", x: mosquito.x, y: mosquito.y },
      ],
      hitAreas: false,
    });
    view.update(state, { seconds: 0.05, alpha: 1, events: [], hitAreas: false });
    expect(stingOf().x).toBeCloseTo(1, 5);
    show(view, state, 1);
    expect(figures(scene)).toHaveLength(1);
  });

  it("turns each earwig to its head, and at once to the line of its sweep", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.earwigs);
    state.player.immortal = true;
    const earwig = state.enemies.find((enemy): enemy is Earwig => enemy.kind === "earwig")!;
    state.enemies = [earwig];
    /** The direction of the head of the figure on the screen, as a vector. */
    const headOf = () => {
      const figure = figures(scene).find((one) => one.getObjectByName("pincer-left"))!;
      const angle = figure.rotation.z + Math.PI / 2;
      return { x: Math.cos(angle), y: Math.sin(angle) };
    };
    for (let tick = 0; tick < 200; tick++) step(state, NO_INPUT);
    expect(earwig.state).toBe("clinging");
    show(view, state, 1);
    // On its stem, its head is up.
    expect(headOf().y).toBeCloseTo(1, 1);

    // It blinks: the figure turns at once to the line of the sweep, to the right.
    earwig.state = "snapping";
    earwig.stateTicks = 0;
    earwig.aimX = 1;
    earwig.aimY = 0;
    view.update(state, { seconds: 0.01, alpha: 1, events: [], hitAreas: false });
    expect(headOf().x).toBeCloseTo(1, 5);
    earwig.state = "sweeping";
    show(view, state, 0.2);
    expect(headOf().x).toBeCloseTo(1, 5);
    view.dispose();
  });

  it("shows a beetle that loses its plates, turns its horn and rams", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.beetles);
    state.player.immortal = true;
    const beetle = state.enemies.find((enemy): enemy is Beetle => enemy.kind === "beetle")!;
    state.enemies = [beetle];
    for (let tick = 0; tick < 300; tick++) step(state, NO_INPUT);
    expect(beetle.state).toBe("hovering");
    show(view, state, 0.5);
    const figure = figures(scene).find((one) => one.getObjectByName("horn"))!;
    /** The size of a plate of the armor in the picture. */
    const size = (name: string) => {
      const plate = figure.getObjectByName(name)!;
      return plate.scale.x;
    };
    expect(size("cover-left")).toBeGreaterThan(0.5);

    // Two plates break off: the left cover and then the right cover. The shield stays.
    beetle.armor = BEETLE.plateArmor;
    show(view, state, 0.05, [{ type: "armor-broke", id: beetle.id, x: beetle.x, y: beetle.y }]);
    expect(instanced(scene, "fade").count).toBeGreaterThan(10);
    expect(size("cover-left")).toBeLessThan(0.01);
    expect(size("cover-right")).toBeLessThan(0.01);
    expect(size("shield")).toBeGreaterThan(0.5);

    // It blinks and rams: the figure turns at once to its target, straight down.
    beetle.state = "warning";
    beetle.stateTicks = 0;
    beetle.aimX = 0;
    beetle.aimY = -1;
    view.update(state, { seconds: 0.01, alpha: 1, events: [], hitAreas: false });
    expect(Math.cos(figure.rotation.z)).toBeCloseTo(-1, 5);
    beetle.state = "ramming";
    show(view, state, 0.1);
    beetle.state = "stuck";
    show(view, state, 0.1);

    // It dies without its armor: its plates do not come back.
    beetle.armor = 0;
    state.enemies = [];
    show(view, state, 0.05, [
      { type: "enemy-died", id: beetle.id, kind: "beetle", x: beetle.x, y: beetle.y },
    ]);
    show(view, state, 0.1);
    expect(size("shield")).toBeLessThan(0.01);
    view.dispose();
  });

  it("shows the chili and the resin stones in their colors, embers on a burning ant and resin on a sticky one", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.ants);
    const [ant] = state.enemies;
    state.enemies = [ant!];
    ant!.state = "formation";
    show(view, state, 0.6);
    expect(instanced(scene, "fade").count).toBe(0);
    state.burns = [{ id: ant!.id, damage: 10, stone: 5, ticks: 200, pulseTicks: 30 }];
    show(view, state, 0.3);
    const embers = instanced(scene, "fade").count;
    expect(embers).toBeGreaterThan(0);
    state.burns = [];
    state.sticky = [{ id: ant!.id, ticks: 100, carry: 0 }];
    show(view, state, 0.6);
    expect(instanced(scene, "fade").count).toBeGreaterThan(0);
    // The stones: a chili stone is red, a resin stone golden.
    const stone = {
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      speedX: 0,
      speedY: 1700,
      radius: 7,
      damage: 8,
      pierce: 0,
      finale: false,
      hit: [],
    };
    state.seeds = [
      { ...stone, kind: "stone", coat: "chili" },
      { ...stone, kind: "stone", coat: "resin" },
    ];
    show(view, state, 0.05, [
      { type: "seed-burn", x: 0, y: 0 },
      { type: "seed-stick", x: 0, y: 0, radius: 95 },
    ]);
    // A chili stone glows and pulls a trail of flame; a resin stone is a golden drop with a shine.
    const [chili, resin] = scene.getObjectByName("seeds")!.children;
    const glows = (stone: Three.Object3D) =>
      stone.children.slice(0, 2).every((part) => part.visible);
    expect(glows(chili!)).toBe(true);
    expect(glows(resin!)).toBe(true);
    const body = (stone: Three.Object3D) =>
      ((stone.children[2]!.children[0] as Mesh).material as MeshBasicMaterial).color;
    expect(body(chili!).r).toBeGreaterThan(1);
    expect(body(resin!).getHexString()).toBe("f0a830");
    // The blast stone of the finale drum glows; it bursts. The stones of the refill drum fly back to Seven.
    state.seeds = [{ ...stone, kind: "stone", finale: true }];
    show(view, state, 0.05, [
      { type: "finale-blast", x: 0, y: 0 },
      { type: "stones-back", x: 0, y: 200, stones: 3 },
    ]);
    const [blast] = scene.getObjectByName("seeds")!.children;
    expect(body(blast!).r).toBeGreaterThan(1);
    expect(blast!.children[0]!.visible).toBe(true);
    // The muzzle glows in the last stones of the finale drum: more with fewer stones.
    const finale = scene.getObjectByName("finale")!;
    state.player.weapon = "seeds";
    state.player.drum = "finale";
    state.player.gauges.seeds.rounds = 10;
    show(view, state, 0.05);
    expect(finale.visible).toBe(false);
    state.player.gauges.seeds.rounds = 4;
    show(view, state, 0.05);
    expect(finale.visible).toBe(true);
    const early = finale.children[0]!.scale.x;
    state.player.gauges.seeds.rounds = 1;
    show(view, state, 0.05);
    expect(finale.children[0]!.scale.x).toBeGreaterThan(early);
    state.player.drum = "plain";
    show(view, state, 0.05);
    expect(finale.visible).toBe(false);
    const refills = scene.getObjectByName("refills")!;
    // The three stones, and the light of the drum.
    expect(refills.children).toHaveLength(4);
    show(view, state, 0.2);
    expect(refills.children.filter((flight) => flight.visible).length).toBeGreaterThan(0);
    show(view, state, 1);
    expect(refills.children).toHaveLength(1);
    show(view, state, 0.05);
    expect(refills.children[0]!.visible).toBe(false);
    // With the step 2 of the way, the stones that come back glow. The light goes out with a new game.
    state.player.drumStep = 2;
    show(view, state, 0.05, [{ type: "stones-back", x: 0, y: 200, stones: 1 }]);
    const halo = refills.children[1]!.children[0]!;
    expect(halo.scale.x).toBeGreaterThan(20);
    view.reset();
    expect(refills.children).toHaveLength(1);
    // A fresh stone has a light blue glow, an ember a red one: more with more heat.
    const glowOf = (glow: NonNullable<Seed["glow"]>) => {
      state.seeds = [{ ...stone, kind: "stone", glow }];
      show(view, state, 0.05);
      const mesh = scene.getObjectByName("seeds")!.children[0]!.children[0] as Mesh;
      return {
        color: (mesh.material as MeshBasicMaterial).color.clone(),
        size: mesh.scale.x,
      };
    };
    const fresh = glowOf({ kind: "fresh" });
    expect(fresh.color.b).toBeGreaterThan(fresh.color.r);
    const cold = glowOf({ kind: "ember", heat: 0.1 });
    const hot = glowOf({ kind: "ember", heat: 0.9 });
    expect(hot.color.r).toBeGreaterThan(hot.color.b);
    expect(hot.size).toBeGreaterThan(cold.size);
    // A burning ant has a fire of flames.
    state.burns = [{ id: ant!.id, damage: 10, stone: 5, ticks: 200, pulseTicks: 30 }];
    show(view, state, 0.05);
    expect(scene.getObjectByName("burns")!.children).toHaveLength(1);
    state.burns = [];
    show(view, state, 0.05);
    expect(scene.getObjectByName("burns")!.children).toHaveLength(0);
    view.dispose();
  });

  it("lets a beetle without armor puff steam, and a beetle with armor not", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.beetles);
    const beetle = state.enemies.find((enemy): enemy is Beetle => enemy.kind === "beetle")!;
    state.enemies = [beetle];
    beetle.state = "hovering";
    show(view, state, 0.6);
    expect(instanced(scene, "fade").count).toBe(0);
    beetle.armor = 0;
    show(view, state, 0.6);
    expect(instanced(scene, "fade").count).toBeGreaterThan(0);
    view.dispose();
  });

  it("turns a bombardier with its back to its target, shows the bang, and turns its drops in their flight", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.bombardiers);
    const bombardier = state.enemies.find(
      (enemy): enemy is Bombardier => enemy.kind === "bombardier",
    )!;
    state.enemies = [bombardier];
    bombardier.state = "aiming";
    bombardier.y = 300;
    bombardier.aimX = 1;
    bombardier.aimY = 0;
    show(view, state, 1);
    const figure = figures(scene).find((one) => one.getObjectByName("nozzle"))!;
    // The +y side of the figure (the tip of its back part) points along the aim: to the right.
    expect(Math.cos(figure.rotation.z + Math.PI / 2)).toBeCloseTo(1, 1);

    // The bang: the figure stays turned, and a hot puff shows at the tip.
    bombardier.state = "recoiling";
    bombardier.aimX = 0;
    bombardier.aimY = -1;
    show(view, state, 0.05, [{ type: "bombard", x: 20, y: 300 }]);
    expect(Math.cos(figure.rotation.z + Math.PI / 2)).toBeCloseTo(0, 5);
    expect(instanced(scene, "fade").count).toBeGreaterThan(5);

    // A drop that flies to the right lies on its side.
    state.drops = [{ x: 0, y: 0, prevX: 0, prevY: 0, speedX: 300, speedY: 0, radius: 11 }];
    show(view, state, 0.05);
    const drop = scene.getObjectByName("drops")!.children[0]!;
    expect(Math.abs(Math.sin(drop.rotation.z))).toBeCloseTo(1, 5);
    view.dispose();
  });

  it("shows the stink clouds and bombs, the puffs of the stink, and a stink bug with its head to Seven", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.stinkbugs);
    const bug = state.enemies.find((enemy): enemy is Stinkbug => enemy.kind === "stinkbug")!;
    state.enemies = [bug];
    bug.state = "charging";
    bug.x = 0;
    bug.y = 200;
    bug.aimX = 0;
    bug.aimY = -1;
    state.clouds.push({
      x: 100,
      y: -100,
      prevX: 100,
      prevY: -100,
      pushX: 0,
      pushY: 0,
      radius: 90,
      size: 95,
      age: 100,
      life: 840,
      look: 0.3,
    });
    state.stinkBombs.push({
      x: 0,
      y: 100,
      prevX: 0,
      prevY: 110,
      speedX: 0,
      speedY: -200,
      targetX: 0,
      targetY: -200,
      ticks: 60,
    });
    // Seven is in the stink: green bubbles rise from him.
    state.player.stink = 0.3;
    view.update(state, {
      seconds: 0.05,
      alpha: 1,
      events: [
        { type: "stink-bomb", x: 0, y: 200 },
        { type: "stink-cloud", x: 100, y: -100, radius: 95 },
      ],
      hitAreas: true,
    });
    show(view, state, 0.5);
    const stink = instanced(scene, "stink");
    // One cloud and one bomb, the cloud first: the bomb is on top of it.
    expect(stink.count).toBe(2);
    expect(stink.geometry.getAttribute("stink").getZ(1)).toBe(1);
    expect(stink.position.z).toBeLessThan(0);
    expect(instanced(scene, "fade").count).toBeGreaterThan(20);
    // The stink bug looks down, at Seven: its head (+y of the figure) points down.
    const figure = figures(scene).find((one) => one.getObjectByName("scutellum"))!;
    expect(Math.cos(figure.rotation.z)).toBeCloseTo(-1, 1);
    bug.state = "releasing";
    show(view, state, 0.2);

    // Without stink, the picture shows none.
    state.clouds = [];
    state.stinkBombs = [];
    state.player.stink = 0;
    show(view, state, 1);
    expect(stink.count).toBe(0);
    view.dispose();
  });

  it("draws the processionary caterpillars on their silk thread, and only the head of a chain has a face", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.processionaries);
    state.player.immortal = true;
    const inField = () => state.enemies.filter((enemy) => enemy.state !== "waiting").length;
    while (inField() < 6) step(state, NO_INPUT);
    show(view, state, 0.05);
    const thread = scene.getObjectByName("chain-threads")!.children[0] as Three.Line;
    // The thread goes from the head back to the last caterpillar, also out of the field.
    expect(thread.geometry.drawRange.count).toBeGreaterThan(20);
    const eyes = figures(scene)
      .filter((figure) => figure.getObjectByName("segment-1") !== undefined)
      .map((figure) => figure.getObjectByName("eye-right")!)
      .filter((eye) => eye.visible && eye.scale.x > 0);
    expect(eyes).toHaveLength(1);
    view.dispose();
  });

  it("draws a glow on the lantern of each firefly, bright in the flash, and a short trail of light behind it", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.fireflies);
    state.player.immortal = true;
    const fireflies = () =>
      state.enemies.filter((enemy): enemy is Firefly => enemy.kind === "firefly");
    while (!fireflies().every((firefly) => firefly.state === "flying")) step(state, NO_INPUT);
    // A few frames, so that the lit ones leave a trail.
    for (let frame = 0; frame < 20; frame++) {
      step(state, NO_INPUT);
      step(state, NO_INPUT);
      show(view, state, 1 / 60);
    }
    const lanterns = scene.getObjectByName("lanterns")!;
    const glows = lanterns.children.filter((child) => child.name === "lantern-glow");
    expect(glows).toHaveLength(fireflies().length);
    // The glow of a lit firefly is larger than the glow of a dark one.
    const sizes = glows.map((glow) => glow.scale.x);
    expect(Math.max(...sizes)).toBeGreaterThan(Math.min(...sizes) + 10);
    // The glow sits at the end of the back part, behind the firefly.
    const [first] = fireflies();
    const [glow] = glows;
    expect(glow!.position.x * first!.aimX + glow!.position.y * first!.aimY).toBeLessThan(
      first!.x * first!.aimX + first!.y * first!.aimY,
    );
    const trails = lanterns.children.filter((child) => child.name === "lantern-trail") as Mesh[];
    expect(trails.some((trail) => trail.geometry.drawRange.count > 0)).toBe(true);
    // A new game forgets the trails, and a dead firefly has no light.
    view.reset();
    state.enemies = state.enemies.slice(1);
    show(view, state, 1 / 60);
    expect(glows.filter((glow) => glow.visible)).toHaveLength(fireflies().length);
    view.dispose();
  });

  it("draws a tall blade of grass under each female of the fireflies, and a glow on her tail", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.glowworms);
    state.player.immortal = true;
    const females = () => state.enemies.filter((enemy) => enemy.kind === "glowworm");
    while (!females().every((female) => female.state === "glowing")) step(state, NO_INPUT);
    show(view, state, 1 / 60);
    const blades = scene.getObjectByName("grass-blades")!.children.filter((child) => child.visible);
    // A dark strip and its light middle line for each female.
    expect(blades).toHaveLength(females().length * 2);
    const corners = (blades[0] as Mesh).geometry.getAttribute("position");
    // From under the bottom edge up to under the female.
    expect(corners.getY(0)).toBeLessThan(-FIELD.height / 2);
    expect(corners.getY(2)).toBeLessThan(females()[0]!.y);
    expect(corners.getY(2)).toBeGreaterThan(females()[0]!.y - 100);
    const glows = scene
      .getObjectByName("lanterns")!
      .children.filter((child) => child.name === "lantern-glow" && child.visible);
    // The males glow too: one glow for each female and each male.
    expect(glows.length).toBeGreaterThanOrEqual(females().length);
    // A female that is gone has no blade.
    state.enemies = state.enemies.filter((enemy) => enemy.kind !== "glowworm");
    show(view, state, 1 / 60);
    expect(
      scene.getObjectByName("grass-blades")!.children.filter((child) => child.visible),
    ).toHaveLength(0);
    view.dispose();
  });

  it("draws the thread of a spider mother from over the top edge down to her", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.mothers);
    state.player.immortal = true;
    const threads = scene.getObjectByName("threads") as Mesh;
    show(view, state, 1 / 60);
    // She waits over the field: no thread.
    expect(threads.geometry.drawRange.count).toBe(0);
    const mother = state.enemies.find((enemy) => enemy.kind === "mother")!;
    while (mother.state === "waiting") step(state, NO_INPUT);
    show(view, state, 1 / 60);
    // One piece of thread for each mother that hangs.
    const hanging = state.enemies.filter(
      (enemy) => enemy.kind === "mother" && enemy.state !== "waiting",
    );
    expect(threads.geometry.drawRange.count).toBe(hanging.length * 6);
    view.dispose();
  });

  it("draws the falling leaves of the leafcutter ants, a torn one smaller", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.leafcutters);
    state.player.immortal = true;
    const leaf = (x: number, hitPoints: number) => ({
      x,
      y: 0,
      prevX: x,
      prevY: 0,
      startX: x,
      age: 30,
      hitPoints,
      look: 0.3,
    });
    state.leaves = [leaf(-200, LEAF.hitPoints), leaf(200, LEAF.hitPoints / 4)];
    show(view, state, 1 / 60);
    const leaves = scene.getObjectByName("falling-leaves")!.children[0] as InstancedMesh;
    expect(leaves.count).toBe(2);
    // The length of the second column of each matrix: the height of the leaf.
    const sizes = [0, 1].map((index) => {
      const [x = 0, y = 0, z = 0] = leaves.instanceMatrix.array.slice(
        index * 16 + 4,
        index * 16 + 7,
      );
      return Math.hypot(x, y, z);
    });
    expect(sizes[1]).toBeLessThan(sizes[0]!);
    state.leaves = [];
    show(view, state, 1 / 60);
    expect(leaves.count).toBe(0);
    view.dispose();
  });

  it("draws the crumbling roof: sand behind each rock, and no shadow and no warning at the top edge", () => {
    const { view, scene } = createView();
    const state = createState(1, { cavein: ROOF.waves });
    state.player.immortal = true;
    const rock = (id: number, change: object) => ({
      ...{ kind: "clod" as const, id, x: -200, y: 0, prevX: -200, prevY: 0, hitPoints: 20 },
      ...{ state: "falling" as const, stateTicks: 30, delayTicks: 0, gasTicks: 0 },
      ...{ speed: 300, rich: false, look: 0.2, size: 1.2, hit: [], ...change },
    });
    state.enemies = [rock(1, {}), rock(2, { y: 500, prevY: 500 })];
    show(view, state, 1 / 60);
    const [shadows, sand, timeFills] = scene
      .getObjectByName("falls")!
      .children.filter((child): child is InstancedMesh => "isInstancedMesh" in child);
    expect(shadows!.count).toBe(0);
    expect(timeFills!.count).toBe(0);
    expect(sand!.count).toBe(2 * 5);
    state.enemies = [];
    show(view, state, 1 / 60);
    expect(sand!.count).toBe(0);
    view.dispose();
  });

  it("draws the bricks that the Iron Woodlouse shakes out of the vault, and their rubble", () => {
    const { view, scene } = createView();
    const state = createState(1, BOSS_WAVES.ironwoodlouse);
    const boss = state.enemies.find((enemy) => enemy.kind === "ironwoodlouse")!;
    const brick = (ticks: number) => ({
      x: 10,
      y: 20,
      radius: 46,
      ticks,
      fallTicks: 60,
      look: 0.3,
    });
    // One waits for its turn, two fall, and one is rubble.
    boss.bricks = [brick(-5), brick(10), brick(50), brick(70)];
    show(view, state, 1 / 60);
    const [rubble, ...kinds] = scene.getObjectByName("bricks")!.children as InstancedMesh[];
    expect(rubble!.count).toBe(1);
    expect(kinds.reduce((sum, { count }) => sum + count, 0)).toBe(2);
    boss.bricks = [];
    show(view, state, 1 / 60);
    expect(rubble!.count).toBe(0);
    view.dispose();
  });

  it("lets the Iron Woodlouse lose its plates in seven strokes at its death", () => {
    const { view } = createView();
    const state = createState(1, BOSS_WAVES.ironwoodlouse);
    const { id } = state.enemies.find((enemy) => enemy.kind === "ironwoodlouse")!;
    state.enemies = [];
    const died = { type: "enemy-died", id, kind: "ironwoodlouse", x: 0, y: 200 } as const;
    expect(() => {
      show(view, state, 1 / 60, [died]);
      for (let frame = 0; frame < 45; frame++) show(view, state, 0.1);
    }).not.toThrow();
    view.dispose();
  });

  it("draws the bubble of a mortar beetle larger in the middle of its flight, and a ring at its target", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.mortars);
    const shell = (age: number) => ({
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      startX: 0,
      startY: 300,
      targetX: 100,
      targetY: -200,
      age,
    });
    state.shells = [shell(1), shell(Math.round(MORTAR.shellSeconds * 60))];
    show(view, state, 1 / 60);
    const shells = scene.getObjectByName("shells")!;
    const visible = shells.children.filter((child) => child.visible);
    // A ring and a ball for each bubble.
    expect(visible).toHaveLength(4);
    const balls = visible.filter((child) => child.children.length > 0).map((ball) => ball.scale.x);
    expect(balls[1]).toBeGreaterThan(balls[0]!);
    const rings = visible.filter((child) => child.children.length === 0);
    expect(rings[0]!.position.x).toBe(100);
    state.shells = [];
    show(view, state, 1 / 60);
    expect(shells.children.filter((child) => child.visible)).toHaveLength(0);
    view.dispose();
  });

  it("shows an angry fire ant: its stinger is out", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.fireants);
    state.player.immortal = true;
    const ants = () => state.enemies.filter((enemy): enemy is FireAnt => enemy.kind === "fireant");
    while (!ants().every((ant) => ant.state === "formation" || ant.state === "spitting"))
      step(state, NO_INPUT);
    state.enemies = ants().slice(0, 2);
    const [angry] = ants();
    angry!.alarmTicks = 1000;
    show(view, state, 1 / 60);
    const stingers = figures(scene)
      .map((figure) => figure.getObjectByName("stinger"))
      .filter((stinger) => stinger !== undefined)
      .map((stinger) => stinger.scale.y);
    expect(stingers).toHaveLength(2);
    expect(Math.max(...stingers)).toBeGreaterThan(Math.min(...stingers) * 1.5);
    view.dispose();
  });

  it("spins the webs thread by thread, shakes them, keeps the stones, tears them, and lets them fall", () => {
    const { view, scene } = createView();
    const state = createState(1, { weavers: WAVES.weavers.weavers! });
    state.player.immortal = true;
    state.player.x = -760;
    const weaver = state.enemies.find((enemy): enemy is Weaver => enemy.kind === "weaver")!;
    state.enemies = [weaver];
    const threads = scene.getObjectByName("threads") as Mesh;
    const stones = scene.getObjectByName("stuck-stones") as InstancedMesh;
    /** The number of pieces of thread in the picture. */
    const pieces = () => threads.geometry.drawRange.count / 6;
    const run = (done: () => boolean) => {
      while (!done()) step(state, NO_INPUT);
      show(view, state, 0.05);
    };

    // It hangs on a thread from the top edge while it lowers itself.
    run(() => weaver.state === "lowering");
    expect(pieces()).toBeGreaterThan(0);
    // The threads appear while it spins.
    run(() => weaver.state === "spinning" && state.webs[0]!.built > 0.3);
    const half = pieces();
    run(() => weaver.state === "sitting");
    const whole = pieces();
    expect(whole).toBeGreaterThan(half + 50);
    expect(figures(scene).find((one) => one.getObjectByName("folium"))).toBeDefined();

    // A stone sticks in the web, and the web shakes.
    const web = state.webs[0]!;
    const hit = { x: web.x + 30, y: web.y - 40 };
    show(view, state, 0.05, [{ type: "web-hit", id: web.id, ...hit }]);
    expect(stones.count).toBe(1);
    show(view, state, 1);
    expect(stones.count).toBe(1);

    // The beam burns a cell: the threads near the hot spot glow.
    state.beam = {
      x: hit.x,
      fromY: -300,
      toY: hit.y,
      halfWidth: 3,
      target: null,
      webCell: { web: web.id, cell: cellAt(web, hit.x) },
      focus: 0.5,
      mirror: false,
      burnTicks: 3,
    };
    show(view, state, 0.1);
    state.beam = null;

    // The cell tears open: it loses its threads, and its stone falls out.
    const cell = cellAt(web, hit.x);
    web.cells[cell] = { strength: 0, open: true, band: false };
    show(view, state, 0.05, [{ type: "web-torn", id: web.id, cell, ...hit }]);
    const torn = pieces();
    expect(torn).toBeLessThan(whole - 20);
    show(view, state, 1);
    expect(stones.count).toBe(0);
    // While the weaver mends it, the threads grow back.
    web.cells[cell] = { strength: 0.6, open: true, band: false };
    show(view, state, 0.05);
    const mending = pieces();
    expect(mending).toBeGreaterThan(torn + 10);
    expect(mending).toBeLessThan(whole);

    // It drops for a bite: it hangs on a thread from its hub.
    weaver.state = "biting";
    weaver.y = -300;
    show(view, state, 0.05);
    expect(pieces()).toBe(mending + 1);

    // An event of a web that the picture does not know changes nothing.
    show(view, state, 0.05, [{ type: "web-hit", id: 999, x: 0, y: 0 }]);
    // The weaver dies: its web falls with its stones, and fades.
    show(view, state, 0.05, [{ type: "web-hit", id: web.id, ...hit }]);
    state.enemies = [];
    state.webs = [];
    show(view, state, 0.05);
    expect(pieces()).toBeGreaterThan(100);
    expect(stones.count).toBe(1);
    show(view, state, 1.2);
    expect(pieces()).toBe(0);
    expect(stones.count).toBe(0);
    view.reset();
    view.dispose();
  });

  it("shows the outline of a finished web among the hit areas", () => {
    const { view, scene } = createView();
    const state = createState(1, { weavers: WAVES.weavers.weavers! });
    state.webs = [
      { id: 1, x: -150, y: 100, tilt: -0.2, built: 1, cells: [] },
      { id: 2, x: 150, y: 100, tilt: 0.2, built: 0.5, cells: [] },
    ];
    view.update(state, { seconds: 0.05, alpha: 1, events: [], hitAreas: true });
    const loops: Object3D[] = [];
    scene.traverse((object) => {
      if (object.scale.x === WEAVER.webHalfWidth && object.scale.y === WEAVER.webHalfHeight) {
        loops.push(object);
      }
    });
    expect(loops).toHaveLength(2);
    expect(loops.filter((loop) => loop.visible)).toHaveLength(1);
    state.webs = [];
    view.update(state, { seconds: 0.05, alpha: 1, events: [], hitAreas: true });
    expect(loops.filter((loop) => loop.visible)).toHaveLength(0);
    view.dispose();
  });

  it("shows cracks on a hurt wasp nest, swings it on a hit, and bursts it in paper", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.wasps);
    state.player.immortal = true;
    for (let tick = 0; tick < 300; tick++) step(state, NO_INPUT);
    const nest = state.enemies.find((enemy): enemy is Nest => enemy.kind === "nest")!;
    const wasp = state.enemies.find((enemy): enemy is Wasp => enemy.kind === "wasp")!;
    state.enemies = [nest, wasp];
    show(view, state, 0.5);
    const figure = figures(scene).find((one) => one.getObjectByName("rim"))!;
    const crack = figure.getObjectByName("crack-1")!;
    expect(crack.scale.y).toBeLessThan(0.01);

    // A hurt nest shows cracks. A hit throws paper and swings the ball on its twig.
    nest.hitPoints = NEST.hitPoints * 0.2;
    show(view, state, 0.05, [{ type: "enemy-hit", id: nest.id, kind: "nest" }]);
    expect(instanced(scene, "fade").count).toBeGreaterThan(5);
    show(view, state, 0.2);
    expect(crack.scale.y).toBeGreaterThan(0.5);
    expect(Math.abs(figure.getObjectByName("swing")!.rotation.z)).toBeGreaterThan(0.05);

    // Before a wasp comes out, two eyes glow in the hole. A new wasp makes dust at the hole.
    const peek = figure.getObjectByName("peek-right")!;
    expect(peek.scale.x).toBeLessThan(0.01);
    nest.state = "hatching";
    nest.stateTicks = 0;
    show(view, state, 0.4, [{ type: "wasp-hatched", x: nest.x, y: nest.y - NEST.holeDepth }]);
    expect(peek.scale.x).toBeGreaterThan(0.5);

    // The nest breaks: a big burst of paper, and its angry wasp glows red and throws red sparks.
    show(view, state, 2);
    wasp.angry = true;
    state.enemies = [wasp];
    show(view, state, 0.05, [
      { type: "enemy-died", id: nest.id, kind: "nest", x: nest.x, y: nest.y },
    ]);
    expect(instanced(scene, "fade").count).toBeGreaterThan(NEST_PAPER);
    const waspFigure = figures(scene).find((one) => one.getObjectByName("sting"))!;
    expect(waspFigure.getObjectByName("rage-right")!.scale.x).toBeGreaterThan(0.5);
    // Long after the burst, it still leaves a trail of red sparks.
    show(view, state, 2);
    expect(instanced(scene, "fade").count).toBeGreaterThan(0);
    view.dispose();
  });

  it("turns a wasp at once along its curve while it hunts", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.wasps);
    for (let tick = 0; tick < 300; tick++) step(state, NO_INPUT);
    const wasp = state.enemies.find((enemy): enemy is Wasp => enemy.kind === "wasp")!;
    state.enemies = [wasp];
    show(view, state, 0.5);
    const figure = figures(scene).find((one) => one.getObjectByName("sting"))!;
    // It buzzes, then hunts: the +y side of the figure (its head) points along its flight, to the right.
    wasp.state = "buzzing";
    show(view, state, 0.3);
    wasp.state = "hunting";
    wasp.aimX = 1;
    wasp.aimY = 0;
    view.update(state, { seconds: 0.01, alpha: 1, events: [], hitAreas: false });
    expect(Math.cos(figure.rotation.z + Math.PI / 2)).toBeCloseTo(1, 5);
    // In its loop, too.
    wasp.state = "looping";
    wasp.aimX = 0;
    wasp.aimY = 1;
    view.update(state, { seconds: 0.01, alpha: 1, events: [], hitAreas: false });
    expect(Math.cos(figure.rotation.z)).toBeCloseTo(1, 5);
    view.dispose();
  });

  it("shows one figure big in the gallery, in place of Seven, turned by the mouse", () => {
    const { view, scene } = createView();
    const state = createState();
    const gallery = (figure: Figure, motion: string, seconds: number, turnY = 0) => {
      view.update(state, {
        seconds,
        alpha: 1,
        events: [],
        hitAreas: false,
        gallery: { figure, motion, speed: 1, turnX: 0, turnY },
      });
    };
    /** True if the part and all the parts over it are visible. */
    const visible = (part: Object3D | null | undefined): boolean =>
      part === undefined || part === null ? true : part.visible && visible(part.parent);
    // Seven is the only figure with a tank. The tank is hidden: Seven carries his primary weapon.
    const sevenNow = () => seven(scene);
    show(view, state, 0.1);
    expect(sevenNow()).toBeDefined();
    gallery(beetle, "hover", 0.1, 0.8);
    const shown = scene.getObjectByName("gallery")!;
    expect(shown.children).toHaveLength(1);
    const figure = shown.children[0]!;
    // Big: much larger than in the game.
    expect(figure.scale.x).toBeGreaterThan(3);
    expect(figure.rotation.y).toBeCloseTo(0.8, 5);
    expect(visible(sevenNow())).toBe(false);

    // A short motion (the hit) plays, rests in the base motion, and plays again.
    gallery(beetle, "hit", 0.1);
    gallery(beetle, "hit", 0.5);
    gallery(beetle, "hit", 0.8);
    gallery(beetle, "hit", 0.1);
    // Another figure takes the place of the first one. The bombardier shows its head first.
    gallery(bombardier, "hover", 0.1);
    expect(shown.children).toHaveLength(1);
    expect(shown.children[0]!.rotation.z).toBeCloseTo(Math.PI, 5);

    // The gallery keeps the pose of the root part: the ant spins and shrinks in its death.
    gallery(ant, "death", 0.1);
    const holder = shown.children[0]!;
    gallery(ant, "death", 0.2);
    const antBody = holder.children[0]!;
    expect(Math.abs(Math.sin(antBody.rotation.z))).toBeGreaterThan(0.1);
    expect(antBody.scale.x).toBeLessThan(1);
    expect(holder.scale.x).toBeGreaterThan(3);

    // Without the gallery, the figure goes away, and Seven shows again.
    show(view, state, 0.1);
    expect(shown.children).toHaveLength(0);
    expect(visible(sevenNow())).toBe(true);
    view.dispose();
  });

  it("shows the weapons of the setup big and turning, in place of Seven: the primary weapon and the special weapon", () => {
    const { view, scene } = createView();
    const state = createState();
    const setupMoment = (
      primary: "lens" | "seeds" | "dandelion" | undefined,
      seconds: number,
      special: "rocket" | "silk" = "rocket",
    ) => {
      view.update(state, {
        seconds,
        alpha: 1,
        events: [],
        hitAreas: false,
        ...(primary === undefined ? {} : { armory: { primary, special } }),
      });
    };
    /** True if the part and all the parts over it are visible. */
    const visible = (part: Object3D | null | undefined): boolean =>
      part === undefined || part === null ? true : part.visible && visible(part.parent);
    const armory = scene.getObjectByName("armory")!;
    setupMoment("lens", 0.1);
    // The primary weapon, and the special weapon smaller beside it.
    expect(armory.children).toHaveLength(2);
    const holder = armory.children[0]!;
    const special = armory.children[1]!;
    expect(special.getObjectByName("nut")).toBeDefined();
    expect(special.position.x).toBeGreaterThan(holder.position.x);
    expect(holder.getObjectByName("lens-glass")).toBeDefined();
    // Seven is hidden: the weapon takes his place.
    expect(visible(seven(scene))).toBe(false);
    const turn = holder.rotation.y;
    setupMoment("lens", 0.5);
    expect(holder.rotation.y).toBeGreaterThan(turn);
    // It pops into its size.
    expect(holder.scale.x).toBeGreaterThan(1);

    // The other weapon takes its place.
    setupMoment("seeds", 0.1);
    expect(armory.children).toHaveLength(2);
    expect(armory.getObjectByName("drum")).toBeDefined();
    setupMoment("dandelion", 0.1);
    expect(armory.getObjectByName("clock-ball")).toBeDefined();
    expect(armory.getObjectByName("lens-glass")).toBeUndefined();
    // The other special weapon: the ball of silk with the teal band.
    setupMoment("seeds", 0.1, "silk");
    expect(armory.children).toHaveLength(2);
    expect(armory.getObjectByName("band")).toBeDefined();
    expect(armory.getObjectByName("nut")).toBeUndefined();

    // Out of the setup, it goes away, and Seven shows again.
    setupMoment(undefined, 0.1);
    expect(armory.children).toHaveLength(0);
    expect(visible(seven(scene))).toBe(true);
    view.dispose();
  });

  it("shows the dandelion: its clock on Seven, balder with fewer seeds, its seeds in the air, and soft puffs", () => {
    const { view, scene } = createView();
    const state = createState();
    state.player.primary = "dandelion";
    state.player.weapon = "dandelion";
    show(view, state, 0.05);
    const figure = seven(scene);
    expect(figure.getObjectByName("clock")!.scale.x).toBe(1);
    expect(figure.getObjectByName("drum")!.scale.x).toBe(0);
    const full = figure.getObjectByName("clock-ball")!.scale.x;
    state.player.gauges.dandelion.rounds = 6;
    show(view, state, 0.05);
    expect(figure.getObjectByName("clock-ball")!.scale.x).toBeLessThan(full);
    expect(figure.getObjectByName("clock-tuft-16")!.scale.x).toBe(0);
    // A bald clock shows only its green head.
    state.player.gauges.dandelion.rounds = 0;
    show(view, state, 0.05);
    expect(figure.getObjectByName("clock-ball")!.scale.x).toBe(0);

    // The seeds in the air: one square for each, turned to its flight.
    const seed = { x: 10, y: 20, prevX: 10, prevY: 20, speedX: 0, speedY: 300 };
    const fluff = { ...seed, age: 10, life: 100, damage: 4, turnRate: 3, target: null, look: 0.2 };
    state.fluffs.push(fluff, { ...fluff, x: -30, speedX: 300, speedY: 0 });
    show(view, state, 0.05);
    expect(instanced(scene, "fluff").count).toBe(2);

    // A hit and a bald clock make soft white puffs.
    const before = instanced(scene, "fade").count;
    show(view, state, 0.01, [
      { type: "fluff-hit", x: 0, y: 0 },
      { type: "clock-empty" },
      { type: "fluff-blown" },
    ]);
    expect(instanced(scene, "fade").count).toBeGreaterThan(before + 10);
    view.dispose();
  });

  it("turns the picture for a level from the side, and shows the setup from the front again", () => {
    const { view, camera, scene } = createView("sunflowers");
    const state = createState(1, WAVES.ants, { view: "side" });
    play(view, state, 240);
    expect(camera.rotation.z).toBeCloseTo(Math.PI / 2);
    expect(camera.position.y).toBe(-350);
    // Seven at the bottom of the field is at the left of the screen.
    camera.updateMatrixWorld();
    const place = camera.worldToLocal(seven(scene).getWorldPosition(new Vector3()));
    expect(place.x).toBeLessThan(-300);
    view.update(state, {
      ...{ seconds: 0.1, alpha: 1, events: [], hitAreas: false },
      showcase: ["ant"],
    });
    expect(camera.rotation.z).toBeCloseTo(0);
    expect(camera.position.y).toBe(0);
    view.dispose();
  });

  it("makes white sparks where a stone hits the armor of an earwig", () => {
    const { view, scene } = createView();
    const state = createState();
    show(view, state, 0.05, [{ type: "armor-hit", kind: "earwig", x: 10, y: 20 }]);
    expect(instanced(scene, "fade").count).toBeGreaterThan(3);
    show(view, state, 1);
    expect(instanced(scene, "fade").count).toBe(0);
  });

  it("shows the chosen enemies big at the sides of the title, and nothing in the game", () => {
    const { view, scene } = createView();
    const state = createState();
    const title = (showcase: EnemyKindName[], seconds = 0.5) => {
      view.update(state, { seconds, alpha: 1, events: [], hitAreas: false, showcase });
    };
    /** The figures of the title: all figures but Seven, from left to right. */
    const shown = () =>
      figures(scene)
        .filter((figure) => figure.getObjectByName("tank") === undefined)
        .sort((first, second) => first.position.x - second.position.x);
    const kind = (figure: Object3D) => (figure.getObjectByName("sting") ? "mosquito" : "ant");

    title(["ant"]);
    expect(shown().map(kind)).toEqual(["ant", "ant"]);
    expect(shown()[0]!.position.x).toBeLessThan(0);
    expect(shown()[1]!.position.x).toBeGreaterThan(0);
    // After the pop, a figure is larger than in the game.
    expect(shown()[0]!.scale.x).toBeGreaterThan(2);

    // Other enemies: the new figures pop in, small at first.
    title(["ant", "mosquito"], 0);
    expect(shown().map(kind)).toEqual(["ant", "mosquito"]);
    expect(shown()[1]!.scale.x).toBeLessThan(1);
    // The mosquito turns its sting down to Seven, at the bottom center.
    title(["ant", "mosquito"]);
    expect(Math.cos(shown()[1]!.rotation.z)).toBeLessThan(0);

    // Three kinds: one place each, two at the top and one at the bottom left.
    title(["ant", "mosquito", "caterpillar"]);
    expect(shown()).toHaveLength(3);
    expect(shown()[0]!.position.x).toBeLessThan(0);

    // All five kinds: three at the left, two at the right. The earwig at the right turns its head to Seven.
    title(["ant", "mosquito", "caterpillar", "earwig", "beetle"]);
    expect(shown()).toHaveLength(5);
    expect(shown().filter((figure) => figure.position.x < 0)).toHaveLength(3);
    const earwig = shown().find((figure) => figure.getObjectByName("pincer-left"))!;
    expect(earwig.position.x).toBeGreaterThan(0);
    expect(Math.cos(earwig.rotation.z)).toBeLessThan(0);
    // The beetle at the bottom left turns its horn to Seven too.
    const beetle = shown().find((figure) => figure.getObjectByName("horn"))!;
    expect(beetle.position.x).toBeLessThan(0);
    expect(beetle.position.y).toBeLessThan(0);
    expect(Math.cos(beetle.rotation.z)).toBeLessThan(0);

    // A boss is only one: one figure, at the right.
    // (The figure of the queen has its body in a group: the place is on the group.)
    title(["antqueen"]);
    expect(shown()).toHaveLength(1);
    expect(shown()[0]!.parent!.position.x).toBeGreaterThan(0);

    title([]);
    expect(shown()).toHaveLength(0);
    title(["mosquito"]);
    view.dispose();
  });

  it("shows no circle while a caterpillar swells, and a ring when it bursts", () => {
    const { view, scene } = createView();
    const state = createState(1, WAVES.caterpillars);
    const caterpillar = state.enemies[0] as Caterpillar;
    state.enemies = [caterpillar];
    caterpillar.state = "falling";
    caterpillar.x = 100;
    caterpillar.y = 50;
    /** The rings of the bursts: their meshes have a ring or a circle as their shape (the shade of Seven is not one). */
    const circles = () => {
      const found: Object3D[] = [];
      // The marks of a boss are hidden without it.
      scene.traverseVisible((object) => {
        const geometry = (object as Mesh).geometry as BufferGeometry | undefined;
        if (object.parent?.name === "perch-shade") return;
        // The mark of the leap and the pile of the seed cracker are hidden without their boss, the ring of the nettle
        // without a hit.
        if (["leap-mark", "seed-pile", "workbench", "nettle"].includes(object.parent?.name ?? ""))
          return;
        if (geometry?.type === "RingGeometry" || geometry?.type === "CircleGeometry") {
          found.push(object);
        }
      });
      return found;
    };
    show(view, state, 0.1);
    expect(circles()).toHaveLength(0);
    // The caterpillar swells: only its figure warns the player.
    caterpillar.state = "fusing";
    caterpillar.stateTicks = 30;
    show(view, state, 0.1);
    expect(circles()).toHaveLength(0);
    // A chain: a short fuse.
    caterpillar.fuseTicks = 10;
    show(view, state, 0.1);

    // It bursts: a bright ring flies out and fades.
    state.enemies = [];
    view.update(state, {
      seconds: 0.05,
      alpha: 1,
      events: [
        { type: "enemy-died", id: caterpillar.id, kind: "caterpillar", x: 100, y: 50 },
        { type: "blast", x: 100, y: 50 },
      ],
      hitAreas: false,
    });
    expect(circles()).toHaveLength(1);
    expect(circles()[0]!.position.x).toBe(100);
    show(view, state, 0.5);
    expect(circles()).toHaveLength(0);

    // A new game removes all circles.
    view.update(state, {
      seconds: 0.05,
      alpha: 1,
      events: [{ type: "blast", x: 0, y: 0 }],
      hitAreas: false,
    });
    view.reset();
    expect(circles()).toHaveLength(0);
    view.dispose();
  });

  it("makes particles for a death and removes them after a moment", () => {
    const { view, scene } = createView();
    const state = createState();
    show(view, state, 0.05, [{ type: "enemy-died", id: 99, kind: "ant", x: 10, y: 20 }]);
    expect(instanced(scene, "fade").count).toBeGreaterThan(10);
    show(view, state, 1.5);
    expect(instanced(scene, "fade").count).toBe(0);
  });

  it("shows the stones of the second weapon and the drops of the ants", () => {
    const { view, scene } = createView();
    const state = createState();
    state.player.weapon = "seeds";
    state.player.immortal = true;
    const events = play(view, state, 1600);
    expect(events.some((event) => event.type === "seed-shot")).toBe(true);
    expect(events.some((event) => event.type === "drum-empty")).toBe(true);
    // The pictures of stones and drops are in the scene. A picture that is not in use is not visible.
    expect(state.seeds.length + state.drops.length).toBeGreaterThan(0);
    const visible = (name: string) => {
      const group = scene.children.find((child) => child.name === name)!;
      return group.children.filter((child) => child.visible).length;
    };
    expect(visible("seeds")).toBe(state.seeds.length);
    expect(visible("drops")).toBe(state.drops.length);
  });

  it("shows a chestnut rocket with a flame in its flight, and its burst with a flash, a ring and flying spines", () => {
    const { view, scene, camera } = createView();
    const state = createState();
    const group = (name: string) => scene.getObjectByName(name)!;
    const fired = step(state, { ...NO_INPUT, special: true });
    expect(fired).toContainEqual(
      expect.objectContaining({ type: "special-fired", kind: "rocket" }),
    );
    view.update(state, { seconds: 0.02, alpha: 0.5, events: fired, hitAreas: false });
    expect(group("specials").children).toHaveLength(1);
    const rocket = group("specials").children[0]!;
    expect(rocket.getObjectByName("flame")).toBeDefined();
    expect(rocket.getObjectByName("nut")).toBeDefined();
    // It flies up and leaves smoke and sparks.
    const events: SimEvent[] = [];
    for (let tick = 0; tick < 20; tick++) events.push(...step(state, NO_INPUT));
    view.update(state, { seconds: 0.15, alpha: 1, events, hitAreas: false });
    expect(rocket.position.y).toBeGreaterThan(state.player.y + 100);
    expect(instanced(scene, "fade").count).toBeGreaterThan(5);

    // At the end of its reach, it bursts: no enemy is in the field yet.
    const burst: SimEvent[] = [];
    while (!burst.some((event) => event.type === "rocket-burst"))
      burst.push(...step(state, NO_INPUT));
    view.update(state, { seconds: 0.05, alpha: 1, events: burst, hitAreas: false });
    expect(group("specials").children).toHaveLength(0);
    // The flash, the ring and the 18 spines.
    expect(group("special-bursts").children).toHaveLength(1);
    expect(group("special-bursts").children[0]!.children[0]!.children).toHaveLength(20);
    show(view, state, 0.2);
    // A strong shake of the screen.
    expect(Math.hypot(camera.position.x, camera.position.y)).toBeGreaterThan(1);
    show(view, state, 0.5);
    expect(group("special-bursts").children).toHaveLength(0);

    // A new game removes all bursts.
    view.update(state, {
      seconds: 0.05,
      alpha: 1,
      events: [{ type: "rocket-burst", x: 0, y: 0, size: 1 }],
      hitAreas: false,
    });
    view.reset();
    expect(group("special-bursts").children).toHaveLength(0);
    // A picture of a rocket that still flies is freed at the end.
    step(state, { ...NO_INPUT, special: true });
    step(state, NO_INPUT);
    view.update(state, { seconds: 0.05, alpha: 1, events: [], hitAreas: false });
    view.dispose();
  });

  it("shows a handful of snowberries with their shadows, and a pop for each one", () => {
    const { view, scene } = createView();
    const state = createState();
    const group = (name: string) => scene.getObjectByName(name)!;
    state.player.special = "berries";
    const fired = step(state, { ...NO_INPUT, special: true });
    show(view, state, 0.02, fired);
    const berries = group("specials").children;
    expect(berries).toHaveLength(SNOWBERRIES.fan.length);
    const first = berries[0]!;
    expect(first.getObjectByName("shadow")).toBeDefined();
    const pops: SimEvent[] = [];
    while (pops.filter((event) => event.type === "berries-burst").length < berries.length) {
      pops.push(...step(state, NO_INPUT));
    }
    show(view, state, 0.05, pops);
    expect(group("specials").children).toHaveLength(0);
    expect(group("special-bursts").children).toHaveLength(SNOWBERRIES.fan.length);
    show(view, state, 0.5);
    expect(group("special-bursts").children).toHaveLength(0);
    // The next handful uses the same pictures again.
    state.player.specialTicks = 0;
    step(state, { ...NO_INPUT, special: true });
    show(view, state, 0.02);
    expect(group("specials").children).toContain(first);
    // The drop of a charge shows the berries.
    pushDrop(state, "charge", 0, 100);
    show(view, state, 0.02);
    view.dispose();
  });

  it("shows the maple seed on its circle, its strike, and the ring of the nettle", () => {
    const { view, scene } = createView();
    const state = createState();
    const named = (name: string) => scene.getObjectByName(name)!;
    show(view, state, 0.02);
    expect(named("maple").visible).toBe(false);
    expect(named("nettle").visible).toBe(false);
    state.player.maple = { angle: 0, restTicks: 0 };
    show(view, state, 0.02);
    expect(named("maple").visible).toBe(true);
    expect(named("maple").position.x).toBeCloseTo(state.player.x + TALISMAN.maple.orbit);
    // It struck: it spins away, and its streak is gone.
    const rest = TALISMAN.maple.restSeconds * TICKS_PER_SECOND;
    state.player.maple.restTicks = rest - 6;
    show(view, state, 0.02, [{ type: "maple-strike", x: 0, y: 0 }]);
    expect(named("maple").position.x).toBeGreaterThan(state.player.x + TALISMAN.maple.orbit);
    expect(named("maple-streak").visible).toBe(false);
    state.player.maple.restTicks = rest / 2;
    show(view, state, 0.02);
    expect(named("maple").visible).toBe(false);
    state.player.maple.restTicks = 3;
    show(view, state, 0.02);
    expect(named("maple").visible).toBe(true);
    // The nettle: the ring runs out and goes away.
    show(view, state, 0.05, [{ type: "nettle-burst", x: 40, y: 0 }]);
    const small = named("nettle").scale.x;
    expect(named("nettle").visible).toBe(true);
    show(view, state, 0.2);
    expect(named("nettle").scale.x).toBeGreaterThan(small);
    show(view, state, 0.4);
    show(view, state, 0.02);
    expect(named("nettle").visible).toBe(false);
    show(view, state, 0.05, [{ type: "nettle-burst", x: 40, y: 0 }]);
    view.reset();
    expect(named("nettle").visible).toBe(false);
  });

  it("shows a silk bomb in its arc with its shadow, the web of its net, and a cocoon until the silk tears", () => {
    const { view, scene } = createView();
    const state = createState();
    const group = (name: string) => scene.getObjectByName(name)!;
    state.player.special = "silk";
    step(state, { ...NO_INPUT, special: true });
    view.update(state, { seconds: 0.02, alpha: 1, events: [], hitAreas: false });
    const ball = group("specials").children[0]!;
    expect(ball.getObjectByName("shadow")).toBeDefined();
    expect(ball.getObjectByName("band")).toBeDefined();
    const shadow = ball.getObjectByName("shadow")!;
    // At the top of the arc, the ball is larger, and its shadow is far under it.
    for (let tick = 0; tick < 33; tick++) step(state, NO_INPUT);
    view.update(state, { seconds: 0.25, alpha: 1, events: [], hitAreas: false });
    expect(shadow.position.y).toBeLessThan(-25);
    // A rocket in its place gets a new picture.
    state.specials[0]!.kind = "rocket";
    view.update(state, { seconds: 0.02, alpha: 1, events: [], hitAreas: false });
    expect(group("specials").children[0]!.getObjectByName("flame")).toBeDefined();
    state.specials[0]!.kind = "silk";

    // The net: a web of rings and spokes opens and fades. White fibers fly.
    const burst: SimEvent[] = [];
    while (!burst.some((event) => event.type === "silk-burst"))
      burst.push(...step(state, NO_INPUT));
    view.update(state, { seconds: 0.05, alpha: 1, events: burst, hitAreas: false });
    const web = group("special-bursts").children[0]!.children[0]!;
    expect(web.children).toHaveLength(16);
    expect(instanced(scene, "fade").count).toBeGreaterThan(20);
    show(view, state, 0.3);
    expect(web.scale.x).toBeGreaterThan(0.9);
    show(view, state, 0.8);
    expect(group("special-bursts").children).toHaveLength(0);

    // A wrapped ant: the silk closes around it, and the ant stands still in it.
    const ant = state.enemies[0]!;
    state.enemies = [ant];
    ant.state = "formation";
    state.cocoons = [{ id: ant.id, wrapTicks: 360, settleTicks: 60 }];
    view.update(state, { seconds: 0.02, alpha: 1, events: [], hitAreas: false });
    const cocoon = group("cocoons").children[0]!;
    const thread = cocoon.children[1]!;
    const wide = thread.scale.x;
    // The time of the cocoon comes from the sim.
    state.cocoons[0]!.wrapTicks = 300;
    view.update(state, {
      seconds: 0.3,
      alpha: 1,
      events: [{ type: "enemy-hit", id: ant.id, kind: "ant" }],
      hitAreas: false,
    });
    expect(thread.scale.x).toBeLessThan(wide);
    // Before the silk tears, the threads get loose.
    const tight = thread.scale.x;
    state.cocoons[0]!.wrapTicks = 10;
    view.update(state, { seconds: 0.05, alpha: 1, events: [], hitAreas: false });
    expect(thread.scale.x).not.toBe(tight);
    // The silk tears: bits of silk fall, and the cocoon is gone.
    state.cocoons[0]!.wrapTicks = 0;
    view.update(state, {
      seconds: 0.05,
      alpha: 1,
      events: [{ type: "silk-torn", id: ant.id, x: ant.x, y: ant.y }],
      hitAreas: false,
    });
    expect(group("cocoons").children).toHaveLength(0);
    // A stronger silk bomb holds longer: its threads close from the same size.
    state.cocoons = [{ id: ant.id, wrapTicks: 540, settleTicks: 60 }];
    view.update(state, { seconds: 0.02, alpha: 1, events: [], hitAreas: false });
    expect(group("cocoons").children[0]!.children[1]!.scale.x).toBeCloseTo(2.6);
    // A cocoon of an enemy that is gone shows nothing.
    state.cocoons = [{ id: 999, wrapTicks: 100, settleTicks: 60 }];
    view.update(state, { seconds: 0.05, alpha: 1, events: [], hitAreas: false });
    expect(group("cocoons").children).toHaveLength(0);
    state.cocoons = [{ id: ant.id, wrapTicks: 100, settleTicks: 60 }];
    view.update(state, { seconds: 0.05, alpha: 1, events: [], hitAreas: false });
    view.dispose();
  });

  it("shows a clump of pollen with one golden ball for each grain", () => {
    const { view, scene } = createView();
    const state = createState();
    const clump = { x: 50, y: 60, prevX: 50, prevY: 60, speedX: 0, speedY: 0, radius: 14 };
    const pollen: Pollen = { ...clump, kind: "pollen", grains: 3, bounces: 0, restTicks: 0 };
    state.loot.push(pollen);
    show(view, state, 0.05, [{ type: "loot-collected", x: 0, y: 0, grains: 4 }]);
    const group = scene.children.find((child) => child.name === "loot")!;
    const picture = group.children[0]!;
    expect(picture.visible).toBe(true);
    expect(picture.position.x).toBe(50);
    expect(picture.children.filter((grain) => grain.visible)).toHaveLength(3);
    // The sparks of the pollen that Seven collected.
    expect(instanced(scene, "fade").count).toBeGreaterThan(10);

    // A clump that lies still blinks. A clump that is gone has no visible picture.
    pollen.restTicks = 5;
    const seen = new Set<boolean>();
    for (let step = 0; step < 20; step++) {
      show(view, state, 0.03);
      seen.add(picture.visible);
    }
    expect(seen).toEqual(new Set([true, false]));
    state.loot.length = 0;
    show(view, state, 0.05);
    expect(picture.visible).toBe(false);
  });

  it("shows the heart of an end boss larger than another drop", () => {
    const { view, scene } = createView();
    const state = createState();
    const drop = (kind: "rush" | "heart", radius: number): DropLoot => ({
      kind: "drop",
      drop: kind,
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      speedX: 0,
      speedY: -95,
      radius,
      homeX: 0,
      age: 0,
    });
    state.loot.push(drop("rush", DROPS.radius), drop("heart", DROPS.heart.radius));
    show(view, state, 0.05, [{ type: "drop-caught", kind: "heart", x: 0, y: 0, gained: 1 }]);
    const loot = scene.children.find((child) => child.name === "loot")!;
    const [rush, heart] = loot.children.map((picture) => picture.getObjectByName("drop")!);
    expect(heart!.scale.x).toBeGreaterThan(rush!.scale.x * 1.3);
    const haloOf = (picture: Object3D) => (picture.getObjectByName("halo") as Mesh).material;
    expect(haloOf(heart!)).not.toBe(haloOf(rush!));
  });

  it("shows a drop in its bubble, the shield and the rush around Seven, and only the double barrel gives a second barrel", () => {
    const { view, scene } = createView();
    const state = createState();
    const place = { x: -40, y: 90, prevX: -40, prevY: 90, speedX: 0, speedY: -95, radius: 22 };
    state.loot.push({
      ...place,
      kind: "drop",
      drop: "charge",
      homeX: -40,
      age: 0,
    });
    show(view, state, 0.05, [{ type: "drop-caught", kind: "shield", x: 0, y: 0, gained: 1 }]);
    const group = scene.children.find((child) => child.name === "loot")!;
    const picture = group.children[0]!;
    expect(picture.getObjectByName("drop")!.visible).toBe(true);
    // No golden grain shows with a drop.
    expect(picture.children.filter((part) => part.visible)).toHaveLength(1);
    // The bubble pops, and sparks fly around Seven.
    expect(instanced(scene, "fade").count).toBeGreaterThan(20);
    // The shield of dew wraps Seven, the rush glows under him.
    const boosts = scene.getObjectByName("boosts")!;
    expect(boosts.getObjectByName("shield")!.visible).toBe(false);
    state.player.shieldTicks = 300;
    state.player.rushTicks = 300;
    show(view, state, 0.05);
    expect(boosts.getObjectByName("shield")!.visible).toBe(true);
    expect(boosts.getObjectByName("rush")!.visible).toBe(true);
    state.player.shieldTicks = 0;
    state.player.rushTicks = 0;

    // The acorn cap sits on his head. A hit knocks it off: it flies away and is gone after a moment.
    const worn = () => seven(scene).getObjectByName("cap")!.scale.x;
    const flying = () => boosts.getObjectByName("cap")!.visible;
    expect(worn()).toBeLessThan(0.01);
    state.player.talismans = ["acorn"];
    state.player.acorn = true;
    show(view, state, 0.05);
    expect(worn()).toBe(1);
    expect(flying()).toBe(false);
    state.player.acorn = false;
    show(view, state, 0.05, [{ type: "acorn-broken", x: 0, y: 0 }]);
    expect(worn()).toBeLessThan(0.01);
    expect(flying()).toBe(true);
    show(view, state, 1.2);
    expect(flying()).toBe(false);
    // He takes it off in his gear: that is no hit.
    state.player.acorn = true;
    show(view, state, 0.05);
    state.player.acorn = false;
    state.player.talismans = [];
    show(view, state, 0.05);
    expect(flying()).toBe(false);

    // Seven has one barrel for each stone of a shot: one at each level.
    const figure = seven(scene);
    state.player.weapon = "seeds";
    show(view, state, 0.05);
    const barrels = () =>
      [1, 2].filter((number) => figure.getObjectByName(`barrel-${String(number)}`)!.scale.x === 1);
    expect(barrels()).toEqual([1]);
    state.player.level = 4;
    show(view, state, 0.05);
    expect(barrels()).toEqual([1]);
    // A double barrel has two of them side by side, a long barrel a longer one.
    state.player.barrel = "double";
    show(view, state, 0.05);
    expect(barrels()).toEqual([1, 2]);
    expect(figure.getObjectByName("barrel-1")!.position.x).toBeLessThan(0);
    expect(figure.getObjectByName("barrel-2")!.position.x).toBeGreaterThan(0);
    state.player.barrel = "long";
    show(view, state, 0.05);
    expect(figure.getObjectByName("barrel-1")!.scale.y).toBeGreaterThan(1.5);
    state.player.barrel = "single";
    // A drum of twice the size is full with twice the stones: with half of them, it shows half of its stones.
    state.player.drum = "big";
    state.player.gauges.seeds.rounds = SEED_SHOOTER.magazine.rounds;
    show(view, state, 0.05);
    const stones = () =>
      figure
        .getObjectsByProperty("visible", true)
        .filter((part) => part.name.startsWith("seed-") && part.scale.x > 0).length;
    const half = stones();
    state.player.gauges.seeds.rounds = SEED_SHOOTER.magazine.rounds * 2;
    show(view, state, 0.05);
    expect(stones()).toBeGreaterThan(half);
    state.player.drum = "plain";

    // The spray head gets wider with the level.
    state.player.weapon = "spray";
    show(view, state, 0.05);
    expect(figure.getObjectByName("nozzle-tip")!.scale.x).toBeGreaterThan(1.3);

    // The glass of the lens gets larger with the level.
    state.player.weapon = "lens";
    show(view, state, 0.05);
    expect(figure.getObjectByName("lens-ring")!.scale.x).toBeGreaterThan(1.1);
  });

  it("shows the beam of the burning glass, its hot spot on the enemy, and embers and smoke there", () => {
    const { view, scene } = createView();
    const state = createState();
    show(view, state, 0.05);
    const beam = scene.getObjectByName("beam-parts")!;
    expect(beam.visible).toBe(false);

    state.beam = {
      x: 30,
      fromY: -300,
      toY: 100,
      halfWidth: 5,
      target: 7,
      webCell: null,
      focus: 0,
      mirror: false,
      burnTicks: 3,
    };
    show(view, state, 0.05);
    expect(beam.visible).toBe(true);
    const ray = beam.getObjectByName("beam-ray")!;
    expect(ray.position.y).toBeCloseTo(-100, 5);
    expect(ray.scale.y).toBeCloseTo(400, 5);
    const spot = beam.getObjectByName("beam-spot")!;
    expect(spot.visible).toBe(true);
    expect(spot.position.y).toBe(100);
    const cool = spot.scale.x;

    // At full focus, the spot is larger and the hot spot throws embers and smoke.
    const before = instanced(scene, "fade").count;
    state.beam = { ...state.beam, focus: 1 };
    show(view, state, 0.25);
    expect(spot.scale.x).toBeGreaterThan(cool * 1.5);
    expect(instanced(scene, "fade").count).toBeGreaterThan(before + 3);

    // A beam that burns a web has a spot too.
    state.beam = { ...state.beam, target: null, webCell: { web: 3, cell: 2 } };
    show(view, state, 0.05);
    expect(spot.visible).toBe(true);

    // On a mirror shell (a rose chafer), the beam glances off: a short ray goes down to the side of the spot.
    const ricochet = beam.getObjectByName("beam-ricochet")!;
    expect(ricochet.visible).toBe(false);
    state.beam = { ...state.beam, target: 7, webCell: null, focus: 0, mirror: true };
    show(view, state, 0.05);
    expect(ricochet.visible).toBe(true);
    expect(ricochet.position.y).toBeLessThan(100);
    expect(Math.abs(ricochet.position.x - 30)).toBeGreaterThan(30);
    state.beam = { ...state.beam, mirror: false };
    show(view, state, 0.05);
    expect(ricochet.visible).toBe(false);

    // A beam with no target has no spot.
    state.beam = { ...state.beam, target: null, webCell: null };
    show(view, state, 0.05);
    expect(spot.visible).toBe(false);

    // A full lens hisses with steam.
    const quiet = instanced(scene, "fade").count;
    state.beam = null;
    show(view, state, 0.01, [{ type: "lens-hot" }]);
    expect(instanced(scene, "fade").count).toBeGreaterThan(quiet);
    view.dispose();
  });

  it("makes the glass of the lens glow with its heat, and a full lens pulse and steam", () => {
    const { view, scene } = createView();
    const state = createState();
    state.player.primary = "lens";
    state.player.weapon = "lens";
    show(view, state, 0.05);
    const heat = scene.getObjectByName("lens-heat")!;
    // A cool lens does not glow.
    expect(heat.visible).toBe(false);

    state.player.gauges.lens.heat = 0.6;
    show(view, state, 0.05);
    expect(heat.visible).toBe(true);
    const warm = heat.scale.x;
    state.player.gauges.lens.heat = 0.95;
    show(view, state, 0.05);
    expect(heat.scale.x).toBeGreaterThan(warm);

    // A full lens pulses and steams until it is cool.
    state.player.gauges.lens.locked = true;
    const before = instanced(scene, "fade").count;
    show(view, state, 0.5);
    expect(heat.visible).toBe(true);
    expect(instanced(scene, "fade").count).toBeGreaterThan(before);

    // With another weapon, the lens is not there: no glow.
    state.player.weapon = "seeds";
    show(view, state, 0.05);
    expect(heat.visible).toBe(false);
    view.dispose();
  });

  it("shakes the camera after a hit of Seven and comes to rest", () => {
    const { view, camera } = createView();
    const state = createState();
    show(view, state, 0.05, [{ type: "player-hit" }]);
    expect(Math.hypot(camera.position.x, camera.position.y)).toBeGreaterThan(0.5);
    show(view, state, 1.5);
    expect(camera.position.x).toBe(0);
    expect(camera.position.y).toBe(0);
  });

  it("hides the layers of ?hide= and keeps the camera still with ?hide=shake, as a test on a device", () => {
    const container = document.createElement("div");
    document.body.append(container);
    const view = webglViewFactory.create(container, "garden", {
      hide: ["seeds", "shake", "nothing"],
    });
    const { scene, camera } = gpu.renderPasses.at(-1)!;
    const state = createState();
    show(view, state, 0.05, [{ type: "player-hit" }]);
    expect(scene.getObjectByName("seeds")!.visible).toBe(false);
    expect(camera.position.x).toBe(0);
    expect(camera.position.y).toBe(0);
    // The other layers show.
    expect(scene.getObjectByName("figure-batch")!.visible).toBe(true);
    view.dispose();
  });

  it("draws no picture with ?hide=all, as a test on a device", () => {
    const container = document.createElement("div");
    document.body.append(container);
    const view = webglViewFactory.create(container, "garden", { hide: ["all"] });
    const composer = gpu.composers.at(-1)!;
    show(view, createState(), 0.05);
    view.draw();
    expect(composer.render).not.toHaveBeenCalled();
    view.dispose();
  });

  it("hides Seven after his death and shows him again in a new game", () => {
    const { view, scene } = createView();
    const state = createState();
    show(view, state, 0.1);
    const figure = seven(scene);

    state.player.spots = 0;
    state.over = "lost";
    show(view, state, 0.5, [{ type: "player-hit" }, { type: "player-died" }]);
    expect(figure.visible).toBe(true);
    show(view, state, 1);
    expect(figure.visible).toBe(false);

    view.reset();
    show(view, createState(), 0.1);
    expect(figure.visible).toBe(true);
  });

  it("lets Seven blink while nothing can hurt him", () => {
    const { view, scene } = createView();
    const state = createState();
    show(view, state, 0.1);
    const figure = seven(scene);
    state.player.safeTicks = 100;
    const seen = new Set<boolean>();
    for (let picture = 0; picture < 20; picture++) {
      show(view, state, 0.03);
      seen.add(figure.visible);
    }
    expect(seen).toEqual(new Set([true, false]));
  });

  it("plays the win of Seven, the empty tank and the hit of an ant without an error", () => {
    const { view } = createView();
    const state = createState();
    play(view, state, 700);
    const ant = state.enemies.find((enemy) => enemy.state === "formation")!;
    show(view, state, 0.3, [
      { type: "tank-empty" },
      { type: "enemy-hit", id: ant.id, kind: "ant" },
      { type: "enemy-hit", id: 12345, kind: "ant" },
    ]);
    show(view, state, 2, [{ type: "wave-cleared" }]);
    step(state, NO_INPUT);
    expect(() => {
      view.reset();
    }).not.toThrow();
  });
});

describe("the check for WebGL 2", () => {
  it("is false in a browser with no WebGL 2", () => {
    fakeCanvas(false);
    expect(webglViewFactory.supported()).toBe(false);
  });

  it("is true in a browser with WebGL 2, and gives the test context back", () => {
    const { loseContext } = fakeCanvas(true);
    expect(webglViewFactory.supported()).toBe(true);
    expect(loseContext).toHaveBeenCalledOnce();
  });
});
