import { useState } from "react";
import { typedDocument, type KnownPlace } from "./documents.ts";

/**
 * The state of `NewDocumentFields` in a form that can add one document. `typed` is the document
 * for the moment of the save, or what is wrong with it. `fields` are the props of the fields.
 */
export function useNewDocument() {
  const [link, setLink] = useState("");
  const [title, setTitle] = useState("");
  const [known, setKnown] = useState<KnownPlace | null>(null);
  return {
    typed: typedDocument(link, title, known),
    fields: {
      link,
      title,
      known,
      onLinkChange: setLink,
      onTitleChange: setTitle,
      onPick: (picked: KnownPlace) => {
        setLink(picked.link);
        setKnown(picked);
      },
    },
  };
}
