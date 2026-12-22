import { formatEuro } from "@pocket-apps/core/euro";
import { Button } from "@pocket-apps/ui/components/button";
import { ChevronRight, MessageCircleQuestionMark } from "lucide-react";
import { formatDay, monthName, notesText } from "./format.ts";
import { amountOf, byMonth, noteCount } from "./purchases.ts";
import type { Purchase } from "./schema.ts";

export type PurchaseListProps = {
  /** The purchases of one year or month, the newest first. */
  purchases: readonly Purchase[];
  onOpen: (purchaseId: string) => void;
};

/** The purchases by month, on a line with a dot for each purchase. A click opens a purchase. */
export function PurchaseList({ purchases, onOpen }: PurchaseListProps) {
  return (
    <div className="flex flex-col gap-6 pt-2">
      {byMonth(purchases).map((group) => (
        <section key={group.month} className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-lg font-semibold">{monthName(group.month)}</h3>
            <span className="text-sm text-muted-foreground tabular-nums">
              {formatEuro(group.cents)}
            </span>
          </div>
          <ol className="ml-1.5 flex flex-col border-l">
            {group.purchases.map((purchase) => (
              <li key={purchase.id} className="relative pl-3">
                <span
                  aria-hidden="true"
                  className="absolute top-5 -left-[5.5px] size-2.5 rounded-full bg-primary ring-4 ring-background"
                />
                <Button
                  variant="ghost"
                  className="h-auto w-full justify-start gap-3 rounded-2xl px-3 py-2.5 text-left font-normal"
                  onClick={() => {
                    onOpen(purchase.id);
                  }}
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate font-medium">
                      {purchase.store}
                      <span className="font-normal text-muted-foreground">
                        {" · "}
                        {formatDay(purchase.date)}
                      </span>
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {purchase.items.map((item) => item.name).join(", ")}
                    </span>
                    {noteCount(purchase) > 0 && (
                      <span className="flex items-center gap-1 text-xs font-medium">
                        <MessageCircleQuestionMark aria-hidden="true" className="size-3.5" />
                        {notesText(noteCount(purchase))}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {formatEuro(amountOf(purchase))}
                  </span>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                </Button>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
