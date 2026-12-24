import { EuroInput, formatEuro, parseEuro } from "@pocket-apps/core/euro";
import { Input } from "@pocket-apps/ui/components/input";
import { emptyHolding, fieldId, type DraftProblem, type HoldingDraft } from "./draft.ts";
import { EditRows } from "./edit-rows.tsx";
import { FieldPair } from "./field-pair.tsx";
import { FormField } from "./form-field.tsx";

export type HoldingRowsProps = {
  rows: readonly HoldingDraft[];
  disabled: boolean;
  problem: DraftProblem | null;
  onRows: (rows: HoldingDraft[]) => void;
};

type TextField = Exclude<keyof HoldingDraft, "key" | "page">;

/** The securities of a depot in the form. */
export function HoldingRows({ rows, disabled, problem, onRows }: HoldingRowsProps) {
  return (
    <EditRows
      label="Wertpapiere"
      addLabel="Wertpapier hinzufügen"
      rows={rows}
      disabled={disabled}
      problemKey={problem?.rowKey ?? null}
      newRow={emptyHolding}
      onRows={onRows}
      summary={({ name, shares, isin, value }) => {
        const cents = parseEuro(value);
        return {
          title: name || "Neues Wertpapier",
          detail: [shares && `${shares} Anteile`, isin].filter(Boolean).join(" · "),
          value: cents === null ? "–" : formatEuro(cents),
        };
      }}
      fields={(row, change) => {
        const inputProps = (field: TextField) => ({
          id: fieldId(row.key, field),
          value: row[field],
          disabled,
          "aria-invalid": problem?.rowKey === row.key && problem.field === field,
          onChange: (event: { target: { value: string } }) => {
            change({ [field]: event.target.value });
          },
        });
        return (
          <>
            <FormField id={fieldId(row.key, "name")} label="Wertpapier">
              <Input {...inputProps("name")} placeholder="z. B. MSCI World ETF" />
            </FormField>
            <FieldPair>
              <FormField id={fieldId(row.key, "isin")} label="ISIN (optional)">
                <Input {...inputProps("isin")} />
              </FormField>
              <FormField id={fieldId(row.key, "wkn")} label="WKN (optional)">
                <Input {...inputProps("wkn")} />
              </FormField>
            </FieldPair>
            <FieldPair>
              <FormField id={fieldId(row.key, "shares")} label="Anteile">
                <Input
                  {...inputProps("shares")}
                  inputMode="decimal"
                  className="text-right tabular-nums"
                />
              </FormField>
              <FormField id={fieldId(row.key, "price")} label="Kurs je Anteil (optional)">
                <EuroInput {...inputProps("price")} />
              </FormField>
            </FieldPair>
            <FormField id={fieldId(row.key, "value")} label="Wert">
              <EuroInput {...inputProps("value")} />
            </FormField>
          </>
        );
      }}
    />
  );
}
