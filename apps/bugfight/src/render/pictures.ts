import { CanvasTexture, LinearFilter, SRGBColorSpace } from "three";
import type { PictureName } from "../models/model.ts";
import { EARTHS, paintClodCanvas } from "./clod-painter.ts";
import {
  paintIronBall,
  paintIronBelly,
  paintIronCracks,
  paintIronDisc,
  paintIronHusk,
  paintIronPlate,
} from "./iron-painter.ts";
import {
  paintKnightCrest,
  paintKnightPlate,
  paintKnightShield,
  paintKnightSword,
  paintKnightWing,
} from "./greenknight-painter.ts";
import {
  paintWeaverBack,
  paintWeaverChest,
  paintWeaverCocoon,
  paintWeaverLeg,
  paintWeaverling,
  paintWeaverlingLegs,
  paintWeaverNet,
  paintWeaverRiders,
} from "./greatweaver-painter.ts";
import {
  paintThornApple,
  paintThornBelly,
  paintThornFace,
  paintThornLeaf,
  paintThornSkirt,
} from "./thornking-painter.ts";
import { paintPaperHex } from "./paper-hex-painter.ts";
import { paintPerch } from "./perch-painter.ts";
import { paintCloak, paintCrownCork } from "./roachking-painter.ts";
import { paintCobraHead, paintWing } from "./atlasmoth-painter.ts";
import {
  paintBikerBack,
  paintBikerForehead,
  paintBikerHole,
  paintBikerPost,
  paintBikerTank,
  paintBikerWing,
} from "./blackbiker-painter.ts";
import {
  paintWatchCrystal,
  paintWatchmanBelly,
  paintWatchmanBrow,
  paintWatchmanHead,
  paintWatchmanNeck,
  paintWatchmanShell,
  paintWatchStump,
} from "./watchman-painter.ts";
import { paintDivaWing } from "./diva-painter.ts";
import {
  paintCountBack,
  paintCountBatWing,
  paintCountEar,
  paintCountFace,
  paintCountMothWing,
  paintCountWing,
  paintCountWrap,
} from "./count-painter.ts";
import {
  paintCrowArm,
  paintCrowBack,
  paintCrowBare,
  paintCrowHand,
  paintCrowHeadSide,
  paintCrowHeadTop,
  paintCrowIris,
  paintCrowLid,
  paintCrowLower,
  paintCrowTail,
  paintCrowThing,
  paintCrowUpper,
  paintCrowWing,
} from "./fogcrow-painter.ts";
import {
  paintDrillBack,
  paintDrillHelmet,
  paintDrillLogShade,
  paintDrillTube,
  paintDrillWing,
} from "./drillmaster-painter.ts";
import { paintRollBall } from "./roll-ball-painter.ts";
import { paintAdmiralWing, paintFrostWing } from "./autumn-wings-painter.ts";

