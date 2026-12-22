// The part of the data file that needs no browser. An app uses it for the code that an automation runs in
// Node.js (see `apps/einkaeufe/src/automation.ts`). Do not import a `.tsx` file here: Node.js cannot read it.

import { parseEnvelope, serializeEnvelope } from "./envelope.ts";
import { DataFileError } from "./errors.ts";
import { loadData } from "./migrate.ts";
import { currentVersion, type DataSchema } from "./schema.ts";

export { DataFileError } from "./errors.ts";
export { currentVersion, defineDataSchema, type DataSchema, type Migration } from "./schema.ts";

/**
 * Reads a data file that already has the current shape. It throws a `DataFileError` if the file is
 * older: only the app migrates a file, because it keeps a backup, and because another device can
 * still have the old version of the app.
 */
export function readCurrentData<T>(text: string, schema: DataSchema<T>): T {
  const { data, migratedFrom } = loadData(text, schema);
  if (migratedFrom !== null) {
    throw new DataFileError(
      "not-migrated",
      "Die App hat die Daten noch nicht an die neue Version angepasst. Öffne die App einmal.",
    );
  }
  return data;
}

/** The text of a new data file without entries, for a test of an automation. */
export function newDataFile<T>(schema: DataSchema<T>, now: Date = new Date()): string {
  return serializeEnvelope({
    app: schema.app,
    schemaVersion: currentVersion(schema),
    appVersion: "1.0",
    data: schema.initial(),
    now,
  });
}

/** The text of the data file with new data. The version of the app that saved it stays. */
export function withData<T>(
  text: string,
  schema: DataSchema<T>,
  data: T,
  now: Date = new Date(),
): string {
  const { app, schemaVersion, savedWith } = parseEnvelope(text);
  return serializeEnvelope({
    app,
    schemaVersion,
    appVersion: savedWith,
    data: schema.validate.parse(data),
    now,
  });
}
