import { useCloudFiles } from "@pocket-apps/core/cloud-files";
import { useEffect, useState } from "react";
import type { DocumentLink } from "./schema.ts";

/**
 * The web address of a document as it is now. An address of Dropbox has the path of the file, so
 * a move or a new name ends it: the hook asks Dropbox for the address with the ID of the file,
 * again when the page shows again, for example after the user moved the file in another window,
 * and at each `refresh`, for example when the mouse comes to the link. Until the answer comes,
 * without a login or without the file, it is the saved address. Other documents keep
 * their address. The hook saves nothing: the check of the documents does it.
 */
export function useCurrentLink(item: DocumentLink): { link: string; refresh: () => void } {
  const files = useCloudFiles("dropbox");
  const fileId = item.cloudFile?.service === "dropbox" ? item.cloudFile.fileId : null;
  const saved = item.link;
  /** The answer, and the saved address at that time: a check that saves a new one ends the answer. */
  const [found, setFound] = useState<{ fileId: string; saved: string; link: string } | null>(null);
  /** Counts the questions: a new number asks again. */
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (fileId === null) return undefined;
    let stopped = false;
    files.find(fileId).then(
      (file) => {
        if (!stopped && file !== null) setFound({ fileId, saved, link: file.link });
      },
      // Without a login or a connection, the saved address stays.
      () => undefined,
    );
    return () => {
      stopped = true;
    };
  }, [files, fileId, saved, round]);

  useEffect(() => {
    if (fileId === null) return undefined;
    // A finger has no time over the link before the tap: the address is ready earlier.
    const onShow = () => {
      if (document.visibilityState === "visible") setRound((current) => current + 1);
    };
    document.addEventListener("visibilitychange", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [fileId]);

  const current = found !== null && found.fileId === fileId && found.saved === saved;
  return {
    link: current ? found.link : saved,
    refresh: () => {
      if (fileId !== null) setRound((current) => current + 1);
    },
  };
}
