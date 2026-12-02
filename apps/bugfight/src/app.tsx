import type { FolderHost } from "@pocket-apps/core/data-file";
import { webglViewFactory, type ViewFactory } from "./render/view.ts";
import { DataFileProvider } from "./schema.ts";
import { GameStage } from "./ui/game-stage.tsx";

/** `viewFactory` and `folderHost` are only for tests. jsdom has no WebGL. */
export function App({
  viewFactory = webglViewFactory,
  folderHost,
}: {
  viewFactory?: ViewFactory;
  folderHost?: FolderHost;
}) {
  return (
    // The page is as high as the window. The game takes all the room under the header and the line of the data file.
    <div className="flex h-dvh flex-col">
      <DataFileProvider {...(folderHost && { folderHost })}>
        <GameStage viewFactory={viewFactory} />
      </DataFileProvider>
    </div>
  );
}
