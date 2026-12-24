import { Button } from "@pocket-apps/ui/components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@pocket-apps/ui/components/tooltip";
import { Info } from "lucide-react";
import { useState } from "react";

/** The button "i" next to "Valuta", with an explanation. */
export function SettlementHint() {
  const [open, setOpen] = useState(false);
  return (
    <TooltipProvider>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="-my-1.5 text-muted-foreground pointer-coarse:size-8"
            aria-label="Was ist Valuta?"
            onClick={(event) => {
              // A click closes a tooltip by default. A phone has no hover: there, a tap opens it.
              event.preventDefault();
              setOpen(true);
            }}
          >
            <Info />
          </Button>
        </TooltipTrigger>
        <TooltipContent collisionPadding={16}>
          Der Tag, an dem das Geld auf deinem Konto gebucht wird. Er liegt meist zwei
          Bankarbeitstage nach der Order.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
