import type { PartId } from "../content/campaign.ts";

/** A box in the field of the map, in hundredths of the width of the field (as `MAP_PLACES`). */
export type MapBox = { x: number; y: number; width: number; height: number };

/**
 * The painted map of a part of the campaign. `picture` is the background of the map, as a Tailwind class (the rules
 * allow no inline styles). The levels stand on the places of the picture (`MAP_PLACES`). The picture is a little
 * darker at the top and at the bottom: the title and the bar with the level and the start must show on it. `behind`
 * are the things of the picture in front of the path, for example the trunk of a tree: the path goes behind them. A
 * part with no picture shows the scene of the game behind a dark veil.
 *
 * The user made the pictures with Gemini (`maps/README.md`).
 */
export const MAP_PICTURES: Partial<Record<PartId, { picture: string; behind: MapBox[] }>> = {
  tutorial: {
    picture:
      "bg-[image:linear-gradient(rgb(4_12_6/0.55),rgb(4_12_6/0.05)_22%,rgb(4_12_6/0.05)_72%,rgb(4_12_6/0.65)),url(/src/ui/maps/tutorial.webp)] bg-cover bg-center",
    // The trunk of the old tree, under its lowest branches.
    behind: [{ x: 46, y: 24, width: 9, height: 10 }],
  },
  chapter1: {
    picture:
      "bg-[image:linear-gradient(rgb(4_12_6/0.55),rgb(4_12_6/0.05)_22%,rgb(4_12_6/0.05)_72%,rgb(4_12_6/0.65)),url(/src/ui/maps/chapter1.webp)] bg-cover bg-center",
    // The path goes around the hill of the queen: nothing stands in front of it.
    behind: [],
  },
  chapter2: {
    picture:
      "bg-[image:linear-gradient(rgb(4_12_6/0.55),rgb(4_12_6/0.05)_22%,rgb(4_12_6/0.05)_72%,rgb(4_12_6/0.65)),url(/src/ui/maps/chapter2.webp)] bg-cover bg-center",
    // The path goes over the roots of the stump: nothing stands in front of it.
    behind: [],
  },
  chapter3: {
    picture:
      "bg-[image:linear-gradient(rgb(4_12_6/0.55),rgb(4_12_6/0.05)_22%,rgb(4_12_6/0.05)_72%,rgb(4_12_6/0.65)),url(/src/ui/maps/chapter3.webp)] bg-cover bg-center",
    // The hanging wasp nest: the path goes behind it to the wasp queen at its left.
    behind: [{ x: 28.5, y: 21.5, width: 10.5, height: 12.5 }],
  },
  chapter4: {
    picture:
      "bg-[image:linear-gradient(rgb(4_12_6/0.55),rgb(4_12_6/0.05)_22%,rgb(4_12_6/0.05)_72%,rgb(4_12_6/0.65)),url(/src/ui/maps/chapter4.webp)] bg-cover bg-center",
    // The path goes over the water and the branches of the dead tree: nothing stands in front of it.
    behind: [],
  },
  chapter5: {
    picture:
      "bg-[image:linear-gradient(rgb(4_12_6/0.55),rgb(4_12_6/0.05)_22%,rgb(4_12_6/0.05)_72%,rgb(4_12_6/0.65)),url(/src/ui/maps/chapter5.webp)] bg-cover bg-center",
    // The path goes over the floor and the low walls of the cellar: nothing stands in front of it.
    behind: [],
  },
};
