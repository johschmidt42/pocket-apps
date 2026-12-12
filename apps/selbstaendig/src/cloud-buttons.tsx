import { CameraButton } from "@pocket-apps/core/camera-button";
import {
  CLOUD_SERVICES,
  CloudFileDialog,
  CloudUploadDialog,
  SERVICE_NAMES,
  type CloudService,
  type PickedFile,
} from "@pocket-apps/core/cloud-files";
import { FileButton } from "@pocket-apps/core/file-button";
import { Button } from "@pocket-apps/ui/components/button";
import { Camera, FolderOpen, Upload } from "lucide-react";
import { useState, type Dispatch, type SetStateAction } from "react";
import { CloudLogo } from "./cloud-logo.tsx";
import { documentTitleOf, photoFileName, pickedPlace, type KnownPlace } from "./documents.ts";

/** The folder below "Apps/Pocket Apps" in the cloud for the uploaded files of the app. */
const UPLOAD_FOLDER = "selbstaendig/Dokumente";

type CloudButtonsProps = {
  /** Sets the link of the form to the link of the file, and keeps its place in the cloud. */
  onPick: (picked: KnownPlace) => void;
  /**
   * Changes the name of the form: it gets the name of the file, without its ending, only if it is
   * empty at that moment. The upload takes time, and the user can type a name meanwhile.
   */
  onTitleChange: Dispatch<SetStateAction<string>>;
};

/**
 * The buttons of a form for a document that give it a file in OneDrive or Dropbox: one row for
 * each cloud with "Wählen" (a file that is there), "Hochladen" (a file of the device) and, on a
 * phone, the camera. An upload goes into the folder "Apps/Pocket Apps/selbstaendig/Dokumente". The
 * form gets the link of the file and its place in the cloud. It gets the name of the file only if
 * its name field is empty: a name that the user typed stays.
 */
export function CloudButtons({ onPick, onTitleChange }: CloudButtonsProps) {
  return (
    <ul aria-label="Datei aus einer Cloud" className="flex flex-col divide-y rounded-xl border">
      {CLOUD_SERVICES.map((service) => (
        <CloudRow
          key={service}
          service={service}
          onFile={(file) => {
            onPick(pickedPlace(file, new Date()));
            onTitleChange((current) =>
              current.trim() === "" ? documentTitleOf(file.name) : current,
            );
          }}
        />
      ))}
    </ul>
  );
}

type CloudRowProps = {
  service: CloudService;
  /** The user picked or uploaded a file in this cloud. */
  onFile: (file: PickedFile) => void;
};

function CloudRow({ service, onFile }: CloudRowProps) {
  const [picking, setPicking] = useState(false);
  const [upload, setUpload] = useState<File | null>(null);
  const name = SERVICE_NAMES[service];

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2">
      <span className="flex items-center gap-2 text-sm font-medium">
        <CloudLogo service={service} className="size-5" />
        {name}
      </span>
      <CameraButton
        size="icon-sm"
        variant="outline"
        aria-label={`Foto aufnehmen und in ${name} hochladen`}
        inputLabel={`Foto zum Hochladen in ${name}`}
        onFile={(photo) => {
          // A camera names its photo by a number: a name with the day tells more.
          const fileName = photoFileName(photo.name, new Date());
          setUpload(new File([photo], fileName, { type: photo.type }));
        }}
      >
        <Camera />
      </CameraButton>
      {/* On a phone, the two buttons share the line below the name. */}
      <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-fit">
        <Button
          // The button is in a form: it must not save the form.
          type="button"
          size="sm"
          variant="outline"
          aria-label={`Aus ${name} wählen`}
          onClick={() => {
            setPicking(true);
          }}
        >
          <FolderOpen data-icon="inline-start" />
          Wählen
        </Button>
        <FileButton
          size="sm"
          variant="outline"
          accept=""
          aria-label={`In ${name} hochladen`}
          inputLabel={`Datei zum Hochladen in ${name}`}
          onFile={setUpload}
        >
          <Upload data-icon="inline-start" />
          Hochladen
        </FileButton>
      </div>
      <CloudFileDialog
        service={service}
        open={picking}
        onPick={(file) => {
          setPicking(false);
          onFile(file);
        }}
        onClose={() => {
          setPicking(false);
        }}
      />
      <CloudUploadDialog
        service={service}
        file={upload}
        folder={UPLOAD_FOLDER}
        onUploaded={(file) => {
          setUpload(null);
          onFile(file);
        }}
        onClose={() => {
          setUpload(null);
        }}
      />
    </li>
  );
}
