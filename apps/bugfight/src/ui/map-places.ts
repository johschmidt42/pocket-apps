import type { CampaignLevel, LevelId } from "../content/campaign.ts";

/**
 * The places of the levels on the map of their part (the user's wish, 2026-12-12: "the steps of a chapter as a snake;
 * each mini boss is a curve and can be larger; the end boss is very large, in the middle or so"). The path of a part
 * winds from its first level at the top left around the map to its end boss in the middle.
 *
 * `x` and `y` are the middle of the place in hundredths of the width of the field (the field is 100 wide and 56.25
 * high): the path uses them. `place` says the same as Tailwind classes, for the button of the level. (The rules allow
 * no inline styles and no class names that the code builds.) A test checks that both agree.
 */
export type MapPlace = { x: number; y: number; place: string; size: MapSize };

/** The size of a level on the map: a step of the path, a mini boss in its curve, the end boss of the part. */
export type MapSize = "step" | "mini" | "end";

export const MAP_PLACES: Record<LevelId, MapPlace> = {
  // The tutorial: a small snake, with the big caterpillar in the middle.
  "first-wings": { x: 22, y: 19, place: "top-[19cqw] left-[22cqw]", size: "step" },
  toolbox: { x: 40, y: 15, place: "top-[15cqw] left-[40cqw]", size: "step" },
  rain: { x: 58, y: 17.5, place: "top-[17.5cqw] left-[58cqw]", size: "step" },
  workshop: { x: 73, y: 27, place: "top-[27cqw] left-[73cqw]", size: "step" },
  "mini-boss": { x: 50, y: 32, place: "top-[32cqw] left-[50cqw]", size: "end" },
  // Chapter 1: along the top to the bullet ant in the right curve, back along the bottom to the seed cracker in the
  // left curve, then through the middle to the queen.
  "fork-workshop": { x: 18, y: 15, place: "top-[15cqw] left-[18cqw]", size: "step" },
  "nest-entrance": { x: 35, y: 17.5, place: "top-[17.5cqw] left-[35cqw]", size: "step" },
  tunnels: { x: 52, y: 15, place: "top-[15cqw] left-[52cqw]", size: "step" },
  "nuptial-flight": { x: 69, y: 17, place: "top-[17cqw] left-[69cqw]", size: "step" },
  "bullet-ant": { x: 85, y: 26, place: "top-[26cqw] left-[85cqw]", size: "mini" },
  "nest-workshop": { x: 71, y: 37, place: "top-[37cqw] left-[71cqw]", size: "step" },
  storerooms: { x: 56, y: 39, place: "top-[39cqw] left-[56cqw]", size: "step" },
  "honey-chamber": { x: 40, y: 37, place: "top-[37cqw] left-[40cqw]", size: "step" },
  "fungus-garden": { x: 25, y: 39, place: "top-[39cqw] left-[25cqw]", size: "step" },
  "seed-cracker": { x: 12, y: 28, place: "top-[28cqw] left-[12cqw]", size: "mini" },
  "cracker-workshop": { x: 21.5, y: 25.5, place: "top-[25.5cqw] left-[21.5cqw]", size: "step" },
  "crumbling-roof": { x: 29, y: 28.5, place: "top-[28.5cqw] left-[29cqw]", size: "step" },
  flood: { x: 36.5, y: 25.5, place: "top-[25.5cqw] left-[36.5cqw]", size: "step" },
  "brood-chambers": { x: 44, y: 28.5, place: "top-[28.5cqw] left-[44cqw]", size: "step" },
  "queen-workshop": { x: 51.5, y: 25.5, place: "top-[25.5cqw] left-[51.5cqw]", size: "step" },
  queen: { x: 64.5, y: 27, place: "top-[27cqw] left-[64.5cqw]", size: "end" },
  // Chapter 2: the other way around. Along the bottom to the giant leafcutter in the right curve, back along the top to
  // the giant centipede in the left curve, then down to the stag beetle in the middle.
  "barrel-workshop": { x: 14, y: 38, place: "top-[38cqw] left-[14cqw]", size: "step" },
  "forest-edge": { x: 27, y: 36, place: "top-[36cqw] left-[27cqw]", size: "step" },
  "dead-wood": { x: 40, y: 38.5, place: "top-[38.5cqw] left-[40cqw]", size: "step" },
  puffballs: { x: 53, y: 36, place: "top-[36cqw] left-[53cqw]", size: "step" },
  "leaf-road": { x: 66, y: 38, place: "top-[38cqw] left-[66cqw]", size: "step" },
  "giant-leafcutter": { x: 83, y: 30, place: "top-[30cqw] left-[83cqw]", size: "mini" },
  "leafcutter-workshop": { x: 75, y: 18, place: "top-[18cqw] left-[75cqw]", size: "step" },
  "mushroom-glade": { x: 61, y: 15, place: "top-[15cqw] left-[61cqw]", size: "step" },
  "egg-thieves": { x: 47, y: 16, place: "top-[16cqw] left-[47cqw]", size: "step" },
  "spider-thicket": { x: 33, y: 14.5, place: "top-[14.5cqw] left-[33cqw]", size: "step" },
  "giant-centipede": { x: 18, y: 16.5, place: "top-[16.5cqw] left-[18cqw]", size: "mini" },
  "old-oak": { x: 14.5, y: 27.5, place: "top-[27.5cqw] left-[14.5cqw]", size: "step" },
  "beetle-workshop": { x: 26, y: 27, place: "top-[27cqw] left-[26cqw]", size: "step" },
  "stag-beetle": { x: 43, y: 27, place: "top-[27cqw] left-[43cqw]", size: "end" },
};

