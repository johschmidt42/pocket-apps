import { DayDialog, type DayQuestion } from "./day-dialog.tsx";
import { newId } from "./facts.ts";
import { useDataFile, type Group } from "./schema.ts";
import { changeStateDay, newestStateDay, startNewState, stateDayLimits } from "./states.ts";
import { todayIso } from "./values.ts";

/**
 * What the dialog works on. "switch": a new state of the group `groupId`. "day": the first day of
 * the state `stateId`. This is the group itself (its state of today) or an earlier state.
 */
export type StateDayTarget =
  | { kind: "closed" }
  | { kind: "switch"; groupId: string }
  | { kind: "day"; groupId: string; stateId: string };

/** The question of the dialog for `target`, or `null` if the dialog is closed. */
function dayQuestion(groups: readonly Group[], target: StateDayTarget): DayQuestion | null {
  if (target.kind === "closed") return null;
  const group = groups.find((candidate) => candidate.id === target.groupId);
  // A group that is gone (for example after a load of another version) closes the dialog.
  if (!group) return null;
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
  // So does a state that is gone.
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

type StateDayDialogProps = {
  target: StateDayTarget;
  onClose: () => void;
};

/**
 * Asks for the first day of a new state or of a state that is there, and saves the answer. Use it
 * only inside `DataFileProvider`.
 */
export function StateDayDialog({ target, onClose }: StateDayDialogProps) {
  const { data, update } = useDataFile();
  return (
    <DayDialog
      question={dayQuestion(data.groups, target)}
      onSave={(day) => {
        if (target.kind === "switch") {
          update((business) => startNewState(business, target.groupId, newId(), day, newId));
        } else if (target.kind === "day") {
          update((business) => changeStateDay(business, target.stateId, day));
        }
        onClose();
      }}
      onClose={onClose}
    />
  );
}
