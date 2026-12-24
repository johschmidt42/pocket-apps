import type { SeedBarrel, SeedTop, SeedTrigger, WeaponName } from "../content/weapons.ts";
import type { IronLook } from "../content/ironwoodlouse.ts";
import type { DivaLook } from "../content/diva.ts";
import type { KnightLook, KnightPlateName } from "../content/greenknight.ts";
import type { WatchmanLook } from "../content/watchman.ts";
import type { WeaverLook } from "../content/greatweaver.ts";
import type { MantisLook } from "../content/mantis.ts";
import type { ThornLook } from "../content/thornking.ts";
import type { CrowThingName } from "../content/fogcrow.ts";
import type { Pose, Vec3 } from "./pose.ts";

/**
 * The shape of a part. All lengths are in field units.
 * - "sphere": a ball. `size` gives its three radii, so it can be an egg or a flat disc.
 * - "half": the half of such a ball on the side of +x.
 * - "shell": a part of a "half": from its top edge (+z, at x = 0) over its side and down. `wrap` is the part of the half
 *   turn that it goes around: 1 is the full "half", 0.5 ends at the side (z = 0). A thin shell, as the wing cover of a
 *   beetle: a full "half" went down under his belly and looked like a half ball.
 * - "capsule", "cone", "cylinder": along the y axis, with the center at the joint. The tip of a cone is at +y.
 *   The length of a capsule is the length without its two round ends.
 * - "torus": a ring in the plane of x and y. `tube` is the radius of the ring material.
 * - "leaf": see `LeafShape`. "picture": see `PictureShape`. "globe": see `GlobeShape`.
 */
export type Shape =
  | { kind: "sphere" | "half"; size: Vec3 }
  | { kind: "shell"; size: Vec3; wrap: number }
  | { kind: "capsule" | "cone" | "cylinder"; radius: number; length: number }
  | { kind: "torus"; radius: number; tube: number }
  | LeafShape
  | PictureShape
  | GlobeShape
  | ThornsShape;

/** The names of the painted pictures that a figure can show (`render/pictures.ts` paints them). */
export type PictureName =
  | "caterpillar-perch"
  | "admiral-wing-right"
  | "admiral-wing-left"
  | "frost-wing-right"
  | "frost-wing-left"
  | "earth-clod"
  | "clay-clod"
  | "humus-clod"
  | "stone-clod"
  | "rich-clod"
  | "roll-ball-1"
  | "roll-ball-2"
  | "roll-ball-3"
  | "paper-hex-1"
  | "paper-hex-2"
  | "paper-hex-3"
  | "iron-plate"
  | "iron-head"
  | "iron-tail"
  | "iron-plate-pale"
  | "iron-head-pale"
  | "iron-tail-pale"
  | "iron-cracks-1"
  | "iron-cracks-2"
  | "iron-cracks-3"
  | "iron-belly"
  | "iron-ball-cold"
  | "iron-ball-warm"
  | "iron-ball-hot"
  | "iron-disc"
  | "iron-husk-front"
  | "iron-husk-back"
  | "roach-crown"
  | "roach-cloak"
  | "atlas-fore-right"
  | "atlas-fore-left"
  | "atlas-fore-torn-right"
  | "atlas-fore-torn-left"
  | "atlas-hind-right"
  | "atlas-hind-left"
  | "atlas-hind-torn-right"
  | "atlas-hind-torn-left"
  | "atlas-cobra"
  | "biker-fore-right"
  | "biker-fore-left"
  | "biker-hind-right"
  | "biker-hind-left"
  | "biker-post-right"
  | "biker-post-left"
  | "biker-post-worn-right"
  | "biker-post-worn-left"
  | "biker-hole"
  | "biker-back"
  | "biker-tank"
  | "biker-forehead"
  | "watchman-shell"
  | "watchman-belly"
  | "watchman-neck"
  | "watchman-head"
  | "watchman-brow-right"
  | "watchman-brow-left"
  | "watchcrystal"
  | "watchcrystal-stump"
  | "diva-fore-right"
  | "diva-fore-left"
  | "diva-fore-pale-right"
  | "diva-fore-pale-left"
  | "diva-hind-right"
  | "diva-hind-left"
  | "diva-hind-pale-right"
  | "diva-hind-pale-left"
  | "drill-fore-right"
  | "drill-fore-left"
  | "drill-hind-right"
  | "drill-hind-left"
  | "drill-back"
  | "drill-tube"
  | "drill-helmet"
  | "drill-log-shade"
  | `knight-${KnightPlateName}-${0 | 1 | 2}`
  | "knight-wing-right"
  | "knight-wing-left"
  | "knight-sword"
  | "knight-crest"
  | `knight-shield-${0 | 1 | 2}`
  | `count-${"arm" | "hand"}-${"back" | "cape"}-${"whole" | "torn"}-${"right" | "left"}`
  | `count-${"wrap" | "ear"}-${"right" | "left"}`
  | "count-back"
  | "count-face"
  | `countbat-wing-${"right" | "left"}`
  | `countmoth-wing-${"right" | "left"}`
  | "weaver-back"
  | "weaver-chest"
  | "weaver-femur"
  | "weaver-tibia"
  | "weaver-tarsus"
  | "weaver-riders-0"
  | "weaver-riders-1"
  | "weaver-net"
  | "weaver-cocoon"
  | "weaverling"
  | "weaverling-legs-0"
  | "weaverling-legs-1"
  | "thorn-skirt"
  | "thorn-face"
  | "thorn-belly"
  | "thorn-apple"
  | "thorn-leaf-red"
  | "thorn-leaf-brown"
  | "crow-tail"
  | "crow-back"
  | "crow-bare"
  | "crow-head"
  | "crow-iris"
  | `crow-${"wing" | "arm" | "hand" | "side" | "upper" | "lower" | "lid"}-${"right" | "left"}`
  | `crow-thing-${CrowThingName}`;

