/** The Tailwind classes of the heavy letters of the game: the look of an action film of the 1980s. */
export const ACTION_FONT = "[font-family:Impact,Haettenschweiler,sans-serif] uppercase";

/** The fonts of `ACTION_FONT`, for a document without the Tailwind classes (`title-picture.ts`). Keep both the same. */
export const ACTION_FONT_FAMILY = "Impact, Haettenschweiler, sans-serif";

/** The slanted letters in the colors of fire: the titles of the screens. Each title adds its size. */
export const FIRE_LETTERS =
  // The color of the text is a background. Without room at the sides, it cuts the slanted last letter.
  "-skew-x-6 bg-[linear-gradient(180deg,#fff9c9_0%,#ffd83a_32%,#ff7a1a_58%,#d0122a_78%,#5a0717_100%)] bg-clip-text px-[0.2em] leading-none tracking-wide text-transparent italic drop-shadow-[0_0.05em_0_#1a0508]";
