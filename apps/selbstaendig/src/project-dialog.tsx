import { Button } from "@pocket-apps/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { Input } from "@pocket-apps/ui/components/input";
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "@pocket-apps/ui/components/native-select";
import { Textarea } from "@pocket-apps/ui/components/textarea";
import { Field } from "@pocket-apps/ui/field";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { contactPartners, projectContact, type ProjectInput } from "./projects.ts";
import type { Partner, Project } from "./schema.ts";

/** What the dialog does. */
export type ProjectDialogState =
  { kind: "closed" } | { kind: "new" } | { kind: "edit"; project: Project };

export type ProjectDialogProps = {
  state: ProjectDialogState;
  /** The clients and the platforms that the user can pick. */
  clients: readonly Partner[];
  platforms: readonly Partner[];
  onSave: (input: ProjectInput) => void;
  /** Removes the project of the dialog. */
  onRemove: () => void;
  onClose: () => void;
};

/** Adds a project, or changes or removes a project. */
export function ProjectDialog({ state, onClose, ...props }: ProjectDialogProps) {
  return (
    // The dialog has no trigger. Thus it calls onOpenChange only to close.
    <Dialog open={state.kind !== "closed"} onOpenChange={onClose}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        {state.kind !== "closed" && (
          <ProjectForm
            key={state.kind === "edit" ? state.project.id : "new"}
            project={state.kind === "edit" ? state.project : null}
            {...props}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

type ProjectFormProps = Omit<ProjectDialogProps, "state" | "onClose"> & {
  /** The project to change, or `null` for a new project. */
  project: Project | null;
};

/** The ISO day of a date field, or `null` for an empty or wrong value. */
function dayOf(text: string): string | null {
  const day = z.iso.date().safeParse(text);
  return day.success ? day.data : null;
}

function ProjectForm({ project, clients, platforms, onSave, onRemove }: ProjectFormProps) {
  const [title, setTitle] = useState(project?.title ?? "");
  // An empty text in the two select boxes: nothing is picked.
  const [clientId, setClientId] = useState(project?.clientId ?? "");
  const [platformId, setPlatformId] = useState(project?.platformId ?? "");
  const [contactId, setContactId] = useState(project?.contactId ?? "");
  const [start, setStart] = useState(project?.start ?? "");
  const [end, setEnd] = useState(project?.end ?? "");
  const [role, setRole] = useState(project?.role ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [tech, setTech] = useState(project?.tech ?? "");
  // The errors show only after the first try to save.
  const [triedSave, setTriedSave] = useState(false);

  const pickedClient = clientId === "" ? null : clientId;
  const pickedPlatform = platformId === "" ? null : platformId;
  const partners = { clients, platforms };
  const choices = contactPartners(partners, pickedClient, pickedPlatform);
  // If the user picks another client or platform, the contact of the old one goes away.
  const pickedContact = projectContact(partners, {
    clientId: pickedClient,
    platformId: pickedPlatform,
    contactId,
  });
  const startDay = dayOf(start);
  const endDay = dayOf(end);
  const errors = {
    title: title.trim() === "" ? "Gib einen Titel ein." : null,
    end:
      startDay !== null && endDay !== null && endDay < startDay
        ? "Das Ende liegt vor dem Beginn. Wähle einen späteren Tag."
        : null,
  };
  const visibleError = (error: string | null) => (triedSave ? error : null);

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTriedSave(true);
        if (errors.title !== null || errors.end !== null) return;
        onSave({
          title: title.trim(),
          clientId: pickedClient,
          platformId: pickedPlatform,
          contactId: pickedContact?.contact.id ?? null,
          start: startDay,
          end: endDay,
          role: role.trim(),
          description: description.trim(),
          tech: tech.trim(),
        });
      }}
    >
      <DialogHeader>
        <DialogTitle>{project ? "Projekt bearbeiten" : "Neues Projekt"}</DialogTitle>
        <DialogDescription>Alle Felder außer dem Titel können leer bleiben.</DialogDescription>
      </DialogHeader>
      <Field id="project-title" label="Titel" error={visibleError(errors.title)}>
        <Input
          id="project-title"
          value={title}
          placeholder="z. B. Datenplattform"
          aria-invalid={visibleError(errors.title) !== null}
          onChange={(event) => {
            setTitle(event.target.value);
          }}
        />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="project-client" label="Kunde">
          <NativeSelect
            id="project-client"
            className="w-full"
            value={clientId}
            onChange={(event) => {
              setClientId(event.target.value);
            }}
          >
            <NativeSelectOption value="">Kein Kunde</NativeSelectOption>
            {clients.map((client) => (
              <NativeSelectOption key={client.id} value={client.id}>
                {client.title}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field id="project-platform" label="Plattform">
          <NativeSelect
            id="project-platform"
            className="w-full"
            value={platformId}
            onChange={(event) => {
              setPlatformId(event.target.value);
            }}
          >
            <NativeSelectOption value="">Direkt, ohne Plattform</NativeSelectOption>
            {platforms.map((platform) => (
              <NativeSelectOption key={platform.id} value={platform.id}>
                {platform.title}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <Field id="project-contact" label="Ansprechpartner">
        <NativeSelect
          id="project-contact"
          className="w-full"
          value={pickedContact?.contact.id ?? ""}
          aria-describedby={choices.length === 0 ? "project-contact-hint" : undefined}
          onChange={(event) => {
            setContactId(event.target.value);
          }}
        >
          <NativeSelectOption value="">Kein Ansprechpartner</NativeSelectOption>
          {choices.map((partner) => (
            <NativeSelectOptGroup key={partner.id} label={partner.title}>
              {partner.contacts.map((item) => (
                <NativeSelectOption key={item.id} value={item.id}>
                  {item.name}
                </NativeSelectOption>
              ))}
            </NativeSelectOptGroup>
          ))}
        </NativeSelect>
      </Field>
      {choices.length === 0 && (
        <p id="project-contact-hint" className="-mt-2 text-xs text-muted-foreground">
          Wähle zuerst einen Kunden oder eine Plattform mit Kontakten.
        </p>
      )}
      <div className="grid grid-cols-2 gap-4">
        <Field id="project-start" label="Beginn">
          <Input
            id="project-start"
            type="date"
            value={start}
            onChange={(event) => {
              setStart(event.target.value);
            }}
          />
        </Field>
        <Field id="project-end" label="Ende" error={visibleError(errors.end)}>
          <Input
            id="project-end"
            type="date"
            value={end}
            aria-invalid={visibleError(errors.end) !== null}
            aria-describedby="project-end-hint"
            onChange={(event) => {
              setEnd(event.target.value);
            }}
          />
        </Field>
      </div>
      <p id="project-end-hint" className="-mt-2 text-xs text-muted-foreground">
        Ohne Ende läuft das Projekt noch.
      </p>
      <Field id="project-role" label="Rolle">
        <Input
          id="project-role"
          value={role}
          placeholder="z. B. Data Engineer"
          onChange={(event) => {
            setRole(event.target.value);
          }}
        />
      </Field>
      <Field id="project-description" label="Inhalt">
        <Textarea
          id="project-description"
          rows={4}
          value={description}
          placeholder="Worum ging es?"
          onChange={(event) => {
            setDescription(event.target.value);
          }}
        />
      </Field>
      <Field id="project-tech" label="Technik">
        <Input
          id="project-tech"
          value={tech}
          placeholder="z. B. Python, SQL, Azure"
          onChange={(event) => {
            setTech(event.target.value);
          }}
        />
      </Field>
      <DialogFooter className="sm:justify-between">
        {project ? (
          <Button type="button" variant="destructive" onClick={onRemove}>
            <Trash2 data-icon="inline-start" />
            Projekt löschen
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit">Speichern</Button>
      </DialogFooter>
    </form>
  );
}
