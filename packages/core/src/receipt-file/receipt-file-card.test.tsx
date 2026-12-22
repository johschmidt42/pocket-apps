import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { AiState, AskAi } from "../ai/index.ts";
import { ReceiptFileCard, type ReceiptFileCardProps } from "./receipt-file-card.tsx";

const ask: AskAi = () => Promise.resolve({ kind: "canceled" });
const READY: AiState = { status: "ready", ask, provider: "anthropic", model: "claude-test" };
const file = new File(["%PDF"], "bon.pdf", { type: "application/pdf" });

function show(props: Partial<ReceiptFileCardProps> = {}) {
  const calls = {
    onPick: vi.fn(),
    onClear: vi.fn(),
    onForget: vi.fn(),
    onRead: vi.fn(),
    onAbort: vi.fn(),
    onSetupClose: vi.fn(),
  };
  render(
    <ReceiptFileCard
      texts={{
        title: "Bon",
        empty: "Noch keine Datei.",
        inputLabel: "Bon-Datei",
        feature: "liest Bons",
        data: "der Bon",
        reading: "Die KI liest …",
        read: "Gelesen.",
        readAgainQuestion: "Noch einmal?",
      }}
      file={null}
      savedName={null}
      lostName={null}
      ai={READY}
      status="idle"
      disabled={false}
      {...calls}
      {...props}
    />,
  );
  return { user: userEvent.setup(), ...calls };
}

describe("ReceiptFileCard", () => {
  it("takes a file", async () => {
    const { user, onPick } = show();
    expect(screen.getByText("Noch keine Datei.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mit KI lesen" })).not.toBeInTheDocument();
    await user.upload(screen.getByLabelText("Bon-Datei"), file);
    expect(onPick).toHaveBeenCalledWith(file);
  });

  it("shows the saved file, or the file that is gone after a reload", async () => {
    show({ savedName: "alt.pdf" });
    expect(screen.getByText("alt.pdf")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Andere Datei wählen" })).toBeInTheDocument();
    const { user, onForget } = show({ lostName: "weg.pdf" });
    expect(screen.getByText(/„weg.pdf“ ist nach dem Neuladen weg/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ohne Datei weiter" }));
    expect(onForget).toHaveBeenCalled();
    show({ lostName: "neu.pdf", savedName: "alt.pdf" });
    expect(screen.getByRole("button", { name: "Alte Datei behalten" })).toBeInTheDocument();
  });

  it("lets the AI read the picked file, or removes the file", async () => {
    const { user, onRead, onClear } = show({ file });
    await user.click(screen.getByRole("button", { name: "Mit KI lesen" }));
    expect(onRead).toHaveBeenCalledWith(ask, file);
    await user.click(screen.getByRole("button", { name: "bon.pdf abwählen" }));
    expect(onClear).toHaveBeenCalled();
  });

  it("cancels while the AI reads", async () => {
    const { user, onAbort } = show({ file, status: "reading", disabled: true });
    expect(screen.getByRole("status")).toHaveTextContent("Die KI liest …");
    await user.click(screen.getByRole("button", { name: "Abbrechen" }));
    expect(onAbort).toHaveBeenCalled();
  });

  it("asks before the AI reads once more", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    const { user, onRead } = show({ file, status: "read" });
    expect(screen.getByText("Gelesen.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Noch einmal lesen" }));
    expect(onRead).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Noch einmal lesen" }));
    expect(confirm).toHaveBeenCalledWith("Noch einmal?");
    expect(onRead).toHaveBeenCalledWith(ask, file);
  });

  it("says what the AI needs first", () => {
    show({ file, ai: { status: "error", message: "Kaputt." } });
    expect(screen.getByText("Kaputt.")).toBeInTheDocument();
    show({ file, ai: { status: "not-set-up" } });
    expect(screen.getByText(/Die KI liest Bons/)).toBeInTheDocument();
    show({ file, ai: { status: "loading" } });
    expect(screen.queryByRole("button", { name: "Mit KI lesen" })).not.toBeInTheDocument();
  });
});
