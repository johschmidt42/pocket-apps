/**
 * The tabs of the setup of the free play (the user, 2026-12-21: the setup was hard to use with a gamepad): the
 * location, the gear and the enemies. The overlay keeps the open tab: back from the screen of the talismans or after a
 * game, the same tab is open. From the title, the setup opens at the first tab.
 */
export const SETUP_TABS = ["location", "gear", "enemies"] as const;
export type SetupTab = (typeof SETUP_TABS)[number];
