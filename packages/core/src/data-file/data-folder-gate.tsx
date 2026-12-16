import { Alert, AlertDescription } from "@pocket-apps/ui/components/alert";
import { Button } from "@pocket-apps/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@pocket-apps/ui/components/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@pocket-apps/ui/components/dialog";
import { KeyRound, LogIn, Repeat } from "lucide-react";
import { Fragment, useState, type ReactNode } from "react";
import type { DataFolder, FolderHost } from "./folder.ts";
import { LoadingStatus } from "./loading-status.tsx";
import { StorageChoice } from "./storage-choice.tsx";
import { EXPIRED_LOGIN_TEXTS, STORAGE_TEXTS } from "./storage-kinds.ts";
import { useDataFolder } from "./use-data-folder.ts";

const TITLE_ID = "data-folder-title";

/**
 * A card with a task for the user.
 * If the app needs the folder, the card fills the screen (`<main>`).
 * If the folder is optional, the card is a section above the app.
 */
function TaskCard({
  title,
  optional,
  children,
}: {
  title: string;
  optional: boolean;
  children: ReactNode;
}) {
  const card = (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id={TITLE_ID}>{title}</h2>
        </CardTitle>
      </CardHeader>
      {children}
    </Card>
  );
  return optional ? (
    <section aria-labelledby={TITLE_ID} className="mx-auto max-w-3xl px-4 pt-4">
      {card}
    </section>
  ) : (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4 pt-12">{card}</main>
  );
}

export type DataFolderGateProps = {
  host: FolderHost;
  /**
   * False (default): the gate shows the app only when the folder is ready.
   * True: the gate always shows the app. Without a folder, it shows the task above the app and gives `null`.
   */
  optional?: boolean;
  /**
   * With `optional`: "card" (default) shows the task above the app while the person has picked no storage yet. "app"
   * shows no task then: the app offers the storage itself (with `changeFolder`).
   */
  prompt?: "card" | "app";
  /** Renders the app. `changeFolder` lets the person pick another place for the data. */
  children: (folder: DataFolder | null, changeFolder: () => void) => ReactNode;
  /** Renders the top of the page in each state: the folder when it is ready, else `null`. */
  header?: (folder: DataFolder | null) => ReactNode;
};

/**
 * Shows what the person must do for the data: pick where the data lives, or allow access again.
 * Shows the app when the folder is ready (or always, if the folder is optional).
 */
export function DataFolderGate({
  host,
  optional = false,
  prompt = "card",
  children,
  header,
}: DataFolderGateProps) {
  const { state, error, pickCount, pick, grant } = useDataFolder(host);
  const [choosing, setChoosing] = useState(false);
  const changeFolder = () => {
    setChoosing(true);
  };
  const kinds = host.kinds();
  const errorAlert = error && (
    <Alert variant="destructive">
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  );
  const changeButton = (
    <Button variant="outline" onClick={changeFolder}>
      <Repeat data-icon="inline-start" />
      Anderen Speicherort wählen …
    </Button>
  );
  const withoutFolder = (task: ReactNode) => (
    <>
      {task}
      {optional && children(null, changeFolder)}
    </>
  );

  function content(): ReactNode {
    switch (state.status) {
      case "checking":
        return <LoadingStatus delayed text="Speicherort wird geprüft …" />;
      case "unsupported":
        return optional ? (
          withoutFolder(
            // A static note, not an alert: screen readers must not announce it at each visit.
            <aside
              aria-label="Hinweis"
              className="mx-auto max-w-3xl px-4 pt-4 text-sm text-muted-foreground"
            >
              <p>Apps mit Daten funktionieren in diesem Browser nicht.</p>
            </aside>,
          )
        ) : (
          <TaskCard title="Dieser Browser kann keine Daten speichern" optional={false}>
            <CardContent>
              <CardDescription>
                Öffne diese Seite bitte in einem aktuellen Browser, zum Beispiel Chrome, Edge,
                Firefox oder Safari.
              </CardDescription>
            </CardContent>
          </TaskCard>
        );
      case "missing":
        if (optional && prompt === "app") return withoutFolder(null);
        return withoutFolder(
          <TaskCard title="Wo sollen deine Daten liegen?" optional={optional}>
            <CardContent className="flex flex-col gap-3">
              <StorageChoice kinds={kinds} onPick={(kind) => void pick(kind)} />
              {errorAlert}
            </CardContent>
          </TaskCard>,
        );
      case "locked": {
        const { folder } = state;
        return withoutFolder(
          folder.kind !== "local" ? (
            <TaskCard
              title={`Bei ${STORAGE_TEXTS[folder.kind].title} anmelden`}
              optional={optional}
            >
              <CardContent className="flex flex-col gap-2 text-sm text-muted-foreground">
                <p>{EXPIRED_LOGIN_TEXTS[folder.kind]}</p>
                <p>Deine Daten bleiben in {STORAGE_TEXTS[folder.kind].title}.</p>
                {errorAlert}
              </CardContent>
              <CardFooter className="flex-wrap gap-2">
                <Button onClick={() => void grant(folder)}>
                  <LogIn data-icon="inline-start" />
                  Anmelden
                </Button>
                {changeButton}
              </CardFooter>
            </TaskCard>
          ) : (
            <TaskCard title="Zugriff auf deinen Datenordner" optional={optional}>
              <CardContent className="flex flex-col gap-2 text-sm text-muted-foreground">
                <p>
                  Chrome fragt, ob diese Seite den Ordner „{folder.name}“ wieder bearbeiten darf.
                  Wähle „Bei jedem Besuch erlauben“. Dann fragt Chrome nicht wieder.
                </p>
                {state.denied && (
                  <p>
                    Chrome hat den Zugriff abgelehnt. Erlaube ihn oder wähle einen anderen
                    Speicherort.
                  </p>
                )}
                {errorAlert}
              </CardContent>
              <CardFooter className="flex-wrap gap-2">
                <Button onClick={() => void grant(folder)}>
                  <KeyRound data-icon="inline-start" />
                  Zugriff erlauben
                </Button>
                {changeButton}
              </CardFooter>
            </TaskCard>
          ),
        );
      }
      case "ready":
        return (
          <>
            {errorAlert && (
              <section aria-label="Datenordner" className="mx-auto max-w-3xl px-4 pt-4">
                {errorAlert}
              </section>
            )}
            {/* A new key for each picked folder: the app starts fresh and cannot save old data into it. */}
            <Fragment key={pickCount}>{children(state.folder, changeFolder)}</Fragment>
          </>
        );
    }
  }

  return (
    <>
      {header?.(state.status === "ready" ? state.folder : null)}
      {content()}
      <Dialog open={choosing} onOpenChange={setChoosing}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Speicherort wählen</DialogTitle>
            <DialogDescription>Wo sollen deine Daten liegen?</DialogDescription>
          </DialogHeader>
          <StorageChoice
            kinds={kinds}
            onPick={(kind) => {
              setChoosing(false);
              void pick(kind);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
