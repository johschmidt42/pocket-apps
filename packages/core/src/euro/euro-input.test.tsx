import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EuroInput } from "./euro-input.tsx";

describe("EuroInput", () => {
  it("is a decimal field with the euro sign, with or without own classes", () => {
    render(
      <>
        <EuroInput aria-label="Summe" />
        <EuroInput aria-label="Betrag" boxClassName="w-28" className="font-medium" />
      </>,
    );
    expect(screen.getByLabelText("Summe")).toHaveAttribute("inputmode", "decimal");
    expect(screen.getByLabelText("Betrag")).toHaveClass("font-medium");
    expect(screen.getAllByText("€")).toHaveLength(2);
  });

  it("has a full keyboard for an amount that can be negative", () => {
    render(<EuroInput aria-label="Betrag" signed />);
    expect(screen.getByLabelText("Betrag")).toHaveAttribute("inputmode", "text");
  });
});
