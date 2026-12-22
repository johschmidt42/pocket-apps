import { describe, expect, it } from "vitest";
import { z } from "zod";
import { parseEnvelope, serializeEnvelope } from "./envelope.ts";
import { defineDataSchema, newDataFile, readCurrentData, withData } from "./shape.ts";

const schema = defineDataSchema({
  app: "demo",
  validate: z.object({ names: z.array(z.string()) }),
  initial: () => ({ names: [] }),
  migrations: [() => ({ names: [] })],
});
const file = (schemaVersion: number) =>
  serializeEnvelope({ app: "demo", schemaVersion, appVersion: "1.4", data: { names: ["Ada"] } });

describe("readCurrentData", () => {
  it("reads a file with the current shape", () => {
    expect(readCurrentData(file(2), schema)).toEqual({ names: ["Ada"] });
  });

  it("refuses an older and a newer file", () => {
    expect(() => readCurrentData(file(1), schema)).toThrow("Öffne die App einmal");
    expect(() => readCurrentData(file(3), schema)).toThrow("neueren App-Version");
  });
});

describe("newDataFile", () => {
  it("has the current shape and no entries", () => {
    expect(readCurrentData(newDataFile(schema), schema)).toEqual({ names: [] });
  });
});

describe("withData", () => {
  it("changes only the data and the time", () => {
    const now = new Date("2026-12-22T10:00:00.000Z");
    expect(parseEnvelope(withData(file(2), schema, { names: ["Bob"] }, now))).toEqual({
      app: "demo",
      schemaVersion: 2,
      savedWith: "1.4",
      savedAt: "2026-12-22T10:00:00.000Z",
      data: { names: ["Bob"] },
    });
    expect(parseEnvelope(withData(file(2), schema, { names: [] })).data).toEqual({ names: [] });
  });
});
