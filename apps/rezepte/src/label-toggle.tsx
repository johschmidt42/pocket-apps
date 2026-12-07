import { Toggle } from "@pocket-apps/ui/components/toggle";
import { LABEL_ICONS, labelIcon } from "./label-icons.ts";

export type LabelToggleProps = {
  label: string;
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
};

/** One label with its icon as a switch, in the filter of the list and in the form. A long label ends in "…". */
export function LabelToggle({ label, pressed, onPressedChange }: LabelToggleProps) {
  const Icon = LABEL_ICONS[labelIcon(label)];
  return (
    <Toggle
      variant="outline"
      size="sm"
      className="max-w-full aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground pointer-coarse:h-9"
      pressed={pressed}
      onPressedChange={onPressedChange}
    >
      <Icon aria-hidden="true" />
      <span className="truncate">{label}</span>
    </Toggle>
  );
}
