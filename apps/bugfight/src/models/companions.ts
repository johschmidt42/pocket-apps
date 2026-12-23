import type { CompanionKind } from "../content/gifts.ts";
import { butterfly } from "./butterfly.ts";
import { companion } from "./companion.ts";
import type { Figure } from "./model.ts";

/** The figure of each companion of Seven. */
export const COMPANION_FIGURES: Record<CompanionKind, Figure> = { firefly: companion, butterfly };
