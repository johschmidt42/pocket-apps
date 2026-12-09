import { OneDriveFileDialog } from "@pocket-apps/core/onedrive-files";
import { Button } from "@pocket-apps/ui/components/button";
import { useState } from "react";
import { documentTitleOf, pickedPlace, type KnownPlace } from "./documents.ts";
import { OneDriveLogo } from "./onedrive-logo.tsx";

type OneDrivePickButtonProps = {
  /** The name of the document in the form at this moment. */
  title: string;
  /** Sets the link of the form to the link of the picked file, and keeps its place in OneDrive. */
  onPick: (picked: KnownPlace) => void;
  /** Sets the name of the form to the name of the picked file, without its ending. */
  onTitleChange: (title: string) => void;
};

/**
 * The button "Aus OneDrive wählen" of a form for a document. It opens the dialog with the files of
 * the user in OneDrive. The form gets the link of the picked file and its place in OneDrive (the
 * folder and the name of the file). It gets the name of the file only if its name field is empty:
 * a name that the user typed stays.
 */
export function OneDrivePickButton({ title, onPick, onTitleChange }: OneDrivePickButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        // The button is in a form: it must not save the form.
        type="button"
        variant="outline"
        className="self-start"
        onClick={() => {
          setOpen(true);
        }}
      >
        <OneDriveLogo className="size-4" />
        Aus OneDrive wählen
      </Button>
      <OneDriveFileDialog
        open={open}
        onPick={(file) => {
          setOpen(false);
          onPick(pickedPlace(file, new Date()));
          if (title.trim() === "") onTitleChange(documentTitleOf(file.name));
        }}
        onClose={() => {
          setOpen(false);
        }}
      />
    </>
  );
}