/** The painter of each picture that a figure can show (`PictureShape` and `GlobeShape` in `models/model.ts`). */
const PAINTERS: Record<PictureName, () => HTMLCanvasElement> = {
  "caterpillar-perch": paintPerch,
  // The wings of the red admiral and of the winter moth (chapter 9), both wings of a side in one picture.
  "admiral-wing-right": () => paintAdmiralWing(1),
  "admiral-wing-left": () => paintAdmiralWing(-1),
  "frost-wing-right": () => paintFrostWing(1),
  "frost-wing-left": () => paintFrostWing(-1),
  // The big clods of the roof: big painted chunks of loam, red clay, dark humus and gray stone, and a rich one with
  // veins of pollen.
  "earth-clod": () => paintClodCanvas(4711, 256, EARTHS.loam),
  "clay-clod": () => paintClodCanvas(5821, 256, EARTHS.clay),
  "humus-clod": () => paintClodCanvas(6131, 256, EARTHS.humus),
  "stone-clod": () => paintClodCanvas(7243, 256, EARTHS.stone),
  "rich-clod": () => paintClodCanvas(8353, 256, EARTHS.rich),
  // The skins of the balls of the ball rollers.
  "roll-ball-1": () => paintRollBall(9811, 0),
  "roll-ball-2": () => paintRollBall(9833, 1),
  "roll-ball-3": () => paintRollBall(9851, 2),
  // The hexagons of the walls of the wasp queen: whole, torn, and almost gone.
  "paper-hex-1": () => paintPaperHex(0),
  "paper-hex-2": () => paintPaperHex(1),
  "paper-hex-3": () => paintPaperHex(2),
  // The Iron Woodlouse: its plates of steel, the soft ones after its moult, their cracks, its belly, the skins of its ball,
  // a plate that flies, and its two old shells.
  "iron-plate": () => paintIronPlate("plate", false),
  "iron-head": () => paintIronPlate("head", false),
  "iron-tail": () => paintIronPlate("tail", false),
  "iron-plate-pale": () => paintIronPlate("plate", true),
  "iron-head-pale": () => paintIronPlate("head", true),
  "iron-tail-pale": () => paintIronPlate("tail", true),
  "iron-cracks-1": () => paintIronCracks(1),
  "iron-cracks-2": () => paintIronCracks(2),
  "iron-cracks-3": () => paintIronCracks(3),
  "iron-belly": paintIronBelly,
  "iron-ball-cold": () => paintIronBall("cold"),
  "iron-ball-warm": () => paintIronBall("warm"),
  "iron-ball-hot": () => paintIronBall("hot"),
  "iron-disc": paintIronDisc,
  "iron-husk-front": () => paintIronHusk(false),
  "iron-husk-back": () => paintIronHusk(true),
  // The crown cork and the bag of chips of the Cockroach King.
  "roach-crown": paintCrownCork,
  "roach-cloak": paintCloak,
  // The wings of the Atlas Moth: whole and torn, right and left, and the snake head at the tip of its fore wings.
  "atlas-fore-right": () => paintWing("fore", 1, false),
  "atlas-fore-left": () => paintWing("fore", -1, false),
  "atlas-fore-torn-right": () => paintWing("fore", 1, true),
  "atlas-fore-torn-left": () => paintWing("fore", -1, true),
  "atlas-hind-right": () => paintWing("hind", 1, false),
  "atlas-hind-left": () => paintWing("hind", -1, false),
  "atlas-hind-torn-right": () => paintWing("hind", 1, true),
  "atlas-hind-torn-left": () => paintWing("hind", -1, true),
  "atlas-cobra": paintCobraHead,
  // The violet wings of the Black Biker, the old post of the fence (its two halves, whole and worn) and a gnawed hole.
  "biker-fore-right": () => paintBikerWing("fore", 1),
  "biker-fore-left": () => paintBikerWing("fore", -1),
  "biker-hind-right": () => paintBikerWing("hind", 1),
  "biker-hind-left": () => paintBikerWing("hind", -1),
  "biker-post-right": () => paintBikerPost(1, false),
  "biker-post-left": () => paintBikerPost(-1, false),
  "biker-post-worn-right": () => paintBikerPost(1, true),
  "biker-post-worn-left": () => paintBikerPost(-1, true),
  "biker-hole": paintBikerHole,
  "biker-back": paintBikerBack,
  "biker-tank": paintBikerTank,
  "biker-forehead": paintBikerForehead,
  // The amber glass of the Blind Watchman, and the crystals of his hall.
  "watchman-shell": paintWatchmanShell,
  "watchman-belly": paintWatchmanBelly,
  "watchman-neck": paintWatchmanNeck,
  "watchman-head": paintWatchmanHead,
  "watchman-brow-right": () => paintWatchmanBrow(1),
  "watchman-brow-left": () => paintWatchmanBrow(-1),
  watchcrystal: paintWatchCrystal,
  "watchcrystal-stump": paintWatchStump,
  // The clear wings of the Diva: with gold veins, and pale green after her moult.
  "diva-fore-right": () => paintDivaWing("fore", 1, false),
  "diva-fore-left": () => paintDivaWing("fore", -1, false),
  "diva-fore-pale-right": () => paintDivaWing("fore", 1, true),
  "diva-fore-pale-left": () => paintDivaWing("fore", -1, true),
  "diva-hind-right": () => paintDivaWing("hind", 1, false),
  "diva-hind-left": () => paintDivaWing("hind", -1, false),
  "diva-hind-pale-right": () => paintDivaWing("hind", 1, true),
  "diva-hind-pale-left": () => paintDivaWing("hind", -1, true),
  // The Drillmaster: his amber wings, his dusty back, the rings of his long tube, and his helmet of nutshell.
  "drill-fore-right": () => paintDrillWing("fore", 1),
  "drill-fore-left": () => paintDrillWing("fore", -1),
  "drill-hind-right": () => paintDrillWing("hind", 1),
  "drill-hind-left": () => paintDrillWing("hind", -1),
  "drill-back": paintDrillBack,
  "drill-tube": paintDrillTube,
  "drill-helmet": paintDrillHelmet,
  "drill-log-shade": paintDrillLogShade,
  // The Green Knight: the plates of his armor in three states, his wing covers, his sword, his crest and his shield.
  "knight-helm-0": () => paintKnightPlate("helm", 0),
  "knight-helm-1": () => paintKnightPlate("helm", 1),
  "knight-helm-2": () => paintKnightPlate("helm", 2),
  "knight-collar-0": () => paintKnightPlate("collar", 0),
  "knight-collar-1": () => paintKnightPlate("collar", 1),
  "knight-collar-2": () => paintKnightPlate("collar", 2),
  "knight-right-0": () => paintKnightPlate("right", 0),
  "knight-right-1": () => paintKnightPlate("right", 1),
  "knight-right-2": () => paintKnightPlate("right", 2),
  "knight-left-0": () => paintKnightPlate("left", 0),
  "knight-left-1": () => paintKnightPlate("left", 1),
  "knight-left-2": () => paintKnightPlate("left", 2),
  "knight-croup-0": () => paintKnightPlate("croup", 0),
  "knight-croup-1": () => paintKnightPlate("croup", 1),
  "knight-croup-2": () => paintKnightPlate("croup", 2),
  "knight-wing-right": () => paintKnightWing(1),
  "knight-wing-left": () => paintKnightWing(-1),
  "knight-sword": paintKnightSword,
  "knight-crest": paintKnightCrest,
  // The Thorn King: the fur around his body, his face, his belly, and what sticks on his back.
  "thorn-skirt": paintThornSkirt,
  "thorn-face": paintThornFace,
  "thorn-belly": paintThornBelly,
  "thorn-apple": paintThornApple,
  "thorn-leaf-red": () => paintThornLeaf(0),
  "thorn-leaf-brown": () => paintThornLeaf(1),
  "knight-shield-0": () => paintKnightShield(0),
  "knight-shield-1": () => paintKnightShield(1),
  "knight-shield-2": () => paintKnightShield(2),
  // The Count: his wings (the back and the inside, whole and torn), his closed cape, his ears, his fur and his face, and the
  // wings of the small bats and of the herald moths.
  "count-arm-back-whole-right": () => paintCountWing("arm", "back", false, 1),
  "count-arm-back-whole-left": () => paintCountWing("arm", "back", false, -1),
  "count-arm-back-torn-right": () => paintCountWing("arm", "back", true, 1),
  "count-arm-back-torn-left": () => paintCountWing("arm", "back", true, -1),
  "count-arm-cape-whole-right": () => paintCountWing("arm", "cape", false, 1),
  "count-arm-cape-whole-left": () => paintCountWing("arm", "cape", false, -1),
  "count-arm-cape-torn-right": () => paintCountWing("arm", "cape", true, 1),
  "count-arm-cape-torn-left": () => paintCountWing("arm", "cape", true, -1),
  "count-hand-back-whole-right": () => paintCountWing("hand", "back", false, 1),
  "count-hand-back-whole-left": () => paintCountWing("hand", "back", false, -1),
  "count-hand-back-torn-right": () => paintCountWing("hand", "back", true, 1),
  "count-hand-back-torn-left": () => paintCountWing("hand", "back", true, -1),
  "count-hand-cape-whole-right": () => paintCountWing("hand", "cape", false, 1),
  "count-hand-cape-whole-left": () => paintCountWing("hand", "cape", false, -1),
  "count-hand-cape-torn-right": () => paintCountWing("hand", "cape", true, 1),
  "count-hand-cape-torn-left": () => paintCountWing("hand", "cape", true, -1),
  "count-wrap-right": () => paintCountWrap(1),
  "count-wrap-left": () => paintCountWrap(-1),
  "count-ear-right": () => paintCountEar(1),
  "count-ear-left": () => paintCountEar(-1),
  "count-back": paintCountBack,
  "count-face": paintCountFace,
  "countbat-wing-right": () => paintCountBatWing(1),
  "countbat-wing-left": () => paintCountBatWing(-1),
  "countmoth-wing-right": () => paintCountMothWing(1),
  "countmoth-wing-left": () => paintCountMothWing(-1),
  // The Great Weaver: her back, her head part, the pieces of her legs, the young on her back, and all that she throws.
  "weaver-back": paintWeaverBack,
  "weaver-chest": paintWeaverChest,
  "weaver-femur": () => paintWeaverLeg("femur"),
  "weaver-tibia": () => paintWeaverLeg("tibia"),
  "weaver-tarsus": () => paintWeaverLeg("tarsus"),
  "weaver-riders-0": () => paintWeaverRiders(0),
  "weaver-riders-1": () => paintWeaverRiders(1),
  "weaver-net": paintWeaverNet,
  "weaver-cocoon": paintWeaverCocoon,
  weaverling: paintWeaverling,
  "weaverling-legs-0": () => paintWeaverlingLegs(0),
  "weaverling-legs-1": () => paintWeaverlingLegs(1),
  // The Fog Crow: her body, her wings, her head from above and from both sides, her beak, and her shiny things.
  "crow-tail": paintCrowTail,
  "crow-back": paintCrowBack,
  "crow-bare": paintCrowBare,
  "crow-head": paintCrowHeadTop,
  "crow-iris": paintCrowIris,
  "crow-lid-right": () => paintCrowLid(1),
  "crow-lid-left": () => paintCrowLid(-1),
  "crow-wing-right": () => paintCrowWing(1),
  "crow-wing-left": () => paintCrowWing(-1),
  "crow-arm-right": () => paintCrowArm(1),
  "crow-arm-left": () => paintCrowArm(-1),
  "crow-hand-right": () => paintCrowHand(1),
  "crow-hand-left": () => paintCrowHand(-1),
  "crow-side-right": () => paintCrowHeadSide(1),
  "crow-side-left": () => paintCrowHeadSide(-1),
  "crow-upper-right": () => paintCrowUpper(1),
  "crow-upper-left": () => paintCrowUpper(-1),
  "crow-lower-right": () => paintCrowLower(1),
  "crow-lower-left": () => paintCrowLower(-1),
  "crow-thing-cap": () => paintCrowThing("cap"),
  "crow-thing-coin": () => paintCrowThing("coin"),
  "crow-thing-key": () => paintCrowThing("key"),
  "crow-thing-mirror": () => paintCrowThing("mirror"),
};

