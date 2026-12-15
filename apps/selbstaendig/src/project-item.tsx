import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@pocket-apps/ui/components/accordion";
import { Badge } from "@pocket-apps/ui/components/badge";
import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { FolderKanban, Pencil } from "lucide-react";
import { useId, type ReactNode } from "react";
import { CardActions } from "./card-actions.tsx";
import { CheckDocumentsButton } from "./check-documents-button.tsx";
import { DetailRow } from "./detail-row.tsx";
import { EntryLink } from "./entry-link.tsx";
import { durationText, periodText, type ProjectContact } from "./projects.ts";
import type { Project } from "./schema.ts";

type ProjectItemProps = {
  project: Project;
  /** The names of the client and of the platform of the project, or `null`. */
  clientTitle: string | null;
  platformTitle: string | null;
  /** The contact for the project, with the client or the platform that has it, or `null`. */
  contact: ProjectContact | null;
  /** Today as an ISO day: a project without a last day counts until today. */
  today: string;
  /** True while the project shows its details. Then the line with the summary is not there. */
  isOpen: boolean;
  /** True on the own page of the project: it is always open and has no button for its page. */
  standalone: boolean;
  /** Shows the own page of a client, a platform or a project. */
  onOpenEntry: (id: string) => void;
  onEdit: () => void;
  /** More content of the open project, between the details and the buttons. */
  children?: ReactNode;
};

/**
 * One project as a card in the accordion. Closed: the title, the client and the time. Open: all
 * details, with links to the client and the platform. Use it only inside `Accordion`.
 */
export function ProjectItem({
  project,
  clientTitle,
  platformTitle,
  contact,
  today,
  isOpen,
  standalone,
  onOpenEntry,
  onEdit,
  children,
}: ProjectItemProps) {
  const titleId = useId();
  const period = periodText(project.start, project.end);
  const duration = durationText(project.start, project.end, today);
  const time = [period, duration].filter((part) => part !== "").join(" · ");
  const summary = [clientTitle ?? "", time].filter((part) => part !== "").join(" · ");
  const runs = project.start !== null && project.end === null;
  const { clientId, platformId } = project;
  const hasDetails =
    summary !== "" ||
    platformTitle !== null ||
    contact !== null ||
    [project.role, project.description, project.tech].some((text) => text !== "");
  return (
    <AccordionItem
      value={project.id}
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
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-chart-2/15 text-chart-2">
          <FolderKanban className="size-5" aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span id={titleId} className="text-base font-semibold wrap-anywhere">
            {project.title}
          </span>
          {!isOpen && (
            <span className="truncate text-xs font-normal text-muted-foreground">
              {summary === "" ? "Noch keine Details" : summary}
            </span>
          )}
        </span>
        {runs && (
          <Badge variant="secondary" className="font-normal">
            läuft
          </Badge>
        )}
      </AccordionTrigger>
      {/* `h-auto`: the content can grow while the project is open. */}
      <AccordionContent className="flex h-auto flex-col gap-2 [&_p:not(:last-child)]:mb-0">
        <CardActions
          main={
            <Button
              size="sm"
              variant="outline"
              aria-label={`Projekt ${project.title} bearbeiten`}
              onClick={onEdit}
            >
              <Pencil data-icon="inline-start" />
              Bearbeiten
            </Button>
          }
          pageLabel={`Seite von ${project.title} öffnen`}
          onOpenPage={
            standalone
              ? null
              : () => {
                  onOpenEntry(project.id);
                }
          }
        >
          <CheckDocumentsButton itemId={project.id} title={project.title} />
        </CardActions>
        {hasDetails ? (
          <dl className="flex flex-col">
            {clientId !== null && clientTitle !== null && (
              <DetailRow label="Kunde">
                <EntryLink
                  onOpen={() => {
                    onOpenEntry(clientId);
                  }}
                >
                  {clientTitle}
                </EntryLink>
              </DetailRow>
            )}
            {platformId !== null && platformTitle !== null && (
              <DetailRow label="Plattform">
                <EntryLink
                  onOpen={() => {
                    onOpenEntry(platformId);
                  }}
                >
                  {platformTitle}
                </EntryLink>
              </DetailRow>
            )}
            {contact !== null && (
              <DetailRow label="Ansprechpartner">
                <span className="flex flex-wrap items-center gap-x-2">
                  <EntryLink
                    onOpen={() => {
                      onOpenEntry(contact.partner.id);
                    }}
                  >
                    {contact.contact.name}
                  </EntryLink>
                  {contact.contact.role !== "" && (
                    <span className="text-xs font-normal text-muted-foreground">
                      {contact.contact.role}
                    </span>
                  )}
                </span>
              </DetailRow>
            )}
            {time !== "" && <DetailRow label="Zeitraum">{time}</DetailRow>}
            {project.role !== "" && <DetailRow label="Rolle">{project.role}</DetailRow>}
            {project.description !== "" && (
              <DetailRow label="Inhalt">{project.description}</DetailRow>
            )}
            {project.tech !== "" && <DetailRow label="Technik">{project.tech}</DetailRow>}
          </dl>
        ) : (
          <p className="text-muted-foreground">
            Noch keine Details. Trage sie mit „Bearbeiten“ ein.
          </p>
        )}
        {children}
      </AccordionContent>
    </AccordionItem>
  );
}
