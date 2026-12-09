import { useSubPage } from "@pocket-apps/core/sub-page";
import { isOneOf } from "@pocket-apps/core/one-of";
import { Button } from "@pocket-apps/ui/components/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@pocket-apps/ui/components/tabs";
import { ArrowLeft, Building2, FolderKanban, Handshake, IdCard, Send } from "lucide-react";
import { useState } from "react";
import { ApplicationListView } from "./application-list-view.tsx";
import { FactListView } from "./fact-list-view.tsx";
import { APPLICATIONS_HEADING, LIST_TEXTS, PROJECTS_HEADING } from "./list-texts.ts";
import { MissingDocumentsNotice } from "./missing-documents-notice.tsx";
import { ProjectListView } from "./project-list-view.tsx";
import { entryKind } from "./projects.ts";
import { useDataFile } from "./schema.ts";

const TABS = ["groups", "clients", "projects", "applications", "platforms"] as const;

/**
 * The tabs of a phone are a bar at the bottom of the screen, as in an app of the phone: the icon
 * above the name. Each tab is as wide as its name needs, and the tabs share the rest of the bar:
 * five names fit in a window of 320 px. A wide window shows the tabs as a row at the top.
 */
const TAB_LIST_CLASS =
  "fixed inset-x-0 bottom-0 z-20 flex h-auto! w-full gap-0.5 rounded-none border-t bg-background p-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] sm:static sm:z-auto sm:h-9! sm:w-fit sm:gap-0 sm:rounded-4xl sm:border-t-0 sm:bg-muted sm:p-[3px]";
const TAB_CLASS =
  "h-12 flex-auto flex-col gap-0.5 px-0 text-[10px] tracking-tight data-active:bg-muted min-[380px]:px-1 min-[380px]:text-[11px] min-[380px]:tracking-normal sm:h-[calc(100%-1px)] sm:flex-1 sm:flex-row sm:gap-1.5 sm:px-4 sm:text-sm sm:data-active:bg-background [&_svg:not([class*='size-'])]:size-5 sm:[&_svg:not([class*='size-'])]:size-4";

/** The name of the tab of each kind of item, for the button back from the own page of an item. */
const TAB_NAMES = {
  groups: LIST_TEXTS.groups.heading,
  clients: LIST_TEXTS.clients.heading,
  projects: PROJECTS_HEADING,
  applications: APPLICATIONS_HEADING,
  platforms: LIST_TEXTS.platforms.heading,
};

/**
 * The pages of the app: the main page with one tab for each part of the business, and the own
 * page of a client, a platform, a project or an application. The hash of the URL holds the ID of
 * the item of the own page. A link between items opens the own page of the other item. Use it
 * only inside `DataFileProvider`.
 */
export function Pages() {
  const { data } = useDataFile();
  const { page, open, back } = useSubPage();
  const [tab, setTab] = useState<(typeof TABS)[number]>("groups");
  // An ID that no item has (for example an old bookmark) shows the main page.
  const kind = page === null ? null : entryKind(data, page);

  if (page !== null && kind !== null) {
    // The key gives each own page its own state: no open dialog goes from one item to the next.
    return (
      <div className="flex flex-col gap-3">
        <Button variant="ghost" size="sm" className="-ml-2 self-start" onClick={back}>
          <ArrowLeft data-icon="inline-start" />
          {TAB_NAMES[kind]}
        </Button>
        {kind === "projects" ? (
          <ProjectListView key={page} only={page} onOpenEntry={open} onBack={back} />
        ) : kind === "applications" ? (
          <ApplicationListView key={page} only={page} onOpenEntry={open} onBack={back} />
        ) : (
          <FactListView key={page} list={kind} only={page} onOpenEntry={open} onBack={back} />
        )}
      </div>
    );
  }

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        if (isOneOf(TABS, value)) setTab(value);
      }}
      // The bar at the bottom of a phone hides the end of the page: the page is longer by its height.
      className="flex flex-col gap-4 pb-20 sm:pb-0"
    >
      <TabsList className={TAB_LIST_CLASS}>
        <TabsTrigger value="groups" className={TAB_CLASS}>
          <IdCard />
          {TAB_NAMES.groups}
        </TabsTrigger>
        <TabsTrigger value="clients" className={TAB_CLASS}>
          <Building2 />
          {TAB_NAMES.clients}
        </TabsTrigger>
        <TabsTrigger value="projects" className={TAB_CLASS}>
          <FolderKanban />
          {TAB_NAMES.projects}
        </TabsTrigger>
        <TabsTrigger value="applications" className={TAB_CLASS}>
          <Send />
          {TAB_NAMES.applications}
        </TabsTrigger>
        <TabsTrigger value="platforms" className={TAB_CLASS}>
          <Handshake />
          {TAB_NAMES.platforms}
        </TabsTrigger>
      </TabsList>
      <MissingDocumentsNotice />
      <TabsContent value="groups">
        <FactListView list="groups" />
      </TabsContent>
      <TabsContent value="clients">
        <FactListView list="clients" onOpenEntry={open} />
      </TabsContent>
      <TabsContent value="projects">
        <ProjectListView onOpenEntry={open} />
      </TabsContent>
      <TabsContent value="applications">
        <ApplicationListView onOpenEntry={open} />
      </TabsContent>
      <TabsContent value="platforms">
        <FactListView list="platforms" onOpenEntry={open} />
      </TabsContent>
    </Tabs>
  );
}
