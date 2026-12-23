import type { ForkWay } from "../content/forks.ts";
import type { useTexts } from "./texts.ts";

/** What a way of a fork does at this step, from 1: the first step has the text of the way itself. */
export function wayText(texts: ReturnType<typeof useTexts>, way: ForkWay, step: number): string {
  const later: readonly string[] = texts.wayStepTexts[way];
  return later[Math.min(step, later.length + 1) - 2] ?? texts.itemTexts[way];
}
