import { newId } from "../new-id.ts";

/**
 * Gives the IDs for the lines of a new reading of the AI. A line with the same text as an old line
 * gets its ID, so that the photo of the line stays. Each old ID goes to one line only. All other
 * lines get a new ID.
 */
export function lineIds(old: readonly { id: string; text: string }[]): (text: string) => string {
  const key = (text: string) => text.trim().toLowerCase();
  const ids = new Map<string, string[]>();
  for (const line of old) ids.set(key(line.text), [...(ids.get(key(line.text)) ?? []), line.id]);
  return (text) => ids.get(key(text))?.shift() ?? newId();
}
