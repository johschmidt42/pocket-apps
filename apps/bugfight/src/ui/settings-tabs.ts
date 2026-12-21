/**
 * The tabs of the settings (the user, 2026-12-21: the settings were one long list): the game, the sound, the picture,
 * the extras and the save game. The overlay keeps the open tab: back from the benchmark or the jukebox, the same tab
 * is open. From the title, the settings open at the first tab.
 */
export const SETTINGS_TABS = ["game", "sound", "graphics", "extras", "save"] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];
