import { CameraButton } from "@pocket-apps/core/camera-button";
import { FileButton } from "@pocket-apps/core/file-button";
import {
  OneDriveFileDialog,
  OneDriveUploadDialog,
  type PickedFile,
} from "@pocket-apps/core/onedrive-files";
import { Button } from "@pocket-apps/ui/components/button";
import { Camera } from "lucide-react";
import { useState, type Dispatch, type SetStateAction } from "react";
import { documentTitleOf, photoFileName, pickedPlace, type KnownPlace } from "./documents.ts";
import { OneDriveLogo } from "./onedrive-logo.tsx";

/** The folder in the app folder of OneDrive for the uploaded files of the app. */
const UPLOAD_FOLDER = "selbstaendig/Dokumente";

type OneDriveButtonsProps = {
  /** Sets the link of the form to the link of the file, and keeps its place in OneDrive. */
  onPick: (picked: KnownPlace) => void;
  /**
   * Changes the name of the form: it gets the name of the file, without its ending, only if it is
   * empty at that moment. The upload takes time, and the user can type a name meanwhile.
   */
  onTitleChange: Dispatch<SetStateAction<string>>;
};

/**
 * The buttons of a form for a document that give it a file in OneDrive: "Aus OneDrive wählen"
 * (a file that is there), "In OneDrive hochladen" (a file of the device) and, on a phone, "Foto
 * aufnehmen". An upload goes into the app folder ("Apps/Pocket Apps/selbstaendig/Dokumente").
 * The form gets the link of the file and its place in OneDrive. It gets the name of the file only
 * if its name field is empty: a name that the user typed stays.
 */
export function OneDriveButtons({ onPick, onTitleChange }: OneDriveButtonsProps) {
  const [picking, setPicking] = useState(false);
  const [upload, setUpload] = useState<File | null>(null);

  function take(file: PickedFile) {
    onPick(pickedPlace(file, new Date()));
    onTitleChange((current) => (current.trim() === "" ? documentTitleOf(file.name) : current));
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        // The button is in a form: it must not save the form.
        type="button"
        variant="outline"
        onClick={() => {
          setPicking(true);
        }}
      >
        <OneDriveLogo className="size-4" />
        Aus OneDrive wählen
      </Button>
      <FileButton variant="outline" accept="" inputLabel="Datei zum Hochladen" onFile={setUpload}>
        <OneDriveLogo className="size-4" />
        In OneDrive hochladen
      </FileButton>
      <CameraButton
        variant="outline"
        inputLabel="Foto zum Hochladen"
        onFile={(photo) => {
          // A camera names its photo by a number: a name with the day tells more.
          setUpload(new File([photo], photoFileName(photo.name, new Date()), { type: photo.type }));
        }}
      >
        <Camera data-icon="inline-start" />
        Foto aufnehmen
      </CameraButton>
      <OneDriveFileDialog
        open={picking}
        onPick={(file) => {
          setPicking(false);
          take(file);
        }}
        onClose={() => {
          setPicking(false);
        }}
      />
      <OneDriveUploadDialog
        file={upload}
        folder={UPLOAD_FOLDER}
        onUploaded={(file) => {
          setUpload(null);
          take(file);
        }}
        onClose={() => {
          setUpload(null);
        }}
      />
    </div>
  );
}
