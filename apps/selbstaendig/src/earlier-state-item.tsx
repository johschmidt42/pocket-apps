import { Button } from "@pocket-apps/ui/components/button";
import { CalendarDays, ChevronDown, Plus, Trash2 } from "lucide-react";
import { useId } from "react";
import { FactRow } from "./fact-row.tsx";
import { hasValue } from "./facts.ts";
import type { EarlierState } from "./schema.ts";
import { previewText } from "./values.ts";

type EarlierStateItemProps = {
  state: EarlierState;
  /** The time of the state as text, for example "bis 27.10.2026". */
  range: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  /** True for a state that the user just added: the page scrolls to it. */
  isNew: boolean;
  onEditFact: (factId: string) => void;
  onAddFact: () => void;
  onChangeDay: () => void;
  onRemove: () => void;
};

/** Scrolls to a new item: the button that adds it is at the top of the card, the item below it. */
function showItem(item: HTMLLIElement | null) {
  item?.scrollIntoView({ block: "center" });
}

/**
 * One earlier state of a group as an item of the time line. Closed: its time and its first values
 * in one line. Open: all its facts, to read, to copy and to change. Use it only inside a list.
 */
export function EarlierStateItem({
  state,
  range,
  isOpen,
  onOpenChange,
  isNew,
  onEditFact,
  onAddFact,
  onChangeDay,
  onRemove,
}: EarlierStateItemProps) {
  const contentId = useId();
  const values = state.facts.filter(hasValue).map((fact) => previewText(fact.value));
  return (
    <li
      ref={isNew ? showItem : undefined}
      className="relative flex flex-col gap-1 before:absolute before:top-3.5 before:-left-[21px] before:size-2.5 before:rounded-full before:border-2 before:border-muted-foreground/60 before:bg-card"
    >
      <Button
        variant="ghost"
        className="-ml-2 h-auto min-h-10 w-[calc(100%+0.5rem)] justify-between gap-2 px-2 py-1.5 text-left whitespace-normal"
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={() => {
          onOpenChange(!isOpen);
        }}
      >
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-sm font-medium">{range}</span>
          {!isOpen && (
            <span className="truncate text-xs font-normal text-muted-foreground">
              {values.length === 0 ? "Noch nichts eingetragen" : values.join(" · ")}
            </span>
          )}
        </span>
        <ChevronDown
          className={
            isOpen
              ? "rotate-180 text-muted-foreground transition-transform"
              : "text-muted-foreground transition-transform"
          }
        />
      </Button>
      {isOpen && (
        <div id={contentId} className="flex flex-col gap-2 pb-1">
          {state.facts.length === 0 ? (
            <p className="text-muted-foreground">Dieser Stand hat noch keine Angaben.</p>
          ) : (
            <dl className="flex flex-col divide-y">
              {state.facts.map((fact) => (
                <FactRow
                  key={fact.id}
                  fact={fact}
                  onEdit={() => {
                    onEditFact(fact.id);
                  }}
                />
              ))}
            </dl>
          )}
          <div className="flex flex-wrap items-center gap-1">
            <Button
              size="sm"
              variant="outline"
              aria-label={`Angabe zum Stand ${range} hinzufügen`}
              onClick={onAddFact}
            >
              <Plus data-icon="inline-start" />
              Angabe
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground"
              aria-label={`Beginn des Stands ${range} ändern`}
              onClick={onChangeDay}
            >
              <CalendarDays data-icon="inline-start" />
              Beginn
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              className="text-muted-foreground"
              aria-label={`Stand ${range} löschen`}
              title={`Stand ${range} löschen`}
              onClick={onRemove}
            >
              <Trash2 />
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
