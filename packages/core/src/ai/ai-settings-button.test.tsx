import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it, vi } from "vitest";
import { DataFolderContext } from "../data-file/data-folder-context.ts";
import { createMemoryFolder } from "../data-file/testing.ts";
import { AiSettingsButton } from "./ai-settings-button.tsx";

describe("AiSettingsButton", () => {
  it("opens and closes the AI settings", async () => {
    vi.stubGlobal("indexedDB", new IDBFactory());
    const user = userEvent.setup();
    render(
      <DataFolderContext value={{ folder: createMemoryFolder(), appVersion: "1.0" }}>
        <AiSettingsButton />
      </DataFolderContext>,
    );

    await user.click(screen.getByRole("button", { name: "KI einrichten" }));
    expect(await screen.findByRole("dialog", { name: "KI einrichten" })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "KI einrichten" })).not.toBeInTheDocument();
  });
});
