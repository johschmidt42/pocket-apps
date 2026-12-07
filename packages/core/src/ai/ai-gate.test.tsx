import { render, screen } from "@testing-library/react";
import { IDBFactory } from "fake-indexeddb";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DataFolderContext } from "../data-file/data-folder-context.ts";
import type { DataFolder } from "../data-file/folder.ts";
import { createMemoryFolder } from "../data-file/testing.ts";
import { AiGate } from "./ai-gate.tsx";
import { AI_FILE } from "./ai-file.ts";
import type { AskAi } from "./ask.ts";

function inFolder(folder: DataFolder, children: ReactNode) {
  return <DataFolderContext value={{ folder, appVersion: "1.0" }}>{children}</DataFolderContext>;
}

const content = (ai: { provider: string; model: string }) => (
  <p>
    Bereit: {ai.provider} {ai.model}
  </p>
);

describe("AiGate", () => {
  beforeEach(() => {
    vi.stubGlobal("indexedDB", new IDBFactory());
  });

  it("shows the content with the fake of a test at once", () => {
    const ask = vi.fn() as unknown as AskAi;

    render(
      <AiGate ask={ask} feature="liest Rezepte">
        {content}
      </AiGate>,
    );

    expect(screen.getByText("Bereit: anthropic claude-test")).toBeInTheDocument();
  });

  it("shows a short text while it loads, then the setup notice", async () => {
    render(inFolder(createMemoryFolder(), <AiGate feature="liest Rezepte">{content}</AiGate>));

    expect(screen.getByRole("status")).toHaveTextContent("Lädt die KI-Einstellungen …");
    expect(await screen.findByText(/Die KI liest Rezepte\./)).toBeInTheDocument();
    expect(screen.queryByText(/Bereit/)).not.toBeInTheDocument();
  });

  it("shows the error of broken settings", async () => {
    const folder = createMemoryFolder();
    folder.files.set(AI_FILE, { text: "kaputt", lastModified: 1 });

    render(inFolder(folder, <AiGate feature="liest Rezepte">{content}</AiGate>));

    expect(await screen.findByText("Die Datei ist keine gültige JSON-Datei.")).toBeInTheDocument();
  });
});
