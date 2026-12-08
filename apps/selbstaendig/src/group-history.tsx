import { Button } from "@pocket-apps/ui/components/button";
import { ArrowRightLeft, CalendarDays, History } from "lucide-react";
import { useId, useState } from "react";
import { DayDialog, type DayQuestion } from "./day-dialog.tsx";
import { EarlierStateItem } from "./earlier-state-item.tsx";
import { earlierRangeText, hasValue, newId } from "./facts.ts";
import { useDataFile, type Group } from "./schema.ts";
import {
  addEarlierState,
  changeStateDay,
  newestStateDay,
  removeEarlierState,
  startNewState,
  stateDayLimits,
} from "./states.ts";
import { formatDay, todayIso } from "./values.ts";

/** What the day dialog works on. `stateId` is the group (its state of today) or an earlier state. */
type DayTarget = { kind: "closed" } | { kind: "switch" } | { kind: "day"; stateId: string };

type GroupHistoryProps = {
  group: Group;
  /** True while the user changes the group. Then the history shows the buttons to change it. */
  editing: boolean;
  onEditFact: (factId: string) => void;
  /** Starts a new fact of the earlier state `stateId`. `range` is the time of the state as text. */
  onAddFact: (stateId: string, range: string) => void;
};

/** The question of the day dialog for `target`, or `null` if the dialog is closed. */
function dayQuestion(group: Group, target: DayTarget): DayQuestion | null {
  if (target.kind === "closed") return null;
  if (target.kind === "switch") {
    const today = todayIso();
    const min = newestStateDay(group);
    return {
      id: "switch",
      title: "Wechsel eintragen",
      description: `Die Angaben von „${group.title}“ bleiben als früherer Stand im Verlauf. Die Gruppe behält ihre Bezeichnungen. Danach trägst du die neuen Werte ein.`,
      label: "Neu seit (optional)",
      submit: "Wechsel eintragen",
      // The new state begins today, or on the first day of a state of today that begins later.
      day: min !== null && min > today ? min : today,
      min,
      max: null,
    };
  }
  const states = [group, ...group.earlier];
  const state = states.find((candidate) => candidate.id === target.stateId);
  // A state that is gone (for example after a load of another version) closes the dialog.
  if (!state) return null;
  return {
    id: state.id,
    title: "Beginn ändern",
    description:
      "Der erste Tag dieses Stands. Ein früherer Stand endet am ersten Tag des nächsten Stands.",
    label: "Gilt seit (optional)",
    submit: "Speichern",
    day: state.validFrom,
    ...stateDayLimits(group, state.id),
  };
}

/**
 * The history of one group of the master data: its state of today and its earlier states, each
 * with all its facts. For example the tax office before a move. It shows nothing for a group
 * without earlier states that the user does not change. Use it only inside `DataFileProvider`.
 */
export function GroupHistory({ group, editing, onEditFact, onAddFact }: GroupHistoryProps) {
  const { update } = useDataFile();
  const [target, setTarget] = useState<DayTarget>({ kind: "closed" });
  /** The IDs of the open earlier states. */
  const [openStates, setOpenStates] = useState<string[]>([]);
  const headingId = useId();

  if (group.earlier.length === 0 && !editing) return null;

  function closeDialog() {
    setTarget({ kind: "closed" });
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2 border-t pt-3">
      <h4 id={headingId} className="flex min-h-8 items-center text-sm font-semibold">
        Verlauf
      </h4>
      {group.earlier.length === 0 ? (
        <p className="text-muted-foreground">
          Noch keine früheren Stände. Ein früherer Stand hält alle Angaben zusammen fest, zum
          Beispiel das Finanzamt vor einem Umzug.
        </p>
      ) : (
        <ol aria-labelledby={headingId} className="ml-2.5 flex flex-col gap-1 border-l pl-4">
          <li className="relative flex min-h-10 flex-wrap items-center gap-x-2 before:absolute before:top-3.5 before:-left-[21px] before:size-2.5 before:rounded-full before:bg-primary">
            <span className="text-sm font-medium">Aktuell</span>
            {group.validFrom !== null && (
              <span className="text-sm text-muted-foreground">
                seit {formatDay(group.validFrom)}
              </span>
            )}
            {editing && (
              <Button
                size="sm"
                variant="ghost"
                className="text-muted-foreground"
                aria-label="Beginn des aktuellen Stands ändern"
                onClick={() => {
                  setTarget({ kind: "day", stateId: group.id });
                }}
              >
                <CalendarDays data-icon="inline-start" />
                Beginn
              </Button>
            )}
          </li>
          {group.earlier.map((state, index) => {
            const range = earlierRangeText(group, index);
            return (
              <EarlierStateItem
                key={state.id}
                state={state}
                range={range}
                isOpen={openStates.includes(state.id)}
                onOpenChange={(open) => {
                  setOpenStates(
                    open ? [...openStates, state.id] : openStates.filter((id) => id !== state.id),
                  );
                }}
                editing={editing}
                onEditFact={onEditFact}
                onAddFact={() => {
                  onAddFact(state.id, range);
                }}
                onChangeDay={() => {
                  setTarget({ kind: "day", stateId: state.id });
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
      )}
      {editing && (
        <div className="flex flex-wrap items-center gap-2">
          {group.facts.some(hasValue) && (
            <Button
              size="sm"
              variant="outline"
              aria-label={`Wechsel bei ${group.title} eintragen`}
              onClick={() => {
                setTarget({ kind: "switch" });
              }}
            >
              <ArrowRightLeft data-icon="inline-start" />
              Wechsel eintragen
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="text-muted-foreground"
            aria-label={`Früheren Stand von ${group.title} nachtragen`}
            onClick={() => {
              // The new state opens: the user fills in its facts next.
              const id = newId();
              update((business) => addEarlierState(business, group.id, id, newId));
              setOpenStates([...openStates, id]);
            }}
          >
            <History data-icon="inline-start" />
            Früheren Stand nachtragen
          </Button>
        </div>
      )}
      <DayDialog
        question={dayQuestion(group, target)}
        onSave={(day) => {
          if (target.kind === "switch") {
            update((business) => startNewState(business, group.id, newId(), day, newId));
          } else if (target.kind === "day") {
            const { stateId } = target;
            update((business) => changeStateDay(business, stateId, day));
          }
          closeDialog();
        }}
        onClose={closeDialog}
      />
    </section>
  );
}