/**
 * A flat painted picture in the plane of x and y, `width` wide and `height` high, with its center at the joint. It
 * looks as the painted scenes: for example the twig and the leaf of the big caterpillar, in the style of the tree over
 * its arena. The light of the figures falls on it: the clouds make it darker, as the figure.
 */
export type PictureShape = { kind: "picture"; picture: PictureName; width: number; height: number };

/**
 * A ball with a painted picture around it, as the map of the earth around a globe: the poles are at +y and -y. The balls
 * of the ball rollers have it. The light of the figures falls on it, and it has an outline.
 */
export type GlobeShape = { kind: "globe"; picture: PictureName; radius: number };

/**
 * Only the Thorn King: his spines, or the heap of leaves over him. Each one is one draw call (`render/thorn-cover.ts`), and
 * `FigurePose.thorns` moves it.
 */
export type ThornsShape = { kind: "thorns"; part: "spines" | "heap" };

/** The spines and the leaves of the Thorn King at one moment (`ThornLook` in `content/thornking.ts` explains the values). */
export type ThornsPose = {
  time: number;
  quills: number;
  waves: { at: number; turn: number }[];
  curl: number;
  roll: number;
  /** How much the spines and the leaves tremble, from 0 to 1. */
  shiver: number;
  glow: number;
  cover: number;
  dug: number;
};

/** A bite out of the edge of a leaf: at `at` along the leaf (0 to 1), on one side, round, and `depth` of a circle deep. */
export type LeafBite = { at: number; side: 1 | -1; radius: number; depth: number };

/**
 * A thin leaf blade with a real outline (`render/leaf-geometry.ts`): along +x from its base to its pointed tip, `width`
 * to each side at its widest. `fold` lifts its edges to the camera (a cupped leaf), `curl` bends its tip up. The light
 * of its veins is painted on it.
 */
export type LeafShape = {
  kind: "leaf";
  length: number;
  width: number;
  fold: number;
  curl: number;
  bites: LeafBite[];
};

