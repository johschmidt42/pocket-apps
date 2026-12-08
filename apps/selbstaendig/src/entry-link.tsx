import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { LINK_CLASS } from "./link-class.ts";

/** A link to the own page of a client, a platform or a project in this app. */
export function EntryLink({ onOpen, children }: { onOpen: () => void; children: ReactNode }) {
  return (
    <Button
      variant="link"
      className={cn(
        "h-auto min-h-8 justify-start p-0 text-left font-medium whitespace-normal text-foreground",
        LINK_CLASS,
      )}
      onClick={onOpen}
    >
      {children}
      <ArrowUpRight data-icon="inline-end" className="text-muted-foreground" />
    </Button>
  );
}
