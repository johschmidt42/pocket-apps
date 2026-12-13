import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LoadingStatus } from "./loading-status.tsx";

describe("LoadingStatus", () => {
  it("says what the app does now", () => {
    render(<LoadingStatus delayed text="Daten werden geladen …" />);

    expect(screen.getByRole("status")).toHaveTextContent(/^Daten werden geladen …$/);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("offers a new try when the wait is long", async () => {
    const reload = vi.fn();
    vi.stubGlobal("location", { reload });
    render(<LoadingStatus text="Daten werden geladen …" slowAfterMs={10} />);

    await userEvent.click(await screen.findByRole("button", { name: "Neu versuchen" }));

    expect(screen.getByRole("status")).toHaveTextContent(
      "Das dauert länger als sonst. Die App wartet weiter.",
    );
    expect(reload).toHaveBeenCalledOnce();
  });
});
