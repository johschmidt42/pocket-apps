import type { ReactNode } from "react";
import type { CompanionKind } from "../content/gifts.ts";

/** The little firefly from above, with its head up: the wing covers, the round shield, and the light at its tail. */
const firefly = (
  <>
    <circle cx="20" cy="33" r="7" fill="#d8f56a" opacity="0.45" />
    <ellipse cx="20" cy="31" rx="4.4" ry="5" fill="#e3f98b" />
    <ellipse cx="20" cy="20" rx="7" ry="11" fill="#4a3a34" stroke="#f4f1e8" strokeWidth="1.2" />
    <line x1="20" y1="13" x2="20" y2="31" stroke="#241a18" strokeWidth="1.2" />
    <ellipse cx="20" cy="9.5" rx="6" ry="5" fill="#d98a7c" stroke="#f4f1e8" strokeWidth="1.2" />
    <circle cx="20" cy="9" r="2" fill="#2c2020" />
  </>
);

/** The little butterfly from above, with its head up: two pairs of open wings and the thin body. */
const butterfly = (
  <>
    <path
      d="M19 17 C12 4 2 6 4 15 C5 21 12 22 19 20 Z M21 17 C28 4 38 6 36 15 C35 21 28 22 21 20 Z"
      fill="#5cbcff"
      stroke="#f4f1e8"
      strokeWidth="1.2"
    />
    <path
      d="M19 21 C11 21 7 27 11 32 C15 35 19 29 19.5 23 Z M21 21 C29 21 33 27 29 32 C25 35 21 29 20.5 23 Z"
      fill="#2f8fe0"
      stroke="#f4f1e8"
      strokeWidth="1.2"
    />
    <ellipse cx="20" cy="20" rx="2" ry="9" fill="#fbf6ee" />
  </>
);

/** The companion of Seven as a small icon: it flies behind him on the map. */
export const FRIEND_ICONS: Record<CompanionKind, ReactNode> = { firefly, butterfly };
