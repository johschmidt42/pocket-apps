import { EuroInput } from "@pocket-apps/core/euro";
import { isOneOf } from "@pocket-apps/core/one-of";
import { Button } from "@pocket-apps/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@pocket-apps/ui/components/card";
import { Input } from "@pocket-apps/ui/components/input";
import { NativeSelect, NativeSelectOption } from "@pocket-apps/ui/components/native-select";
import { Textarea } from "@pocket-apps/ui/components/textarea";
import { X } from "lucide-react";
import { isDepot, shortNumber } from "./accounts.ts";
import { BookingRows } from "./booking-rows.tsx";
import { draftDifference, fieldId, type DraftProblem, type StatementDraft } from "./draft.ts";
import { FieldPair } from "./field-pair.tsx";
import { FormField } from "./form-field.tsx";
import { countText, formatDay, KIND_LABELS } from "./format.ts";
import { HoldingRows } from "./holding-rows.tsx";
import { ACCOUNT_KINDS, type Account, type Statement } from "./schema.ts";
import { SumCheck } from "./sum-check.tsx";

export type StatementFieldsProps = {
  draft: StatementDraft;
  /** "Auszug", or "Auszug 2 von 3" if the file has several. */
  title: string;
  accounts: readonly Account[];
  disabled: boolean;
  /** The problem of the last save, if it is in this statement. */
  problem: DraftProblem | null;
  /** A saved statement that is probably the same. */
  duplicate: Statement | null;
  onDraft: (draft: StatementDraft) => void;
  /** Leaves this statement out. `null`: it is the only one. */
  onRemove: (() => void) | null;
};

type TextField =
  "bank" | "name" | "number" | "label" | "from" | "to" | "opening" | "closing" | "note";

/** The inputs of one statement: its account, its balances, and its bookings or securities. */
export function StatementFields({
  draft,
  title,
  accounts,
  disabled,
  problem,
  duplicate,
  onDraft,
  onRemove,
}: StatementFieldsProps) {
  const depot = isDepot(draft.kind);
  const id = (field: string) => fieldId(draft.id, field);
  const inputProps = (field: TextField) => ({
    id: id(field),
    value: draft[field],
    disabled,
    "aria-invalid": problem?.rowKey === null && problem.field === field,
    onChange: (event: { target: { value: string } }) => {
      onDraft({ ...draft, [field]: event.target.value });
    },
  });
  const rowProps = { disabled, problem };
  const count = depot ? draft.holdings.length : draft.bookings.length;

  return (
    <Card role="group" aria-label={title}>
      <CardHeader className="flex items-center justify-between gap-2">
        <CardTitle>
          <h3>{title}</h3>
        </CardTitle>
        {onRemove && (
          <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={onRemove}>
            <X data-icon="inline-start" />
            Weglassen
          </Button>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {accounts.length > 0 && (
          <FormField id={id("account")} label="Konto oder Depot">
            <NativeSelect
              id={id("account")}
              className="w-full"
              value={draft.accountId}
              disabled={disabled}
              onChange={(event) => {
                const picked = accounts.find((account) => account.id === event.target.value);
                // The facts stay for a new account: the user then corrects only what is wrong.
                if (!picked) onDraft({ ...draft, accountId: "" });
                else {
                  const { bank, kind, name, number } = picked;
                  onDraft({ ...draft, accountId: picked.id, bank, kind, name, number });
                }
              }}
            >
              <NativeSelectOption value="">Neues Konto</NativeSelectOption>
              {accounts.map((account) => (
                <NativeSelectOption key={account.id} value={account.id}>
                  {account.bank} {account.name} {shortNumber(account.number)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </FormField>
        )}
        {draft.accountId === "" && (
          <>
            <FieldPair>
              <FormField id={id("bank")} label="Bank">
                <Input {...inputProps("bank")} placeholder="z. B. DKB" />
              </FormField>
              <FormField id={id("kind")} label="Art des Kontos">
                <NativeSelect
                  id={id("kind")}
                  className="w-full"
                  value={draft.kind}
                  disabled={disabled}
                  onChange={(event) => {
                    const kind = event.target.value;
                    if (isOneOf(ACCOUNT_KINDS, kind)) onDraft({ ...draft, kind });
                  }}
                >
                  {ACCOUNT_KINDS.map((kind) => (
                    <NativeSelectOption key={kind} value={kind}>
                      {KIND_LABELS[kind]}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </FormField>
            </FieldPair>
            <FieldPair>
              <FormField id={id("name")} label="Name">
                <Input {...inputProps("name")} placeholder={`z. B. ${KIND_LABELS[draft.kind]}`} />
              </FormField>
              <FormField
                id={id("number")}
                label={depot ? "Depotnummer (optional)" : "IBAN oder Nummer (optional)"}
              >
                <Input {...inputProps("number")} />
              </FormField>
            </FieldPair>
          </>
        )}
        <FieldPair>
          <FormField id={id("from")} label={depot ? "Von (optional)" : "Von"}>
            <Input {...inputProps("from")} type="date" />
          </FormField>
          <FormField id={id("to")} label={depot ? "Stand am" : "Bis"}>
            <Input {...inputProps("to")} type="date" />
          </FormField>
        </FieldPair>
        <FieldPair>
          {!depot && (
            <FormField id={id("opening")} label="Anfangsstand">
              <EuroInput {...inputProps("opening")} signed placeholder="0,00" />
            </FormField>
          )}
          <FormField id={id("closing")} label={depot ? "Depotwert" : "Endstand"}>
            <EuroInput {...inputProps("closing")} signed placeholder="0,00" />
          </FormField>
          <FormField id={id("label")} label="Auszug Nr. (optional)">
            <Input {...inputProps("label")} placeholder="z. B. 2/2024" />
          </FormField>
        </FieldPair>
        <FormField id={id("note")} label="Notiz (optional)">
          <Textarea {...inputProps("note")} />
        </FormField>
        <SumCheck difference={draftDifference(draft)} depot={depot} />
        {duplicate && (
          <p role="status" className="rounded-xl bg-muted px-3 py-2 text-sm">
            Diesen Auszug gibt es wahrscheinlich schon: Für dieses Konto ist ein Auszug bis{" "}
            {formatDay(duplicate.to)} gespeichert.
          </p>
        )}
        <h4 className="mt-2 font-medium">
          {depot
            ? countText(count, "Wertpapier", "Wertpapiere")
            : countText(count, "Buchung", "Buchungen")}
        </h4>
        {depot ? (
          <HoldingRows
            {...rowProps}
            rows={draft.holdings}
            onRows={(holdings) => {
              onDraft({ ...draft, holdings });
            }}
          />
        ) : (
          <BookingRows
            {...rowProps}
            rows={draft.bookings}
            onRows={(bookings) => {
              onDraft({ ...draft, bookings });
            }}
          />
        )}
      </CardContent>
    </Card>
  );
}
