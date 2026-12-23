import {
  BLOCK_KINDS,
  roomOf,
  type AntGroup,
  type BlockEntry,
  type BlockFormation,
  type BlockKind,
  type EnemyKindName,
} from "../content/enemies.ts";
import { GROUP_OF, type Wave } from "../content/waves.ts";
import { SIDE_FIELD } from "./field.ts";
import { extentOf } from "./formations.ts";

/**
 * The level from the side (chapter 7): Seven is at the left, and the enemies come from the right. The sim stays as it
 * is: Seven flies at the bottom of the field `SIDE_FIELD`, and the enemies come from its top. Only the camera and the
 * controls turn (see "The level from the side" in `DESIGN.md`). This file fits a normal wave into the narrow and deep
 * field.
 */

/**
 * The kinds of enemies that can come in a level from the side. Such a kind has no fixed edge of the field in its code:
 * it reads `state.field` (or the `view` of its block). A test plays each kind on the side field. A new kind joins the
 * list when it passes this test.
 */
export const SIDE_KINDS = [
  "ant",
  "fireant",
  "carpenter",
  "woodant",
  "kamikaze",
  "hoverfly",
  "mosquito",
  "anopheles",
  "housefly",
  "damselfly",
  "nest",
  "wasp",
  "hornet",
  "locust",
] as const satisfies EnemyKindName[];
export type SideKind = (typeof SIDE_KINDS)[number];

/** The groups of a wave of these kinds. */
const SIDE_GROUPS: ReadonlySet<string> = new Set(SIDE_KINDS.map((kind) => GROUP_OF[kind]));

/** True if all enemies of this wave can come in a level from the side. */
export function canPlaySide(wave: Wave): boolean {
  return Object.keys(wave).every((key) => SIDE_GROUPS.has(key));
}

/**
 * The ways in that work in the deep field. The other ones are flat shapes over the whole width of the wide field, or their
 * members fly through each other in the narrow field: a similar way comes for them.
 */
const ENTRY_FOR: Partial<Record<BlockEntry, BlockEntry>> = {
  burst: "heart",
  fountain: "pincer",
  eight: "helix",
  carousel: "spiral",
  braid: "zigzag",
  curls: "snake",
  surface: "rain",
  whirlpool: "helix",
  skipping: "sides",
};

/**
 * A formation that is too wide for the narrow field with its number of members gets the first one of these that fits. The
 * last one, the plain block, always fits.
 */
const FORMATIONS_FOR: Partial<Record<BlockFormation, readonly BlockFormation[]>> = {
  ring: ["squads"],
  wheels: ["squads", "ring"],
  squads: ["wheels", "ring"],
  coil: ["squads", "ring"],
  windmill: ["wheels", "squads"],
  daisy: ["squads", "ring"],
  chevrons: ["wedge"],
  hourglass: ["wings"],
  lily: ["ring", "squads"],
  fish: ["wedge"],
  paperboat: ["pillars"],
};

/** The way in of a block in a level from the side. */
export const sideEntryOf = (entry: BlockEntry): BlockEntry => ENTRY_FOR[entry] ?? entry;

/** The numbers of the side field for the waves. */
const SIDE = {
  /** A block is at most this wide, from body to body: then it still has room to move to its sides. */
  widest: 640,
  /** A formation of another shape is at most this wide, and it stays over this height: else another one comes for it. */
  shape: { widest: 770, lowest: -560 },
  /** Two places of a row are at most this far apart. */
  spacing: 110,
  /** The groups are this many times as far from the top as in a normal level: they come nearer to Seven. */
  lower: 1.4,
  /** The way in is longer than in a normal level: it takes a little more time, and the members fly faster. */
  entry: 1.05,
  /** The gap between two blocks of a wave. */
  gap: 20,
};

/** The height of a group in the side field. */
const lowered = (top: number): number => SIDE_FIELD.top - (SIDE_FIELD.top - top) * SIDE.lower;

/** The columns and the rows for about `count` members, at most `most` columns: as near to the count as possible. */
function gridFor(count: number, most: number): { columns: number; rows: number } {
  let best = { columns: 1, rows: count };
  let least = Infinity;
  for (let columns = Math.min(most, count); columns >= Math.max(most - 1, 1); columns--) {
    const rows = Math.max(Math.round(count / columns), 1);
    const off = Math.abs(columns * rows - count);
    if (off >= least) continue;
    least = off;
    best = { columns, rows };
  }
  return best;
}

/** A block of a kind in the side field: fewer columns, more rows. `under`: it stays under this height. */
function sideBlock(block: AntGroup, kind: BlockKind, under: number): AntGroup {
  const room = roomOf(kind);
  const spacingX = Math.max(Math.min(block.spacingX, SIDE.spacing), room);
  const most = Math.max(Math.floor((SIDE.widest - room) / spacingX) + 1, 1);
  const fitted: AntGroup = {
    ...block,
    ...gridFor(block.columns * block.rows, most),
    spacingX,
    top: Math.min(lowered(block.top), under - room / 2),
    entrySeconds: block.entrySeconds * SIDE.entry,
    entry: sideEntryOf(block.entry),
    view: "side",
  };
  for (const formation of [block.formation, ...(FORMATIONS_FOR[block.formation] ?? [])]) {
    const shaped = { ...fitted, formation };
    if (fits(shaped, kind)) return shaped;
  }
  return { ...fitted, formation: "block" };
}

/** True if the shape of a block has room in the side field. */
function fits(block: AntGroup, kind: BlockKind): boolean {
  const { halfWidth, margin, lowest } = extentOf(block, kind);
  return 2 * (halfWidth + margin) <= SIDE.shape.widest && lowest >= SIDE.shape.lowest;
}

/** The blocks of a wave with their kinds, the highest one first. */
function blocksOf(wave: Wave): { kind: BlockKind; block: AntGroup }[] {
  return BLOCK_KINDS.flatMap((kind) => {
    const block = wave[GROUP_OF[kind]];
    return block === undefined ? [] : [{ kind, block }];
  }).toSorted((one, other) => other.block.top - one.block.top);
}

/** A wave of a normal level, fitted into the side field. A wave that is fitted already stays. */
export function sideWave(wave: Wave): Wave {
  const fitted: Wave = { ...wave };
  let under = Infinity;
  for (const { kind, block } of blocksOf(wave)) {
    if (block.view === "side") return wave;
    const own = sideBlock(block, kind, under);
    fitted[GROUP_OF[kind]] = own;
    under = extentOf(own, kind).lowest - roomOf(kind) / 2 - SIDE.gap;
  }
  const { mosquitoes, anopheles, houseflies, damselflies, wasps, hornets } = wave;
  if (mosquitoes !== undefined) fitted.mosquitoes = { ...mosquitoes, top: lowered(mosquitoes.top) };
  if (anopheles !== undefined) fitted.anopheles = { ...anopheles, top: lowered(anopheles.top) };
  if (hornets !== undefined) fitted.hornets = { ...hornets, top: lowered(hornets.top) };
  if (wasps !== undefined) fitted.wasps = { ...wasps, top: lowered(wasps.top) };
  if (houseflies !== undefined) fitted.houseflies = { ...houseflies };
  if (damselflies !== undefined) fitted.damselflies = { ...damselflies };
  return fitted;
}
