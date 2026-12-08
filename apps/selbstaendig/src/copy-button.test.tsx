import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CopyButton } from "./copy-button.tsx";

describe("CopyButton", () => {
  it("copies the text and shows the result for a short time", async () => {
    const user = userEvent.setup();
    render(<CopyButton text="DE02120300000000202051" name="IBAN" />);

    await user.click(screen.getByRole("button", { name: "IBAN kopieren" }));

    expect(await screen.findByRole("button", { name: "IBAN kopiert" })).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe("DE02120300000000202051");
    expect(
      await screen.findByRole("button", { name: "IBAN kopieren" }, { timeout: 3000 }),
    ).toBeInTheDocument();
  });

  it("says when the browser does not allow the copy", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("not allowed"));
    render(<CopyButton text="DE123456789" name="Umsatzsteuer-ID" />);

    await user.click(screen.getByRole("button", { name: "Umsatzsteuer-ID kopieren" }));

    expect(
      await screen.findByRole("button", { name: "Umsatzsteuer-ID: Kopieren nicht möglich" }),
    ).toBeInTheDocument();
  });
});
