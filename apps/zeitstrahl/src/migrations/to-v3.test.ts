import { describe, expect, it } from "vitest";
import { toV3 } from "./to-v3.ts";

/** Data of schema version 2, as Zeitstrahl 3.0 wrote it before the entry colors. */
const V2_DATA = {
  activeTimelineId: "cv",
  timelines: [
    {
      id: "cv",
      name: "Lebenslauf",
      scale: "real",
      orientation: "horizontal",
      trunk: "gray",
      entries: [
        // Not in time order: the job is first in the file.
        {
          id: "job",
          title: "Job",
          description: "",
          when: { kind: "ongoing", start: "2018-11" },
          side: "auto",
          visible: true,
        },
        {
          id: "birth",
          title: "Geburt",
          description: "",
          when: { kind: "point", date: "1995-04-12" },
          side: "auto",
          visible: true,
        },
        {
          id: "school",
          title: "Schule",
          description: "Gymnasium",
          when: { kind: "range", start: "2001", end: "2013" },
          side: "auto",
          visible: false,
        },
        {
          id: "study",
          title: "Studium",
          description: "",
          when: { kind: "range", start: "2013-10", end: "2018-09" },
          side: "right",
          visible: true,
        },
        // The same start as the school, but it ends earlier: it comes first.
        {
          id: "piano",
          title: "Klavier",
          description: "",
          when: { kind: "range", start: "2001-01", end: "2005-06" },
          side: "left",
          visible: true,
        },
      ],
    },
    {
      id: "doc",
      name: "Arzttermine",
      scale: "real",
      orientation: "vertical",
      trunk: "gray",
      entries: [],
    },
  ],
};

describe("toV3", () => {
  it("keeps the color of the side of each entry and all other data", () => {
    const [cv, doc] = V2_DATA.timelines;
    // In time order: birth (auto: left), piano (left), school (auto: right), study (right), job
    // (auto: left).
    const colors: Record<string, string> = {
      job: "blue",
      birth: "blue",
      school: "orange",
      study: "orange",
      piano: "blue",
    };
    expect(toV3(V2_DATA)).toEqual({
      activeTimelineId: "cv",
      timelines: [
        {
          ...cv,
          entries: cv?.entries.map((entry) => ({ ...entry, color: colors[entry.id] })),
        },
        doc,
      ],
    });
  });

  it("stops for data that is not version 2", () => {
    expect(() =>
      toV3({ timelines: [{ entries: [{ when: { kind: "point", date: "2020" } }] }] }),
    ).toThrow();
  });
});
