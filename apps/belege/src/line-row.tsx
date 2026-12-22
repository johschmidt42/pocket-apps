import { EuroInput } from "@pocket-apps/core/euro";
import { Button } from "@pocket-apps/ui/components/button";
import { Checkbox } from "@pocket-apps/ui/components/checkbox";
import { Input } from "@pocket-apps/ui/components/input";
import { Label } from "@pocket-apps/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@pocket-apps/ui/components/native-select";
import { X } from "lucide-react";
import { linePartId, type DraftLine, type LinePart } from "./draft.ts";
import type { Category } from "./schema.ts";

export type LineRowProps = {
  line: DraftLine;
  /** The number of the line on the screen, from 1. */
  number: number;
  categories: readonly Category[];
  disabled: boolean;
  /** The part of the line with a problem, after a save: it gets a red frame. */
  invalid: LinePart | null;
  onChange: (line: DraftLine) => void;
  onRemove: () => void;
};

/** One line of a receipt in the form: the check mark, the text, the amount and the category. */
export function LineRow({
  line,
  number,
  categories,
  disabled,
  invalid,
  onChange,
  onRemove,
}: LineRowProps) {
  const name = line.text.trim() === "" ? `Position ${String(number)}` : line.text.trim();
  return (
    <li
      className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border p-2 ${
        line.checked ? "bg-card" : "bg-muted/40 text-muted-foreground"
      }`}
    >
      <Checkbox
        id={linePartId(line.id, "check")}
        aria-invalid={invalid === "check"}
        aria-label={`${name} übernehmen`}
        className="ml-1 pointer-coarse:size-6"
        checked={line.checked}
        disabled={disabled}
        onCheckedChange={(checked) => {
          onChange({ ...line, checked: checked === true });
        }}
      />
      <div>
        <Label htmlFor={linePartId(line.id, "text")} className="sr-only">
          Text von Position {number}
        </Label>
        <Input
          id={linePartId(line.id, "text")}
          aria-invalid={invalid === "text"}
          value={line.text}
          placeholder="z. B. Fachbuch"
          disabled={disabled}
          onChange={(event) => {
            onChange({ ...line, text: event.target.value });
          }}
        />
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="pointer-coarse:size-8"
        aria-label={`${name} entfernen`}
        disabled={disabled}
        onClick={onRemove}
      >
        <X />
      </Button>
      <div className="col-span-2 col-start-2 flex min-w-0 flex-wrap items-center gap-2 pr-1">
        <Label htmlFor={linePartId(line.id, "amount")} className="sr-only">
          Betrag von {name}
        </Label>
        <EuroInput
          id={linePartId(line.id, "amount")}
          aria-invalid={invalid === "amount"}
          boxClassName="w-28 shrink-0"
          value={line.amount}
          placeholder="0,00"
          disabled={disabled}
          onChange={(event) => {
            onChange({ ...line, amount: event.target.value });
          }}
        />
        <Label htmlFor={linePartId(line.id, "category")} className="sr-only">
          Kategorie von {name}
        </Label>
        <NativeSelect
          id={linePartId(line.id, "category")}
          aria-invalid={invalid === "category"}
          className="min-w-0 flex-1 basis-32"
          value={line.categoryId}
          disabled={disabled}
          onChange={(event) => {
            onChange({ ...line, categoryId: event.target.value });
          }}
        >
          {categories.map((category) => (
            <NativeSelectOption key={category.id} value={category.id}>
              {category.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
    </li>
  );
}
