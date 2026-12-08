import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@pocket-apps/ui/components/accordion";
import { Badge } from "@pocket-apps/ui/components/badge";
import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Check, Pencil, Plus, SquareArrowOutUpRight, TextCursorInput, Trash2 } from "lucide-react";
import { useId, type ReactNode } from "react";
import { FactRow } from "./fact-row.tsx";
import { hasValue } from "./facts.ts";
import { GROUP_ICON_CLASSES, GROUP_ICONS, type GroupIconName } from "./group-icon.ts";
import type { Group } from "./schema.ts";
import { previewText } from "./values.ts";

type GroupItemProps = {
  group: Group;
  /** True while the group shows its facts. Then the line with the first values is not there. */
  isOpen: boolean;
  icon: GroupIconName;
  /** True while the user changes the group. Then the group shows the buttons to change it. */
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  /** The names of the buttons that change, rename and remove the group, for a screen reader. */
  editLabel: string;
  renameLabel: string;
  removeLabel: string;
  /** More content of the open group, between the facts and the buttons. */
  children?: ReactNode;
  /** True on the own page of the item: it is always open. */
  standalone?: boolean;
  /** Shows the own page of the item. `null`: the item has no own page. */
  onOpenPage?: (() => void) | null;
  onAddFact: () => void;
  onEditFact: (factId: string) => void;
  onRename: () => void;
  onRemove: () => void;
};

/**
 * One group as a card in the accordion. Closed: the icon, the title, the first values in one line,
 * and how many facts have no value. Open: the facts, to read and to copy. The buttons that change
 * the group and its facts show only after a click on "Bearbeiten". Use it only inside `Accordion`.
 */
export function GroupItem({
  group,
  isOpen,
  icon,
  editing,
  onEditingChange,
  editLabel,
  children,
  standalone = false,
  onOpenPage = null,
  renameLabel,
  removeLabel,
  onAddFact,
  onEditFact,
  onRename,
  onRemove,
}: GroupItemProps) {
  const Icon = GROUP_ICONS[icon];
  const titleId = useId();
  const values = group.facts.filter(hasValue).map((fact) => previewText(fact.value));
  const emptyCount = group.facts.length - values.length;
  return (
    <AccordionItem
      value={group.id}
      disabled={standalone}
      role="group"
      aria-labelledby={titleId}
      className="rounded-2xl border bg-card transition-shadow data-open:bg-card data-open:shadow-md"
    >
      <AccordionTrigger
        className={cn(
          "min-w-0 items-center gap-3 rounded-2xl hover:bg-muted/50 hover:no-underline focus-visible:ring-[3px] focus-visible:ring-ring/50",
          standalone && "disabled:opacity-100 [&>svg]:hidden!",
        )}
      >
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            GROUP_ICON_CLASSES[icon],
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span id={titleId} className="text-base font-semibold wrap-anywhere">
            {group.title}
          </span>{" "}
          <span className="sr-only">
            {values.length} von {group.facts.length} Angaben eingetragen
          </span>
          {!isOpen && (
            <span aria-hidden className="truncate text-xs font-normal text-muted-foreground">
              {values.length === 0 ? "Noch nichts eingetragen" : values.join(" · ")}
            </span>
          )}
        </span>
        {emptyCount > 0 && values.length > 0 && (
          <Badge variant="outline" aria-hidden className="font-normal text-muted-foreground">
            {emptyCount} offen
          </Badge>
        )}
      </AccordionTrigger>
      {/* `h-auto`: the content grows while the group is open (a new fact, the history of a fact).
          The fixed height of the component would cut it off. */}
      <AccordionContent className="flex h-auto flex-col gap-2 [&_p:not(:last-child)]:mb-0">
        {group.facts.length === 0 ? (
          <p className="px-1 text-muted-foreground">
            Noch keine Angaben. Füge die erste mit „Bearbeiten“ und „Angabe“ hinzu.
          </p>
        ) : (
          <dl className="flex flex-col">
            {group.facts.map((fact) => (
              <FactRow
                key={fact.id}
                fact={fact}
                editing={editing}
                onEdit={() => {
                  onEditFact(fact.id);
                }}
              />
            ))}
          </dl>
        )}
        {children}
        {editing ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
            <Button
              size="sm"
              variant="outline"
              aria-label={`Angabe zu ${group.title} hinzufügen`}
              onClick={onAddFact}
            >
              <Plus data-icon="inline-start" />
              Angabe
            </Button>
            <div className="flex items-center gap-1">
              <Button
                size="icon-sm"
                variant="ghost"
                className="text-muted-foreground"
                aria-label={renameLabel}
                title={renameLabel}
                onClick={onRename}
              >
                <TextCursorInput />
              </Button>
              <Button
                size="icon-sm"
                variant="ghost"
                className="text-muted-foreground"
                aria-label={removeLabel}
                title={removeLabel}
                onClick={onRemove}
              >
                <Trash2 />
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  onEditingChange(false);
                }}
              >
                <Check data-icon="inline-start" />
                Fertig
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-end gap-1">
            {onOpenPage && !standalone && (
              <Button
                size="sm"
                variant="ghost"
                className="text-muted-foreground"
                aria-label={`Seite von ${group.title} öffnen`}
                onClick={onOpenPage}
              >
                <SquareArrowOutUpRight data-icon="inline-start" />
                Eigene Seite
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              className="-mr-2 text-muted-foreground"
              aria-label={editLabel}
              onClick={() => {
                onEditingChange(true);
              }}
            >
              <Pencil data-icon="inline-start" />
              Bearbeiten
            </Button>
          </div>
        )}
      </AccordionContent>
    </AccordionItem>
  );
}
