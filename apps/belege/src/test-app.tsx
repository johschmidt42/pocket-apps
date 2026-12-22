// Opens the app for a unit test: a memory folder with a data file, and a fake AI.

import type { AskAi } from "@pocket-apps/core/ai";
import { createMemoryFolder, createMemoryFolderHost } from "@pocket-apps/core/data-file/testing";
import type { ShrinkPhoto } from "@pocket-apps/core/receipt-file";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { z } from "zod";
import { App } from "./app.tsx";
import { schema, type Receipt, type ReceiptData } from "./schema.ts";
import { fileText, testData } from "./test-data.ts";

/** The envelope of the data file. The schema of the app checks the data. */
const envelopeSchema = z.object({ data: z.unknown() });

export const THIS_YEAR = new Date().getFullYear();
export const DATA_FILE = "belege/belege.json";

/** The receipt in this year (2026 in the test data), or in the year before (2025). */
function inThisYear(receipt: Receipt): Receipt {
  const year = receipt.date.startsWith("2026") ? THIS_YEAR : THIS_YEAR - 1;
  return { ...receipt, date: `${String(year)}${receipt.date.slice(4)}` };
}

/** The test data with the receipts of 2026 in this year: the main page starts there. */
export function dataOfThisYear(data: ReceiptData = testData()): ReceiptData {
  return { ...data, receipts: data.receipts.map(inThisYear) };
}

/** A fake for the smaller photo: jsdom has no canvas. */
export async function fakeShrinkPhoto(file: Blob): Promise<Blob> {
  return new Blob([`klein: ${await file.text()}`], { type: "image/jpeg" });
}

export async function openApp(
  options: {
    data?: ReceiptData;
    ask?: AskAi;
    files?: Record<string, Blob>;
    shrinkPhoto?: ShrinkPhoto;
  } = {},
) {
  const folder = createMemoryFolder();
  folder.files.set(DATA_FILE, {
    text: fileText(options.data ?? dataOfThisYear()),
    lastModified: 1,
  });
  for (const [name, blob] of Object.entries(options.files ?? {})) {
    folder.blobs.set(`belege/${name}`, blob);
  }
  const user = userEvent.setup();
  render(
    <App
      folderHost={createMemoryFolderHost({ saved: folder })}
      {...(options.ask && { ask: options.ask })}
      shrinkPhoto={options.shrinkPhoto ?? fakeShrinkPhoto}
    />,
  );
  await screen.findByRole("button", { name: "Gruppen" });
  return { user, folder };
}

/** The data in the data file of the folder. */
export function savedData(folder: ReturnType<typeof createMemoryFolder>): ReceiptData {
  const text = folder.files.get(DATA_FILE)?.text ?? "{}";
  return schema.validate.parse(envelopeSchema.parse(JSON.parse(text)).data);
}

/** Waits until the data file meets `check`: the store saves 500 ms after a change. */
export async function waitForSaved(
  folder: ReturnType<typeof createMemoryFolder>,
  check: (data: ReceiptData) => void,
) {
  await waitFor(
    () => {
      check(savedData(folder));
    },
    { timeout: 3000 },
  );
}

/** jsdom has no object URLs. */
export function fakeObjectUrls() {
  Object.defineProperty(URL, "createObjectURL", { configurable: true, value: () => "blob:beleg" });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: () => undefined });
}
