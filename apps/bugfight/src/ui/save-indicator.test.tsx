import { render, screen, waitForElementToBeRemoved } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SaveIndicator } from "./save-indicator.tsx";

// The sign is only for the eyes (the status line under the header speaks to a screen reader): the tests find its text.
const text = (name: string) => screen.queryByText(name);
const NAMES = ["Saving …", "Saved", "Not saved"];

describe("the sign of a save in the field", () => {
  it("shows nothing without a folder, and nothing at the start when the file is saved", () => {
    const view = render(<SaveIndicator save={null} />);
    for (const name of NAMES) expect(text(name)).not.toBeInTheDocument();
    view.rerender(<SaveIndicator save="saved" />);
    for (const name of NAMES) expect(text(name)).not.toBeInTheDocument();
  });

  it("shows the save while it runs, then Saved for a short time", async () => {
    const view = render(<SaveIndicator save="saved" />);
    view.rerender(<SaveIndicator save="pending" />);
    expect(text("Saving …")).toBeInTheDocument();
    view.rerender(<SaveIndicator save="saving" />);
    expect(text("Saving …")).toBeInTheDocument();
    view.rerender(<SaveIndicator save="saved" />);
    expect(text("Saved")).toBeInTheDocument();
    await waitForElementToBeRemoved(() => text("Saved"), { timeout: 3000 });
  });

  it("keeps a warning after a failed save or a conflict", () => {
    const view = render(<SaveIndicator save="failed" />);
    expect(text("Not saved")).toBeInTheDocument();
    view.rerender(<SaveIndicator save="conflict" />);
    expect(text("Not saved")).toBeInTheDocument();
    // After a failed save, a later success shows nothing more.
    view.rerender(<SaveIndicator save="saved" />);
    for (const name of NAMES) expect(text(name)).not.toBeInTheDocument();
  });

  it("shows a checkpoint of the journey in place of the save: a turning circle and the word", () => {
    const view = render(<SaveIndicator save="saving" checkpoint={1} />);
    expect(text("Checkpoint")).toBeInTheDocument();
    expect(text("Saving …")).not.toBeInTheDocument();
    view.rerender(<SaveIndicator save="saved" checkpoint={null} />);
    expect(text("Checkpoint")).not.toBeInTheDocument();
  });
});