/**
 * How a part is drawn.
 * - "toon": color with hard steps of light and a dark outline. This is the default.
 * - "flat": the pure color, no light. For eyes and other small signs that must stay clear.
 * - "wing": thin, bright and partly transparent, with no outline.
 * - "soft": as "toon", but with more steps of light and a deeper shade: a figure that is large on the screen, as a
 *   boss, looks round and heavy.
 */
export type Surface = "toon" | "flat" | "wing" | "soft";

/** One part of a figure: a joint, a shape at the joint (optional), and child parts that move with it. */
export type Part = {
  /** The name is unique in the figure. A pose uses it. */
  name: string;
  /** The place of the joint, relative to the parent part. */
  at?: Vec3;
  /** The turn of the part at rest: three angles in radians, around x, then y, then z. */
  turn?: Vec3;
  /** In place of `turn`: the +z direction of the part points this way. For a spot that lies on a surface. */
  face?: Vec3;
  shape?: Shape;
  /** The place of the shape, relative to the joint. Use it when the part turns around its end. */
  shapeAt?: Vec3;
  /** The turn of the shape alone. The children do not turn with it. */
  shapeTurn?: Vec3;
  color?: string;
  surface?: Surface;
  /**
   * False for a small detail on a surface, for example a spot. The default is true.
   * The outline breaks at a sharp edge. Thus a cone looks better with no outline.
   */
  outline?: boolean;
  /**
   * The glint of the light on the part: 0 is matte, 1 is a lacquered shell. Without it, a part with an outline gets
   * a little glint (`DEFAULT_SHINE`), and a small detail with no outline (a spot) and a leaf are matte. Give wide,
   * flat parts and matte stuff (paper, silk, bark) the value 0: a glint would cover them.
   */
  shine?: number;
  /**
   * True for the hollow of a shell: only the inner side of the shape shows, with the light of a hollow. A smaller copy
   * of an open half dome in the dome gives it a hollow inner side (the open wing covers of Seven).
   */
  inside?: boolean;
  /** True for a part that shines in the dark of the cellar, for example an eye: it keeps its color there. */
  shines?: boolean;
  /** False for a part that does not flash with its figure, for example the leaf and the twig of a boss. */
  flash?: boolean;
  parts?: Part[];
};

/** A figure as data. */
export type ModelSpec = {
  /** The top part. Its joint is the center of the figure. */
  root: Part;
  /**
   * The glint of the parts that do not set their own `shine`: the stuff of the figure. A beetle is lacquered, a
   * caterpillar is soft, a spider is hairy. Without it, `DEFAULT_SHINE` of `render/toon.ts`.
   */
  shine?: number;
};

/** The name and the length of one motion. */
export type Motion = {
  name: string;
  /** The German name of the motion. The model viewer of the prototype branch shows it. */
  label: string;
  /** The length in seconds. `null` for a motion that repeats. */
  seconds: number | null;
};

