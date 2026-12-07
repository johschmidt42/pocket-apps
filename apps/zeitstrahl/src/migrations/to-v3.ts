import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** An entry of schema version 2. Only the fields that the migration reads are checked. */
const entryV2 = z.looseObject({
  when: z.union([
    z.object({ kind: z.literal("point"), date: z.string() }),
    z.object({ kind: z.literal("range"), start: z.string(), end: z.string() }),
    z.object({ kind: z.literal("ongoing"), start: z.string() }),
  ]),
  side: z.enum(["auto", "left", "right"]),
});

type EntryV2 = z.infer<typeof entryV2>;

/** The data of schema version 2 (Zeitstrahl 3.0 before the entry colors). */
const v2 = z.looseObject({
  timelines: z.array(z.looseObject({ entries: z.array(entryV2) })),
});

/**
 * A text that sorts like the date: a year or a month gets its first (or last) month and day.
 * "2013" → "2013-01-01" as a start, "2013-12-31" as an end.
 */
function sortKey(date: string, edge: "start" | "end"): string {
  const first = edge === "start";
  const month = date.length >= 7 ? date.slice(5, 7) : first ? "01" : "12";
  const day = date.length === 10 ? date.slice(8, 10) : first ? "01" : "31";
  return `${date.slice(0, 4)}-${month}-${day}`;
}

/** The time of an entry as two sort keys. An ongoing range lasts until after every date. */
function timeKeys(entry: EntryV2): [string, string] {
  switch (entry.when.kind) {
    case "point":
      return [sortKey(entry.when.date, "start"), sortKey(entry.when.date, "end")];
    case "range":
      return [sortKey(entry.when.start, "start"), sortKey(entry.when.end, "end")];
    case "ongoing":
      return [sortKey(entry.when.start, "start"), "9999-12-31"];
  }
}

/**
 * Version 3 gives each entry its own color. Before, the side gave the color: left (or above) was
 * blue, right (or below) was orange. The migration keeps these colors. As in the app, `auto` takes
 * the other side of the entry before it, in time order.
 */
export const toV3: Migration = (data) => {
  const old = v2.parse(data);
  return {
    ...old,
    timelines: old.timelines.map((timeline) => {
      const sorted = timeline.entries
        .map((entry, index) => ({ entry, index, keys: timeKeys(entry) }))
        .sort((a, b) => a.keys[0].localeCompare(b.keys[0]) || a.keys[1].localeCompare(b.keys[1]));
      let previous: "left" | "right" = "right";
      const colored = sorted.map(({ entry, index }) => {
        previous = entry.side === "auto" ? (previous === "left" ? "right" : "left") : entry.side;
        return { index, entry: { ...entry, color: previous === "left" ? "blue" : "orange" } };
      });
      // Back to the order of the file.
      colored.sort((a, b) => a.index - b.index);
      return { ...timeline, entries: colored.map(({ entry }) => entry) };
    }),
  };
};
