import { Button } from "@pocket-apps/ui/components/button";
import { CalendarDays } from "lucide-react";
import { useId } from "react";
import { EarlierStateItem } from "./earlier-state-item.tsx";
import { earlierRangeText } from "./facts.ts";
import { useDataFile, type Group } from "./schema.ts";
import { removeEarlierState } from "./states.ts";
import { formatDay } from "./values.ts";

type GroupHistoryProps = {
  group: Group;
  /** The IDs of the open earlier states. */
  openStates: readonly string[];
  onOpenChange: (stateId: string, open: boolean) => void;
  /** The ID of the state that the user just added, or `null`. */
  newStateId: string | null;
  onEditFact: (factId: string) => void;
  /** Starts a new fact of the earlier state `stateId`. `range` is the time of the state as text. */
  onAddFact: (stateId: string, range: string) => void;
  /** Changes the first day of a state: the group itself (its state of today) or an earlier one. */
  onChangeDay: (stateId: string) => void;
};

/**
 * The history of one group of the master data: its state of today and its earlier states, each
 * with all its facts. For example the tax office before a move. It shows nothing for a group
 * without earlier states: the menu of the group adds the first one. Use it only inside
 * `DataFileProvider`.
 */
export function GroupHistory({
  group,
  openStates,
  onOpenChange,
  newStateId,
  onEditFact,
  onAddFact,
  onChangeDay,
}: GroupHistoryProps) {
  const { update } = useDataFile();
  const headingId = useId();

  if (group.earlier.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2 border-t pt-3">
      <h4 id={headingId} className="flex min-h-8 items-center text-sm font-semibold">
        Verlauf
      </h4>
      <ol aria-labelledby={headingId} className="ml-2.5 flex flex-col gap-1 border-l pl-4">
        <li className="relative flex min-h-10 flex-wrap items-center gap-x-2 before:absolute before:top-3.5 before:-left-[21px] before:size-2.5 before:rounded-full before:bg-primary">
          <span className="text-sm font-medium">Aktuell</span>
          {group.validFrom !== null && (
            <span className="text-sm text-muted-foreground">seit {formatDay(group.validFrom)}</span>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="text-muted-foreground"
            aria-label="Beginn des aktuellen Stands ändern"
            onClick={() => {
              onChangeDay(group.id);
            }}
          >
            <CalendarDays data-icon="inline-start" />
            Beginn
          </Button>
        </li>
        {group.earlier.map((state, index) => {
          const range = earlierRangeText(group, index);
          return (
            <EarlierStateItem
              key={state.id}
              state={state}
              range={range}
              isOpen={openStates.includes(state.id)}
              isNew={state.id === newStateId}
              onOpenChange={(open) => {
                onOpenChange(state.id, open);
              }}
              onEditFact={onEditFact}
              onAddFact={() => {
                onAddFact(state.id, range);
              }}
              onChangeDay={() => {
                onChangeDay(state.id);
              }}
              onRemove={() => {
                const facts = state.facts.length;
                const content = facts === 1 ? "1 Angabe" : `${String(facts)} Angaben`;
                if (!window.confirm(`Früheren Stand „${range}“ mit ${content} löschen?`)) return;
                update((business) => removeEarlierState(business, state.id));
              }}
            />
          );
        })}
      </ol>
    </section>
  );
}
