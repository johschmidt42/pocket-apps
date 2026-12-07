import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DragHandle } from "./drag-handle.tsx";

describe("DragHandle", () => {
  it("does not send the form around it", async () => {
    const submit = vi.fn();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <DragHandle name="Schritt 1" />
      </form>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Schritt 1 verschieben" }));

    expect(submit).not.toHaveBeenCalled();
  });
});
