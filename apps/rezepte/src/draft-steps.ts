import { newId } from "@pocket-apps/core/new-id";
// The steps in the form of a recipe: one field per step.

import type { Step } from "./schema.ts";

/** A new empty step. */
export function emptyStep(): Step {
  return { id: newId(), text: "" };
}

/** The steps and the step that gets the focus after a change. */
export type StepChange = { steps: Step[]; focusId: string };

/** Adds an empty step after the step `afterId`, or at the end for `null`. */
export function addStep(steps: readonly Step[], afterId: string | null): StepChange {
  const step = emptyStep();
  const index = steps.findIndex((existing) => existing.id === afterId);
  const at = index === -1 ? steps.length : index + 1;
  return { steps: [...steps.slice(0, at), step, ...steps.slice(at)], focusId: step.id };
}

/**
 * Gives the step `id` a new text. A text with line breaks (pasted from another recipe) becomes
 * several steps: one per line. A line break without more text (Enter on some phone keyboards)
 * adds an empty step. The focus goes to the last new step.
 */
export function setStepText(steps: readonly Step[], id: string, text: string): StepChange {
  const [first = "", ...more] = text.split(/\r?\n/);
  const lines = more.map((line) => line.trim()).filter((line) => line !== "");
  const added =
    more.length > 0 && lines.length === 0
      ? [emptyStep()]
      : lines.map((line) => ({ id: newId(), text: line }));
  const index = steps.findIndex((step) => step.id === id);
  return {
    steps: [
      ...steps.slice(0, index),
      { id, text: added.length === 0 ? first : first.trim() },
      ...added,
      ...steps.slice(index + 1),
    ],
    focusId: added.at(-1)?.id ?? id,
  };
}

/**
 * Removes the step `id`. The focus goes to the step before it (or after it, for the first). The
 * form always keeps one step: the last step only gets empty.
 */
export function removeStep(steps: readonly Step[], id: string): StepChange {
  const index = steps.findIndex((step) => step.id === id);
  const rest = steps.filter((step) => step.id !== id);
  if (rest.length === 0) return { steps: [{ id, text: "" }], focusId: id };
  const neighbour = rest[Math.max(0, index - 1)] ?? rest[0];
  return { steps: rest, focusId: neighbour?.id ?? id };
}