/**
 * Each size of a place: its diameter in hundredths of the width of the field, and the same as Tailwind classes (as
 * `place`; a test checks that both agree).
 */
export const MAP_SIZES: Record<MapSize, { diameter: number; classes: string }> = {
  step: { diameter: 5, classes: "size-[5cqw] text-[2.1cqw]" },
  mini: { diameter: 8, classes: "size-[8cqw]" },
  end: { diameter: 13, classes: "size-[13cqw]" },
};

/**
 * The step of the path from one level to the next, as the `d` of an SVG path: a smooth curve through the places
 * (Catmull-Rom). `places` are all places of the part, `index` is the level where the step starts.
 */
export function pathStep(places: readonly Pick<MapPlace, "x" | "y">[], index: number): string {
  const from = places[index];
  const to = places[index + 1];
  if (from === undefined || to === undefined) return "";
  const before = places[index - 1] ?? from;
  const after = places[index + 2] ?? to;
  const point = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  const first = point(from.x + (to.x - before.x) / 6, from.y + (to.y - before.y) / 6);
  const second = point(to.x - (after.x - from.x) / 6, to.y - (after.y - from.y) / 6);
  return `M ${point(from.x, from.y)} C ${first}, ${second}, ${point(to.x, to.y)}`;
}

/**
 * The level in the fog: the first one that the player cannot play yet. An old save game can have won levels after it:
 * new levels came between its levels.
 */
export function fogOf(levels: CampaignLevel[], open: CampaignLevel[]): CampaignLevel | undefined {
  return levels.find((level) => !open.includes(level));
}

/**
 * The steps of the path that the map shows: between two open levels (`known`), and the one from an open level into the
 * fog. `index` is the level where the step starts.
 */
export function shownSteps(
  levels: CampaignLevel[],
  open: CampaignLevel[],
): { id: LevelId; index: number; known: boolean }[] {
  const fog = fogOf(levels, open);
  return levels.flatMap((level, index) => {
    const to = levels[index + 1];
    if (to === undefined || !open.includes(level)) return [];
    return open.includes(to) || to === fog ? [{ id: level.id, index, known: to !== fog }] : [];
  });
}
