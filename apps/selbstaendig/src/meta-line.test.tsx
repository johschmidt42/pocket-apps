import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MetaLine } from "./meta-line.tsx";

describe("MetaLine", () => {
  it("shows the time and the note with a dot between them", () => {
    render(<MetaLine time="seit 27.10.2026" note="nach dem Umzug" />);

    expect(screen.getByRole("paragraph")).toHaveTextContent("seit 27.10.2026 · nach dem Umzug");
  });

  it("shows only the time or only the note without a dot", () => {
    const { rerender } = render(<MetaLine time="Früher" note="" />);
    expect(screen.getByRole("paragraph")).toHaveTextContent(/^Früher$/);

    rerender(<MetaLine time="" note="nach dem Umzug" />);
    expect(screen.getByRole("paragraph")).toHaveTextContent(/^nach dem Umzug$/);
  });

  it("shows nothing without a time and a note", () => {
    const { container } = render(<MetaLine time="" note="" />);

    expect(container).toBeEmptyDOMElement();
  });
});
