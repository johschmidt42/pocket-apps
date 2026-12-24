import {
  AdditiveBlending,
  Color,
  ConeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
} from "three";
import type { Drop, DropLook } from "../sim/state.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { GLOW, LAYER } from "./stage.ts";
import { between } from "./between.ts";
import { teardropTip } from "../models/teardrop.ts";

/** The pictures of the drops that the enemies spit, and of the small raindrops of a shower. */
export type DropsView = {
  object: Group;
  update: (drops: Drop[], alpha: number) => void;
  dispose: () => void;
};

/** The color of all enemy shots. Nothing else in the game uses it. */
const HOT_PINK = "#ff2e88";

/** The colors of a small raindrop: water, not a shot. Thus the player sees that no enemy shoots. */
const WATER = "#6fbdf2";
const WATER_RIM = "#2f7fc0";
const WATER_STREAK = "#cfeeff";
const WATER_SHINE = "#ffffff";

/**
 * The colors of a drop of honey of a honeypot ant: golden amber with a dark rim. It glows in the pink of the shots of
 * the enemies: it hurts.
 */
const HONEY_BODY = "#f0a524";
const HONEY_RIM = "#8a4a0c";
const HONEY_SHINE = "#fff4c2";

/** The colors of a grain of the rain of the seed cracker: golden, with a dark crease. It glows pink: it hurts. */
const GRAIN = "#d9a955";
const GRAIN_CREASE = "#7a4c1c";

/**
 * The colors of a piece of leaf of the giant leafcutter: fresh green with a dark rim and a pale midrib. It glows pink: it
 * hurts.
 */
const LEAF = "#6aa83d";
const LEAF_RIM = "#2c4a1c";
const LEAF_VEIN = "#c4e89a";

/**
 * The colors of a sharp dry leaf of the Walking Leaf: tan and brown, with a dark rim and a pale midrib. It is dry and not
 * green: the player does not take it for a fallen leaf. It glows pink: it hurts.
 */
const DRY_LEAF = "#b8935a";
const DRY_LEAF_RIM = "#4a3018";
const DRY_LEAF_SHADE = "#8a6236";
const DRY_LEAF_VEIN = "#e8d4a4";

/**
 * The colors of a drop of sap of the stag beetle: dark, thick resin, red-brown as old amber. It is not golden: golden is
 * only the pollen. It glows in the pink of the shots of the enemies: it hurts.
 */
const SAP_BODY = "#a8480c";
const SAP_RIM = "#4a1804";
const SAP_DEEP = "#c9641c";
const SAP_SHINE = "#ffd9a8";

/** The colors of a drop of cream of the Lord of the Flies: warm white in a thick pink rim. It hurts. */
const CREAM_BODY = "#fff3dd";
const CREAM_SHADE = "#e0c8a2";

/** The colors of the water out of the tail of the dragonfly larva, and the dark edge of a petal in its wind. */
const JET_BODY = "#b9f1ee";
const PETAL_EDGE = "#8c0f4b";

/** The dark root of a spine of the giant centipede. The rest of it is as pink as the shots of the enemies. */
const SPINE_ROOT = "#6b1030";

/** The metal of a splinter of a cuckoo wasp. Around it is the pink of the shots of the enemies: it hurts. */
const SHARD_METAL = "#39e3d0";

/** The colors of a grain of gravel of the Master Builder: a gray stone in the pink of the shots of the enemies. */
const GRAVEL_STONE = "#8f8676";
const GRAVEL_LIGHT = "#d3c9b2";
/** The colors of a splinter of oak and of the wine of the Deathwatch, in the pink of the shots of the enemies. */
const SPLINTER_OAK = "#d0a063";
const SPLINTER_LIGHT = "#fbe6bf";
const WINE_BODY = "#6d1022";
const WINE_SHINE = "#ffb9c2";

/** The colors of a needle of rust of the Iron Woodlouse. Around it is the pink of the shots of the enemies. */
const RUST_BODY = "#8c3a16";
const RUST_LIGHT = "#f0934a";

