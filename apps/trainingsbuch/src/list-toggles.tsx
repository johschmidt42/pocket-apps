import { Toggle } from "@pocket-apps/ui/components/toggle";
import { ListCheck, ListPlus, Star } from "lucide-react";
import type { List } from "./lists.ts";

/** A pressed switch is dark (light in dark mode): the user sees at once that it is on. */
const PRESSED_STYLE =
  "bg-background/60 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90";

export type ListTogglesProps = {
  /** For each list: is the workout in it? */
  inLists: Record<List, boolean>;
  onToggle: (list: List) => void;
};

/** The switches "Favorit" and "Als Nächstes" of one workout. */
export function ListToggles({ inLists, onToggle }: ListTogglesProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <Toggle
        variant="outline"
        size="sm"
        className={PRESSED_STYLE}
        pressed={inLists.favorites}
        onPressedChange={() => {
          onToggle("favorites");
        }}
      >
        <Star data-icon="inline-start" className={inLists.favorites ? "fill-current" : undefined} />
        Favorit
      </Toggle>
      <Toggle
        variant="outline"
        size="sm"
        className={PRESSED_STYLE}
        pressed={inLists.upNext}
        onPressedChange={() => {
          onToggle("upNext");
        }}
      >
        {inLists.upNext ? (
          <ListCheck data-icon="inline-start" />
        ) : (
          <ListPlus data-icon="inline-start" />
        )}
        Als Nächstes
      </Toggle>
    </div>
  );
}
