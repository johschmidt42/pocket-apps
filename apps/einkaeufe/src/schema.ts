import { AiSettingsButton } from "@pocket-apps/core/ai";
import { createDataFileStore } from "@pocket-apps/core/data-file";
import { schema } from "./data-shape.ts";

export * from "./data-shape.ts";

export const { DataFileProvider, useDataFile } = createDataFileStore(schema, {
  app: __POCKET_APP__,
  headerButton: AiSettingsButton,
});
