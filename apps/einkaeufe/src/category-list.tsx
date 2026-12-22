import { formatEuro } from "@pocket-apps/core/euro";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@pocket-apps/ui/components/accordion";
import { CATEGORY_INFO } from "./categories.ts";
import { formatDay } from "./format.ts";
import type { CategorySum, Product } from "./purchases.ts";

export type CategoryListProps = {
  sums: readonly CategorySum[];
  /** The sum of all categories, in cents. */
  total: number;
};

/** The share of `cents` in percent, from 0 to 100. */
function share(cents: number, total: number): number {
  return total <= 0 ? 0 : Math.min(100, Math.max(0, (cents / total) * 100));
}

/** When the user bought a product: "Fr., 09.12.2022", or "4 Mal, zuletzt Fr., 09.12.2022". */
function boughtText(product: Product): string {
  const newest = product.bought[0];
  if (!newest) return "";
  const day = formatDay(newest.purchase.date);
  const count = new Set(product.bought.map((entry) => entry.purchase.id)).size;
  return count === 1 ? day : `${String(count)} Mal, zuletzt ${day}`;
}

/** One row per category with its sum, its share and a bar. A click shows the products. */
export function CategoryList({ sums, total }: CategoryListProps) {
  return (
    <Accordion type="multiple" className="rounded-none border-0">
      {sums.map((sum) => {
        const info = CATEGORY_INFO[sum.category];
        const percent = share(sum.cents, total);
        return (
          <AccordionItem
            key={sum.category}
            value={sum.category}
            className="data-open:bg-transparent"
          >
            <AccordionTrigger className="items-center gap-3 px-0 py-3 hover:no-underline">
              <span className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="flex items-baseline gap-2">
                  <span className="min-w-0 flex-1">{info.label}</span>
                  <span className="shrink-0 text-xs font-normal text-muted-foreground tabular-nums">
                    {Math.round(percent)} %
                  </span>
                  <span className="w-20 shrink-0 text-right tabular-nums">
                    {formatEuro(sum.cents)}
                  </span>
                </span>
                <svg
                  aria-hidden="true"
                  className="h-2 w-full overflow-hidden rounded-full bg-muted"
                >
                  <rect width={`${percent.toFixed(1)}%`} height="100%" className={info.bar} />
                </svg>
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <ul aria-label={`Produkte: ${info.label}`} className="flex flex-col gap-2.5">
                {sum.products.map((product) => (
                  <li key={product.key} className="flex items-baseline gap-3">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="wrap-anywhere">{product.name}</span>
                      <span className="text-xs text-muted-foreground">{boughtText(product)}</span>
                    </span>
                    <span className="shrink-0 tabular-nums">{formatEuro(product.cents)}</span>
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
