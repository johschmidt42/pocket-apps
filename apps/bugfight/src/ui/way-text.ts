import type { ForkWay } from "../content/forks.ts";
import type { useTexts } from "./texts.ts";

/** What a way of a fork does at this step, from 1: the first step has the text of the way itself. */
export function wayText(texts: ReturnType<typeof useTexts>, way: ForkWay, step: number): string {
  const [second, third] = texts.wayStepTexts[way];
  if (step <= 1) return texts.itemTexts[way];
  return step === 2 ? second : third;
}