/** What an animator knows about the figure at one moment. */
export type FigureInput = {
  /** The seconds since the figure exists. Motion that repeats uses it. */
  time: number;
  /** The name of the motion that runs. */
  motion: string;
  /** The seconds since this motion began. */
  motionTime: number;
  /** The lean into the flight: [to the side, forward], each from -1 to 1. */
  lean: [number, number];
  /** Where the eyes look: [to the side, up], each from -1 to 1. */
  look: [number, number];
  /** Only Seven: the number of spots that he has left. */
  spots: number;
  /**
   * Only Seven, optional: the seconds since a spot came back (a drop or a heart). The spot that came back pops on his
   * back when the sign of the catch reaches him (`GAIN_DELAY`). Without it, no spot pops.
   */
  spotGain?: number;
  /** Only Seven: the weapon that he carries. Without it, he carries the spray. */
  weapon?: WeaponName;
  /** Only Seven: the stones in the drum of the "Kernspucker". Without it, the drum is full. */
  ammo?: number;
  /** Only Seven: the rounds of a full magazine (upgrades and the drum add to it). Without it, the plain magazine. */
  ammoFull?: number;
  /** Only Seven: the barrel of the "Kernspucker". Without it, the single barrel. */
  barrel?: SeedBarrel;
  /** Only Seven: the step of the way of the barrel. The last one of the double barrel shows a third tube. */
  barrelStep?: number;
  /** Only Seven: the attachment on the barrel. Without it, none. */
  top?: SeedTop;
  /** Only Seven: the trigger. Without it, the plain one: no part shows. */
  trigger?: SeedTrigger;
  /** Only Seven: how warm the gun is or how far the trigger is drawn, from 0 to 1 (`Player.triggerPull`). */
  triggerPull?: number;
  /** Only Seven: the turn of the wheel of the rapid fire, in radians. */
  triggerTurn?: number;
  /** The angle of the swivel barrels now, in radians (more: to the right). 0: straight up. */
  swivel?: number;
  /** Only Seven: the level of the fire power. It shows on his weapon. Without it, the level is 1. */
  level?: number;
  /** Only Seven: true while he wears the cap of an acorn (a talisman) on his head. Without it, false. */
  cap?: boolean;
  /** Only Seven: the pressure of his gas tank, from 0 (empty) to 1 (full). Without it, the tank is full. */
  pressure?: number;
  /** Only Seven: true while his gas tank is locked (after it was empty). A red light blinks on it. */
  locked?: boolean;
  /** Only Seven: the seconds since he took the weapon that he carries. Without it, he took it long ago. */
  switched?: number;
  /** Only the damselfly: its breaths, the shines on its back (0 to 2). At 0, it is winded. Without it, the motion decides. */
  breath?: number;
  /** Only the rhinoceros beetle: the plates of armor that it has left. Without it, it has all plates. */
  plates?: number;
  /**
   * The wasp nest: the part of its hit points that it lost, from 0 to 1. It shows cracks. The Lord of the Flies: 0.5
   * without his crown, 1 without his crown and his collar. Without it, 0.
   */
  wear?: number;
  /** Only the wasp: true after its nest broke. Its eyes glow red. Without it, false. */
  angry?: boolean;
  /**
   * Only the processionary caterpillar: true for a caterpillar behind the head of its chain. It has no face. The head of
   * the giant centipede gets `false` in the game: its body follows it there. Without it, it shows some segments.
   */
  follower?: boolean;
  /** Only the firefly: how bright its lantern is, from 0 (dark) to 1 (the peak of a flash). Without it, the motion decides. */
  light?: number;
  /** Only the female of the firefly: how far the leaves around her are open, from 0 (a bud) to 1. Without it, 1. */
  open?: number;
  /**
   * Only the egg sac: how ripe it is, from 0 to 1 (without it, the motion decides). And the honeypot ant: how near its
   * next drops of honey are (without it, 0). The giant mosquito: how full her belly is. Her rafts: how near they are to
   * their hatching.
   */
  ripe?: number;
  /** Only the big clod of the crumbling roof: its size, a factor (`CLOD.size`). Without it, 1. */
  size?: number;
  /** Only the segment of the giant centipede: the steps of its legs so far, in turns. Without it, 0. */
  gait?: number;
  /** Only the puffball: how far it rolled, in radians, around the axis to the side and around the axis up. */
  rollX?: number;
  rollY?: number;
  /** Only the woodlouse: true for a pale one (an albino), the cue ball. Without it, false. */
  pale?: boolean;
  /** Only the cockroach: true for the servant of the Cockroach King: he wears sun glasses. Without it, false. */
  shades?: boolean;
  /** Only the ball of the ball rollers: its turn in space, as three angles (around x, then y, then z). */
  roll?: Vec3;
  /** Only the big clod of the crumbling roof: its turn in radians. Without it, it turns slowly with the time. */
  turn?: number;
  /**
   * The big clod of the crumbling roof: the number of its picture in `CLOD_PICTURES`. The ball of the ball rollers: the
   * number of its skin in `ROLL_PICTURES`. Without it, 0.
   */
  earth?: number;
  /** Only the big caterpillar: the angle of its twig, in radians (more than 0: its leaf swings to the right). */
  swing?: number;
  /** Only the big caterpillar and the ball of the ball rollers: a hit flashes it, from 1 at the hit to 0. Without it, 0. */
  hurt?: number;
  /** Only the queen of the ants: her tilt with her cap, in radians (more than 0: to the left). Without it, 0. */
  /**
   * Only the bosses: their madness in their last phase, from 0 to 1. One eye wide open, the other shut a little, small
   * pupils that twitch. Without it, 0.
   */
  mad?: number;
  /** Only the giant mosquito: the spots that she stole from Seven: they lie in her belly. Without it, 0. */
  stolen?: number;
  /** Only the Lord of the Flies: his fat, from 0 (thin) to 1 (fat). Without it, the motion decides. */
  fat?: number;
  /** Only the Lord of the Flies: how near he is to a choke in his meal, from 0 to 1 (green cheeks). Without it, 0. */
  sick?: number;
  tilt?: number;
  /** Only the Emperor Dragonfly as a larva: the length of the arm of its mask, in field units. Without it, 0. */
  arm?: number;
  /** Only the big caterpillar: a hit that bounced off makes it shine a little, from 1 to 0. Without it, 0. */
  blocked?: number;
  /** Only the frog of the pond: how far its mouth is open, from 0 to 1. Without it, the motion decides. */
  mouth?: number;
  /** Only the Iron Woodlouse: the shape of its body and the state of its plates. Without it, the motion decides. */
  iron?: IronLook;
  /** Only the praying mantis: the turn of her head, the reach of her arms and her leap. Without it, at rest. */
  mantis?: MantisLook;
  /** Only the Diva: her drums, her skin and her swollen belly. Without it, at rest. */
  diva?: DivaLook;
  /** Only the Blind Watchman: his feelers and his front feet. Without it, the motion decides. */
  watchman?: WatchmanLook;
  /** Only the Green Knight: the turn of his head, his height and his plates. Without it, at rest with all plates. */
  knight?: KnightLook;
  /** Only the Great Weaver: the places of her feet, her height and her young. Without it, her feet are at rest. */
  weaver?: WeaverLook;
  /** Only the Thorn King: his spines, his snout, his ball and the leaves over him. Without it, the motion decides. */
  thorns?: ThornLook;
  /** Only a big clod of the roof: the part of its fall that is over, from 0 (at the roof) to 1 (on the floor). */
  fall?: number;
  /** Only the click beetle: the part of its toss that is over, from 0 to 1. Without it, the time of the motion decides. */
  toss?: number;
  /** Only the click beetle: how near the hits on its shield are to its fall, from 0 to 1. Without it, 0. */
  shaken?: number;
  /** Only the crane fly: which legs it still has (front, middle, hind, first the right side). Without it, all six. */
  legs?: readonly boolean[];
};

