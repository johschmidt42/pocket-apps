import { NameDialog, type NameRequest } from "@pocket-apps/core/name-dialog";
import { Accordion } from "@pocket-apps/ui/components/accordion";
import { Button } from "@pocket-apps/ui/components/button";
import { Plus } from "lucide-react";
import { useState } from "react";
import { FactDialog, type FactDialogState } from "./fact-dialog.tsx";
import { addDocument } from "./documents.ts";
import {
  addFact,
  addGroup,
  changeFact,
  findFact,
  hasValue,
  newId,
  removeQuestion,
  type ListName,
  removeFact,
  removeGroup,
  renameGroup,
} from "./facts.ts";
import { GroupHistory } from "./group-history.tsx";
import { listIconName } from "./group-icon.ts";
import { ContactList } from "./contact-list.tsx";
import { contactCount } from "./contacts.ts";
import { DocumentList } from "./document-list.tsx";
import { GroupItem } from "./group-item.tsx";
import { LIST_TEXTS } from "./list-texts.ts";
import { PartnerApplications } from "./partner-applications.tsx";
import { PartnerProjects } from "./partner-projects.tsx";
import { useDataFile } from "./schema.ts";
import { StateDayDialog, type StateDayTarget } from "./state-day-dialog.tsx";
import { addEarlierState } from "./states.ts";
import { todayIso } from "./values.ts";

/** The name dialog of a group. `groupId` is `null` for a new group. */
type GroupNaming = { request: NameRequest; groupId: string | null };

/** What the fact dialog works on. The dialog gets the fact itself from the data of the moment. */
type FactTarget =
  | { kind: "closed" }
  | { kind: "new"; groupId: string; groupTitle: string }
  | { kind: "edit"; factId: string };

type FactListViewProps = {
  list: ListName;
  /** The ID of the one item to show, on its own page. `null`: all items of the list. */
  only?: string | null;
  /** Shows the own page of a client, a platform or a project. The master data have no pages. */
  onOpenEntry?: (id: string) => void;
  /** Leaves the own page, after the user removed its item. */
  onBack?: () => void;
};

/**
 * One tab: the groups of the list `list` and the dialogs. Each group starts closed. A click on a
 * group shows its facts. With `only`, it is the own page of one item, which is always open. Use
 * it only inside `DataFileProvider`.
 */
