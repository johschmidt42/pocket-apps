// Opens the app for a unit test: a memory folder with a data file, and a fake AI.

import type { AiResult, AskAi } from "@pocket-apps/core/ai";
import { createMemoryFolder, createMemoryFolderHost } from "@pocket-apps/core/data-file/testing";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { z } from "zod";
import { App } from "./app.tsx";
import { schema, type PurchaseData } from "./schema.ts";
import { fileText, testData } from "./test-data.ts";

const DATA_FILE = "einkaeufe/einkaeufe.json";

const envelopeSchema = z.object({ data: z.unknown() });

export async function openApp(
  options: { data?: PurchaseData; ask?: AskAi; files?: Record<string, Blob> } = {},
) {
  const folder = createMemoryFolder();
  folder.files.set(DATA_FILE, { text: fileText(options.data ?? testData()), lastModified: 1 });
  folder.blobs.set("einkaeufe/2022-12-09-edeka.pdf", new Blob(["%PDF"]));
  for (const [name, blob] of Object.entries(options.files ?? {})) {
    folder.blobs.set(`einkaeufe/${name}`, blob);
  }
  const user = userEvent.setup();
  render(
    <App
      folderHost={createMemoryFolderHost({ saved: folder })}
      {...(options.ask && { ask: options.ask })}
      shrinkPhoto={(file) => Promise.resolve(file)}
    />,
  );
  await screen.findByRole("button", { name: "Einkauf hinzufügen" });
  return { user, folder };
}

/** Waits until the data file meets `check`: the store saves 500 ms after a change. */
export async function waitForSaved(
  folder: ReturnType<typeof createMemoryFolder>,
  check: (data: PurchaseData) => void,
) {
  await waitFor(
    () => {
      const text = folder.files.get(DATA_FILE)?.text ?? "{}";
      check(schema.validate.parse(envelopeSchema.parse(JSON.parse(text)).data));
    },
    { timeout: 3000 },
  );
}

/** A fake AI that gives the results in this order. */
export function fakeAi(...results: AiResult<unknown>[]) {
  const ask = vi.fn();
  for (const result of results) ask.mockResolvedValueOnce(result);
  return ask;
}

export function ok(data: unknown): AiResult<unknown> {
  return {
    kind: "ok",
    data,
    reply: { role: "assistant", text: "{}" },
    usage: { inputTokens: 3000, cachedTokens: 0, outputTokens: 100, costUsd: 0.014 },
  };
}

/** jsdom has no object URLs. */
export function fakeObjectUrls() {
  Object.defineProperty(URL, "createObjectURL", { configurable: true, value: () => "blob:bon" });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: () => undefined });
}
