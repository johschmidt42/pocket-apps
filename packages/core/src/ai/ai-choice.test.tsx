import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it, vi } from "vitest";
import { DataFolderContext } from "../data-file/data-folder-context.ts";
import { createMemoryFolder } from "../data-file/testing.ts";
import { AiChoice } from "./ai-choice.tsx";

describe("AiChoice", () => {
  it("shows the provider and the model, and opens the AI settings", async () => {
    vi.stubGlobal("indexedDB", new IDBFactory());
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <DataFolderContext value={{ folder: createMemoryFolder(), appVersion: "1.0" }}>
        <AiChoice provider="anthropic" model="claude-sonnet-5-5" onClose={onClose} />
      </DataFolderContext>,
    );

    expect(screen.getByText(/KI: Claude \(Anthropic\)/)).toHaveTextContent(
      "KI: Claude (Anthropic) · claude-sonnet-5-5",
    );
    await user.click(screen.getByRole("button", { name: "KI einrichten" }));
    expect(await screen.findByRole("dialog", { name: "KI einrichten" })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
    expect(screen.queryByRole("dialog", { name: "KI einrichten" })).not.toBeInTheDocument();
  });
});
