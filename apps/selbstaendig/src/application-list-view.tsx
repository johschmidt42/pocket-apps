import { Accordion } from "@pocket-apps/ui/components/accordion";
import { Button } from "@pocket-apps/ui/components/button";
import { Plus } from "lucide-react";
import { useState } from "react";
import {
  ApplicationDialog,
  type ApplicationDialogResult,
  type ApplicationDialogState,
} from "./application-dialog.tsx";
import { ApplicationItem } from "./application-item.tsx";
import {
  addApplication,
  addStep,
  applicationLists,
  applicationRemoveQuestion,
  changeApplication,
  changeStep,
  findStep,
  latestStep,
  nextStepKind,
  removeApplication,
  removeStep,
  STEP_LABELS,
} from "./applications.ts";
import { addDocument, type DocumentInput } from "./documents.ts";
import { addGroup, newId, removeQuestion } from "./facts.ts";
import { APPLICATIONS_HEADING } from "./list-texts.ts";
import { useDataFile, type Application, type Business, type DocumentLink } from "./schema.ts";
import { StepDialog, type StepDialogState } from "./step-dialog.tsx";
import { formatDay, todayIso } from "./values.ts";

/** What the application dialog works on. It gets the application from the data of the moment. */
type ApplicationTarget =
  { kind: "closed" } | { kind: "new" } | { kind: "edit"; applicationId: string };

/** What the step dialog works on. It gets the step from the data of the moment. */
type StepTarget =
  { kind: "closed" } | { kind: "new"; applicationId: string } | { kind: "edit"; stepId: string };

/** The documents of a new step: the document that the user typed with a new ID, or none. */
function withNewId(document: DocumentInput | null): DocumentLink[] {
  return document === null ? [] : [{ ...document, id: newId() }];
}

type ApplicationListViewProps = {
  /** The ID of the one application to show, on its own page. `null`: all applications. */
  only?: string | null;
  /** Shows the own page of a platform or of an application. */
  onOpenEntry: (id: string) => void;
  /** Leaves the own page, after the user removed its application. */
  onBack?: () => void;
};

/**
 * The tab "Bewerbungen": the applications that run, then those that ended, and the dialogs that
 * change them. With `only`, it is the own page of one application. Use it only inside
 * `DataFileProvider`.
 */
