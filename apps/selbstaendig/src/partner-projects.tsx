import { useId } from "react";
import { EntryLink } from "./entry-link.tsx";
import { PROJECTS_HEADING } from "./list-texts.ts";
import { periodText, projectsOf } from "./projects.ts";
import { useDataFile } from "./schema.ts";

type PartnerProjectsProps = {
  /** The ID of a client or of a platform. */
  partnerId: string;
  /** Shows the own page of a project. */
  onOpenEntry: (id: string) => void;
};

/**
 * The projects of one client or platform as links, the newest first. It shows nothing for a
 * partner without projects. Use it only inside `DataFileProvider`.
 */
export function PartnerProjects({ partnerId, onOpenEntry }: PartnerProjectsProps) {
  const { data } = useDataFile();
  const headingId = useId();
  const projects = projectsOf(data, partnerId);
  if (projects.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1 border-t pt-3">
      <h4 id={headingId} className="flex min-h-8 items-center text-sm font-semibold">
        {PROJECTS_HEADING}
      </h4>
      <ul aria-labelledby={headingId} className="flex flex-col text-sm">
        {projects.map((project) => (
          <li key={project.id} className="flex flex-wrap items-center gap-x-3">
            <EntryLink
              onOpen={() => {
                onOpenEntry(project.id);
              }}
            >
              {project.title}
            </EntryLink>
            <span className="text-xs text-muted-foreground">
              {periodText(project.start, project.end)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
