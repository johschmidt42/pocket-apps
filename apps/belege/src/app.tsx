import type { AskAi } from "@pocket-apps/core/ai";
import type { FolderHost } from "@pocket-apps/core/data-file";
import { BelegeView } from "./belege-view.tsx";
import { shrinkPhoto, type ShrinkPhoto } from "./photo.ts";
import { DataFileProvider } from "./schema.ts";

export type AppProps = {
  /** Only for tests. Default: the data folder of the browser. */
  folderHost?: FolderHost;
  /** Only for tests: a fake for the requests to the AI. */
  ask?: AskAi;
  /** Only for tests: jsdom has no canvas to make a photo smaller. */
  shrinkPhoto?: ShrinkPhoto;
};

export function App({ folderHost, ask, shrinkPhoto: shrink = shrinkPhoto }: AppProps) {
  return (
    <DataFileProvider {...(folderHost && { folderHost })}>
      <BelegeView ask={ask} shrinkPhoto={shrink} />
    </DataFileProvider>
  );
}
