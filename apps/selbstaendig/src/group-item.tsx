import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@pocket-apps/ui/components/accordion";
import { Badge } from "@pocket-apps/ui/components/badge";
import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Plus } from "lucide-react";
import { useId, type ReactNode } from "react";
import { CardActions } from "./card-actions.tsx";
import { CheckDocumentsButton } from "./check-documents-button.tsx";
import { FactRow } from "./fact-row.tsx";
import { factCountText, hasValue } from "./facts.ts";
import { GROUP_ICON_CLASSES, GROUP_ICONS, type GroupIconName } from "./group-icon.ts";
import { GroupMenu } from "./group-menu.tsx";
import type { Group } from "./schema.ts";

type GroupItemProps = {
  group: Group;
  icon: GroupIconName;
  /** More content of the open group, below the facts. */
  children?: ReactNode;
  /** True on the own page of the item: it is always open. */
  standalone?: boolean;
  /** Shows the own page of the item. `null`: the item has no own page. */
  onOpenPage?: (() => void) | null;
  onAddFact: () => void;
  onEditFact: (factId: string) => void;
  onRename: () => void;
  onRemove: () => void;
  /** Starts a new state of the group. `null`: not possible. */
  onSwitchState: (() => void) | null;
  /** Adds an earlier state of the group. `null`: the group has no states. */
  onAddEarlierState: (() => void) | null;
};

/**
 * One group as a card in the accordion. Closed: the icon, the title, the number of facts, and how
 * many facts have no value. It shows no value: a value can be private, for example the number of a
 * card. Open: the buttons at the top, then the facts, to read, to copy and to change. The actions
 * on the whole group, for example "Umbenennen", are in its menu. Use it only inside `Accordion`.
 */
export function GroupItem({
  group,
  icon,
  children,
  standalone = false,
  onOpenPage = null,
  onAddFact,
  onEditFact,
  onRename,
  onRemove,
  onSwitchState,
  onAddEarlierState,
}: GroupItemProps) {
  const Icon = GROUP_ICONS[icon];
  const titleId = useId();
  const filledCount = group.facts.filter(hasValue).length;
  const emptyCount = group.facts.length - filledCount;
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
            {filledCount} von {group.facts.length} Angaben eingetragen
          </span>
          <span aria-hidden className="text-xs font-normal text-muted-foreground">
            {factCountText(group.facts.length)}
          </span>
        </span>
        {emptyCount > 0 && (
          <Badge variant="outline" aria-hidden className="font-normal text-muted-foreground">
            {emptyCount} offen
          </Badge>
        )}
      </AccordionTrigger>
      {/* `h-auto`: the content grows while the group is open (a new fact, the history of a fact).
          The fixed height of the component would cut it off. */}
      <AccordionContent className="flex h-auto flex-col gap-2 [&_p:not(:last-child)]:mb-0">
        <CardActions
          main={
            <Button
              size="sm"
              variant="outline"
              aria-label={`Angabe zu ${group.title} hinzufügen`}
              onClick={onAddFact}
            >
              <Plus data-icon="inline-start" />
              Angabe
            </Button>
          }
          menu={
            <GroupMenu
              title={group.title}
              onRename={onRename}
              onRemove={onRemove}
              onSwitchState={onSwitchState}
              onAddEarlierState={onAddEarlierState}
            />
          }
          pageLabel={`Seite von ${group.title} öffnen`}
          onOpenPage={standalone ? null : onOpenPage}
        >
          <CheckDocumentsButton itemId={group.id} title={group.title} />
        </CardActions>
        {group.facts.length === 0 ? (
          <p className="px-1 text-muted-foreground">
            Noch keine Angaben. Füge die erste mit „Angabe“ hinzu.
          </p>
        ) : (
          <dl className="flex flex-col divide-y">
            {group.facts.map((fact) => (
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
        {children}
      </AccordionContent>
    </AccordionItem>
  );
}
