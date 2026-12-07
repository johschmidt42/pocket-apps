import { createDataFileStore, defineDataSchema } from "@pocket-apps/core/data-file";
import { z } from "zod";
import { newId } from "@pocket-apps/core/new-id";
import { MONTH_PATTERN, YEAR_PATTERN } from "./dates.ts";
import { toV2 } from "./migrations/to-v2.ts";
import { toV3 } from "./migrations/to-v3.ts";

/** A day ("2026-11-14"), a month ("2026-11") or a year ("2026"). */
const partialDateSchema = z.union([
  z.iso.date(),
  z.string().regex(MONTH_PATTERN),
  z.string().regex(YEAR_PATTERN),
]);

const whenSchema = z.discriminatedUnion("kind", [
  /** One moment, for example a doctor's appointment. */
  z.object({ kind: z.literal("point"), date: partialDateSchema }),
  /** A range with a start and an end. The end is the last day, month or year of the range. */
  z.object({ kind: z.literal("range"), start: partialDateSchema, end: partialDateSchema }),
  /** A range from `start` until today ("seit 11/2018"). */
  z.object({ kind: z.literal("ongoing"), start: partialDateSchema }),
]);

export const SIDES = ["auto", "left", "right"] as const;
/** The colors of an entry: the chart colors `--chart-1` to `--chart-8`, in this order. */
export const ENTRY_COLORS = [
  "blue",
  "orange",
  "green",
  "yellow",
  "pink",
  "darkgreen",
  "purple",
  "red",
] as const;
export const SCALES = ["real", "compact"] as const;
export const ORIENTATIONS = ["vertical", "horizontal"] as const;
/** The colors of the trunk. A click on the trunk takes the next one. Gray is the default. */
export const TRUNK_COLORS = ["gray", "green", "purple", "pink", "yellow", "red"] as const;

const entrySchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1),
  /** Optional. An empty text means: no description. */
  description: z.string(),
  when: whenSchema,
  /**
   * The side of the trunk: `left` is above a horizontal trunk, `right` is below it. `auto`: the
   * other side of the entry before it.
   */
  side: z.enum(SIDES),
  /** `false`: the timeline shows the entry only while "Ausgeblendete zeigen" is on. */
  visible: z.boolean(),
  /** The color of the branch and the card. A new entry is blue. */
  color: z.enum(ENTRY_COLORS),
});

const timelineSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  /** `real`: real distances. `compact`: long empty gaps are cut short. */
  scale: z.enum(SCALES),
  /** `vertical`: time goes from top to bottom. `horizontal`: time goes from left to right. */
  orientation: z.enum(ORIENTATIONS),
  trunk: z.enum(TRUNK_COLORS),
  entries: z.array(entrySchema),
});

const zeitstrahlSchema = z
  .object({
    timelines: z.array(timelineSchema).min(1),
    activeTimelineId: z.string(),
  })
  .refine((data) => data.timelines.some((timeline) => timeline.id === data.activeTimelineId), {
    message: "activeTimelineId must be the ID of a timeline.",
  });

export type When = z.infer<typeof whenSchema>;
export type Side = z.infer<typeof entrySchema>["side"];
export type EntryColor = z.infer<typeof entrySchema>["color"];
export type Scale = z.infer<typeof timelineSchema>["scale"];
export type Orientation = z.infer<typeof timelineSchema>["orientation"];
export type TrunkColor = z.infer<typeof timelineSchema>["trunk"];
export type Entry = z.infer<typeof entrySchema>;
export type Timeline = z.infer<typeof timelineSchema>;
export type ZeitstrahlData = z.infer<typeof zeitstrahlSchema>;

/** An empty timeline with the default settings: real distances, vertical, a gray trunk. */
export function newTimeline(id: string, name: string): Timeline {
  return { id, name, scale: "real", orientation: "vertical", trunk: "gray", entries: [] };
}

/** A new file has one empty timeline. While no timeline has an entry, the app shows an example. */
export function initialData(newId: () => string): ZeitstrahlData {
  const id = newId();
  return { activeTimelineId: id, timelines: [newTimeline(id, "Mein Zeitstrahl")] };
}

export const schema = defineDataSchema<ZeitstrahlData>({
  app: "zeitstrahl",
  validate: zeitstrahlSchema,
  initial: () => initialData(newId),
  // Append new migrations at the end. Never change old ones.
  migrations: [toV2, toV3],
});

export const { DataFileProvider, useDataFile } = createDataFileStore(schema, {
  app: __POCKET_APP__,
});