/** The colors of a cloud of wing scales of the Atlas Moth: dusty cream and red brown flakes in the pink of the shots. */
const SCALE_LIGHT = "#e6d2bc";
const SCALE_DARK = "#8c3a22";

/** The colors of a plug of wood of the Black Biker: the pale fresh wood of a gnawed hole, in the pink of the shots. */
const PLUG_BARK = "#8a7a66";
const PLUG_WOOD = "#e2bf8a";

/** A drop of honey looks a little larger than its hit area, as a raindrop. */
const HONEY_LOOK_SIZE = 1.2;

/** The pointed top of a raindrop (in radii of its ball): its point is 2.2 radii over the middle of the ball. */
const TIP = teardropTip(1, 2.2);

/** A raindrop looks larger than its hit area: the player sees it well, and a near miss does not hurt. */
const RAIN_LOOK_SIZE = 1.25;

/**
 * One picture of a drop: the glowing ball of a shot, the teardrop of a raindrop, the teardrop of honey, the grain of the
 * seed cracker, the drop of sap of the stag beetle, the spine of the giant centipede, the shining splinter of a
 * cuckoo wasp, the cream of the Lord of the Flies, the water and the petals of the Emperor Dragonfly, the needles
 * and the midges of the giant mosquito, the gravel of the Master Builder, and the splinters and the wine of the
 * Deathwatch. A drop shows one of them.
 */
type DropPicture = {
  group: Group;
  shot: Group;
  rain: Group;
  honey: Group;
  grain: Group;
  leaf: Group;
  dryleaf: Group;
  sap: Group;
  spine: Group;
  shard: Group;
  cream: Group;
  gravel: Group;
  splinter: Group;
  wine: Group;
  rust: Group;
  jet: Group;
  petal: Group;
  needle: Group;
  midge: Group;
  scale: Group;
  plug: Group;
};

/**
 * The shots with a view of their own, in one draw call: the many seeds and fences of the Green Knight
 * (`greenknight-marks-view.ts`), the pearls of the Great Weaver, the spines, leaves and apples of the Thorn King, and the feathers of the Fog Crow (`fogcrow-marks-view.ts`).
 */
const OWN_VIEW: ReadonlySet<DropLook | undefined> = new Set<DropLook | undefined>([
  "weaverpearl",
  "thornspine",
  "thornleaf",
  "thornapple",
  "knightseed",
  "knightsound",
  "crowfeather",
  "crowblade",
]);

