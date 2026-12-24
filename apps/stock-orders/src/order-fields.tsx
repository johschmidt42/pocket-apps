import { EuroInput } from "@pocket-apps/core/euro";
import { Card, CardContent, CardHeader, CardTitle } from "@pocket-apps/ui/components/card";
import { Checkbox } from "@pocket-apps/ui/components/checkbox";
import { Input } from "@pocket-apps/ui/components/input";
import { Label } from "@pocket-apps/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@pocket-apps/ui/components/native-select";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { isOneOf } from "@pocket-apps/core/one-of";
import type { ReactNode } from "react";
import { fieldId, knownSecurity, withSecurity, type Draft, type TextField } from "./draft.ts";
import { KIND_LABELS } from "./format.ts";
import type { Security } from "./orders.ts";
import { KINDS } from "./schema.ts";
import { SettlementHint } from "./settlement-hint.tsx";
import { SumCheck } from "./sum-check.tsx";

export type OrderFieldsProps = {
  draft: Draft;
  /** The securities of the data: the user can pick one of them. */
  securities: readonly Security[];
  disabled: boolean;
  /** The field with the problem of the last save. */
  invalid: TextField | null;
  onDraft: (draft: Draft) => void;
};

type FieldProps = { field: TextField; label: string };

/** The inputs of an order: the security, the numbers, and the facts that nobody needs each day. */
export function OrderFields({ draft, securities, disabled, invalid, onDraft }: OrderFieldsProps) {
  const known = knownSecurity(draft, securities);

  /** The same props for each input. */
  const inputProps = (field: TextField) => ({
    id: fieldId(field),
    value: draft[field],
    disabled,
    "aria-invalid": invalid === field,
    onChange: (event: { target: { value: string } }) => {
      onDraft({ ...draft, [field]: event.target.value });
    },
  });
  const text = ({
    field,
    label,
    ...props
  }: FieldProps & { type?: string; placeholder?: string }) => (
    <Field field={field} label={label}>
      <Input {...inputProps(field)} {...props} />
    </Field>
  );
  const euros = ({ field, label }: FieldProps) => (
    <Field field={field} label={label}>
      <EuroInput {...inputProps(field)} placeholder="0,00" />
    </Field>
  );

  return (
    <>
      <Section title="Order">
        <ToggleGroup
          type="single"
          variant="outline"
          aria-label="Art der Order"
          className="grid w-full grid-cols-2 sm:w-64"
          value={draft.kind}
          disabled={disabled}
          onValueChange={(kind) => {
            // A click on the chosen item gives "".
            if (isOneOf(KINDS, kind)) onDraft({ ...draft, kind });
          }}
        >
          {KINDS.map((kind) => (
            <ToggleGroupItem key={kind} value={kind}>
              {KIND_LABELS[kind]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {securities.length > 0 && (
          <div className="flex min-w-0 flex-col gap-2">
            <Label htmlFor="order-security">Wertpapier</Label>
            <NativeSelect
              id="order-security"
              className="w-full"
              value={known?.key ?? ""}
              disabled={disabled}
              onChange={(event) => {
                const picked = securities.find(({ key }) => key === event.target.value);
                onDraft(
                  picked ? withSecurity(draft, picked) : { ...draft, name: "", isin: "", wkn: "" },
                );
              }}
            >
              <NativeSelectOption value="">Neues Wertpapier</NativeSelectOption>
              {securities.map(({ key, name }) => (
                <NativeSelectOption key={key} value={key}>
                  {name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        )}
        {text({ field: "name", label: "Name", placeholder: "z. B. MSCI World ETF" })}
        <Pair>
          {text({ field: "isin", label: "ISIN (optional)" })}
          {text({ field: "wkn", label: "WKN (optional)" })}
        </Pair>
        <Pair>
          {text({ field: "date", label: "Datum", type: "date" })}
          {text({ field: "time", label: "Uhrzeit (optional)", type: "time" })}
        </Pair>
      </Section>

      <Section title="Zahlen">
        <Pair>
          <Field field="shares" label="Anteile">
            <Input
              {...inputProps("shares")}
              inputMode="decimal"
              placeholder="z. B. 2,4691"
              className="text-right tabular-nums"
            />
          </Field>
          {euros({ field: "price", label: "Kurs je Anteil" })}
        </Pair>
        <Pair>
          {euros({ field: "fees", label: "Gebühren (optional)" })}
          {euros({ field: "tax", label: "Steuern (optional)" })}
        </Pair>
        {euros({ field: "total", label: draft.kind === "buy" ? "Bezahlt" : "Erhalten" })}
        <SumCheck
          draft={draft}
          disabled={disabled}
          onTotal={(total) => {
            onDraft({ ...draft, total });
          }}
        />
      </Section>

      <Section title="Weitere Angaben (optional)">
        <Label className="cursor-pointer">
          <Checkbox
            checked={draft.savingsPlan}
            disabled={disabled}
            onCheckedChange={(checked) => {
              onDraft({ ...draft, savingsPlan: checked === true });
            }}
          />
          Sparplan
        </Label>
        <Pair>
          {text({ field: "broker", label: "Bank" })}
          {text({ field: "venue", label: "Handelsplatz" })}
        </Pair>
        <Pair>
          {text({ field: "orderNumber", label: "Auftragsnummer" })}
          <Field field="settlementDate" label="Valuta" hint={<SettlementHint />}>
            <Input {...inputProps("settlementDate")} type="date" />
          </Field>
        </Pair>
      </Section>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h3>{title}</h3>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  );
}

/** Two inputs side by side, on a small phone one below the other. */
function Pair({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 min-[24rem]:grid-cols-2">{children}</div>;
}

/** A label above an input. */
function Field({
  field,
  label,
  hint,
  children,
}: FieldProps & { hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center gap-1">
        <Label htmlFor={fieldId(field)}>{label}</Label>
        {hint}
      </div>
      {children}
    </div>
  );
}
