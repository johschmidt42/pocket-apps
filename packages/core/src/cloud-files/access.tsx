import { Button } from "@pocket-apps/ui/components/button";
import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { errorText } from "../error-text.ts";
import { useCloudFiles } from "./context.ts";
import { SERVICE_NAMES, type CloudLogin, type CloudService } from "./types.ts";

type CloudAccessProps = {
  service: CloudService;
  /** Why the app needs the login, for example "Für die Auswahl liest die App …". */
  reason: string;
  /** "read", the default: the login to read the files. "upload": the login to upload a file. */
  login?: "read" | "upload";
  /**
   * The content with a login. It calls `loginLost` when a request fails because the login ended
   * in the meantime: then the login shows again, and after it the content starts anew.
   */
  children: (loginLost: () => void) => ReactNode;
};

/** What the component knows about the login. `message` is a German error, or `null`. */
type Access =
  | { kind: "checking" }
  | { kind: "login"; waiting: boolean; message: string | null }
  | { kind: "granted" };

const LOGIN_FAILED = "Die Anmeldung hat nicht geklappt. Versuche es noch einmal.";
const WINDOW_BLOCKED =
  "Der Browser hat das Fenster für die Anmeldung blockiert. Erlaube Pop-ups für diese Seite und versuche es noch einmal.";

/** If the person is logged in. `error` is a German error: the component could not look for it. */
type Found = { granted: boolean; error: string | null };

function lookForLogin(login: CloudLogin): Promise<Found> {
  return login.hasAccess().then(
    (granted) => ({ granted, error: null }),
    (error: unknown) => ({ granted: false, error: errorText(error) }),
  );
}

/**
 * Shows its content only with a login for the files in the cloud. Without one, it shows the button
 * "Bei … anmelden": the login runs in a window of its own, and this page stays as it is.
 * When the person comes back from that window, the component looks for the login again. Use it in
 * a dialog, for example. Tests give a fake cloud with `CloudFilesContext`.
 */
export function CloudAccess({ service, reason, login: kind = "read", children }: CloudAccessProps) {
  const files = useCloudFiles(service);
  const login = kind === "upload" ? files.uploadLogin : files;
  const [access, setAccess] = useState<Access>({ kind: "checking" });

  /**
   * Shows the content with a login. Without one, the login shows: with `error` (the component
   * could not look for the login), or else with `message` and `waiting`.
   */
  function show(found: Found, message: string | null, waiting: boolean) {
    if (found.granted) {
      setAccess({ kind: "granted" });
    } else if (found.error !== null) {
      setAccess({ kind: "login", waiting: false, message: found.error });
    } else {
      setAccess({ kind: "login", waiting, message });
    }
  }

  async function check(message: string | null, waiting: boolean) {
    show(await lookForLogin(login), message, waiting);
  }

  const onLooked = useEffectEvent((found: Found) => {
    show(found, null, false);
  });
  // The window of the login closed, or the person came back from it: look for the login. Without
  // a login the component waits on: the person can still be on the way.
  const onComeBack = useEffectEvent(() => {
    if (access.kind === "login" && access.waiting) void check(null, true);
  });
  useEffect(() => {
    void lookForLogin(login).then((found) => {
      onLooked(found);
    });
    const listener = () => {
      // A hidden page is still in the background: the person is not back yet.
      if (document.visibilityState === "visible") onComeBack();
    };
    // A computer gives the window the focus again. A phone shows the page again.
    window.addEventListener("focus", listener);
    document.addEventListener("visibilitychange", listener);
    return () => {
      window.removeEventListener("focus", listener);
      document.removeEventListener("visibilitychange", listener);
    };
  }, [login]);

  if (access.kind === "checking") {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Lädt …
      </p>
    );
  }

  if (access.kind === "granted") {
    return children(() => {
      setAccess({ kind: "login", waiting: false, message: null });
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">{reason}</p>
      {access.message !== null && (
        <p role="alert" className="text-sm text-destructive">
          {access.message}
        </p>
      )}
      {access.waiting && (
        <p role="status" className="text-sm">
          Melde dich im neuen Fenster an. Danach geht es hier weiter.
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        {access.waiting && (
          <Button
            variant="outline"
            onClick={() => {
              void check(LOGIN_FAILED, false);
            }}
          >
            Anmeldung prüfen
          </Button>
        )}
        <Button
          onClick={() => {
            const opened = login.openLogin();
            setAccess({
              kind: "login",
              waiting: opened,
              message: opened ? null : WINDOW_BLOCKED,
            });
          }}
        >
          Bei {SERVICE_NAMES[service]} anmelden
        </Button>
      </div>
    </div>
  );
}
