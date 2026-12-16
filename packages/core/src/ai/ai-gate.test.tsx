import { Dialog, DialogContent } from "@pocket-apps/ui/components/dialog";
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

function inDialog(children: ReactNode) {
  return (
    <Dialog open>
      <DialogContent>{children}</DialogContent>
    </Dialog>
  );
}

function inFolder(folder: DataFolder, children: ReactNode) {
  return inDialog(
    <DataFolderContext value={{ folder, appVersion: "1.0" }}>{children}</DataFolderContext>,
  );
}

function gate(ask?: AskAi) {
  return (
    <AiGate
      ask={ask}
      title="Rezept mit KI lesen"
      description="Füg den Text eines Rezepts ein."
      feature="liest Rezepte"
    >
      {(ai) => (
        <p>
          Bereit: {ai.provider} {ai.model}
        </p>
      )}
    </AiGate>
  );
}

describe("AiGate", () => {
  beforeEach(() => {
    vi.stubGlobal("indexedDB", new IDBFactory());
  });

  it("shows the title, the description and the content with the fake of a test at once", () => {
    const ask = vi.fn() as unknown as AskAi;

    render(inDialog(gate(ask)));

    const dialog = screen.getByRole("dialog", { name: "Rezept mit KI lesen" });
    expect(dialog).toHaveAccessibleDescription("Füg den Text eines Rezepts ein.");
    expect(screen.getByText("Bereit: anthropic claude-test")).toBeInTheDocument();
    // Under the content: the choice of the user and the way to change it.
    expect(screen.getByText(/KI: Claude/)).toHaveTextContent(
      "KI: Claude (Anthropic) · claude-test",
    );
    expect(screen.getByRole("button", { name: "KI einrichten" })).toBeInTheDocument();
  });

  it("shows only the title and a spinner while it loads, then the setup notice", async () => {
    render(inFolder(createMemoryFolder(), gate()));

    expect(screen.getByRole("heading", { name: "Rezept mit KI lesen" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Lädt die KI-Einstellungen …");
    expect(screen.queryByText("Füg den Text eines Rezepts ein.")).not.toBeInTheDocument();
    expect(await screen.findByText(/Die KI liest Rezepte\./)).toBeInTheDocument();
    expect(screen.queryByText("Füg den Text eines Rezepts ein.")).not.toBeInTheDocument();
    expect(screen.queryByText(/Bereit/)).not.toBeInTheDocument();
  });

  it("shows the error of broken settings", async () => {
    const folder = createMemoryFolder();
    folder.files.set(AI_FILE, { text: "kaputt", lastModified: 1 });

    render(inFolder(folder, gate()));

    expect(await screen.findByText("Die Datei ist keine gültige JSON-Datei.")).toBeInTheDocument();
    expect(screen.queryByText("Füg den Text eines Rezepts ein.")).not.toBeInTheDocument();
  });
});
