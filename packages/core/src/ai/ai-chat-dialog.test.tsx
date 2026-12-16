import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AiChatDialog } from "./ai-chat-dialog.tsx";
import type { AskAi } from "./ask.ts";

describe("AiChatDialog", () => {
  it("shows the chat in a dialog that a click outside does not close", async () => {
    const onClose = vi.fn();
    // Radix sets `pointer-events: none` on the page behind the dialog. A real click still reaches it.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(
      <AiChatDialog
        open
        onClose={onClose}
        ask={vi.fn() as unknown as AskAi}
        title="Frag die KI"
        description="Frag nach dem Rezept."
        feature="beantwortet Fragen"
        instructions="r"
        context="c"
        suggestions={["Frage?"]}
        placeholder=""
        data="d"
      />,
    );

    const dialog = screen.getByRole("dialog", { name: "Frag die KI" });
    expect(dialog).toHaveAccessibleDescription("Frag nach dem Rezept.");
    expect(screen.getByRole("button", { name: "Frage?" })).toBeInTheDocument();
    await user.click(document.body);
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
