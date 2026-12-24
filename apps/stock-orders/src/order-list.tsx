import { formatEuro } from "@pocket-apps/core/euro";
import { Badge } from "@pocket-apps/ui/components/badge";
import { Button } from "@pocket-apps/ui/components/button";
import { ChevronRight } from "lucide-react";
import { securityColor } from "./colors.ts";
import {
  formatDay,
  formatMonth,
  formatPrice,
  formatShares,
  monthHeadingId,
  ordersText,
} from "./format.ts";
import { byMonth, securityKey, type Security } from "./orders.ts";
import type { Order } from "./schema.ts";

export type OrderListProps = {
  /** The newest first. */
  orders: readonly Order[];
  securities: readonly Security[];
  onOpen: (orderId: string) => void;
};

/** The orders by month, on a line with a dot for each order. A click opens an order. */
export function OrderList({ orders, securities, onOpen }: OrderListProps) {
  const securityOf = new Map(securities.map((security) => [security.key, security]));
  return (
    <div className="flex flex-col gap-6 pt-2">
      {byMonth(orders).map((group) => (
        <section key={group.month} className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <h3
              id={monthHeadingId(group.month)}
              tabIndex={-1}
              className="scroll-mt-20 rounded-sm text-lg font-semibold outline-offset-4"
            >
              {formatMonth(group.month)}
            </h3>
            <span className="text-sm text-muted-foreground">{ordersText(group.orders.length)}</span>
          </div>
          <ol className="ml-1.5 flex flex-col border-l">
            {group.orders.map((order) => {
              const security = securityOf.get(securityKey(order));
              return (
                <li key={order.id} className="relative pl-3">
                  <span
                    aria-hidden="true"
                    className={`absolute top-5 -left-[5.5px] size-2.5 rounded-full ring-4 ring-background ${securityColor(security?.index ?? -1).dot}`}
                  />
                  <Button
                    variant="ghost"
                    className="h-auto w-full justify-start gap-3 rounded-2xl px-3 py-2.5 text-left font-normal"
                    onClick={() => {
                      onOpen(order.id);
                    }}
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-medium">{security?.name}</span>
                        {order.kind === "sell" && <Badge variant="outline">Verkauf</Badge>}
                      </span>
                      <span className="text-xs whitespace-normal text-muted-foreground tabular-nums">
                        {formatDay(order.date)} · {formatShares(order.shares)} zu{" "}
                        {formatPrice(order.price)}
                      </span>
                    </span>
                    <span className="shrink-0 font-medium tabular-nums">
                      {formatEuro(order.totalCents)}
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                  </Button>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
