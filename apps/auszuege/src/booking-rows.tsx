import { EuroInput, parseEuro } from "@pocket-apps/core/euro";
import { Input } from "@pocket-apps/ui/components/input";
import { Textarea } from "@pocket-apps/ui/components/textarea";
import { emptyBooking, fieldId, type BookingDraft, type DraftProblem } from "./draft.ts";
import { EditRows } from "./edit-rows.tsx";
import { FieldPair } from "./field-pair.tsx";
import { FormField } from "./form-field.tsx";
import { formatDay, formatSigned } from "./format.ts";

export type BookingRowsProps = {
  rows: readonly BookingDraft[];
  disabled: boolean;
  problem: DraftProblem | null;
  onRows: (rows: BookingDraft[]) => void;
};

type TextField = Exclude<keyof BookingDraft, "key" | "page">;

/** The bookings of a statement in the form. */
export function BookingRows({ rows, disabled, problem, onRows }: BookingRowsProps) {
  return (
    <EditRows
      label="Buchungen"
      addLabel="Buchung hinzufügen"
      rows={rows}
      disabled={disabled}
      problemKey={problem?.rowKey ?? null}
      newRow={emptyBooking}
      onRows={onRows}
      summary={({ date, amount, party, purpose, type }) => {
        const cents = parseEuro(amount);
        return {
          title: party || type || "Neue Buchung",
          detail: [date && formatDay(date), purpose].filter(Boolean).join(" · "),
          value: cents === null ? "–" : formatSigned(cents),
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
            <FieldPair>
              <FormField id={fieldId(row.key, "date")} label="Buchungstag">
                <Input {...inputProps("date")} type="date" />
              </FormField>
              <FormField id={fieldId(row.key, "amount")} label="Betrag (Ausgang mit Minus)">
                <EuroInput {...inputProps("amount")} signed placeholder="0,00" />
              </FormField>
            </FieldPair>
            <FieldPair>
              <FormField id={fieldId(row.key, "party")} label="Empfänger oder Auftraggeber">
                <Input {...inputProps("party")} />
              </FormField>
              <FormField id={fieldId(row.key, "type")} label="Art">
                <Input {...inputProps("type")} placeholder="z. B. Überweisung" />
              </FormField>
            </FieldPair>
            <FormField id={fieldId(row.key, "purpose")} label="Verwendungszweck">
              <Input {...inputProps("purpose")} />
            </FormField>
            <FormField id={fieldId(row.key, "note")} label="Notiz (optional)">
              <Textarea {...inputProps("note")} />
            </FormField>
          </>
        );
      }}
    />
  );
}
