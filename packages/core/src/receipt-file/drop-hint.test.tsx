import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DropHint } from "./drop-hint.tsx";

describe("DropHint", () => {
  it("shows only while the user drags a file", () => {
    const { rerender } = render(<DropHint show={false} />);
    expect(screen.queryByText("Foto oder PDF hier ablegen")).not.toBeInTheDocument();
    rerender(<DropHint show />);
    expect(screen.getByText("Foto oder PDF hier ablegen")).toBeInTheDocument();
  });
});
