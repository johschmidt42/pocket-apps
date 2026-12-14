import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@pocket-apps/ui/components/table";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Check } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import type { PartId } from "../content/campaign.ts";
import { CATALOG_PARTS, type CatalogStep } from "../content/catalog.ts";
import { useTexts } from "./texts.ts";

/** A thing in the overview: what it does, and its steps. `values`: what each step gives. `has`: the steps that Seven has. */
export type CatalogRow = {
  id: string;
  name: string;
  text: string;
  icon?: ReactNode;
  steps: readonly CatalogStep[];
  values: readonly string[];
  has: number;
};

/** Rows that belong together, for example the two ways of a fork. `rule` says how to get them. */
export type CatalogGroup = {
  id: string;
  title: string;
  rule: string | null;
  rows: readonly CatalogRow[];
};

/** One step in its chapter: the number, what it gives and its price. A step that Seven has is gold with a check mark. */
function StepCard({
  step: { step, price },
  value,
  has,
  only,
}: {
  step: CatalogStep;
  value: string | undefined;
  has: boolean;
  /** The thing has only one step: then its number says nothing. */
  only: boolean;
}) {
  const texts = useTexts();
  return (
    <div
      className={cn(
        "flex flex-col gap-[0.15cqw] rounded-[0.5cqw] border-[0.12cqw] px-[0.6cqw] py-[0.35cqw] leading-tight",
        has ? "border-[#ffc933] bg-[#ffc933]/18" : "border-[#e6d2ad]/25 bg-black/30",
      )}
    >
      <div className="flex items-center justify-between gap-[0.4cqw] text-[0.95cqw] font-bold">
        {has ? (
          <span className="flex items-center gap-[0.2cqw] text-[#9fe07a]">
            <Check aria-hidden="true" className="size-[1cqw] stroke-[3.5]" />
            {only ? texts.catalogOwned : texts.catalogStep(step)}
            {!only && <span className="sr-only">{texts.catalogOwned}</span>}
          </span>
        ) : (
          <span className="text-[#e6d2ad]">
            {only ? texts.catalogNew : texts.catalogStep(step)}
          </span>
        )}
        <span className="text-[#ffd83a]">
          {price === 0 ? texts.catalogFree : texts.pollenPrice(price)}
        </span>
      </div>
      {value !== undefined && <p className="text-[1.05cqw]">{value}</p>}
    </div>
  );
}

/**
 * The table of the overview: a line for each thing, a column for each chapter. Each step stands in the first chapter that
 * sells it. Later chapters sell it too. The last column holds the steps that no chapter sells yet: only when there are some.
 */
export function CatalogTable({ groups }: { groups: readonly CatalogGroup[] }) {
  const texts = useTexts();
  const steps = groups.flatMap(({ rows }) => rows).flatMap((row) => row.steps);
  const columns: (PartId | null)[] = steps.some(({ part }) => part === null)
    ? [...CATALOG_PARTS, null]
    : [...CATALOG_PARTS];
  return (
    // The box of the table scrolls, and the line with the chapters stays at its top.
    <div className="flex min-h-0 flex-1 flex-col [&>div]:min-h-0 [&>div]:overflow-y-auto [&>div]:[scrollbar-color:#b98b52_transparent] [&>div]:[scrollbar-width:thin]">
      <Table className="table-fixed text-[1.05cqw] text-[#f4f7ee]">
        <TableHeader className="sticky top-0 z-10 bg-[#2b1a0d] shadow-[0_0.3cqw_0.6cqw_rgb(0_0_0/0.5)]">
          <TableRow className="border-[#e6d2ad]/30 hover:bg-transparent">
            <TableHead className="h-auto w-[25cqw] p-[0.4cqw] text-[1.05cqw] text-[#e6d2ad]">
              {texts.catalogThing}
            </TableHead>
            {columns.map((part) => (
              <TableHead
                key={part ?? "later"}
                className="h-auto p-[0.4cqw] text-[1.05cqw] leading-tight whitespace-normal text-[#e6d2ad]"
              >
                {part === null ? texts.catalogLater : texts.partNames[part]}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {groups.map(({ id, title, rule, rows }) => (
            <Fragment key={id}>
              <TableRow className="border-0 hover:bg-transparent">
                <TableHead
                  scope="colgroup"
                  colSpan={columns.length + 1}
                  className="h-auto px-[0.4cqw] pt-[1cqw] pb-[0.3cqw] text-[1.35cqw] font-bold whitespace-normal text-[#ffd83a]"
                >
                  {title}
                  {rule !== null && (
                    <span className="ml-[0.8cqw] text-[1.05cqw] font-normal text-[#e6d2ad]">
                      {rule}
                    </span>
                  )}
                </TableHead>
              </TableRow>
              {rows.map((row) => (
                <TableRow key={row.id} className="border-[#e6d2ad]/15 hover:bg-white/5">
                  <TableHead
                    scope="row"
                    className="h-auto p-[0.4cqw] align-top font-normal whitespace-normal text-[#f4f7ee]"
                  >
                    <span className="flex items-start gap-[0.6cqw]">
                      {row.icon}
                      <span className="flex flex-col gap-[0.15cqw]">
                        <span className="text-[1.25cqw] leading-tight font-bold">{row.name}</span>
                        <span className="text-[1cqw] leading-snug text-[#e6d2ad]">{row.text}</span>
                      </span>
                    </span>
                  </TableHead>
                  {columns.map((part) => (
                    <TableCell
                      key={part ?? "later"}
                      className="p-[0.3cqw] align-top whitespace-normal"
                    >
                      <div className="flex flex-col gap-[0.35cqw]">
                        {row.steps.map((step, index) =>
                          step.part === part ? (
                            <StepCard
                              key={step.step}
                              step={step}
                              value={row.values[index]}
                              has={row.has >= step.step}
                              only={row.steps.length === 1}
                            />
                          ) : null,
                        )}
                      </div>
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </Fragment>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