export function FactListView({ list, only = null, onOpenEntry, onBack }: FactListViewProps) {
  const { data, update } = useDataFile();
  const [target, setTarget] = useState<FactTarget>({ kind: "closed" });
  const [naming, setNaming] = useState<GroupNaming | null>(null);
  /** The IDs of the open groups. */
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  /** The IDs of the open earlier states of the groups. */
  const [openStates, setOpenStates] = useState<string[]>([]);
  /** The ID of the earlier state that the user just added: the page scrolls to it. */
  const [newStateId, setNewStateId] = useState<string | null>(null);
  const [dayTarget, setDayTarget] = useState<StateDayTarget>({ kind: "closed" });

  const texts = LIST_TEXTS[list];
  const groups = only === null ? data[list] : data[list].filter((group) => group.id === only);
  const facts = groups.flatMap((group) => group.facts);
  const filled = facts.filter(hasValue).length;
  const editedFact = target.kind === "edit" ? findFact(data, target.factId) : null;
  // A fact that is gone (for example after a load of another version) closes the dialog.
  const dialog: FactDialogState =
    target.kind === "edit"
      ? editedFact
        ? { kind: "edit", fact: editedFact }
        : { kind: "closed" }
      : target;

  function closeFactDialog() {
    setTarget({ kind: "closed" });
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="sr-only">{texts.heading}</h2>
      {groups.length === 0 ? (
        <p className="rounded-2xl bg-muted/50 p-6 text-center text-sm text-muted-foreground">
          {texts.empty}
        </p>
      ) : (
        <>
          {only === null && (
            <p className="px-1 text-sm text-muted-foreground">
              {filled} von {facts.length} Angaben eingetragen
            </p>
          )}
          <Accordion
            type="multiple"
            value={only === null ? openGroups : [only]}
            onValueChange={(ids) => {
              setOpenGroups(ids);
              // A card that opens again does not scroll to the state that was new before.
              setNewStateId(null);
            }}
            className="gap-2 overflow-visible rounded-none border-0"
          >
            {groups.map((group) => (
              <GroupItem
                key={group.id}
                group={group}
                standalone={only !== null}
                onOpenPage={
                  onOpenEntry && list !== "groups"
                    ? () => {
                        onOpenEntry(group.id);
                      }
                    : null
                }
                icon={listIconName(list, group.title)}
                onAddFact={() => {
                  setTarget({ kind: "new", groupId: group.id, groupTitle: group.title });
                }}
                onEditFact={(factId) => {
                  setTarget({ kind: "edit", factId });
                }}
                onRename={() => {
                  setNaming({ request: { kind: "rename", name: group.title }, groupId: group.id });
                }}
                onRemove={() => {
                  const contacts = contactCount(data, group.id);
                  const question = texts.confirmRemove(group.title, group.facts.length, contacts);
                  if (!window.confirm(question)) return;
                  update((business) => removeGroup(business, group.id));
                  if (only !== null) onBack?.();
                }}
                onSwitchState={
                  list === "groups" && group.facts.some(hasValue)
                    ? () => {
                        setDayTarget({ kind: "switch", groupId: group.id });
                      }
                    : null
                }
                onAddEarlierState={
                  list === "groups"
                    ? () => {
                        // The new state opens: the user fills in its facts next.
                        const id = newId();
                        update((business) => addEarlierState(business, group.id, id, newId));
                        setOpenStates([...openStates, id]);
                        setNewStateId(id);
                      }
                    : null
                }
              >
                {list === "groups" && (
                  <GroupHistory
                    group={group}
                    openStates={openStates}
                    newStateId={newStateId}
                    onOpenChange={(stateId, open) => {
                      setOpenStates(
                        open ? [...openStates, stateId] : openStates.filter((id) => id !== stateId),
                      );
                    }}
                    onChangeDay={(stateId) => {
                      setDayTarget({ kind: "day", groupId: group.id, stateId });
                    }}
                    onEditFact={(factId) => {
                      setTarget({ kind: "edit", factId });
                    }}
                    onAddFact={(stateId, range) => {
                      setTarget({
                        kind: "new",
                        groupId: stateId,
                        groupTitle: `${group.title} (${range})`,
                      });
                    }}
                  />
                )}
                {list !== "groups" && (
                  <>
                    <ContactList ownerId={group.id} />
                    <DocumentList ownerId={group.id} ownerTitle={group.title} />
                    {onOpenEntry && (
                      <>
                        <PartnerProjects partnerId={group.id} onOpenEntry={onOpenEntry} />
                        <PartnerApplications partnerId={group.id} onOpenEntry={onOpenEntry} />
                      </>
                    )}
                  </>
                )}
              </GroupItem>
            ))}
          </Accordion>
        </>
      )}
      {only === null && (
        <Button
          variant="outline"
          className="h-11 rounded-2xl border-dashed text-muted-foreground"
          onClick={() => {
            setNaming({ request: { kind: "new" }, groupId: null });
          }}
        >
          <Plus data-icon="inline-start" />
          {texts.add}
        </Button>
      )}
      <FactDialog
        state={dialog}
        today={todayIso()}
        onSave={(input, keepOldValue, document) => {
          if (target.kind !== "closed") {
            const factId = target.kind === "edit" ? target.factId : newId();
            const earlierId = keepOldValue ? newId() : null;
            const documentId = newId();
            update((business) => {
              const changed =
                target.kind === "edit"
                  ? changeFact(business, factId, input, earlierId)
                  : addFact(business, target.groupId, factId, input);
              // After the change: the document belongs to the new value, not to the old one.
              return document === null
                ? changed
                : addDocument(changed, factId, documentId, document);
            });
          }
          closeFactDialog();
        }}
        onRemove={() => {
          if (target.kind !== "edit" || !editedFact) return;
          const { label, documents, earlier } = editedFact;
          const question = removeQuestion(`Angabe „${label}“`, documents, earlier.length);
          if (!window.confirm(question)) return;
          const { factId } = target;
          update((business) => removeFact(business, factId));
          closeFactDialog();
        }}
        onClose={closeFactDialog}
      />
      <StateDayDialog
        target={dayTarget}
        onClose={() => {
          setDayTarget({ kind: "closed" });
        }}
      />
      <NameDialog
        request={naming?.request ?? null}
        texts={{
          newTitle: texts.newTitle,
          renameTitle: texts.renameTitle,
          label: texts.nameLabel,
          placeholder: texts.namePlaceholder,
        }}
        onSave={(title) => {
          if (!naming) return;
          const { groupId } = naming;
          if (groupId === null) {
            // A new group opens: the user adds its first fact next.
            const id = newId();
            update((business) => addGroup(business, list, id, title));
            setOpenGroups([...openGroups, id]);
          } else {
            update((business) => renameGroup(business, groupId, title));
          }
          setNaming(null);
        }}
        onClose={() => {
          setNaming(null);
        }}
      />
    </div>
  );
}
