import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@pocket-apps/ui/components/accordion";
import { Badge } from "@pocket-apps/ui/components/badge";
import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Check, Pencil, Plus, Send, SquareArrowOutUpRight, Trash2 } from "lucide-react";
import { useId } from "react";
import { isClosed, latestStep, STEP_LABELS, summaryText } from "./applications.ts";
import { ContactList } from "./contact-list.tsx";
import { DetailRow } from "./detail-row.tsx";
import { EntryLink } from "./entry-link.tsx";
import type { Application } from "./schema.ts";
import { StepList } from "./step-list.tsx";

type ApplicationItemProps = {
  application: Application;
  /** The name of the platform of the application, or `null`. */
  platformTitle: string | null;
  /** Today as an ISO day: the closed card shows how long the application waits. */
  today: string;
  /** True while the application shows its details. Then the line with the summary is not there. */
  isOpen: boolean;
  /** True on the own page of the application: it is always open and has no button for its page. */
  standalone: boolean;
  /** True while the user changes the application. Then it shows the buttons to change it. */
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  /** Shows the own page of a platform or of this application. */
  onOpenEntry: (id: string) => void;
  /** Opens the dialog for the fields of the application. */
  onEdit: () => void;
  onRemove: () => void;
  onAddStep: () => void;
  onEditStep: (stepId: string) => void;
};

/**
 * One application as a card in the accordion. Closed: the title, the status, the company, the
 * platform and how long the status is old. Open: the details, the steps as a time line and the
 * contacts. The button for a new step is always there: it is what the user does most. The other
 * buttons that change things show only after a click on "Bearbeiten". A step gets a document in
 * its dialog. Use it only inside
 * `Accordion` and `DataFileProvider`.
 */
export function ApplicationItem({
  application,
  platformTitle,
  today,
  isOpen,
  standalone,
  editing,
  onEditingChange,
  onOpenEntry,
  onEdit,
  onRemove,
  onAddStep,
  onEditStep,
}: ApplicationItemProps) {
  const titleId = useId();
  const stepsId = useId();
  const status = latestStep(application).kind;
  const closed = isClosed(application);
  const { platformId, title } = application;
  const hasDetails =
    (platformId !== null && platformTitle !== null) ||
    [application.company, application.rate, application.note].some((text) => text !== "");
  return (
    <AccordionItem
      value={application.id}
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
            closed ? "bg-muted text-muted-foreground" : "bg-chart-4/15 text-chart-4",
          )}
        >
          <Send className="size-5" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span id={titleId} className="text-base font-semibold wrap-anywhere">
            {title}
          </span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Badge
              variant={status === "accepted" ? "default" : closed ? "outline" : "secondary"}
              className={cn(
                "font-normal",
                closed && status !== "accepted" && "text-muted-foreground",
              )}
            >
              {STEP_LABELS[status]}
            </Badge>
            {!isOpen && (
              <span className="min-w-0 text-xs font-normal wrap-anywhere text-muted-foreground">
                {summaryText(application, platformTitle, today)}
              </span>
            )}
          </span>
        </span>
      </AccordionTrigger>
      {/* `h-auto`: the content grows while the application is open (a new step, a document). */}
      <AccordionContent className="flex h-auto flex-col gap-3 [&_p:not(:last-child)]:mb-0">
        {hasDetails && (
          <dl className="flex flex-col">
            {application.company !== "" && (
              <DetailRow label="Firma">{application.company}</DetailRow>
            )}
            {platformId !== null && platformTitle !== null && (
              <DetailRow label="Vermittler">
                <EntryLink
                  onOpen={() => {
                    onOpenEntry(platformId);
                  }}
                >
                  {platformTitle}
                </EntryLink>
              </DetailRow>
            )}
            {application.rate !== "" && (
              <DetailRow label="Stundensatz">{application.rate}</DetailRow>
            )}
            {application.note !== "" && <DetailRow label="Notiz">{application.note}</DetailRow>}
          </dl>
        )}
        <section aria-labelledby={stepsId} className="flex flex-col gap-3 border-t pt-3">
          <div className="flex min-h-8 items-center justify-between gap-2">
            <h4 id={stepsId} className="text-sm font-semibold">
              Verlauf
            </h4>
            <Button
              size="sm"
              variant="outline"
              aria-label={`Schritt zu ${title} hinzufügen`}
              onClick={onAddStep}
            >
              <Plus data-icon="inline-start" />
              Schritt
            </Button>
          </div>
          <StepList application={application} editing={editing} onEditStep={onEditStep} />
        </section>
        {(application.contacts.length > 0 || editing) && (
          <ContactList ownerId={application.id} editing={editing} ofApplication />
        )}
        {editing ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
            <Button
              size="sm"
              variant="outline"
              aria-label={`Angaben von ${title} ändern`}
              onClick={onEdit}
            >
              <Pencil data-icon="inline-start" />
              Angaben
            </Button>
            <div className="flex items-center gap-1">
              <Button
                size="icon-sm"
                variant="ghost"
                className="text-muted-foreground"
                aria-label={`Bewerbung ${title} löschen`}
                title={`Bewerbung ${title} löschen`}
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
            {!standalone && (
              <Button
                size="sm"
                variant="ghost"
                className="text-muted-foreground"
                aria-label={`Seite von ${title} öffnen`}
                onClick={() => {
                  onOpenEntry(application.id);
                }}
              >
                <SquareArrowOutUpRight data-icon="inline-start" />
                Eigene Seite
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              className="-mr-2 text-muted-foreground"
              aria-label={`Bewerbung ${title} bearbeiten`}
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
