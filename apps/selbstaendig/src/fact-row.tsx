import { Badge } from "@pocket-apps/ui/components/badge";
import { Button } from "@pocket-apps/ui/components/button";
import { ArrowUpRight, CalendarDays, ChevronDown, History, Pencil } from "lucide-react";
import { useId, useState } from "react";
import { CopyButton } from "./copy-button.tsx";
import { sourceName } from "./documents.ts";
import { FactValue } from "./fact-value.tsx";
import { earlierRangeText, hasValue } from "./facts.ts";
import type { Fact } from "./schema.ts";
import { SourceIcon } from "./source-icon.tsx";
import { copyText, formatDay } from "./values.ts";

type FactRowProps = {
  fact: Fact;
  /** True while the user changes the group. Then the row has the button that opens the dialog. */
  editing: boolean;
  onEdit: () => void;
};

/**
 * One fact in a `<dl>`: the label, the value with the button to copy it, the note, and one row of
 * chips: since when the value applies, the link to its document, and the earlier values.
 */
export function FactRow({ fact, editing, onEdit }: FactRowProps) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const historyId = useId();
  const empty = !hasValue(fact);

  return (
    <div className="-mx-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 rounded-xl px-2 py-1.5 hover:bg-muted/50 sm:grid-cols-[10rem_minmax(0,1fr)_auto]">
      <dt className="text-xs wrap-anywhere text-muted-foreground sm:pt-1.5 sm:text-sm">
        {fact.label}
      </dt>
      <dd className="col-start-1 flex flex-col gap-1 text-sm wrap-anywhere sm:col-start-2 sm:row-start-1">
        <div className="flex items-start gap-1">
          {empty ? (
            <span className="py-1.5 text-muted-foreground">Noch nicht eingetragen</span>
          ) : (
            <span className="min-w-0 py-1.5 font-medium">
              <FactValue value={fact.value} />
            </span>
          )}
          {!empty && (
            <span className="flex shrink-0 text-muted-foreground">
              <CopyButton text={copyText(fact.value)} name={fact.label} />
            </span>
          )}
        </div>
        {fact.note !== "" && <span className="text-xs text-muted-foreground">{fact.note}</span>}
        {(fact.validFrom !== null || fact.link !== "" || fact.earlier.length > 0) && (
          // One row of chips: since when the value applies, its document, its earlier values.
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5 pb-1">
            {fact.validFrom !== null && (
              <Badge
                variant="outline"
                className="h-6 font-normal text-muted-foreground pointer-coarse:h-8 pointer-coarse:px-2.5"
              >
                <CalendarDays />
                seit {formatDay(fact.validFrom)}
              </Badge>
            )}
            {fact.link !== "" && (
              <Button
                asChild
                size="xs"
                variant="outline"
                // The accordion gives each link in it a line below the text. A chip has none.
                className="font-normal no-underline! pointer-coarse:h-8"
              >
                <a
                  href={fact.link}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${fact.label}: Link öffnen`}
                  title={`${fact.label}: Link öffnen`}
                >
                  <SourceIcon link={fact.link} />
                  {sourceName(fact.link)}
                  <ArrowUpRight className="text-muted-foreground" />
                </a>
              </Button>
            )}
            {fact.earlier.length > 0 && (
              <Button
                size="xs"
                variant="outline"
                className="font-normal text-muted-foreground pointer-coarse:h-8"
                aria-expanded={historyOpen}
                aria-controls={historyId}
                onClick={() => {
                  setHistoryOpen(!historyOpen);
                }}
              >
                <History data-icon="inline-start" />
                Verlauf ({fact.earlier.length})
                <ChevronDown
                  data-icon="inline-end"
                  className={
                    historyOpen ? "rotate-180 transition-transform" : "transition-transform"
                  }
                />
              </Button>
            )}
          </div>
        )}
        {historyOpen && fact.earlier.length > 0 && (
          // A time line: one dot for each earlier value, the newest first.
          <ul
            id={historyId}
            aria-label={`Frühere Werte: ${fact.label}`}
            className="ml-2.5 flex flex-col gap-3 border-l pb-1 pl-4"
          >
            {fact.earlier.map((earlier, index) => (
              <li
                key={earlier.id}
                className="relative flex flex-col gap-0.5 before:absolute before:top-1 before:-left-[21px] before:size-2.5 before:rounded-full before:border-2 before:border-muted-foreground/60 before:bg-card"
              >
                <span className="text-xs text-muted-foreground">
                  {earlierRangeText(fact, index)}
                </span>
                <span className="text-muted-foreground">
                  <FactValue value={earlier.value} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </dd>
      {editing && (
        <dd className="col-start-2 row-span-2 row-start-1 sm:col-start-3 sm:row-span-1">
          <Button
            size="icon-sm"
            variant="outline"
            aria-label={`${fact.label} bearbeiten`}
            title={`${fact.label} bearbeiten`}
            onClick={onEdit}
          >
            <Pencil />
          </Button>
        </dd>
      )}
    </div>
  );
}
