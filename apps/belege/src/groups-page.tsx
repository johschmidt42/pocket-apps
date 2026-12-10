import { NameDialog, type NameRequest } from "@pocket-apps/core/name-dialog";
import { newId } from "@pocket-apps/core/new-id";
import { Button } from "@pocket-apps/ui/components/button";
import { DragHandle } from "@pocket-apps/ui/drag-handle";
import { moveById, moveTo, useDragSort } from "@pocket-apps/ui/drag-sort";
import { SortHint } from "@pocket-apps/ui/sort-hint";
import { ArrowLeft, Plus } from "lucide-react";
import { useState } from "react";
import { GroupCard } from "./group-card.tsx";
import { addGroup } from "./groups.ts";
import { useDataFile } from "./schema.ts";

const NEW_GROUP_TEXTS = {
  newTitle: "Neue Gruppe",
  renameTitle: "Gruppe umbenennen",
  label: "Name der Gruppe",
  placeholder: "z. B. Auto",
};

/** The page "Gruppen": the groups, their categories and their lump sums. */
export function GroupsPage({ onBack }: { onBack: () => void }) {
  const { data, update } = useDataFile();
  const [request, setRequest] = useState<NameRequest | null>(null);
  const sort = useDragSort({
    onDrop: (draggedId, targetId, position) => {
      update((current) => ({
        ...current,
        groups: moveTo(current.groups, draggedId, targetId, position),
      }));
    },
    onStep: (id, direction) => {
      update((current) => ({ ...current, groups: moveById(current.groups, id, direction) }));
    },
  });

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4">
      <SortHint />
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label="Zurück" onClick={onBack}>
          <ArrowLeft />
        </Button>
        <h2 className="flex-1 text-xl font-semibold">Gruppen</h2>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setRequest({ kind: "new" });
          }}
        >
          <Plus data-icon="inline-start" />
          Gruppe
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Eine Gruppe sammelt Belege einer Art, zum Beispiel „Werbungskosten“ oder „Auto“. Die
        Reihenfolge der Kategorien gibt ihre Farben.
      </p>
      <ol className="flex flex-col gap-3" {...sort.listProps()}>
        {data.groups.map((group) => (
          <li key={group.id} {...sort.rowProps(group.id)} className={sort.rowClass(group.id)}>
            <GroupCard
              group={group}
              handle={<DragHandle name={group.name} {...sort.handleProps(group.id)} />}
            />
          </li>
        ))}
      </ol>
      <NameDialog
        request={request}
        texts={NEW_GROUP_TEXTS}
        onSave={(name) => {
          update((current) => addGroup(current, { groupId: newId(), categoryId: newId() }, name));
          setRequest(null);
        }}
        onClose={() => {
          setRequest(null);
        }}
      />
    </main>
  );
}
