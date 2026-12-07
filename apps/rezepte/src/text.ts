// Small text helpers for the German texts of the app.

/** Removes spaces at the start and the end, and makes each inner space run one space. */
export function cleanText(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

/** 1 → "1 Zutat", 3 → "3 Zutaten". */
export function countText(count: number, one: string, many: string): string {
  return `${String(count)} ${count === 1 ? one : many}`;
}
