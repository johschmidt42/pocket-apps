/**
 * The places where the fight is: the painted background behind the field. The player chooses one on the setup screen.
 * The scene changes only the picture, never the sim.
 */
export const SCENES = [
  "garden",
  "pond",
  "sunflowers",
  "autumn",
  "greenhouse",
  "cellar",
  "antnest",
  "picnic",
  "forest",
  "cave",
  "night",
] as const;

export type SceneName = (typeof SCENES)[number];

/**
 * The forms of the ant nest: the places of chapter 1 around the nest of the ants, in the sun, as the painted map of the
 * chapter shows them (the user's wish, 2026-12-15). Each level stands at its place of the map: the trails at the
 * entrance, the brook that laid the tunnels bare, the meadow of the nuptial flight, the burrow of the bullet ant, the
 * stores with the honey, the hollow of the fungus garden, the granary of the seed cracker, the pit of the pupae, and the
 * hill of the queen (`anthill`, her arena). The free play shows the nest under the earth with no form. See `NEST_ARTS`
 * in `render/nest-forms.ts`.
 */
export const NEST_FORMS = [
  "trails",
  "brookside",
  "meadow",
  "burrow",
  "stores",
  "hollow",
  "granary",
  "nursery",
  "anthill",
] as const;
export type NestForm = (typeof NEST_FORMS)[number];

/**
 * The forms of the forest floor: the parts of the forest of chapter 2, from its sunny edge to the old oak. The stag
 * beetle fights in his own arena (`sapstump`). The free play shows the forest with no form. See `FOREST_ARTS` in
 * `render/forest-forms.ts`.
 */
export const FOREST_FORMS = [
  "edge",
  "deadwood",
  "leafroad",
  "glade",
  "thicket",
  "litter",
  "oak",
  "sapstump",
] as const;
export type ForestForm = (typeof FOREST_FORMS)[number];

/**
 * The forms of the picnic: the places of chapter 3. The day passes with the levels, from the lawn at noon to the jars of
 * jam in the blue evening, and then into the paper nest of the wasps. The wasp
 * queen fights in her own arena (`comb`), the hall of combs in this nest. The free play shows the picnic with no form. See
 * `PICNIC_ARTS` in `render/picnic-forms.ts`.
 */
export const PICNIC_FORMS = [
  "lawn",
  "blanket",
  "cake",
  "melon",
  "grill",
  "jars",
  "paper",
  "comb",
] as const;
export type PicnicForm = (typeof PICNIC_FORMS)[number];

/**
 * The forms of the pond: the places of chapter 4. The day passes with the levels, from the mist of the morning over noon
 * and a thunderstorm to the black water at night. The giant mosquito fights in her own arena (`mirror`), still water with
 * the mirror image of the moon. The free play shows the pond with no form. See `POND_ARTS` in `render/pond-forms.ts`.
 */
export const POND_FORMS = [
  "mist",
  "reeds",
  "lilies",
  "storm",
  "brook",
  "dusk",
  "swamp",
  "mirror",
] as const;
export type PondForm = (typeof POND_FORMS)[number];

/**
 * The mirror image of the moon in the form `mirror`, when the flight to the arena ended: its middle in the field (y goes
 * up) and its radius, in field units. The painter puts the moon there, and the boss flies through it.
 */
export const POND_MOON = { x: 0, y: -10, radius: 235 };

/**
 * The stone cover of the old well, in the arena of the last boss of the cellar (form "well"), in field units: its middle and
 * its radius. The picture of the floor has it exactly here when the fight runs.
 */
export const WELL_COVER = { x: 0, y: 0, radius: 315 } as const;

/**
 * The forms of the cellar: the places of chapter 5. The way goes down, from the last daylight on the stairs to the old
 * vault under the house. The giant woodlouse fights in its own arena (`well`), on the round cover of the old well. The
 * free play shows the cellar with no form. Each form has its own lamps and its own dark (`CELLAR_LAMPS` in `lamps.ts`).
 * See `CELLAR_ARTS` in `render/cellar-forms.ts`.
 */
export const CELLAR_FORMS = [
  "stairs",
  "pantry",
  "wine",
  "coal",
  "boiler",
  "drain",
  "vault",
  "well",
] as const;
export type CellarForm = (typeof CELLAR_FORMS)[number];

