import { NameDialog, type NameRequest } from "@pocket-apps/core/name-dialog";
import { newId } from "@pocket-apps/core/new-id";
import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@pocket-apps/ui/components/card";
import { DragHandle } from "@pocket-apps/ui/drag-handle";
import { moveById, moveTo, useDragSort } from "@pocket-apps/ui/drag-sort";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import {
  addCategory,
  removeCategory,
  removeGroup,
  renameCategory,
  renameGroup,
  whyKeepCategory,
  whyKeepGroup,
} from "./groups.ts";
import { categoryColor } from "./receipts.ts";
import { useDataFile, type Group } from "./schema.ts";

const CATEGORY_TEXTS = {
  newTitle: "Neue Kategorie",
  renameTitle: "Kategorie umbenennen",
  label: "Name der Kategorie",
  placeholder: "z. B. Arbeitsmittel",
};

const GROUP_TEXTS = {
  newTitle: "Neue Gruppe",
  renameTitle: "Gruppe umbenennen",
  label: "Name der Gruppe",
  placeholder: "z. B. Auto",
};

export type GroupCardProps = {
  group: Group;
  /** The grip to move the group in the list of groups. */
  handle: ReactNode;
};

/** One group on the page "Gruppen": its name and its categories. */
export function GroupCard({ group, handle }: GroupCardProps) {
  const { data, update } = useDataFile();
  const id = useId();
  const [groupRequest, setGroupRequest] = useState<NameRequest | null>(null);
  // The category to rename, or a new one.
  const [categoryRequest, setCategoryRequest] = useState<{
    request: NameRequest;
    categoryId: string | null;
  } | null>(null);

  const sort = useDragSort({
    onDrop: (draggedId, targetId, position) => {
      update((current) => ({
        ...current,
        groups: current.groups.map((item) =>
          item.id === group.id
            ? { ...item, categories: moveTo(item.categories, draggedId, targetId, position) }
            : item,
        ),
      }));
    },
    onStep: (categoryId, direction) => {
      update((current) => ({
        ...current,
        groups: current.groups.map((item) =>
          item.id === group.id
            ? { ...item, categories: moveById(item.categories, categoryId, direction) }
            : item,
        ),
      }));
    },
  });

  function deleteGroup() {
    const reason = whyKeepGroup(data, group.id);
    if (reason !== null) {
      window.alert(`„${group.name}“ kann nicht weg. ${reason}`);
      return;
    }
    if (!window.confirm(`Gruppe „${group.name}“ löschen?`)) return;
    update((current) => removeGroup(current, group.id));
  }

  function deleteCategory(categoryId: string, name: string) {
    const reason = whyKeepCategory(data, group, categoryId);
    if (reason !== null) {
      window.alert(`„${name}“ kann nicht weg. ${reason}`);
      return;
    }
    if (!window.confirm(`Kategorie „${name}“ löschen?`)) return;
    update((current) => removeCategory(current, group.id, categoryId));
  }

  return (
    <Card size="sm" role="region" aria-labelledby={`${id}-name`}>
      <CardHeader className="flex flex-row items-center gap-2">
        {handle}
        <CardTitle className="min-w-0 flex-1">
          <h3 id={`${id}-name`} className="truncate text-base">
            {group.name}
          </h3>
        </CardTitle>
        <Button
          variant="ghost"
          size="icon-sm"
          className="pointer-coarse:size-8"
          aria-label={`${group.name} umbenennen`}
          onClick={() => {
            setGroupRequest({ kind: "rename", name: group.name });
          }}
        >
          <Pencil />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="pointer-coarse:size-8"
          aria-label={`${group.name} löschen`}
          onClick={deleteGroup}
        >
          <Trash2 />
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <section aria-labelledby={`${id}-categories`} className="flex flex-col gap-2">
          <h4 id={`${id}-categories`} className="text-sm font-medium">
            Kategorien
          </h4>
          <ol className="flex flex-col gap-1" {...sort.listProps()}>
            {group.categories.map((category, index) => (
              <li
                key={category.id}
                {...sort.rowProps(category.id)}
                className={`flex items-center gap-2 rounded-lg border bg-card px-1 py-0.5 ${sort.rowClass(category.id)}`}
              >
                <DragHandle name={category.name} {...sort.handleProps(category.id)} />
                <span
                  aria-hidden="true"
                  className={`size-3 shrink-0 rounded-full ${categoryColor(category, index)}`}
                />
                <span className="min-w-0 flex-1 truncate text-sm">{category.name}</span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="pointer-coarse:size-8"
                  aria-label={`${category.name} umbenennen`}
                  onClick={() => {
                    setCategoryRequest({
                      request: { kind: "rename", name: category.name },
                      categoryId: category.id,
                    });
                  }}
                >
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="pointer-coarse:size-8"
                  aria-label={`${category.name} löschen`}
                  onClick={() => {
                    deleteCategory(category.id, category.name);
                  }}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ol>
          <Button
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() => {
              setCategoryRequest({ request: { kind: "new" }, categoryId: null });
            }}
          >
            <Plus data-icon="inline-start" />
            Kategorie
          </Button>
        </section>
      </CardContent>

      <NameDialog
        request={groupRequest}
        texts={GROUP_TEXTS}
        onSave={(name) => {
          update((current) => renameGroup(current, group.id, name));
          setGroupRequest(null);
        }}
        onClose={() => {
          setGroupRequest(null);
        }}
      />
      <NameDialog
        request={categoryRequest?.request ?? null}
        texts={CATEGORY_TEXTS}
        onSave={(name) => {
          const categoryId = categoryRequest?.categoryId ?? null;
          update((current) =>
            categoryId === null
              ? addCategory(current, group.id, { id: newId(), name })
              : renameCategory(current, group.id, categoryId, name),
          );
          setCategoryRequest(null);
        }}
        onClose={() => {
          setCategoryRequest(null);
        }}
      />
    </Card>
  );
}
