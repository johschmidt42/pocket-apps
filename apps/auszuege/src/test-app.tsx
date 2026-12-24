// Opens the app for a unit test: a memory folder with a data file, and a fake AI.

import type { AiResult, AskAi } from "@pocket-apps/core/ai";
import { createMemoryFolder, createMemoryFolderHost } from "@pocket-apps/core/data-file/testing";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { z } from "zod";
import { App } from "./app.tsx";
import { schema, type StatementData } from "./schema.ts";
import { fileText, testData } from "./test-data.ts";

const DATA_FILE = "auszuege/auszuege.json";

const envelopeSchema = z.object({ data: z.unknown() });

export async function openApp(options: { data?: StatementData; ask?: AskAi } = {}) {
  const folder = createMemoryFolder();
  folder.files.set(DATA_FILE, { text: fileText(options.data ?? testData()), lastModified: 1 });
  folder.blobs.set("auszuege/2024-01-31-dkb-tagesgeld-2051.pdf", new Blob(["%PDF"]));
  const user = userEvent.setup();
  render(
    <App
      folderHost={createMemoryFolderHost({ saved: folder })}
      {...(options.ask && { ask: options.ask })}
    />,
  );
  await screen.findByRole("button", { name: "Auszug hinzufügen" });
  return { user, folder };
}

/** Waits until the data file meets `check`: the store saves 500 ms after a change. */
export async function waitForSaved(
  folder: ReturnType<typeof createMemoryFolder>,
  check: (data: StatementData) => void,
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
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: () => "blob:auszug",
  });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: () => undefined });
}
