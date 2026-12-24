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
  // The tutorial: a snake around the old tree of its painted map (`MAP_PICTURES`). The first lesson is at the daisies
  // at the top left (Seven flies from flower to flower), the second one on the lawn under them. The path goes behind
  // the trunk, under its branches, to the rain at the puddles, down to the workshop on the lawn at the right, and back
  // to the big caterpillar at the foot of the tree: it lives in the tree.
  "first-wings": { x: 17, y: 17.5, place: "top-[17.5cqw] left-[17cqw]", size: "step" },
  toolbox: { x: 24.5, y: 29, place: "top-[29cqw] left-[24.5cqw]", size: "step" },
  rain: { x: 80, y: 25, place: "top-[25cqw] left-[80cqw]", size: "step" },
  workshop: { x: 80, y: 36, place: "top-[36cqw] left-[80cqw]", size: "step" },
  "mini-boss": { x: 50, y: 38, place: "top-[38cqw] left-[50cqw]", size: "end" },
  // Chapter 1: on the places of its painted map (`MAP_PICTURES`). Along the top from the trails over the brook to the
  // bullet ant in front of the tunnel at the right, back along the bottom past the store with the honey to the seed
  // cracker at the seeds in the left curve, then through the middle: the fungus garden, the puddle of the brook, the
  // brood, and the queen in front of the mouth of her hill.
  "fork-workshop": { x: 15, y: 16, place: "top-[16cqw] left-[15cqw]", size: "step" },
  "nest-entrance": { x: 30, y: 18, place: "top-[18cqw] left-[30cqw]", size: "step" },
  tunnels: { x: 45, y: 17, place: "top-[17cqw] left-[45cqw]", size: "step" },
  "nuptial-flight": { x: 60, y: 15, place: "top-[15cqw] left-[60cqw]", size: "step" },
  "bullet-ant": { x: 84, y: 19, place: "top-[19cqw] left-[84cqw]", size: "mini" },
  "nest-workshop": { x: 80, y: 38, place: "top-[38cqw] left-[80cqw]", size: "step" },
  storerooms: { x: 62, y: 39, place: "top-[39cqw] left-[62cqw]", size: "step" },
  "honey-chamber": { x: 47, y: 41, place: "top-[41cqw] left-[47cqw]", size: "step" },
  "fungus-garden": { x: 29, y: 38.5, place: "top-[38.5cqw] left-[29cqw]", size: "step" },
  "seed-cracker": { x: 12, y: 27, place: "top-[27cqw] left-[12cqw]", size: "mini" },
  "cracker-workshop": { x: 21, y: 22, place: "top-[22cqw] left-[21cqw]", size: "step" },
  "crumbling-roof": { x: 27, y: 30, place: "top-[30cqw] left-[27cqw]", size: "step" },
  flood: { x: 34, y: 23.5, place: "top-[23.5cqw] left-[34cqw]", size: "step" },
  "brood-chambers": { x: 43, y: 28.5, place: "top-[28.5cqw] left-[43cqw]", size: "step" },
  "queen-workshop": { x: 53, y: 31, place: "top-[31cqw] left-[53cqw]", size: "step" },
  queen: { x: 71, y: 28.5, place: "top-[28.5cqw] left-[71cqw]", size: "end" },
  // Chapter 2: on the places of its painted map (`MAP_PICTURES`). Along the bottom from the meadow at the forest edge
  // over the dead wood and the puffballs, on the leaf road to the giant leafcutter at her mound in the right curve, back
  // along the top past the fairy ring and the thicket to the giant centipede at its stone in the left curve, then through
  // the leaf litter and over the roots to the stag beetle on the stump of the old oak.
  "barrel-workshop": { x: 14, y: 38, place: "top-[38cqw] left-[14cqw]", size: "step" },
  "forest-edge": { x: 28.5, y: 36, place: "top-[36cqw] left-[28.5cqw]", size: "step" },
  "dead-wood": { x: 43, y: 38.5, place: "top-[38.5cqw] left-[43cqw]", size: "step" },
  puffballs: { x: 57.5, y: 36, place: "top-[36cqw] left-[57.5cqw]", size: "step" },
  "leaf-road": { x: 70.5, y: 38.8, place: "top-[38.8cqw] left-[70.5cqw]", size: "step" },
  "giant-leafcutter": { x: 85, y: 28, place: "top-[28cqw] left-[85cqw]", size: "mini" },
  "leafcutter-workshop": { x: 72, y: 17, place: "top-[17cqw] left-[72cqw]", size: "step" },
  "mushroom-glade": { x: 56, y: 15, place: "top-[15cqw] left-[56cqw]", size: "step" },
  "egg-thieves": { x: 40.5, y: 17, place: "top-[17cqw] left-[40.5cqw]", size: "step" },
  "spider-thicket": { x: 25, y: 15, place: "top-[15cqw] left-[25cqw]", size: "step" },
  "giant-centipede": { x: 12, y: 27, place: "top-[27cqw] left-[12cqw]", size: "mini" },
  "centipede-workshop": { x: 21.5, y: 28.5, place: "top-[28.5cqw] left-[21.5cqw]", size: "step" },
  "leaf-litter": { x: 29, y: 25.5, place: "top-[25.5cqw] left-[29cqw]", size: "step" },
  "ball-rollers": { x: 36.5, y: 28.5, place: "top-[28.5cqw] left-[36.5cqw]", size: "step" },
  "old-oak": { x: 44, y: 25.5, place: "top-[25.5cqw] left-[44cqw]", size: "step" },
  "beetle-workshop": { x: 51.5, y: 28.5, place: "top-[28.5cqw] left-[51.5cqw]", size: "step" },
  "stag-beetle": { x: 64.5, y: 27, place: "top-[27cqw] left-[64.5cqw]", size: "end" },
  // Chapter 3: on the places of its painted map (`MAP_PICTURES`). Along the bottom from the basket on the lawn over the
  // quilt, the fly swatter and the cake to the Lord of the Flies at the plates in the left curve, back along the top
  // past the melon, the grill and the popcorn to the harvestman on a second grill in the right curve, then through the
  // middle past the jars and the bottles, along the branch and behind the hanging nest to the wasp queen at its left.
  // Each place stands next to its thing, not on it: a circle hides what lies under it.
  "drum-workshop": { x: 83, y: 38, place: "top-[38cqw] left-[83cqw]", size: "step" },
  "picnic-lawn": { x: 72, y: 39, place: "top-[39cqw] left-[72cqw]", size: "step" },
  "picnic-blanket": { x: 54, y: 38.5, place: "top-[38.5cqw] left-[54cqw]", size: "step" },
  "fly-swatter": { x: 45, y: 37, place: "top-[37cqw] left-[45cqw]", size: "step" },
  "cream-cake": { x: 26, y: 38, place: "top-[38cqw] left-[26cqw]", size: "step" },
  "fly-lord": { x: 11.5, y: 34, place: "top-[34cqw] left-[11.5cqw]", size: "mini" },
  "fly-workshop": { x: 27, y: 14.5, place: "top-[14.5cqw] left-[27cqw]", size: "step" },
  melon: { x: 41, y: 13.5, place: "top-[13.5cqw] left-[41cqw]", size: "step" },
  grill: { x: 56.5, y: 17, place: "top-[17cqw] left-[56.5cqw]", size: "step" },
  popcorn: { x: 76.5, y: 15, place: "top-[15cqw] left-[76.5cqw]", size: "step" },
  harvestman: { x: 85, y: 27, place: "top-[27cqw] left-[85cqw]", size: "mini" },
  "harvestman-workshop": { x: 75.5, y: 28.5, place: "top-[28.5cqw] left-[75.5cqw]", size: "step" },
  "jam-jars": { x: 68, y: 25.5, place: "top-[25.5cqw] left-[68cqw]", size: "step" },
  "bottle-run": { x: 60.5, y: 28.5, place: "top-[28.5cqw] left-[60.5cqw]", size: "step" },
  "paper-nest": { x: 51.5, y: 25, place: "top-[25cqw] left-[51.5cqw]", size: "step" },
  "wasp-workshop": { x: 45.5, y: 28.5, place: "top-[28.5cqw] left-[45.5cqw]", size: "step" },
  "wasp-queen": { x: 25, y: 26.5, place: "top-[26.5cqw] left-[25cqw]", size: "end" },
  // Chapter 4: chapter 3 turned over. Along the top to the Emperor Dragonfly in the left curve, back along the bottom to
  // the Master Builder in the right curve, then through the middle to the giant mosquito.
  "coating-workshop": { x: 83, y: 15.5, place: "top-[15.5cqw] left-[83cqw]", size: "step" },
  "misty-shore": { x: 68.5, y: 17.5, place: "top-[17.5cqw] left-[68.5cqw]", size: "step" },
  reeds: { x: 54, y: 15, place: "top-[15cqw] left-[54cqw]", size: "step" },
  frog: { x: 39.5, y: 17.5, place: "top-[17.5cqw] left-[39.5cqw]", size: "step" },
  "water-lilies": { x: 26, y: 15.5, place: "top-[15.5cqw] left-[26cqw]", size: "step" },
  "emperor-dragonfly": { x: 12, y: 25.5, place: "top-[25.5cqw] left-[12cqw]", size: "mini" },
  "dragonfly-workshop": { x: 24, y: 38.5, place: "top-[38.5cqw] left-[24cqw]", size: "step" },
  "before-storm": { x: 41, y: 38.5, place: "top-[38.5cqw] left-[41cqw]", size: "step" },
  thunderstorm: { x: 56.5, y: 36.5, place: "top-[36.5cqw] left-[56.5cqw]", size: "step" },
  "wild-brook": { x: 72, y: 38.5, place: "top-[38.5cqw] left-[72cqw]", size: "step" },
  "master-builder": { x: 85, y: 26.5, place: "top-[26.5cqw] left-[85cqw]", size: "mini" },
  "builder-workshop": { x: 76, y: 23, place: "top-[23cqw] left-[76cqw]", size: "step" },
  "day-dance": { x: 72, y: 29.5, place: "top-[29.5cqw] left-[72cqw]", size: "step" },
  "water-pearl": { x: 60.5, y: 25, place: "top-[25cqw] left-[60.5cqw]", size: "step" },
  "black-water": { x: 53, y: 28, place: "top-[28cqw] left-[53cqw]", size: "step" },
  "mosquito-workshop": { x: 45.5, y: 25, place: "top-[25cqw] left-[45.5cqw]", size: "step" },
  "giant-mosquito": { x: 26.5, y: 27.5, place: "top-[27.5cqw] left-[26.5cqw]", size: "end" },
  // Chapter 5: the way goes down. Along the top to the Deathwatch in the right curve, back through the middle to the
  // Cockroach King in the left curve, then along the bottom to the Iron Woodlouse in the middle of the old well (the user, 2026-12-22).
  "attachment-workshop": { x: 16, y: 15.5, place: "top-[15.5cqw] left-[16cqw]", size: "step" },
  "cellar-stairs": { x: 31, y: 17.5, place: "top-[17.5cqw] left-[31cqw]", size: "step" },
  pantry: { x: 46, y: 15, place: "top-[15cqw] left-[46cqw]", size: "step" },
  mousetraps: { x: 61, y: 17.5, place: "top-[17.5cqw] left-[61cqw]", size: "step" },
  "wine-cellar": { x: 74.5, y: 15.5, place: "top-[15.5cqw] left-[74.5cqw]", size: "step" },
  deathwatch: { x: 86, y: 23, place: "top-[23cqw] left-[86cqw]", size: "mini" },
  "deathwatch-workshop": { x: 75, y: 23.5, place: "top-[23.5cqw] left-[75cqw]", size: "step" },
  "coal-cellar": { x: 62, y: 24.5, place: "top-[24.5cqw] left-[62cqw]", size: "step" },
  "coal-chute": { x: 49, y: 25.5, place: "top-[25.5cqw] left-[49cqw]", size: "step" },
  "boiler-room": { x: 31, y: 24.5, place: "top-[24.5cqw] left-[31cqw]", size: "step" },
  "roach-king": { x: 14, y: 28, place: "top-[28cqw] left-[14cqw]", size: "mini" },
  "roach-workshop": { x: 22.5, y: 36.5, place: "top-[36.5cqw] left-[22.5cqw]", size: "step" },
  "old-drain": { x: 31.5, y: 34.5, place: "top-[34.5cqw] left-[31.5cqw]", size: "step" },
  candlelight: { x: 40.5, y: 37, place: "top-[37cqw] left-[40.5cqw]", size: "step" },
  "old-vault": { x: 49.5, y: 34.5, place: "top-[34.5cqw] left-[49.5cqw]", size: "step" },
  "woodlouse-workshop": { x: 57.5, y: 37, place: "top-[37cqw] left-[57.5cqw]", size: "step" },
  "iron-woodlouse": { x: 85, y: 41, place: "top-[41cqw] left-[85cqw]", size: "end" },
  // Chapter 6: the greenhouse has no painted map yet. Its path is the snake of chapter 5: the same order of steps, mini
  // bosses and workshops.
  "potting-workshop": { x: 16, y: 15.5, place: "top-[15.5cqw] left-[16cqw]", size: "step" },
  "seed-trays": { x: 31, y: 17.5, place: "top-[17.5cqw] left-[31cqw]", size: "step" },
  "tomato-house": { x: 46, y: 15, place: "top-[15cqw] left-[46cqw]", size: "step" },
  "pest-control": { x: 61, y: 17.5, place: "top-[17.5cqw] left-[61cqw]", size: "step" },
  "orchid-house": { x: 74.5, y: 15.5, place: "top-[15.5cqw] left-[74.5cqw]", size: "step" },
  "walking-leaf": { x: 86, y: 23, place: "top-[23cqw] left-[86cqw]", size: "mini" },
  "leaf-workshop": { x: 75, y: 23.5, place: "top-[23.5cqw] left-[75cqw]", size: "step" },
  "cactus-house": { x: 62, y: 24.5, place: "top-[24.5cqw] left-[62cqw]", size: "step" },
  "midday-heat": { x: 49, y: 25.5, place: "top-[25.5cqw] left-[49cqw]", size: "step" },
  "palm-house": { x: 31, y: 24.5, place: "top-[24.5cqw] left-[31cqw]", size: "step" },
  "atlas-moth": { x: 14, y: 28, place: "top-[28cqw] left-[14cqw]", size: "mini" },
  "moth-workshop": { x: 22.5, y: 36.5, place: "top-[36.5cqw] left-[22.5cqw]", size: "step" },
  "bog-bench": { x: 31.5, y: 34.5, place: "top-[34.5cqw] left-[31.5cqw]", size: "step" },
  "feeding-time": { x: 40.5, y: 37, place: "top-[37cqw] left-[40.5cqw]", size: "step" },
  jungle: { x: 49.5, y: 34.5, place: "top-[34.5cqw] left-[49.5cqw]", size: "step" },
  "mantis-workshop": { x: 57.5, y: 37, place: "top-[37cqw] left-[57.5cqw]", size: "step" },
  "praying-mantis": { x: 78, y: 35.4, place: "top-[35.4cqw] left-[78cqw]", size: "end" },
  // Chapter 7: no painted map yet. The snake of chapter 6 from right to left.
  "field-workshop": { x: 84, y: 15.5, place: "top-[15.5cqw] left-[84cqw]", size: "step" },
  "morning-dew": { x: 69, y: 17.5, place: "top-[17.5cqw] left-[69cqw]", size: "step" },
  "long-rows": { x: 54, y: 15, place: "top-[15cqw] left-[54cqw]", size: "step" },
  "the-harvester": { x: 39, y: 17.5, place: "top-[17.5cqw] left-[39cqw]", size: "step" },
  "big-blossoms": { x: 25.5, y: 15.5, place: "top-[15.5cqw] left-[25.5cqw]", size: "step" },
  diva: { x: 14, y: 23, place: "top-[23cqw] left-[14cqw]", size: "mini" },
  "diva-workshop": { x: 25, y: 23.5, place: "top-[23.5cqw] left-[25cqw]", size: "step" },
  crosswind: { x: 38, y: 24.5, place: "top-[24.5cqw] left-[38cqw]", size: "step" },
  "the-pinwheel": { x: 51, y: 25.5, place: "top-[25.5cqw] left-[51cqw]", size: "step" },
  "poppy-strip": { x: 69, y: 24.5, place: "top-[24.5cqw] left-[69cqw]", size: "step" },
  "black-biker": { x: 86, y: 28, place: "top-[28cqw] left-[86cqw]", size: "mini" },
  "biker-workshop": { x: 77.5, y: 36.5, place: "top-[36.5cqw] left-[77.5cqw]", size: "step" },
  "stubble-field": { x: 68.5, y: 34.5, place: "top-[34.5cqw] left-[68.5cqw]", size: "step" },
  "rolling-bales": { x: 59.5, y: 37, place: "top-[37cqw] left-[59.5cqw]", size: "step" },
  scarecrow: { x: 50.5, y: 34.5, place: "top-[34.5cqw] left-[50.5cqw]", size: "step" },
  "knight-workshop": { x: 42.5, y: 37, place: "top-[37cqw] left-[42.5cqw]", size: "step" },
  "green-knight": { x: 22, y: 35.4, place: "top-[35.4cqw] left-[22cqw]", size: "end" },
  // Chapter 8: no painted map yet. The snake of chapter 6.
  "cave-workshop": { x: 16, y: 15.5, place: "top-[15.5cqw] left-[16cqw]", size: "step" },
  "cave-mouth": { x: 31, y: 17.5, place: "top-[17.5cqw] left-[31cqw]", size: "step" },
  dripstones: { x: 46, y: 15, place: "top-[15cqw] left-[46cqw]", size: "step" },
  "dripstone-organ": { x: 61, y: 17.5, place: "top-[17.5cqw] left-[61cqw]", size: "step" },
  "crystal-hall": { x: 74.5, y: 15.5, place: "top-[15.5cqw] left-[74.5cqw]", size: "step" },
  "blind-watchman": { x: 86, y: 23, place: "top-[23cqw] left-[86cqw]", size: "mini" },
  "watchman-workshop": { x: 75, y: 23.5, place: "top-[23.5cqw] left-[75cqw]", size: "step" },
  "silk-gallery": { x: 62, y: 24.5, place: "top-[24.5cqw] left-[62cqw]", size: "step" },
  "glowing-curtain": { x: 49, y: 25.5, place: "top-[25.5cqw] left-[49cqw]", size: "step" },
  trapdoors: { x: 31, y: 24.5, place: "top-[24.5cqw] left-[31cqw]", size: "step" },
  "the-count": { x: 14, y: 28, place: "top-[28cqw] left-[14cqw]", size: "mini" },
  "count-workshop": { x: 22.5, y: 36.5, place: "top-[36.5cqw] left-[22.5cqw]", size: "step" },
  "black-lake": { x: 31.5, y: 34.5, place: "top-[34.5cqw] left-[31.5cqw]", size: "step" },
  "the-echo": { x: 40.5, y: 37, place: "top-[37cqw] left-[40.5cqw]", size: "step" },
  "the-larder": { x: 49.5, y: 34.5, place: "top-[34.5cqw] left-[49.5cqw]", size: "step" },
  "weaver-workshop": { x: 57.5, y: 37, place: "top-[37cqw] left-[57.5cqw]", size: "step" },
  "great-weaver": { x: 78, y: 35.4, place: "top-[35.4cqw] left-[78cqw]", size: "end" },
  // Chapter 9: no painted map yet. The snake of chapter 7 from right to left.
  "autumn-workshop": { x: 84, y: 15.5, place: "top-[15.5cqw] left-[84cqw]", size: "step" },
  windfall: { x: 69, y: 17.5, place: "top-[17.5cqw] left-[69cqw]", size: "step" },
  "under-the-oak": { x: 54, y: 15, place: "top-[15cqw] left-[54cqw]", size: "step" },
  "chestnut-rain": { x: 39, y: 17.5, place: "top-[17.5cqw] left-[39cqw]", size: "step" },
  "ivy-wall": { x: 25.5, y: 15.5, place: "top-[15.5cqw] left-[25.5cqw]", size: "step" },
  drillmaster: { x: 14, y: 23, place: "top-[23cqw] left-[14cqw]", size: "mini" },
  "drill-workshop": { x: 25, y: 23.5, place: "top-[23.5cqw] left-[25cqw]", size: "step" },
  "pumpkin-patch": { x: 38, y: 24.5, place: "top-[24.5cqw] left-[38cqw]", size: "step" },
  "the-kite": { x: 51, y: 25.5, place: "top-[25.5cqw] left-[51cqw]", size: "step" },
  "morning-fog": { x: 69, y: 24.5, place: "top-[24.5cqw] left-[69cqw]", size: "step" },
  "fog-crow": { x: 86, y: 28, place: "top-[28cqw] left-[86cqw]", size: "mini" },
  "crow-workshop": { x: 77.5, y: 36.5, place: "top-[36.5cqw] left-[77.5cqw]", size: "step" },
  "cold-night": { x: 68.5, y: 34.5, place: "top-[34.5cqw] left-[68.5cqw]", size: "step" },
  "first-frost": { x: 59.5, y: 37, place: "top-[37cqw] left-[59.5cqw]", size: "step" },
  "last-feast": { x: 50.5, y: 34.5, place: "top-[34.5cqw] left-[50.5cqw]", size: "step" },
  "thorn-workshop": { x: 42.5, y: 37, place: "top-[37cqw] left-[42.5cqw]", size: "step" },
  "thorn-king": { x: 22, y: 35.4, place: "top-[35.4cqw] left-[22cqw]", size: "end" },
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
