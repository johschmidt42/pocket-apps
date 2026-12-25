import { Button } from "@pocket-apps/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { Label } from "@pocket-apps/ui/components/label";
import { Textarea } from "@pocket-apps/ui/components/textarea";
import { MessageSquarePlus, MessageSquareText } from "lucide-react";
import { useId, useState } from "react";

export type NoteButtonProps = {
  note: string;
  /** What the note is about, for example "Hausverwaltung Muster, 15.01.2024". */
  about: string;
  /** Without a note, show only the icon. */
  compact?: boolean;
  /** Gets the note without spaces at the start and the end. "" removes it. */
  onSave: (note: string) => void;
};

/** Shows the note, or a button to add one. A click opens a dialog with the text. */
export function NoteButton({ note, about, compact = false, onSave }: NoteButtonProps) {
  const [open, setOpen] = useState(false);
  const openDialog = () => {
    setOpen(true);
  };
  return (
    <>
      {note !== "" ? (
        <Button
          onClick={openDialog}
          variant="secondary"
          className="h-auto w-fit max-w-full items-start justify-start gap-2 rounded-xl px-3 py-2 text-left font-normal whitespace-normal"
          aria-label={`Notiz ändern: ${note}`}
        >
          <MessageSquareText aria-hidden="true" className="mt-0.5 size-4 text-muted-foreground" />
          <span className="min-w-0 wrap-anywhere whitespace-pre-wrap">{note}</span>
        </Button>
      ) : compact ? (
        <Button
          onClick={openDialog}
          variant="ghost"
          size="icon-xs"
          className="-mr-1 text-muted-foreground pointer-coarse:size-8"
          title="Notiz hinzufügen"
          aria-label={`Notiz hinzufügen: ${about}`}
        >
          <MessageSquarePlus className="size-3.5" />
        </Button>
      ) : (
        <Button onClick={openDialog} variant="outline" size="sm" className="self-start">
          <MessageSquarePlus data-icon="inline-start" />
          Notiz hinzufügen
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <NoteForm
            note={note}
            about={about}
            onSave={(text) => {
              setOpen(false);
              onSave(text);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

function NoteForm({ note, about, onSave }: Pick<NoteButtonProps, "note" | "about" | "onSave">) {
  const id = useId();
  const [text, setText] = useState(note);
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(text.trim());
      }}
    >
      <DialogHeader>
        <DialogTitle>Notiz</DialogTitle>
        <DialogDescription className="wrap-anywhere">{about}</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>Deine Notiz</Label>
        <Textarea
          id={id}
          className="min-h-24"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
          }}
        />
      </div>
      <DialogFooter>
        {note !== "" && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              onSave("");
            }}
          >
            Notiz löschen
          </Button>
        )}
        <Button type="submit">Speichern</Button>
      </DialogFooter>
    </form>
  );
}
