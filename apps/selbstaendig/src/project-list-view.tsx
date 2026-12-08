import { Accordion } from "@pocket-apps/ui/components/accordion";
import { Button } from "@pocket-apps/ui/components/button";
import { Plus } from "lucide-react";
import { useState } from "react";
import { DocumentList } from "./document-list.tsx";
import { newId } from "./facts.ts";
import { PROJECTS_HEADING } from "./list-texts.ts";
import { ProjectDialog, type ProjectDialogState } from "./project-dialog.tsx";
import { ProjectItem } from "./project-item.tsx";
import { addProject, changeProject, newestFirst, removeProject } from "./projects.ts";
import { useDataFile, type Partner } from "./schema.ts";
import { todayIso } from "./values.ts";

/** What the project dialog works on. The dialog gets the project from the data of the moment. */
type ProjectTarget = { kind: "closed" } | { kind: "new" } | { kind: "edit"; projectId: string };

type ProjectListViewProps = {
  /** The ID of the one project to show, on its own page. `null`: all projects. */
  only?: string | null;
  /** Shows the own page of a client, a platform or a project. */
  onOpenEntry: (id: string) => void;
  /** Leaves the own page, after the user removed its project. */
  onBack?: () => void;
};

/**
 * The tab "Projekte": all projects with the newest first, and the dialog that changes them. With
 * `only`, it is the own page of one project. Use it only inside `DataFileProvider`.
 */
export function ProjectListView({ only = null, onOpenEntry, onBack }: ProjectListViewProps) {
  const { data, update } = useDataFile();
  const [target, setTarget] = useState<ProjectTarget>({ kind: "closed" });
  /** The IDs of the open projects. */
  const [openProjects, setOpenProjects] = useState<string[]>([]);

  const projects =
    only === null
      ? newestFirst(data.projects)
      : data.projects.filter((project) => project.id === only);
  const edited =
    target.kind === "edit"
      ? data.projects.find((project) => project.id === target.projectId)
      : undefined;
  // A project that is gone (for example after a load of another version) closes the dialog.
  const dialog: ProjectDialogState =
    target.kind === "edit"
      ? edited
        ? { kind: "edit", project: edited }
        : { kind: "closed" }
      : target;
  const titleOf = (partners: readonly Partner[], id: string | null) =>
    partners.find((partner) => partner.id === id)?.title ?? null;

  function closeDialog() {
    setTarget({ kind: "closed" });
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="sr-only">{PROJECTS_HEADING}</h2>
      {projects.length === 0 ? (
        <p className="rounded-2xl bg-muted/50 p-6 text-center text-sm text-muted-foreground">
          Noch keine Projekte. Füge das erste hinzu.
        </p>
      ) : (
        <>
          {only === null && (
            <p className="px-1 text-sm text-muted-foreground">
              {projects.length === 1 ? "1 Projekt" : `${String(projects.length)} Projekte`}
            </p>
          )}
          <Accordion
            type="multiple"
            value={only === null ? openProjects : [only]}
            onValueChange={setOpenProjects}
            className="gap-2 overflow-visible rounded-none border-0"
          >
            {projects.map((project) => (
              <ProjectItem
                key={project.id}
                project={project}
                clientTitle={titleOf(data.clients, project.clientId)}
                platformTitle={titleOf(data.platforms, project.platformId)}
                today={todayIso()}
                isOpen={only !== null || openProjects.includes(project.id)}
                standalone={only !== null}
                onOpenEntry={onOpenEntry}
                onEdit={() => {
                  setTarget({ kind: "edit", projectId: project.id });
                }}
              >
                {/* A project has no edit mode: its documents always show their buttons. */}
                <DocumentList ownerId={project.id} ownerTitle={project.title} editing />
              </ProjectItem>
            ))}
          </Accordion>
        </>
      )}
      {only === null && (
        <Button
          variant="outline"
          className="h-11 rounded-2xl border-dashed text-muted-foreground"
          onClick={() => {
            setTarget({ kind: "new" });
          }}
        >
          <Plus data-icon="inline-start" />
          Projekt hinzufügen
        </Button>
      )}
      <ProjectDialog
        state={dialog}
        clients={data.clients}
        platforms={data.platforms}
        onSave={(input) => {
          if (target.kind === "edit") {
            const { projectId } = target;
            update((business) => changeProject(business, projectId, input));
          } else {
            const id = newId();
            update((business) => addProject(business, id, input));
            setOpenProjects([...openProjects, id]);
          }
          closeDialog();
        }}
        onRemove={() => {
          if (!edited) return;
          if (!window.confirm(`Projekt „${edited.title}“ löschen?`)) return;
          const { id } = edited;
          update((business) => removeProject(business, id));
          closeDialog();
          if (only !== null) onBack?.();
        }}
        onClose={closeDialog}
      />
    </div>
  );
}
