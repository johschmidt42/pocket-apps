import { LABEL_ICONS, labelIcon } from "./label-icons.ts";

/** A label of a recipe as a small pill with its icon, on a card and on the recipe page. */
export function LabelPill({ label }: { label: string }) {
  const Icon = LABEL_ICONS[labelIcon(label)];
  return (
    <span className="flex max-w-full items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium wrap-anywhere text-muted-foreground">
      <Icon aria-hidden="true" className="size-3 shrink-0" />
      {label}
    </span>
  );
}
