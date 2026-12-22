import { formatEuro } from "@pocket-apps/core/euro";
import { Button } from "@pocket-apps/ui/components/button";
import { ChevronRight, FileText, ImageIcon } from "lucide-react";
import { formatDay } from "./format.ts";
import { receiptSum } from "./receipts.ts";
import type { Receipt } from "./schema.ts";

export type ReceiptRowProps = { receipt: Receipt; onOpen: () => void };

/** One receipt in the list of the main page. A click opens it. */
export function ReceiptRow({ receipt, onOpen }: ReceiptRowProps) {
  const FileIcon = receipt.file?.type.startsWith("image/") ? ImageIcon : FileText;
  return (
    <Button
      variant="ghost"
      className="h-auto w-full justify-start gap-3 rounded-none px-4 py-3 text-left font-normal"
      onClick={onOpen}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate font-medium">{receipt.title}</span>
        <span className="truncate text-xs text-muted-foreground">
          {[formatDay(receipt.date), receipt.vendor].filter((part) => part !== "").join(" · ")}
        </span>
      </span>
      {receipt.file !== null && (
        <FileIcon
          role="img"
          aria-label="mit Datei"
          className="size-4 shrink-0 text-muted-foreground"
        />
      )}
      <span className="shrink-0 font-medium tabular-nums">{formatEuro(receiptSum(receipt))}</span>
      <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
    </Button>
  );
}
