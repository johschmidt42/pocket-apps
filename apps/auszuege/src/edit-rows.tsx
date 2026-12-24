import { Button } from "@pocket-apps/ui/components/button";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";

export type EditRowsProps<Row extends { key: string }> = {
  /** The name of the list, for example "Buchungen". */
  label: string;
  addLabel: string;
  rows: readonly Row[];
  disabled: boolean;
  /** The row with the problem of the last save: it is open. */
  problemKey: string | null;
  newRow: () => Row;
  /** The text of a closed row. */
  summary: (row: Row) => { title: string; detail: string; value: string };
  /** The inputs of an open row. */
  fields: (row: Row, change: (part: Partial<Row>) => void) => ReactNode;
  onRows: (rows: Row[]) => void;
};

/** Short rows. A click on a row shows its inputs. */
export function EditRows<Row extends { key: string }>({
  label,
  addLabel,
  rows,
  disabled,
  problemKey,
  newRow,
  summary,
  fields,
  onRows,
}: EditRowsProps<Row>) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      {rows.length > 0 && (
        <ul aria-label={label} className="flex flex-col divide-y">
          {rows.map((row) => {
            const { title, detail, value } = summary(row);
            const open = row.key === openKey || row.key === problemKey;
            return (
              <li key={row.key} className="flex flex-col py-1">
                <Button
                  type="button"
                  variant="ghost"
                  className="-mx-3 h-auto w-[calc(100%+1.5rem)] justify-start gap-3 rounded-2xl px-3 py-2 text-left font-normal"
                  aria-expanded={open}
                  onClick={() => {
                    setOpenKey(open ? null : row.key);
                  }}
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{title}</span>
                    <span className="truncate text-xs text-muted-foreground tabular-nums">
                      {detail}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">{value}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
                  />
                </Button>
                {open && (
                  <div className="flex flex-col gap-4 pt-2 pb-4">
                    {fields(row, (part) => {
                      onRows(
                        rows.map((item) => (item.key === row.key ? { ...item, ...part } : item)),
                      );
                    })}
                    <Button
                      type="button"
                      variant="ghost"
                      className="self-end text-muted-foreground"
                      disabled={disabled}
                      onClick={() => {
                        onRows(rows.filter(({ key }) => key !== row.key));
                      }}
                    >
                      <Trash2 data-icon="inline-start" />
                      Entfernen
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Button
        type="button"
        variant="outline"
        className="self-start"
        disabled={disabled}
        onClick={() => {
          const row = newRow();
          setOpenKey(row.key);
          onRows([...rows, row]);
        }}
      >
        <Plus data-icon="inline-start" />
        {addLabel}
      </Button>
    </div>
  );
}