/**
 * The forms of the greenhouse: the places of chapter 6. The way goes from the cool potting bench in the morning, through
 * the tomatoes, the orchids, the cacti and the palm house, to the bench of the carnivorous plants. The praying mantis
 * fights in her own arena (`dome`), on the crown of a large plant under the glass dome. The free play shows the
 * greenhouse with no form. See `GREENHOUSE_ARTS` in `render/greenhouse-forms.ts`.
 */
export const GREENHOUSE_FORMS = [
  "potting",
  "tomatoes",
  "orchids",
  "cacti",
  "palmhouse",
  "carnivores",
  "dome",
] as const;
export type GreenhouseForm = (typeof GREENHOUSE_FORMS)[number];

/**
 * The forms of the sunflower field: the places of chapter 7. The day passes with the levels, from the dew at the edge of
 * the field to the last light of the evening. In `gale`, the wind lies on the rows: Seven flies there from the left to the
 * right. The Green Knight fights in its own arena (`sunset`), on the largest flower of the field. The free play shows the
 * field with no form. See `SUNFLOWER_ARTS` in `render/sunflower-forms.ts`.
 */
export const SUNFLOWER_FORMS = [
  "edge",
  "rows",
  "blossoms",
  "gale",
  "wildflowers",
  "stubble",
  "scarecrow",
  "sunset",
] as const;
export type SunflowerForm = (typeof SUNFLOWER_FORMS)[number];

/**
 * The forms of the cave: the places of chapter 8. The way goes from the mouth of the cave with its daylight down into the
 * dark: the dripstones, the hall of crystals, the galleries full of silk, the threads of the glowworms, the sand of the
 * trapdoor spiders, the roost of the bats, the black lake, the larder of the giant spider. She fights in her own arena
 * (`lair`), the middle of her great web. The free play shows the cave with no form. See `CAVE_ARTS` in
 * `render/cave-forms.ts`.
 */
export const CAVE_FORMS = [
  "mouth",
  "dripstones",
  "crystals",
  "silk",
  "glowthreads",
  "burrows",
  "roost",
  "lake",
  "larder",
  "lair",
] as const;
export type CaveForm = (typeof CAVE_FORMS)[number];

/**
 * The forms of the autumn garden: the places of chapter 9. The way goes from a golden day in October through the fog and the
 * storm to the first night with frost: the orchard with its fallen fruit, the oak, the chestnut tree, the wall with ivy,
 * the pile of logs, the pumpkins, the meadow of the kites, the fog, the frost, the compost with the last feast. The Thorn
 * King fights in his own arena (`leafpile`), a great heap of leaves. The free play shows the garden with no form. See
 * `AUTUMN_ARTS` in `render/autumn-forms.ts`.
 */
export const AUTUMN_FORMS = [
  "orchard",
  "oak",
  "chestnuts",
  "ivy",
  "woodpile",
  "pumpkins",
  "meadow",
  "fog",
  "frost",
  "feast",
  "leafpile",
] as const;
export type AutumnForm = (typeof AUTUMN_FORMS)[number];

/**
 * The dark shaft in the form `lair`, the arena of the giant spider, when the flight to the arena ended: its middle in the
 * field and its radius, in field units. The painter puts the rock around it, and her web hangs over it.
 */
export const CAVE_SHAFT = { x: 0, y: 0, radius: 640 };

/**
 * A form of a scene: the place changes from level to level. The ant nest, the forest, the picnic, the pond, the cellar,
 * the greenhouse, the sunflower field, the cave and the autumn garden have forms.
 */
export const SCENE_FORMS = [
  ...NEST_FORMS,
  ...FOREST_FORMS,
  ...PICNIC_FORMS,
  ...POND_FORMS,
  ...CELLAR_FORMS,
  ...GREENHOUSE_FORMS,
  ...SUNFLOWER_FORMS,
  ...CAVE_FORMS,
  ...AUTUMN_FORMS,
] as const;
export type SceneForm = (typeof SCENE_FORMS)[number];

/** The scene of the first game. */
export const DEFAULT_SCENE: SceneName = "garden";
