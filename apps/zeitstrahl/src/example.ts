import type { Entry, EntryColor, When } from "./schema.ts";

function exampleEntry(
  id: string,
  title: string,
  when: When,
  color: EntryColor,
  description = "",
): Entry {
  return { id: `example-${id}`, title, description, when, side: "auto", visible: true, color };
}

/**
 * A short example CV. The colors show three topics: life (green), school (blue) and work (orange). The app shows it only while no timeline has an entry. It is not in the data
 * file, and the user cannot change it.
 */
export const EXAMPLE_ENTRIES: readonly Entry[] = [
  exampleEntry("birth", "Geburt", { kind: "point", date: "1995-04-12" }, "green"),
  exampleEntry(
    "school",
    "Schule",
    { kind: "range", start: "2001", end: "2013" },
    "blue",
    "Grundschule und Gymnasium",
  ),
  exampleEntry(
    "study",
    "Studium",
    { kind: "range", start: "2013-10", end: "2018-09" },
    "blue",
    "Bachelor und Master in Informatik",
  ),
  exampleEntry(
    "abroad",
    "Auslandssemester",
    { kind: "range", start: "2016-02", end: "2016-07" },
    "blue",
  ),
  exampleEntry("move", "Umzug nach Berlin", { kind: "point", date: "2018-10-01" }, "green"),
  exampleEntry(
    "job",
    "Softwareentwicklerin",
    { kind: "ongoing", start: "2018-11" },
    "orange",
    "Erste Stelle nach dem Studium",
  ),
];