/** The pictures that the field shows much smaller than they are: without smaller copies (mipmaps), they flicker. */
const SHRUNK: ReadonlySet<PictureName> = new Set([
  "admiral-wing-right",
  "admiral-wing-left",
  "frost-wing-right",
  "frost-wing-left",
  "roll-ball-1",
  "roll-ball-2",
  "roll-ball-3",
  "iron-ball-cold",
  "iron-ball-warm",
  "iron-ball-hot",
  "iron-plate",
  "iron-head",
  "iron-tail",
  "weaver-back",
  "weaver-chest",
  "weaver-femur",
  "weaver-tibia",
  "weaver-tarsus",
  "weaver-riders-0",
  "weaver-riders-1",
]);

/** Each picture is painted one time: all figures share its texture, as they share their shapes. */
const textures = new Map<PictureName, CanvasTexture>();

/** The texture of a picture. The first call paints it. */
export function pictureTexture(name: PictureName): CanvasTexture {
  let texture = textures.get(name);
  if (texture === undefined) {
    texture = new CanvasTexture(PAINTERS[name]());
    texture.colorSpace = SRGBColorSpace;
    if (!SHRUNK.has(name)) {
      // The field shows the picture at about its own size: it needs no smaller copies (mipmaps).
      texture.generateMipmaps = false;
      texture.minFilter = LinearFilter;
    }
    textures.set(name, texture);
  }
  return texture;
}