/** The pose of a figure at one moment. */
export type FigurePose = {
  parts: Pose;
  /** A white flash on the figure, from 0 (none) to 1. It shows a hit. */
  flash: number;
  /** Only the Thorn King: his spines and the leaves over him. */
  thorns?: ThornsPose;
};

/** A figure with its motions. */
export type Figure = {
  name: string;
  /** The German name of the figure. The model viewer of the prototype branch shows it. */
  label: string;
  spec: ModelSpec;
  /** The first motion is the base motion. A figure returns to it after a motion that happens once. */
  motions: Motion[];
  /** The animator: plain math, no three.js. */
  pose: (input: FigureInput) => FigurePose;
  /**
   * The turn from the +y side of the figure (the side that the view turns to the target) to its head, in radians.
   * Without it, 0: for most figures, +y is the head.
   */
  headTurn?: number;
};

function mirrorX(vector: Vec3 | undefined): Vec3 | undefined {
  return vector === undefined ? undefined : [-vector[0], vector[1], vector[2]];
}

/** The mirror picture of a turn: the angles around y and z change their sign. */
function mirrorTurn(turn: Vec3 | undefined): Vec3 | undefined {
  return turn === undefined ? undefined : [turn[0], -turn[1], -turn[2]];
}

function mirrorShape(shape: Shape | undefined): Shape | undefined {
  // A half ball is not the same on both sides: a negative radius turns it over.
  if (shape?.kind !== "half" && shape?.kind !== "shell") return shape;
  return { ...shape, size: [-shape.size[0], shape.size[1], shape.size[2]] };
}