export function createDropsView(): DropsView {
  const object = new Group();
  object.name = "drops";
  object.position.z = LAYER.shots;

  const ball = new SphereGeometry(1, 16, 12);
  const tip = new ConeGeometry(TIP.radius, TIP.length, 16, 1, true);
  const square = new PlaneGeometry(2, 2);
  const glowTexture = createGlowTexture();
  const pink = new MeshBasicMaterial({ color: HOT_PINK });
  // The core is brighter than white. Thus the glow effect of the stage makes it shine.
  const white = new MeshBasicMaterial({ color: new Color("#ffe3f0").multiplyScalar(GLOW) });
  const glow = new MeshBasicMaterial({
    map: glowTexture,
    color: HOT_PINK,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const water = new MeshBasicMaterial({ color: WATER });
  const rim = new MeshBasicMaterial({ color: WATER_RIM });
  const shine = new MeshBasicMaterial({ color: WATER_SHINE });
  // A faint streak behind the drop: it falls fast.
  const streak = new MeshBasicMaterial({
    map: glowTexture,
    color: WATER_STREAK,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const honeyBody = new MeshBasicMaterial({ color: HONEY_BODY });
  const honeyRim = new MeshBasicMaterial({ color: HONEY_RIM });
  const honeyShine = new MeshBasicMaterial({ color: new Color(HONEY_SHINE).multiplyScalar(GLOW) });
  const grainBody = new MeshBasicMaterial({ color: GRAIN });
  const grainCrease = new MeshBasicMaterial({ color: GRAIN_CREASE });
  const leafBody = new MeshBasicMaterial({ color: LEAF });
  const leafRim = new MeshBasicMaterial({ color: LEAF_RIM });
  const leafVein = new MeshBasicMaterial({ color: LEAF_VEIN });
  const dryLeafBody = new MeshBasicMaterial({ color: DRY_LEAF });
  const dryLeafRim = new MeshBasicMaterial({ color: DRY_LEAF_RIM });
  const dryLeafShade = new MeshBasicMaterial({ color: DRY_LEAF_SHADE });
  const dryLeafVein = new MeshBasicMaterial({ color: DRY_LEAF_VEIN });
  const sapBody = new MeshBasicMaterial({ color: SAP_BODY });
  const sapRim = new MeshBasicMaterial({ color: SAP_RIM });
  const sapDeep = new MeshBasicMaterial({ color: SAP_DEEP });
  const sapShine = new MeshBasicMaterial({ color: SAP_SHINE });
  const creamBody = new MeshBasicMaterial({ color: CREAM_BODY });
  const creamShade = new MeshBasicMaterial({ color: CREAM_SHADE });
  const midgeBody = new MeshBasicMaterial({ color: "#1c1626" });
  const gravelStone = new MeshBasicMaterial({ color: GRAVEL_STONE });
  const gravelLight = new MeshBasicMaterial({ color: GRAVEL_LIGHT });
  const splinterOak = new MeshBasicMaterial({ color: SPLINTER_OAK });
  const splinterLight = new MeshBasicMaterial({ color: SPLINTER_LIGHT });
  const wineBody = new MeshBasicMaterial({ color: WINE_BODY });
  const wineShine = new MeshBasicMaterial({ color: WINE_SHINE });
  const rustBody = new MeshBasicMaterial({ color: RUST_BODY });
  const rustLight = new MeshBasicMaterial({ color: RUST_LIGHT });
  const spineRoot = new MeshBasicMaterial({ color: SPINE_ROOT });
  const jetBody = new MeshBasicMaterial({ color: JET_BODY });
  const petalEdge = new MeshBasicMaterial({ color: PETAL_EDGE });
  const shardMetal = new MeshBasicMaterial({ color: new Color(SHARD_METAL) });
  const scaleLight = new MeshBasicMaterial({ color: SCALE_LIGHT });
  const scaleDark = new MeshBasicMaterial({ color: SCALE_DARK });
  const plugBark = new MeshBasicMaterial({ color: PLUG_BARK });
  const plugWood = new MeshBasicMaterial({ color: PLUG_WOOD });
  /** One picture per drop. The list grows when the sim has more drops. */
  const pictures: DropPicture[] = [];

  /** The ball of a shot: a pink drop with a bright core and a glow. It is longer than it is wide: it flies. */
  const createShot = (): Group => {
    const shot = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.setScalar(3.2);
    halo.position.z = -2;
    const body = new Mesh(ball, pink);
    body.scale.set(0.85, 1.25, 0.85);
    const core = new Mesh(ball, white);
    core.scale.set(0.4, 0.6, 0.4);
    core.position.set(0, -0.25, 1);
    shot.add(halo, body, core);
    return shot;
  };

  /**
   * A raindrop as a child draws it: a round bottom and a pointed top, with a dark rim, a white shine and a streak above
   * it. The point is at +y: it falls down, so its point is behind it.
   */
  const createRain = (): Group => {
    const rain = new Group();
    const trail = new Mesh(square, streak);
    trail.scale.set(0.35, 2.6, 1);
    trail.position.set(0, 3.4, -2);
    // A slightly larger drop in a dark blue behind the drop: its outline.
    const outline = new Group();
    const rimTip = new Mesh(tip, rim);
    rimTip.position.set(0, TIP.middle, 0);
    outline.add(new Mesh(ball, rim), rimTip);
    outline.scale.setScalar(1.14);
    outline.position.set(0, -0.06, -1);
    const body = new Mesh(ball, water);
    const point = new Mesh(tip, water);
    point.position.set(0, TIP.middle, 0);
    const gleam = new Mesh(ball, shine);
    gleam.scale.set(0.2, 0.38, 0.1);
    gleam.position.set(-0.4, 0.2, 1.2);
    gleam.rotation.z = 0.35;
    rain.add(trail, outline, body, point, gleam);
    rain.scale.setScalar(RAIN_LOOK_SIZE);
    return rain;
  };

  /**
   * A drop of honey: the teardrop of a raindrop in golden amber, with a dark rim, a bright shine and the pink glow of
   * the shots of the enemies around it. It falls slowly: no streak.
   */
  const createHoney = (): Group => {
    const honey = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.setScalar(2.6);
    halo.position.z = -2;
    const outline = new Group();
    const rimTip = new Mesh(tip, honeyRim);
    rimTip.position.set(0, TIP.middle, 0);
    outline.add(new Mesh(ball, honeyRim), rimTip);
    outline.scale.setScalar(1.16);
    outline.position.set(0, -0.06, -1);
    const body = new Mesh(ball, honeyBody);
    const point = new Mesh(tip, honeyBody);
    point.position.set(0, TIP.middle, 0);
    const gleam = new Mesh(ball, honeyShine);
    gleam.scale.set(0.22, 0.4, 0.1);
    gleam.position.set(-0.4, 0.15, 1.2);
    gleam.rotation.z = 0.35;
    honey.add(halo, outline, body, point, gleam);
    honey.scale.setScalar(HONEY_LOOK_SIZE);
    return honey;
  };

  /** A grain: a golden oval with a dark crease along it, in the pink glow of the shots of the enemies. */
  const createGrain = (): Group => {
    const grain = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.setScalar(2.4);
    halo.position.z = -2;
    const outline = new Mesh(ball, honeyRim);
    outline.scale.set(0.82, 1.3, 1);
    outline.position.z = -1;
    const body = new Mesh(ball, grainBody);
    body.scale.set(0.72, 1.18, 0.7);
    const crease = new Mesh(ball, grainCrease);
    crease.scale.set(0.12, 0.95, 0.1);
    crease.position.z = 1;
    const gleam = new Mesh(ball, honeyShine);
    gleam.scale.set(0.16, 0.32, 0.1);
    gleam.position.set(-0.32, 0.3, 1.2);
    grain.add(halo, outline, body, crease, gleam);
    return grain;
  };

  /** A piece of leaf: a pointed green oval with a dark rim and a pale midrib, in the pink glow of the enemy shots. */
  const createLeaf = (): Group => {
    const leaf = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.setScalar(2.3);
    halo.position.z = -2;
    const outline = new Mesh(ball, leafRim);
    outline.scale.set(0.78, 1.38, 1);
    outline.position.z = -1;
    const body = new Mesh(ball, leafBody);
    body.scale.set(0.66, 1.25, 0.5);
    const vein = new Mesh(ball, leafVein);
    vein.scale.set(0.08, 1.05, 0.1);
    vein.position.z = 1;
    leaf.add(halo, outline, body, vein);
    leaf.rotation.z = 0.5;
    return leaf;
  };

  /**
   * A sharp dry leaf of the Walking Leaf: a narrow pointed tan oval with a dark rim, a brown shade on one half and a pale
   * midrib, in the pink glow of the enemy shots.
   */
  const createDryLeaf = (): Group => {
    const leaf = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.setScalar(2.4);
    halo.position.z = -2;
    const outline = new Mesh(ball, dryLeafRim);
    outline.scale.set(0.66, 1.42, 1);
    outline.position.z = -1;
    const body = new Mesh(ball, dryLeafBody);
    body.scale.set(0.54, 1.3, 0.5);
    const shade = new Mesh(ball, dryLeafShade);
    shade.scale.set(0.26, 1.1, 0.5);
    shade.position.set(0.24, -0.04, 0.4);
    const vein = new Mesh(ball, dryLeafVein);
    vein.scale.set(0.07, 1.12, 0.1);
    vein.position.z = 1;
    leaf.add(halo, outline, body, shade, vein);
    return leaf;
  };

  /**
   * A drop of sap: a heavy, thick teardrop of dark resin with a dark rim, a lighter belly where the light goes through it,
   * and a strong pink glow around it.
   */
  const createSap = (): Group => {
    const sap = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.setScalar(2.7);
    halo.position.z = -3;
    const pinkRim = new Mesh(ball, pink);
    pinkRim.scale.setScalar(1.2);
    pinkRim.position.z = -2;
    const outline = new Group();
    const rimTip = new Mesh(tip, sapRim);
    rimTip.position.set(0, TIP.middle, 0);
    outline.add(new Mesh(ball, sapRim), rimTip);
    outline.scale.setScalar(1.1);
    outline.position.set(0, -0.04, -1);
    const body = new Mesh(ball, sapBody);
    const point = new Mesh(tip, sapBody);
    point.position.set(0, TIP.middle, 0);
    const belly = new Mesh(ball, sapDeep);
    belly.scale.set(0.62, 0.5, 0.1);
    belly.position.set(0.1, -0.38, 1.1);
    const gleam = new Mesh(ball, sapShine);
    gleam.scale.set(0.2, 0.36, 0.1);
    gleam.position.set(-0.42, 0.2, 1.3);
    gleam.rotation.z = 0.35;
    sap.add(halo, pinkRim, outline, body, point, belly, gleam);
    sap.scale.setScalar(1.15);
    return sap;
  };

  /**
   * A spine of the legs of the giant centipede: a slim needle with a hot core and a dark root, in the pink of the shots
   * of the enemies. Its point is in front.
   */
  const createSpine = (): Group => {
    const spine = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.set(1.9, 3.1, 1);
    halo.position.z = -2;
    const body = new Mesh(ball, pink);
    body.scale.set(0.5, 1.7, 0.5);
    const core = new Mesh(ball, white);
    core.scale.set(0.2, 1.15, 0.2);
    core.position.set(0, -0.25, 1);
    const root = new Mesh(ball, spineRoot);
    root.scale.set(0.42, 0.5, 0.3);
    root.position.set(0, 1.35, 0.9);
    spine.add(halo, body, core, root);
    return spine;
  };

  /**
   * A splinter of a cuckoo wasp: a long, flat diamond of blue green metal with a hot edge on one side, in a rim and a
   * glow of the pink of the shots of the enemies.
   */
  const createShard = (): Group => {
    const shard = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.set(2.4, 3.2, 1);
    halo.position.z = -2;
    // A square on its corner, made long: a diamond.
    const diamond = (material: MeshBasicMaterial, wide: number, long: number, z: number) => {
      const turned = new Group();
      const face = new Mesh(square, material);
      face.rotation.z = Math.PI / 4;
      face.scale.setScalar(Math.SQRT1_2);
      turned.add(face);
      turned.scale.set(wide, long, 1);
      turned.position.z = z;
      return turned;
    };
    const edge = diamond(white, 0.2, 1.15, 2);
    edge.position.x = -0.14;
    shard.add(halo, diamond(pink, 0.95, 1.95, 0), diamond(shardMetal, 0.55, 1.4, 1), edge);
    return shard;
  };
  /** A drop of cream: a soft white blob with a curl behind it, in a thick pink rim and the pink glow of the shots. */
  const createCream = (): Group => {
    const drop = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.setScalar(2.9);
    halo.position.z = -3;
    const outline = new Group();
    const rimTip = new Mesh(tip, pink);
    rimTip.position.set(0, TIP.middle, 0);
    outline.add(new Mesh(ball, pink), rimTip);
    outline.scale.setScalar(1.26);
    outline.position.set(0, -0.05, -2);
    const low = new Mesh(ball, creamShade);
    const body = new Mesh(ball, creamBody);
    body.scale.setScalar(0.84);
    body.position.set(-0.1, 0.1, 0.6);
    const curl = new Mesh(tip, creamBody);
    curl.scale.setScalar(0.8);
    curl.position.set(0.05, TIP.middle * 0.9, 0.2);
    drop.add(halo, outline, low, body, curl);
    return drop;
  };

  /** A grain of gravel: a small flat stone with a lit side, in a pink rim and a pink glow. */
  const createGravel = (): Group => {
    const drop = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.setScalar(3.1);
    halo.position.z = -3;
    const outline = new Mesh(ball, pink);
    outline.scale.set(1.36, 1.24, 1);
    outline.position.z = -2;
    const stone = new Mesh(ball, gravelStone);
    stone.scale.set(1.02, 0.88, 1);
    const light = new Mesh(ball, gravelLight);
    light.scale.set(0.5, 0.36, 0.4);
    light.position.set(-0.26, 0.28, 1);
    drop.add(halo, outline, stone, light);
    return drop;
  };

  /** A plug of wood out of a gnawed hole: a round slice with its rings, in a thick pink rim and a pink glow. */
  const createPlug = (): Group => {
    const drop = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.setScalar(2.7);
    halo.position.z = -3;
    const slice = (material: MeshBasicMaterial, size: number, z: number, x = 0) => {
      const face = new Mesh(ball, material);
      face.scale.set(size, size, 0.4);
      face.position.set(x, 0, z);
      drop.add(face);
    };
    slice(pink, 1.28, -2);
    slice(plugBark, 1, -1);
    slice(plugWood, 0.84, 0);
    slice(plugBark, 0.5, 1, 0.08);
    slice(plugWood, 0.38, 2, 0.08);
    drop.add(halo);
    return drop;
  };

  /** A splinter of oak: a spear with a broken end, in a thick pink rim and a pink glow. Its point is in front. */
  const createSplinter = (): Group => {
    const drop = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.set(2.9, 4, 1);
    halo.position.z = -3;
    const spear = (material: MeshBasicMaterial, wide: number, long: number, z: number) => {
      const front = new Mesh(tip, material);
      front.scale.set(wide, long, wide);
      front.rotation.z = Math.PI;
      front.position.set(0, -TIP.middle * long * 0.8, z);
      const end = new Mesh(ball, material);
      end.scale.set(wide * 0.72, long * 0.95, 0.5);
      end.position.set(0, long * 0.45, z);
      const barb = new Mesh(ball, material);
      barb.scale.set(wide * 0.3, long * 0.5, 0.4);
      barb.position.set(wide * 0.5, long * 1.05, z);
      barb.rotation.z = -0.35;
      drop.add(front, end, barb);
    };
    spear(pink, 1.05, 1.36, -2);
    spear(splinterOak, 0.62, 1.08, 0);
    const light = new Mesh(ball, splinterLight);
    light.scale.set(0.13, 1.1, 0.3);
    light.position.set(-0.18, 0.1, 1.2);
    drop.add(halo, light);
    return drop;
  };

  /** A drop of wine: dark red with a bright shine, in a pink rim and a pink glow. */
  const createWine = (): Group => {
    const drop = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.setScalar(3.1);
    halo.position.z = -3;
    const outline = new Mesh(ball, pink);
    outline.scale.set(1.24, 1.5, 1);
    outline.position.z = -2;
    const body = new Mesh(ball, wineBody);
    body.scale.set(0.92, 1.16, 1);
    const gleam = new Mesh(ball, wineShine);
    gleam.scale.set(0.26, 0.42, 0.2);
    gleam.position.set(-0.32, 0.2, 1.2);
    drop.add(halo, outline, body, gleam);
    return drop;
  };

  /** A drop of the jet of the dragonfly larva: hard, light water with a tail, in a thick pink rim and a pink glow. */
  const createJet = (): Group => {
    const jet = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.setScalar(2.9);
    halo.position.z = -3;
    const outline = new Group();
    const rimTip = new Mesh(tip, pink);
    rimTip.position.set(0, TIP.middle, 0);
    outline.add(new Mesh(ball, pink), rimTip);
    outline.scale.setScalar(1.28);
    outline.position.set(0, -0.06, -2);
    const body = new Mesh(ball, jetBody);
    body.scale.setScalar(0.92);
    const point = new Mesh(tip, jetBody);
    point.scale.setScalar(0.9);
    point.position.set(0, TIP.middle * 0.95, 0);
    const gleam = new Mesh(ball, shine);
    gleam.scale.set(0.26, 0.4, 0.1);
    gleam.position.set(-0.3, 0.1, 1.2);
    jet.add(halo, outline, body, point, gleam);
    return jet;
  };

  /**
   * A petal in the wind of the dragonfly: a hot pink petal of a water lily with a light heart. It turns in the wind
   * (`update` sets its turn).
   */
  const createPetal = (): Group => {
    const petal = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.setScalar(2.7);
    halo.position.z = -3;
    const edge = new Mesh(ball, petalEdge);
    edge.scale.set(0.98, 1.72, 0.5);
    edge.position.z = -1;
    const body = new Mesh(ball, pink);
    body.scale.set(0.8, 1.5, 0.5);
    const heart = new Mesh(ball, white);
    heart.scale.set(0.3, 0.85, 0.2);
    heart.position.set(0, -0.25, 1);
    petal.add(halo, edge, body, heart);
    return petal;
  };

  /** One of the six needles of the giant mosquito: a long, fine needle of light with a pink halo. It points to its flight. */
  const createNeedle = (): Group => {
    const needle = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.set(2.6, 6.4, 1);
    halo.position.z = -3;
    const rim = new Mesh(ball, pink);
    rim.scale.set(0.5, 3.1, 1);
    rim.position.z = -1;
    const core = new Mesh(ball, white);
    core.scale.set(0.24, 2.8, 1);
    needle.add(halo, rim, core);
    return needle;
  };

  /** A needle of rust: a flake of old iron, pointed at both ends, with a lit side, in a pink rim and a pink glow. */
  const createRust = (): Group => {
    const rust = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.set(2.5, 3.9, 1);
    halo.position.z = -3;
    const rim = new Mesh(ball, pink);
    rim.scale.set(0.86, 1.95, 1);
    rim.position.z = -2;
    const body = new Mesh(ball, rustBody);
    body.scale.set(0.56, 1.62, 1);
    const light = new Mesh(ball, rustLight);
    light.scale.set(0.2, 1.1, 0.4);
    light.position.set(-0.16, 0.1, 1);
    rust.add(halo, rim, body, light);
    return rust;
  };

  /** A midge out of a burst double: a small dark fly with two light wings, in the pink glow of the shots. */
  const createMidge = (): Group => {
    const midge = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.setScalar(3.4);
    halo.position.z = -3;
    const rim = new Mesh(ball, pink);
    rim.scale.set(0.85, 1.15, 1);
    rim.position.z = -2;
    const body = new Mesh(ball, midgeBody);
    body.scale.set(0.55, 0.9, 1);
    for (const side of [-1, 1]) {
      const wing = new Mesh(ball, white);
      wing.scale.set(0.85, 0.36, 1);
      wing.position.set(side * 0.85, 0.2, -1);
      wing.rotation.z = side * 0.5;
      midge.add(wing);
    }
    midge.add(halo, rim, body);
    return midge;
  };

  /**
   * A cloud of wing scales of the Atlas Moth: two dusty flakes, one light and one red brown, in a soft pink rim and the
   * pink glow of the shots: it hurts. It rocks as it drifts (`update` sets its turn).
   */
  const createScale = (): Group => {
    const scale = new Group();
    const halo = new Mesh(square, glow);
    halo.scale.setScalar(3);
    halo.position.z = -3;
    const rim = new Mesh(ball, pink);
    rim.scale.set(1.05, 0.85, 1);
    rim.position.z = -2;
    const light = new Mesh(ball, scaleLight);
    light.scale.set(0.62, 0.42, 1);
    light.position.set(-0.22, 0.16, 0);
    light.rotation.z = 0.5;
    const dark = new Mesh(ball, scaleDark);
    dark.scale.set(0.46, 0.3, 1);
    dark.position.set(0.32, -0.2, 1);
    dark.rotation.z = -0.4;
    scale.add(halo, rim, light, dark);
    return scale;
  };

  const create = (): DropPicture => {
    const group = new Group();
    const shot = createShot();
    const rain = createRain();
    const honey = createHoney();
    const grain = createGrain();
    const leaf = createLeaf();
    const dryleaf = createDryLeaf();
    const sap = createSap();
    const spine = createSpine();
    const shard = createShard();
    const cream = createCream();
    const gravel = createGravel();
    const splinter = createSplinter();
    const wine = createWine();
    const rust = createRust();
    const jet = createJet();
    const petal = createPetal();
    const needle = createNeedle();
    const midge = createMidge();
    const scale = createScale();
    const plug = createPlug();
    const flat = {
      shot,
      rain,
      honey,
      grain,
      leaf,
      dryleaf,
      sap,
      spine,
      shard,
      cream,
      gravel,
      splinter,
      wine,
      rust,
      jet,
      petal,
      needle,
      midge,
      scale,
      plug,
    };
    group.add(...Object.values(flat));
    object.add(group);
    return { group, ...flat };
  };

  return {
    object,
    update(all, alpha) {
      // Some bosses have a view of their own for their many shots, in one draw call: for example `greenknight-marks-view.ts`.
      const drops = all.filter(({ look }) => !OWN_VIEW.has(look));
      while (pictures.length < drops.length) pictures.push(create());
      pictures.forEach((picture, index) => {
        const drop = drops[index];
        picture.group.visible = drop !== undefined;
        if (drop === undefined) return;
        const at = between(drop, alpha);
        picture.group.position.set(at.x, at.y, 0);
        picture.group.scale.setScalar(drop.radius);
        // The long side of the drop points in its direction of flight. A drop that falls straight down has no turn.
        picture.group.rotation.z = Math.atan2(drop.speedY, drop.speedX) + Math.PI / 2;
        picture.shot.visible = drop.look === undefined;
        picture.rain.visible = drop.look === "water";
        picture.honey.visible = drop.look === "honey";
        picture.grain.visible = drop.look === "grain";
        picture.leaf.visible = drop.look === "leaf";
        picture.dryleaf.visible = drop.look === "dryleaf";
        // A dry leaf spins in its flight: its turn comes from its way, so it needs no time.
        if (drop.look === "dryleaf")
          picture.dryleaf.rotation.z = 0.012 * (at.x * Math.sign(drop.speedX) + at.y);
        picture.sap.visible = drop.look === "sap";
        picture.spine.visible = drop.look === "spine";
        picture.shard.visible = drop.look === "shard";
        picture.cream.visible = drop.look === "cream";
        picture.gravel.visible = drop.look === "gravel";
        picture.splinter.visible = drop.look === "splinter";
        picture.wine.visible = drop.look === "wine";
        picture.rust.visible = drop.look === "rust";
        picture.jet.visible = drop.look === "jet";
        picture.petal.visible = drop.look === "petal";
        // A petal rocks to and fro as it falls: its turn comes from its height, so it needs no time.
        if (drop.look === "petal")
          picture.petal.rotation.z = 0.9 * Math.sin(at.y * 0.021 + drop.speedY);
        picture.needle.visible = drop.look === "needle";
        picture.midge.visible = drop.look === "midge";
        picture.scale.visible = drop.look === "scale";
        picture.plug.visible = drop.look === "plug";
        // A cloud of scales rocks as it drifts: as a petal, its turn comes from its place.
        if (drop.look === "scale")
          picture.scale.rotation.z = 0.7 * Math.sin(at.y * 0.017 + at.x * 0.01);
      });
    },
    dispose() {
      ball.dispose();
      tip.dispose();
      square.dispose();
      glowTexture.dispose();
      for (const material of [
        pink,
        white,
        glow,
        water,
        rim,
        shine,
        streak,
        honeyBody,
        honeyRim,
        honeyShine,
        grainBody,
        grainCrease,
        leafBody,
        leafRim,
        leafVein,
        dryLeafBody,
        dryLeafRim,
        dryLeafShade,
        dryLeafVein,
        sapBody,
        sapRim,
        sapDeep,
        sapShine,
        spineRoot,
        shardMetal,
        jetBody,
        petalEdge,
        creamBody,
        creamShade,
        midgeBody,
        gravelStone,
        gravelLight,
        splinterOak,
        splinterLight,
        wineBody,
        wineShine,
        rustBody,
        rustLight,
        scaleLight,
        scaleDark,
        plugBark,
        plugWood,
      ])
        material.dispose();
    },
  };
}
