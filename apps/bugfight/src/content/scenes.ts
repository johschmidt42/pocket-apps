/**
 * The places where the fight is: the painted background behind the field. The player chooses one on the title screen.
 * The scene changes only the picture, never the sim.
 */
export const SCENES = ["garden", "pond"] as const;

export type SceneName = (typeof SCENES)[number];

/** The scene of the first game. */
export const DEFAULT_SCENE: SceneName = "garden";
