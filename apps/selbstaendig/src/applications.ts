import { documentAddress, placeFor, type DocumentInput, type KnownPlace } from "./documents.ts";
import { documentCountText } from "./facts.ts";
import type { Application, ApplicationStep, Business, StepKind } from "./schema.ts";
import { formatDay } from "./values.ts";

/** The fields of an application that the user types in the application dialog. */
export type ApplicationInput = Pick<
  Application,
  "title" | "company" | "platformId" | "rate" | "note"
>;

/** The fields of a step that the user types in the step dialog. */
export type StepInput = Pick<ApplicationStep, "kind" | "day" | "note">;

/** The German name of each step. The name of the newest step is the status of the application. */
export const STEP_LABELS: Record<StepKind, string> = {
  applied: "Beworben",
  contacted: "Anfrage erhalten",
  replied: "Geantwortet",
  followedUp: "Nachgefragt",
  presented: "Beim Kunden vorgestellt",
  interview: "Kennenlernen",
  accepted: "Zusage",
  rejected: "Absage",
  withdrawn: "Selbst abgesagt",
  ghosted: "Keine Antwort",
};

/** The two steps that can start an application. */
export const FIRST_STEP_KINDS = ["applied", "contacted"] as const satisfies readonly StepKind[];

/** A step that can start an application. */
export type FirstStepKind = (typeof FIRST_STEP_KINDS)[number];

/** The steps that end an application. */
const CLOSING_KINDS: readonly StepKind[] = ["accepted", "rejected", "withdrawn", "ghosted"];

/** The step that often comes after a step of the kind `latest`: the step dialog starts with it. */
export function nextStepKind(latest: StepKind): StepKind {
  switch (latest) {
    case "contacted":
      return "replied";
    case "applied":
    case "replied":
    case "followedUp":
      return "presented";
    case "presented":
      return "interview";
    case "interview":
      return "accepted";
    case "accepted":
    case "rejected":
    case "withdrawn":
    case "ghosted":
      return "followedUp";
  }
}

// Steps

/** The steps with the newest day first. Of two steps of one day, the one added later is first. */
export function stepsNewestFirst(application: Application): ApplicationStep[] {
  return application.steps.toReversed().toSorted((a, b) => b.day.localeCompare(a.day));
}

/** The step with the newest day: the status of the application. An application has a step. */
export function latestStep(application: Application): ApplicationStep {
  return application.steps.reduce((latest, step) => (step.day >= latest.day ? step : latest));
}

/** True after a step that ends the application, for example "Absage". */
export function isClosed(application: Application): boolean {
  return CLOSING_KINDS.includes(latestStep(application).kind);
}

function changeSteps(
  data: Business,
  change: (steps: readonly ApplicationStep[], application: Application) => ApplicationStep[],
): Business {
  return {
    ...data,
    applications: data.applications.map((application) => ({
      ...application,
      steps: change(application.steps, application),
    })),
  };
}

/** Adds a step to the application `applicationId`. */
export function addStep(data: Business, applicationId: string, step: ApplicationStep): Business {
  return changeSteps(data, (steps, application) =>
    application.id === applicationId ? [...steps, step] : [...steps],
  );
}

/** Changes the fields of the step `stepId`. The step keeps its documents. */
export function changeStep(data: Business, stepId: string, input: StepInput): Business {
  return changeSteps(data, (steps) =>
    steps.map((step) => (step.id === stepId ? { ...step, ...input } : step)),
  );
}

/** Removes the step `stepId` with its documents. The only step of an application stays. */
export function removeStep(data: Business, stepId: string): Business {
  return changeSteps(data, (steps) =>
    steps.length > 1 ? steps.filter((step) => step.id !== stepId) : [...steps],
  );
}

/** The step with the ID `stepId` and its application, or `null`. */
export function findStep(
  data: Business,
  stepId: string,
): { application: Application; step: ApplicationStep } | null {
  for (const application of data.applications) {
    const step = application.steps.find((item) => item.id === stepId);
    if (step) return { application, step };
  }
  return null;
}

// Applications

/** Adds an application with its first step at the end. */
export function addApplication(
  data: Business,
  id: string,
  input: ApplicationInput,
  firstStep: ApplicationStep,
): Business {
  const application = { ...input, id, steps: [firstStep], contacts: [] };
  return { ...data, applications: [...data.applications, application] };
}

