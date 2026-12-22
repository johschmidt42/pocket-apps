import { EuroInput } from "@pocket-apps/core/euro";
import { Input } from "@pocket-apps/ui/components/input";
import { Label } from "@pocket-apps/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@pocket-apps/ui/components/native-select";
import type { ReactNode } from "react";
import { CATEGORY_INFO } from "./categories.ts";
import { lineFieldId, lineName, type DraftLine } from "./draft.ts";
import { CATEGORIES, categorySchema } from "./schema.ts";

export type LineFieldsProps = {
  line: DraftLine;
  /** The number of the line on the screen, from 1. */
  number: number;
  disabled: boolean;
  /** The id of the input with a problem, after a save: it gets a red frame. */
  invalidId: string | null;
  onChange: (line: DraftLine) => void;
  /** A button at the right of the name. */
  children?: ReactNode;
};

/** The inputs of one item: the name, the quantity, the amount and the category. */
export function LineFields({
  line,
  number,
  disabled,
  invalidId,
  onChange,
  children,
}: LineFieldsProps) {
  const name = lineName(line, number);
  const nameId = lineFieldId(line.id, "name");
  const quantityId = lineFieldId(line.id, "quantity");
  const amountId = lineFieldId(line.id, "amount");
  const categoryId = lineFieldId(line.id, "category");

  function change(fields: Partial<DraftLine>) {
    onChange({ ...line, ...fields });
  }

  return (
    <>
      <div className="flex items-center gap-2">
        <Label htmlFor={nameId} className="sr-only">
          Name von Position {number}
        </Label>
        <Input
          id={nameId}
          aria-invalid={invalidId === nameId}
          value={line.name}
          placeholder="z. B. Kohlrabi"
          title={line.text === "" ? undefined : `Auf dem Bon: ${line.text}`}
          disabled={disabled}
          onChange={(event) => {
            change({ name: event.target.value });
          }}
        />
        {children}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-24 shrink-0">
          <Label htmlFor={quantityId} className="sr-only">
            Menge von {name}
          </Label>
          <Input
            id={quantityId}
            aria-invalid={invalidId === quantityId}
            inputMode="decimal"
            className="pr-8 text-right tabular-nums"
            value={line.quantity}
            disabled={disabled}
            onChange={(event) => {
              change({ quantity: event.target.value });
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground"
          >
            {line.unit === "kg" ? "kg" : "×"}
          </span>
        </div>
        <Label htmlFor={amountId} className="sr-only">
          Betrag von {name}
        </Label>
        <EuroInput
          id={amountId}
          aria-invalid={invalidId === amountId}
          boxClassName="w-28 shrink-0"
          value={line.amount}
          placeholder="0,00"
          disabled={disabled}
          onChange={(event) => {
            change({ amount: event.target.value });
          }}
        />
        <Label htmlFor={categoryId} className="sr-only">
          Kategorie von {name}
        </Label>
        <NativeSelect
          id={categoryId}
          className="min-w-0 flex-1 basis-40"
          value={line.category}
          disabled={disabled}
          onChange={(event) => {
            change({ category: categorySchema.parse(event.target.value) });
          }}
        >
          {CATEGORIES.map((category) => (
            <NativeSelectOption key={category} value={category}>
              {CATEGORY_INFO[category].label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
    </>
  );
}
