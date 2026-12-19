import type { AppInfo } from "@pocket-apps/vite-config";
import { Button } from "@pocket-apps/ui/components/button";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { InstallButton } from "./install-button.tsx";
import { isInstalledApp, showsAppOnly } from "./install.ts";
import { ThemeToggle } from "./theme-toggle.tsx";
import { UpdateButton } from "./update-button.tsx";

/**
 * The top bar of every app: back link, title, version, update button, install button and
 * theme switch. It holds the page's only <h1>. An installed app (its own window) has no back link and no install button.
 * A window with only the app (`showsAppOnly()`) has just the heading, for screen readers.
 * `children` are more buttons before the theme switch, for example "KI einrichten" (see `DataFileStoreOptions`).
 */
export function AppHeader({ app, children }: { app: AppInfo; children?: ReactNode }) {
  const installed = isInstalledApp();

  if (showsAppOnly()) {
    return (
      <header className="sr-only">
        <h1>{app.title}</h1>
      </header>
    );
  }

  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-3xl items-center gap-2 p-2">
        {app.backLink && !installed && (
          <Button asChild variant="ghost" size="sm">
            <a href={app.backLink.href}>
              <ArrowLeft data-icon="inline-start" />
              {app.backLink.label}
            </a>
          </Button>
        )}
        <div className="mr-auto flex min-w-0 items-baseline gap-2">
          <h1 className="truncate text-lg font-semibold">{app.title}</h1>
          <span className="text-xs whitespace-nowrap text-muted-foreground">
            <span className="sr-only">Version </span>
            {app.version}
          </span>
        </div>
        <UpdateButton />
        {!installed && <InstallButton />}
        {children}
        <ThemeToggle />
      </div>
    </header>
  );
}