/** Changes the fields of the application `applicationId`. It keeps its steps and contacts. */
export function changeApplication(
  data: Business,
  applicationId: string,
  input: ApplicationInput,
): Business {
  return {
    ...data,
    applications: data.applications.map((application) =>
      application.id === applicationId ? { ...application, ...input } : application,
    ),
  };
}

export function removeApplication(data: Business, applicationId: string): Business {
  return {
    ...data,
    applications: data.applications.filter((application) => application.id !== applicationId),
  };
}

/** The applications with the newest status first. */
function newestStatusFirst(applications: readonly Application[]): Application[] {
  return applications.toSorted((a, b) => latestStep(b).day.localeCompare(latestStep(a).day));
}

/** The applications in two lists: those that run, and those that ended. Each has the newest first. */
export function applicationLists(applications: readonly Application[]): {
  open: Application[];
  closed: Application[];
} {
  const sorted = newestStatusFirst(applications);
  return {
    open: sorted.filter((application) => !isClosed(application)),
    closed: sorted.filter(isClosed),
  };
}

/** The applications through the platform `platformId`, the newest status first. */
export function applicationsOf(data: Business, platformId: string): Application[] {
  return newestStatusFirst(
    data.applications.filter((application) => application.platformId === platformId),
  );
}

// Texts

/** The number of whole days from the ISO day `from` to the ISO day `to`. */
function daysBetween(from: string, to: string): number {
  const time = (day: string) => {
    const [year = "0", month = "1", date = "1"] = day.split("-");
    return Date.UTC(Number(year), Number(month) - 1, Number(date));
  };
  return Math.round((time(to) - time(from)) / 86_400_000);
}

/**
 * How long ago a day is, as German text: "heute", "gestern", "vor 12 Tagen". A day in the future
 * (a planned talk) gives the date: "am 15.12.2026".
 */
export function agoText(day: string, today: string): string {
  const days = daysBetween(day, today);
  if (days < 0) return `am ${formatDay(day)}`;
  if (days === 0) return "heute";
  return days === 1 ? "gestern" : `vor ${String(days)} Tagen`;
}

/**
 * The line below the title of a closed card: the company, the platform, and the time of the
 * status. An application that runs shows how long it waits ("vor 12 Tagen"). An application that
 * ended shows the day.
 */
export function summaryText(
  application: Application,
  platformTitle: string | null,
  today: string,
): string {
  const { day } = latestStep(application);
  return [
    application.company,
    platformTitle === null ? "" : `über ${platformTitle}`,
    isClosed(application) ? formatDay(day) : agoText(day, today),
  ]
    .filter((part) => part !== "")
    .join(" · ");
}

/** The question before the app removes an application. It names what goes away with it. */
export function applicationRemoveQuestion(application: Application): string {
  const steps = application.steps.length;
  const documents = application.steps.reduce((sum, step) => sum + step.documents.length, 0);
  const contacts = application.contacts.length;
  const parts = [steps === 1 ? "1 Schritt" : `${String(steps)} Schritte`];
  if (documents > 0) parts.push(documentCountText(documents));
  if (contacts > 0) parts.push(contacts === 1 ? "1 Kontakt" : `${String(contacts)} Kontakte`);
  return `Bewerbung „${application.title}“ löschen? Das löscht auch: ${parts.join(", ")}.`;
}

// The document of a step

/** What is wrong with the document that the user typed for a new step. */
export type SentDocumentError = "link" | "title";

/**
 * The document that the user typed for a new step: the link and the name. Both empty: the step
 * gets no document (`document` is `null`). A link needs a name, and a name needs a link. `known`:
 * the place in OneDrive of the file that the user picked, for its link only.
 */
export function sentDocument(
  link: string,
  title: string,
  known: KnownPlace | null = null,
): { document: DocumentInput | null; error: null } | { document: null; error: SentDocumentError } {
  if (link.trim() === "" && title.trim() === "") return { document: null, error: null };
  const address = documentAddress(link);
  if (address === null) return { document: null, error: "link" };
  if (title.trim() === "") return { document: null, error: "title" };
  return {
    document: { title: title.trim(), link: address, note: "", oneDrive: placeFor(address, known) },
    error: null,
  };
}

/** The German text for an error of `sentDocument`, for the field `field`, or `null`. */
export function sentDocumentErrorText(
  error: SentDocumentError | null,
  field: SentDocumentError,
): string | null {
  if (error !== field) return null;
  return field === "link"
    ? "Gib die Web-Adresse des Dokuments ein. Sie beginnt mit https://."
    : "Gib dem Dokument einen Namen.";
}
