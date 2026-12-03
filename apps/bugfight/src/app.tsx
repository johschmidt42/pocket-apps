import type { FolderHost } from "@pocket-apps/core/data-file";
import { webAudioPlayer, type SoundPlayer } from "./audio/player.ts";
import { webglViewFactory, type ViewFactory } from "./render/view.ts";
import { DataFileProvider } from "./schema.ts";
import { GameStage } from "./ui/game-stage.tsx";

/** The one player of the page. It makes its audio context only at the first sound. */
const BROWSER_PLAYER = webAudioPlayer();

/** `viewFactory`, `folderHost` and `soundPlayer` are only for tests. jsdom has no WebGL and no Web Audio. */
export function App({
  viewFactory = webglViewFactory,
  folderHost,
  soundPlayer = BROWSER_PLAYER,
}: {
  viewFactory?: ViewFactory;
  folderHost?: FolderHost;
  soundPlayer?: SoundPlayer;
}) {
  return (
    // The page is as high as the window. The game takes all the room under the header and the line of the data file.
    <div className="flex h-dvh flex-col">
      <DataFileProvider {...(folderHost && { folderHost })}>
        <GameStage viewFactory={viewFactory} soundPlayer={soundPlayer} />
      </DataFileProvider>
    </div>
  );
}
