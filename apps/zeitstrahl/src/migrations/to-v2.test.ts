import { describe, expect, it } from "vitest";
import { toV2 } from "./to-v2.ts";

/** Data of schema version 1, as Zeitstrahl 2.6 wrote it. */
const V1_DATA = {
  activeTimelineId: "cv",
  timelines: [
    {
      id: "cv",
      name: "Lebenslauf",
      scale: "compact",
      trunk: "green",
      entries: [
        {
          id: "study",
          title: "Studium",
          description: "Informatik in Köln",
          when: { kind: "range", start: "2013-10", end: "2018-09" },
          side: "left",
          visible: true,
        },
        {
          id: "job",
          title: "Job",
          description: "",
          when: { kind: "ongoing", start: "2018-11" },
          side: "auto",
          visible: false,
        },
      ],
    },
    { id: "doc", name: "Arzttermine", scale: "real", trunk: "gray", entries: [] },
  ],
};

describe("toV2", () => {
  it("makes each timeline vertical and keeps all other data", () => {
    const [cv, doc] = V1_DATA.timelines;
    expect(toV2(V1_DATA)).toEqual({
      activeTimelineId: "cv",
      timelines: [
        { ...cv, orientation: "vertical" },
        { ...doc, orientation: "vertical" },
      ],
    });
  });

  it("stops for data that is not version 1", () => {
    expect(() => toV2({ timelines: [{ id: "a" }], activeTimelineId: "a" })).toThrow();
  });
});
