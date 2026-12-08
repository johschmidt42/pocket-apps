import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LoadFields } from "./load-fields.tsx";
import { NO_EXERCISE, type LoadDraft } from "./loads.ts";

describe("LoadFields", () => {
  it("keeps the exercise of a weight that the workout no longer has", () => {
    const drafts: LoadDraft[] = [{ id: "a", kg: "24", exercise: "kettlebell-swing" }];
    render(
      <LoadFields exercises={["pull-up"]} drafts={drafts} showErrors={false} onChange={vi.fn()} />,
    );

    expect(screen.getByLabelText("Übung 1")).toHaveDisplayValue("Kettlebell Swing");
  });

  it("gives a weight for the whole workout and marks a row with a problem", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(drafts: LoadDraft[]) => void>();
    const drafts: LoadDraft[] = [{ id: "a", kg: "9", exercise: "" }];
    render(<LoadFields exercises={["pull-up"]} drafts={drafts} showErrors onChange={onChange} />);

    expect(screen.getByLabelText("Übung 1")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Gewicht in kg 1")).toHaveAttribute("aria-invalid", "false");
    await user.selectOptions(screen.getByLabelText("Übung 1"), NO_EXERCISE);
    expect(onChange).toHaveBeenLastCalledWith([{ id: "a", kg: "9", exercise: NO_EXERCISE }]);
  });
});
