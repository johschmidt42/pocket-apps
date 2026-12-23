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
import { paintDivaWing } from "./diva-painter.ts";
import { paintRollBall } from "./roll-ball-painter.ts";

/** The painter of each picture that a figure can show (`PictureShape` and `GlobeShape` in `models/model.ts`). */
const PAINTERS: Record<PictureName, () => HTMLCanvasElement> = {
  "caterpillar-perch": paintPerch,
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
  // The clear wings of the Diva: with gold veins, and pale green after her moult.
  "diva-fore-right": () => paintDivaWing("fore", 1, false),
  "diva-fore-left": () => paintDivaWing("fore", -1, false),
  "diva-fore-pale-right": () => paintDivaWing("fore", 1, true),
  "diva-fore-pale-left": () => paintDivaWing("fore", -1, true),
  "diva-hind-right": () => paintDivaWing("hind", 1, false),
  "diva-hind-left": () => paintDivaWing("hind", -1, false),
  "diva-hind-pale-right": () => paintDivaWing("hind", 1, true),
  "diva-hind-pale-left": () => paintDivaWing("hind", -1, true),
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
  "knight-shield-0": () => paintKnightShield(0),
  "knight-shield-1": () => paintKnightShield(1),
  "knight-shield-2": () => paintKnightShield(2),
};

/** The pictures that the field shows much smaller than they are: without smaller copies (mipmaps), they flicker. */
const SHRUNK: ReadonlySet<PictureName> = new Set([
  "roll-ball-1",
  "roll-ball-2",
  "roll-ball-3",
  "iron-ball-cold",
  "iron-ball-warm",
  "iron-ball-hot",
  "iron-plate",
  "iron-head",
  "iron-tail",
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
