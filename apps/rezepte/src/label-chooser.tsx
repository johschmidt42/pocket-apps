import { Button } from "@pocket-apps/ui/components/button";
import { Input } from "@pocket-apps/ui/components/input";
import { Label } from "@pocket-apps/ui/components/label";
import { Plus } from "lucide-react";
import { useState } from "react";
import { LabelToggle } from "./label-toggle.tsx";
import { addLabel, hasLabel, removeLabel, uniqueLabels } from "./recipes.ts";

export type LabelChooserProps = {
  /** The labels of the recipe. */
  labels: readonly string[];
  /** The labels of all recipes. The user can switch them on with one tap. */
  knownLabels: readonly string[];
  onChange: (labels: string[]) => void;
};

/** The labels of a recipe in its form: the known labels as switches, and a field for a new one. */
export function LabelChooser({ labels, knownLabels, onChange }: LabelChooserProps) {
  const [text, setText] = useState("");
  // A new label of this form shows as a switch too, until the user saves the form.
  const choices = uniqueLabels([...knownLabels, ...labels]);

  function addTyped() {
    onChange(addLabel(labels, text, knownLabels));
    setText("");
  }

  return (
    <div role="group" aria-labelledby="labels-title" className="flex flex-col gap-2">
      <span id="labels-title" className="text-sm leading-none font-medium">
        Labels
      </span>
      {choices.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {choices.map((label) => (
            <LabelToggle
              key={label}
              label={label}
              pressed={hasLabel(labels, label)}
              onPressedChange={(pressed) => {
                onChange(
                  pressed ? addLabel(labels, label, knownLabels) : removeLabel(labels, label),
                );
              }}
            />
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <Label htmlFor="new-label" className="sr-only">
          Neues Label
        </Label>
        <Input
          id="new-label"
          className="min-w-0 flex-1 sm:max-w-xs"
          value={text}
          placeholder="Neues Label, z. B. vegetarisch"
          onChange={(event) => {
            setText(event.target.value);
          }}
          onKeyDown={(event) => {
            // Enter adds the label. It does not save the whole form.
            if (event.key !== "Enter") return;
            event.preventDefault();
            addTyped();
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Label hinzufügen"
          disabled={text.trim() === ""}
          onClick={addTyped}
        >
          <Plus />
        </Button>
      </div>
    </div>
  );
}
