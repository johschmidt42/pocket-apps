/**
 * The look of one item of a choice in the menus of the game, for example "Ants | Mosquitoes | Both"
 * or "EN | DE", and of the button for the full screen: slanted dark items with an orange border. The item that is on has the colors of the
 * main button of the game. Each choice adds its own size, border width and round corners.
 * The colors are fixed, as the colors of the picture are.
 */
export const CHOICE_ITEM =
  "h-auto -skew-x-6 border-[#ff9a1f] bg-[rgb(8_14_10/0.62)] text-[#f4f7ee] italic hover:bg-[rgb(8_14_10/0.8)] hover:text-[#ffd83a] data-[state=on]:bg-[linear-gradient(180deg,#ffe45c,#ff9a1f)] data-[state=on]:text-[#1a0508]";
