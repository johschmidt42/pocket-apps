/**
 * The death of a boss: the user wanted it to hit harder. The sim takes the boss out of the field at once; its death is
 * only in the picture and in the time of the game:
 *
 * - The hit that kills it holds the game for `hitStopSeconds`.
 * - Then its body shakes and swells, it flashes white, and small blasts pop on it, faster and faster, for
 *   `blastSeconds` of game time.
 * - Then it bursts: one big blast with rings of light, and the game runs in slow motion.
 * - If the boss was the last enemy, the victory (the cheer of Seven and the fanfare) comes `victorySeconds` of real
 *   time after the blast: first the blast, then the victory (the user's wish). The game ends `afterBlastSeconds` of
 *   game time after the blast.
 * - The heart of an end boss comes `heartSeconds` of game time after the blast: else the light of the blast hides it.
 */
export const BOSS_DEATH = {
  hitStopSeconds: 0.25,
  blastSeconds: 1.8,
  victorySeconds: 1.2,
  afterBlastSeconds: 2.2,
  heartSeconds: 1.1,
};
