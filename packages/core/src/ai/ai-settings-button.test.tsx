import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IDBFactory } from "fake-indexeddb";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DataFolderContext } from "../data-file/data-folder-context.ts";
import { createMemoryFolder } from "../data-file/testing.ts";
import { AI_NOT_READY_HINT, AiButton } from "./ai-button.tsx";
import { writeAiSettings } from "./ai-file.ts";
import { writeAiKeyDates, writeAiKeys } from "./ai-keys.ts";
import { AiSettingsButton } from "./ai-settings-button.tsx";
import { AiSetupNotice } from "./ai-setup-notice.tsx";

/** The day `days` after today, in the local time ("2027-03-31"). */
function dayFromToday(days: number): string {
  const today = new Date();
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
  const month = String(day.getMonth() + 1).padStart(2, "0");
  return `${String(day.getFullYear())}-${month}-${String(day.getDate()).padStart(2, "0")}`;
}

/** A data folder with Claude, and in the browser a key with this last day (`undefined`: no key). */
async function claudeFolder(expires: string | null | undefined) {
  const folder = createMemoryFolder();
  await writeAiSettings(
    folder,
    { active: "anthropic", models: { anthropic: "claude-sonnet-5-5", openai: null } },
    "1.0",
  );
  if (expires !== undefined) {
    await writeAiKeys({ anthropic: "sk-ant-1", openai: null });
    await writeAiKeyDates({ anthropic: expires, openai: null });
  }
  return folder;
}

function showInFolder(folder: ReturnType<typeof createMemoryFolder>) {
  const user = userEvent.setup();
  render(
    <DataFolderContext value={{ folder, appVersion: "1.0" }}>
      <AiSettingsButton />
      <AiButton>Frag die KI</AiButton>
    </DataFolderContext>,
  );
  return user;
}

/** The button in the header: the first "KI einrichten" (the setup notice has one too). */
const settingsButton = () => screen.getAllByRole("button", { name: "KI einrichten" })[0]!;

describe("AiSettingsButton and AiButton", () => {
  beforeEach(() => {
    vi.stubGlobal("indexedDB", new IDBFactory());
  });

  it("shows the provider and the model when the AI is ready, and a normal AI button", async () => {
    showInFolder(await claudeFolder(null));

    await vi.waitFor(() => {
      expect(settingsButton()).toHaveAccessibleDescription(
        "KI: Claude (Anthropic) · claude-sonnet-5-5",
      );
    });
    const aiButton = screen.getByRole("button", { name: "Frag die KI" });
    expect(aiButton).not.toHaveClass("opacity-50");
    expect(aiButton).not.toHaveAttribute("title");
  });

  it("says when the key ends soon", async () => {
    showInFolder(await claudeFolder(dayFromToday(3)));

    await vi.waitFor(() => {
      expect(settingsButton()).toHaveAccessibleDescription(
        "KI: Claude (Anthropic) · claude-sonnet-5-5. Der Key läuft in 3 Tagen ab.",
      );
    });
    expect(screen.getByRole("button", { name: "Frag die KI" })).not.toHaveClass("opacity-50");
  });

  it("says nothing about the last day when the key has more than 14 days left", async () => {
    showInFolder(await claudeFolder(dayFromToday(15)));

    await vi.waitFor(() => {
      expect(settingsButton()).toHaveAccessibleDescription(
        "KI: Claude (Anthropic) · claude-sonnet-5-5",
      );
    });
  });

  it("makes the AI buttons gray without a key, and opens the settings", async () => {
    const user = showInFolder(await claudeFolder(undefined));

    const aiButton = screen.getByRole("button", { name: "Frag die KI" });
    await vi.waitFor(() => {
      expect(aiButton).toHaveClass("opacity-50");
    });
    expect(aiButton).toHaveAccessibleDescription(AI_NOT_READY_HINT);
    expect(settingsButton()).toHaveAccessibleDescription("Die KI ist noch nicht eingerichtet.");

    await user.click(settingsButton());
    expect(await screen.findByRole("dialog", { name: "KI einrichten" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "KI einrichten" })).not.toBeInTheDocument();
  });

  it("makes the AI buttons gray when the key is past its last day", async () => {
    const folder = await claudeFolder(dayFromToday(-1));
    render(
      <DataFolderContext value={{ folder, appVersion: "1.0" }}>
        <AiSettingsButton />
        <AiButton title="Fragen">Frag die KI</AiButton>
        <AiSetupNotice feature="liest Rezepte" onClose={vi.fn()} />
      </DataFolderContext>,
    );

    const [year, month, day] = dayFromToday(-1).split("-");
    const date = `${day ?? ""}.${month ?? ""}.${year ?? ""}`;
    expect(
      await screen.findByText(
        `Dein API-Key für Claude (Anthropic) ist am ${date} abgelaufen. Trag einen neuen Key ein.`,
      ),
    ).toBeInTheDocument();
    expect(settingsButton()).toHaveAccessibleDescription(`Der Key ist am ${date} abgelaufen.`);
    expect(screen.getByRole("button", { name: "Frag die KI" })).toHaveAccessibleDescription(
      AI_NOT_READY_HINT,
    );
  });

  it("makes the AI buttons gray without a data folder and with a broken file", async () => {
    const { rerender } = render(<AiButton title="Fragen">Frag die KI</AiButton>);
    expect(screen.getByRole("button", { name: "Frag die KI" })).toHaveClass("opacity-50");

    const folder = createMemoryFolder();
    folder.files.set("ai/ai.json", { text: "{nope", lastModified: 1 });
    rerender(
      <DataFolderContext value={{ folder, appVersion: "1.0" }}>
        <AiButton title="Fragen">Frag die KI</AiButton>
      </DataFolderContext>,
    );
    // While the app reads the file, the button looks as usual, with its own title.
    expect(screen.getByRole("button", { name: "Frag die KI" })).toHaveAttribute("title", "Fragen");
    await vi.waitFor(() => {
      expect(screen.getByRole("button", { name: "Frag die KI" })).toHaveClass("opacity-50");
    });
  });
});