export function ApplicationListView({
  only = null,
  onOpenEntry,
  onBack,
}: ApplicationListViewProps) {
  const { data, update } = useDataFile();
  const [target, setTarget] = useState<ApplicationTarget>({ kind: "closed" });
  const [stepTarget, setStepTarget] = useState<StepTarget>({ kind: "closed" });
  /** The IDs of the open applications. */
  const [openIds, setOpenIds] = useState<string[]>([]);
  /** The IDs of the applications that the user changes: they show the buttons to change them. */
  const [editedIds, setEditedIds] = useState<string[]>([]);

  const today = todayIso();
  const find = (id: string) => data.applications.find((application) => application.id === id);
  const lists = applicationLists(only === null ? data.applications : []);
  const single = only === null ? undefined : find(only);
  const sections = [
    { heading: "Offen", applications: single ? [single] : lists.open },
    { heading: "Abgeschlossen", applications: lists.closed },
  ].filter((section) => section.applications.length > 0);

  const edited = target.kind === "edit" ? find(target.applicationId) : undefined;
  // An application that is gone (for example after a load of another version) closes the dialog.
  const dialog: ApplicationDialogState =
    target.kind === "edit"
      ? edited
        ? { kind: "edit", application: edited }
        : { kind: "closed" }
      : target.kind === "new"
        ? { kind: "new", today }
        : target;
  const stepDialog = stepDialogState();

  /** The state of the step dialog, from the data of the moment. A step that is gone closes it. */
  function stepDialogState(): StepDialogState {
    if (stepTarget.kind === "new") {
      const application = find(stepTarget.applicationId);
      if (!application) return { kind: "closed" };
      const suggested = nextStepKind(latestStep(application).kind);
      return { kind: "new", applicationTitle: application.title, suggested, today };
    }
    if (stepTarget.kind === "edit") {
      const found = findStep(data, stepTarget.stepId);
      if (!found) return { kind: "closed" };
      const { application, step } = found;
      const canRemove = application.steps.length > 1;
      return { kind: "edit", applicationTitle: application.title, step, canRemove };
    }
    return stepTarget;
  }

  function closeDialog() {
    setTarget({ kind: "closed" });
  }

  function closeStepDialog() {
    setStepTarget({ kind: "closed" });
  }

  function save(result: ApplicationDialogResult) {
    const { platform, firstStep, ...fields } = result;
    const newPlatformId = newId();
    const platformId =
      platform.kind === "existing" ? platform.id : platform.kind === "new" ? newPlatformId : null;
    // A new platform goes to the list of platforms first. The application then links to it.
    const withPlatform = (business: Business) =>
      platform.kind === "new"
        ? addGroup(business, "platforms", newPlatformId, platform.title)
        : business;
    const input = { ...fields, platformId };
    if (target.kind === "edit") {
      const { applicationId } = target;
      update((business) => changeApplication(withPlatform(business), applicationId, input));
    } else if (firstStep !== null) {
      const id = newId();
      const { document, ...stepFields } = firstStep;
      const step = {
        ...stepFields,
        id: newId(),
        note: "",
        documents: withNewId(document),
      };
      update((business) => addApplication(withPlatform(business), id, input, step));
      setOpenIds([...openIds, id]);
    }
    closeDialog();
  }

  function remove(application: Application) {
    if (!window.confirm(applicationRemoveQuestion(application))) return;
    update((business) => removeApplication(business, application.id));
    if (only !== null) onBack?.();
  }

  const hasNoApplications = only === null && data.applications.length === 0;

  return (
    <div className="flex flex-col gap-3">
      <h2 className="sr-only">{APPLICATIONS_HEADING}</h2>
      {hasNoApplications && (
        <p className="rounded-2xl bg-muted/50 p-6 text-center text-sm text-muted-foreground">
          Noch keine Bewerbungen. Füge die erste hinzu.
        </p>
      )}
      <Accordion
        type="multiple"
        value={only === null ? openIds : [only]}
        onValueChange={setOpenIds}
        className="gap-2 overflow-visible rounded-none border-0"
      >
        {sections.map((section) => (
          <section
            key={section.heading}
            aria-label={only === null ? section.heading : undefined}
            className="flex flex-col gap-2 not-first:mt-3"
          >
            {/* No heading: each card of the accordion is a heading of the same level. */}
            {only === null && (
              <p className="px-1 text-[0.6875rem] font-semibold tracking-wide text-muted-foreground uppercase">
                {section.heading} · {section.applications.length}
              </p>
            )}
            {section.applications.map((application) => (
              <ApplicationItem
                key={application.id}
                application={application}
                platformTitle={
                  data.platforms.find((platform) => platform.id === application.platformId)
                    ?.title ?? null
                }
                today={today}
                isOpen={only !== null || openIds.includes(application.id)}
                standalone={only !== null}
                editing={editedIds.includes(application.id)}
                onEditingChange={(editing) => {
                  setEditedIds(
                    editing
                      ? [...editedIds, application.id]
                      : editedIds.filter((id) => id !== application.id),
                  );
                }}
                onOpenEntry={onOpenEntry}
                onEdit={() => {
                  setTarget({ kind: "edit", applicationId: application.id });
                }}
                onRemove={() => {
                  remove(application);
                }}
                onAddStep={() => {
                  setStepTarget({ kind: "new", applicationId: application.id });
                }}
                onEditStep={(stepId) => {
                  setStepTarget({ kind: "edit", stepId });
                }}
              />
            ))}
          </section>
        ))}
      </Accordion>
      {only === null && (
        <Button
          variant="outline"
          className="h-11 rounded-2xl border-dashed text-muted-foreground"
          onClick={() => {
            setTarget({ kind: "new" });
          }}
        >
          <Plus data-icon="inline-start" />
          Bewerbung hinzufügen
        </Button>
      )}
      <ApplicationDialog
        state={dialog}
        platforms={data.platforms}
        onSave={save}
        onClose={closeDialog}
      />
      <StepDialog
        state={stepDialog}
        onSave={(input, document) => {
          if (stepTarget.kind === "new") {
            const { applicationId } = stepTarget;
            const step = {
              ...input,
              id: newId(),
              documents: withNewId(document),
            };
            update((business) => addStep(business, applicationId, step));
          } else if (stepTarget.kind === "edit") {
            const { stepId } = stepTarget;
            const documentId = newId();
            update((business) => {
              const changed = changeStep(business, stepId, input);
              return document === null
                ? changed
                : addDocument(changed, stepId, documentId, document);
            });
          }
          closeStepDialog();
        }}
        onRemove={() => {
          if (stepDialog.kind !== "edit") return;
          const { step } = stepDialog;
          const what = `Schritt „${STEP_LABELS[step.kind]} am ${formatDay(step.day)}“`;
          if (!window.confirm(removeQuestion(what, step.documents.length, 0))) return;
          update((business) => removeStep(business, step.id));
          closeStepDialog();
        }}
        onClose={closeStepDialog}
      />
    </div>
  );
}
