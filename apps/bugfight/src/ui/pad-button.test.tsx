import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PadButton } from "./pad-button.tsx";

describe("PadButton", () => {
  it("gives B its own size, so that a button does not make it as small as an icon", () => {
    render(<PadButton part="b" />);
    // A button of packages/ui gives each svg without a class "size-" the size 16 px.
    expect(screen.getByRole("img", { hidden: true }).getAttribute("class")).toMatch(/\bsize-\[/);
  });
});
