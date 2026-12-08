import { Button } from "@pocket-apps/ui/components/button";
import { ArrowUpRight } from "lucide-react";
import { sourceName } from "./documents.ts";
import { SourceIcon } from "./source-icon.tsx";

type LinkChipProps = {
  /** The web address of the document. */
  link: string;
  /**
   * What the link belongs to, for example "Steuernummer".
   * The name of the link is then "Steuernummer: Link öffnen".
   */
  name: string;
};

/** A chip that opens the document of a value in a new tab. It shows the service of the link. */
export function LinkChip({ link, name }: LinkChipProps) {
  return (
    <Button
      asChild
      size="xs"
      variant="outline"
      // The accordion gives each link in it a line below the text. A chip has none.
      className="font-normal no-underline! pointer-coarse:h-8"
    >
      <a
        href={link}
        target="_blank"
        rel="noreferrer"
        aria-label={`${name}: Link öffnen`}
        title={`${name}: Link öffnen`}
      >
        <SourceIcon link={link} />
        {sourceName(link)}
        <ArrowUpRight className="text-muted-foreground" />
      </a>
    </Button>
  );
}
