import { NameDialog, type NameRequest } from "@pocket-apps/core/name-dialog";
import { Accordion } from "@pocket-apps/ui/components/accordion";
import { Button } from "@pocket-apps/ui/components/button";
import { Plus } from "lucide-react";
import { useState } from "react";
import { FactDialog, type FactDialogState } from "./fact-dialog.tsx";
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
  /** The IDs of the groups that the user changes: they show the buttons to change them. */
  const [editedGroups, setEditedGroups] = useState<string[]>([]);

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
            onValueChange={setOpenGroups}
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
                editing={editedGroups.includes(group.id)}
                onEditingChange={(editing) => {
                  setEditedGroups(
                    editing
                      ? [...editedGroups, group.id]
                      : editedGroups.filter((id) => id !== group.id),
                  );
                }}
                editLabel={texts.edit(group.title)}
                icon={listIconName(list, group.title)}
                renameLabel={texts.rename(group.title)}
                removeLabel={texts.remove(group.title)}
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
              >
                {list === "groups" && (
                  <GroupHistory
                    group={group}
                    editing={editedGroups.includes(group.id)}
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
                    <ContactList ownerId={group.id} editing={editedGroups.includes(group.id)} />
                    <DocumentList
                      ownerId={group.id}
                      ownerTitle={group.title}
                      editing={editedGroups.includes(group.id)}
                    />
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
        onSave={(input, keepOldValue) => {
          if (target.kind === "new") {
            const { groupId } = target;
            update((business) => addFact(business, groupId, newId(), input));
          } else if (target.kind === "edit") {
            const { factId } = target;
            update((business) =>
              changeFact(business, factId, input, keepOldValue ? newId() : null),
            );
          }
          closeFactDialog();
        }}
        onRemove={() => {
          if (target.kind !== "edit" || !editedFact) return;
          const { label, documents, earlier } = editedFact;
          const question = removeQuestion(`Angabe „${label}“`, documents.length, earlier.length);
          if (!window.confirm(question)) return;
          const { factId } = target;
          update((business) => removeFact(business, factId));
          closeFactDialog();
        }}
        onClose={closeFactDialog}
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
            // A new group opens with its buttons: the user adds its first fact next.
            const id = newId();
            update((business) => addGroup(business, list, id, title));
            setOpenGroups([...openGroups, id]);
            setEditedGroups([...editedGroups, id]);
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
