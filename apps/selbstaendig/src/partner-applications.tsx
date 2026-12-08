import { useId } from "react";
import { applicationsOf, latestStep, STEP_LABELS } from "./applications.ts";
import { EntryLink } from "./entry-link.tsx";
import { APPLICATIONS_HEADING } from "./list-texts.ts";
import { useDataFile } from "./schema.ts";
import { formatDay } from "./values.ts";

type PartnerApplicationsProps = {
  /** The ID of a platform. */
  partnerId: string;
  /** Shows the own page of an application. */
  onOpenEntry: (id: string) => void;
};

/**
 * The applications through one platform as links, the newest status first. It shows nothing for a
 * partner without applications. Use it only inside `DataFileProvider`.
 */
export function PartnerApplications({ partnerId, onOpenEntry }: PartnerApplicationsProps) {
  const { data } = useDataFile();
  const headingId = useId();
  const applications = applicationsOf(data, partnerId);
  if (applications.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1 border-t pt-3">
      <h4 id={headingId} className="flex min-h-8 items-center text-sm font-semibold">
        {APPLICATIONS_HEADING}
      </h4>
      <ul aria-labelledby={headingId} className="flex flex-col text-sm">
        {applications.map((application) => {
          const status = latestStep(application);
          return (
            <li key={application.id} className="flex flex-wrap items-center gap-x-3">
              <EntryLink
                onOpen={() => {
                  onOpenEntry(application.id);
                }}
              >
                {application.title}
              </EntryLink>
              <span className="text-xs text-muted-foreground">
                {STEP_LABELS[status.kind]} · {formatDay(status.day)}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
