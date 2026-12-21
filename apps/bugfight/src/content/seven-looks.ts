/**
 * The looks of Seven, a setting (the user, 2026-12-16): "new" follows his design sheet of 2026-12-15 (version 76.0),
 * "classic" is his look before. The classic look is the default (the user, 2026-12-21). Only the picture changes: both
 * looks fly, shoot and get hit in the same way.
 */
export const SEVEN_LOOKS = ["new", "classic"] as const;
export type SevenLook = (typeof SEVEN_LOOKS)[number];

/** The look of a new save game. An old save game from before the setting keeps the new look (`to-v15.ts`). */
export const DEFAULT_SEVEN_LOOK: SevenLook = "classic";