/**
 * The left part for a right part: the mirror picture at the plane x = 0.
 * Each name with "right" gets "left". The child parts change too.
 */
export function mirror(part: Part): Part {
  const mirrored: Part = { ...part, name: part.name.replace("right", "left") };
  const set = <Key extends keyof Part>(key: Key, value: Part[Key] | undefined) => {
    if (value !== undefined) mirrored[key] = value;
  };
  set("at", mirrorX(part.at));
  set("turn", mirrorTurn(part.turn));
  set("face", mirrorX(part.face));
  set("shape", mirrorShape(part.shape));
  set("shapeAt", mirrorX(part.shapeAt));
  set("shapeTurn", mirrorTurn(part.shapeTurn));
  set("parts", part.parts?.map(mirror));
  return mirrored;
}

/** A right part and its left mirror picture. */
export function pair(part: Part): Part[] {
  return [part, mirror(part)];
}

/** The names of all parts of a figure, with the children. */
export function partNames(part: Part): string[] {
  return [part.name, ...(part.parts ?? []).flatMap(partNames)];
}

/**
 * A copy of a part and all its parts, each name with `prefix` in front of it: a figure can carry the parts of another
 * figure, and the names stay unique. The names keep their "right" and "left": `bothSides()` still works on them.
 */
export function prefixParts(part: Part, prefix: string): Part {
  const renamed: Part = { ...part, name: `${prefix}${part.name}` };
  if (part.parts !== undefined)
    renamed.parts = part.parts.map((child) => prefixParts(child, prefix));
  return renamed;
}

/**
 * A copy of a part and all its parts with other colors: each color that `colors` names takes its new color. A variant
 * of a figure (for example the carpenter ant of the flying ant) uses it. The names of the parts stay the same, so the
 * motions of the figure still work.
 */
export function recolorParts(part: Part, colors: Readonly<Record<string, string>>): Part {
  return mapColors(part, (each) =>
    each.color === undefined ? undefined : (colors[each.color] ?? each.color),
  );
}

/** A copy of a part and all its parts, where each part that `byName` names takes its new color. */
export function paintParts(part: Part, byName: Readonly<Record<string, string>>): Part {
  return mapColors(part, (each) => byName[each.name] ?? each.color);
}

/**
 * A copy of a part and all its parts, where the part with the name `parentName` has the `extra` parts as more
 * children. A variant of a figure uses it for a part of its own, for example the hair rings of the carpenter ant.
 */
export function addParts(part: Part, parentName: string, extra: readonly Part[]): Part {
  const children = part.parts?.map((child) => addParts(child, parentName, extra));
  const all = part.name === parentName ? [...(children ?? []), ...extra] : children;
  return { ...part, ...(all === undefined ? {} : { parts: all }) };
}

/** A copy of a part and all its parts, each with the color that `colorOf` gives it. */
function mapColors(part: Part, colorOf: (part: Part) => string | undefined): Part {
  const color = colorOf(part);
  return {
    ...part,
    ...(color === undefined ? {} : { color }),
    ...(part.parts === undefined
      ? {}
      : { parts: part.parts.map((child) => mapColors(child, colorOf)) }),
  };
}

/**
 * The spot that came back stays hidden for this time, then it pops on the back of Seven: the sign of the catch flies to
 * him first (`render/catch-signs.ts`).
 */
export const GAIN_DELAY = 0.45;

/** The size of the spot that came back, `seconds` after the catch: hidden, then larger than normal, then normal. */
export function gainGrow(seconds: number): number {
  if (seconds < GAIN_DELAY) return 0;
  const time = seconds - GAIN_DELAY;
  if (time < 0.12) return (time / 0.12) * 2;
  if (time < 0.34) return 2 - (time - 0.12) / 0.22;
  return 1;
}
