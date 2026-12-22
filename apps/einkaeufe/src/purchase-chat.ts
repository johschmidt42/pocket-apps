// The logic of "Frag die KI": the role of the AI, the purchases as context and the first
// questions. The app adds up all sums itself: an AI makes mistakes with long sums.

import { CATEGORY_INFO } from "./categories.ts";
import { monthName } from "./format.ts";
import {
  amountOf,
  categorySums,
  productsOf,
  purchasesIn,
  storesOf,
  totalOf,
  yearsToChoose,
  byMonth,
  type Period,
} from "./purchases.ts";
import type { Item, Purchase, PurchaseData } from "./schema.ts";

export const PURCHASE_ROLE = [
  "You answer questions about the grocery shopping of the user in Germany. The first message has",
  "the data of the app and the question. All amounts are in euros.",
  "",
  "Rules of the topic:",
  "- The app added up all totals exactly. Use them as they are. Add up amounts yourself only when",
  "  no total fits, and keep such sums short.",
  "- Write amounts the German way: 27,15 €. Write days as 09.12.2022.",
  "- The products and the single purchases are only from the shown period. For another year or",
  "  month, you have only the sums by month. If the question needs its products, tell the user to",
  "  choose that period in the app and to ask again.",
  "- Negative amounts are discounts.",
  "- A question can name a group of products that is not a category, for example Käse or Pizza.",
  "  Then add up the products that fit, and name them.",
].join("\n");

/** Cents as a number for the AI: 2715 → "27.15". */
function euros(cents: number): string {
  return (cents / 100).toFixed(2);
}

/** The period as a German text: "Dezember 2022, Edeka", "2022, alle Läden". */
export function periodText(data: PurchaseData, period: Period): string {
  const time =
    period.month === null
      ? String(period.year)
      : `${monthName(period.month)} ${String(period.year)}`;
  const store = storesOf(data).find((item) => item.key === period.store)?.name ?? "alle Läden";
  return `${time}, ${store}`;
}

function quantityText(item: Item): string {
  return `${String(item.quantity)} ${item.unit === "kg" ? "kg" : "pcs"}`;
}

function categoriesText(purchases: readonly Purchase[]): string {
  return categorySums(purchases)
    .map((sum) => `${CATEGORY_INFO[sum.category].label} ${euros(sum.cents)}`)
    .join("; ");
}

/** The purchases as text for the AI: the months of all years, then the shown period in detail. */
export function purchaseContext(data: PurchaseData, period: Period): string {
  const shown = purchasesIn(data, period);
  const months = yearsToChoose(data, period.year).flatMap((year) =>
    byMonth(purchasesIn(data, { year, month: null, store: period.store })).map(
      (group) =>
        `- ${String(year)}-${String(group.month).padStart(2, "0")} | purchases: ${String(group.purchases.length)} | total ${euros(group.cents)} | ${categoriesText(group.purchases)}`,
    ),
  );
  return [
    `Shown period: ${periodText(data, period)}`,
    `Purchases: ${String(shown.length)}, total ${euros(totalOf(shown))}`,
    `By category: ${categoriesText(shown)}`,
    "",
    "Sums by month, all years (for the shown store or stores):",
    ...months,
    "",
    "Products in the shown period (name | text on the receipt | category | total | each purchase: day, quantity, amount):",
    ...productsOf(shown).map((product) =>
      [
        `- ${product.name}`,
        product.bought[0]?.item.text ?? "",
        CATEGORY_INFO[product.category].label,
        `total ${euros(product.cents)}`,
        product.bought
          .map(
            ({ purchase, item }) =>
              `${purchase.date}, ${quantityText(item)}, ${euros(item.amountCents)}`,
          )
          .join("; "),
      ].join(" | "),
    ),
    "",
    "Purchases in the shown period:",
    ...shown.map(
      (purchase) =>
        `- ${purchase.date} ${purchase.time ?? ""} | ${purchase.store} | ${purchase.branch} | ${euros(amountOf(purchase))}`,
    ),
  ].join("\n");
}

/** Questions that the user can tap before the first message. */
export const FIRST_QUESTIONS = [
  "Wofür gebe ich am meisten aus?",
  "Welche Produkte kaufe ich am häufigsten?",
  "Wo kann ich sparen?",
];
