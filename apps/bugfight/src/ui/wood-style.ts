import { cn } from "@pocket-apps/ui/lib/utils";

/**
 * Boards of wood: the panels and buttons of the menus and displays. The wood is a photo texture (CC0, Poly Haven:
 * "Wood Table" and "Wood Planks"), in `wood/`. The build puts it into the app file.
 *
 * The wood is the background of the element itself, under its border too (`bg-origin-border`): the board has the size
 * of the element. Each use keeps its own round corners and border width. A board has a light bevel at the top left,
 * where the light comes from, a dark edge at the bottom right, a dark outline as the figures have, and a shadow. The
 * colors of the shadcn variants (`bg-primary`, `hover:bg-accent` …) are under the wood, and the wood covers them.
 */
const BOARD =
  "border-solid border-[#1a0d06] bg-origin-border bg-[length:30cqw_auto] shadow-[inset_0.2cqw_0.25cqw_0_rgb(255_214_160/0.35),inset_-0.2cqw_-0.3cqw_0_rgb(20_8_2/0.6),0_0.35cqw_0.8cqw_rgb(0_0_0/0.5)]";

/**
 * Four nails, one in each corner of a large board: a round head of old brass with a light spot at the top left and a
 * dark rim. They are on a layer (`after:`) over the wood and under the content. `isolate` keeps this layer over the
 * background of the board.
 */
export const NAILS =
  "relative isolate after:pointer-events-none after:absolute after:inset-[0.95cqw] after:-z-10 after:content-[''] after:bg-no-repeat after:[--nail:radial-gradient(circle_closest-side_at_42%_42%,#f6e7c1_0,#c09b62_30%,#6b4f2c_68%,#24140a_88%,transparent_100%)] after:[background-image:var(--nail),var(--nail),var(--nail),var(--nail)] after:[background-position:left_top,right_top,left_bottom,right_bottom] after:[background-size:1.3cqw_1.3cqw]";

/** Dark, stained wood: panels, the cockpit and the items of a choice that are off. Light text goes on it. */
export const DARK_WOOD = cn(
  BOARD,
  "[background-image:linear-gradient(170deg,rgb(30_14_6/0.35),rgb(18_8_3/0.62)),url(/src/ui/wood/board.webp)]",
);

/**
 * Wood in the colors of fire, for the main button and the items of a choice that are on. Dark text goes on it.
 * `CHOICE_ITEM` in `choice-style.ts` has the same background for its selected state: change both together.
 */
export const GOLD_WOOD = cn(
  BOARD,
  // Only the colors mix with the wood (overlay). The wood covers the color of the shadcn variant (normal).
  "[background-image:linear-gradient(180deg,#ffe45c,#ff9a1f),url(/src/ui/wood/plank.webp)] [background-blend-mode:overlay,normal]",
);

/** Light, bare wood for the other buttons. Dark text goes on it. */
export const LIGHT_WOOD = cn(
  BOARD,
  "[background-image:linear-gradient(180deg,rgb(255_244_224/0.35),rgb(255_236_205/0.1)),url(/src/ui/wood/plank.webp)]",
);
