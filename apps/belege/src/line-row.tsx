import { Button } from "@pocket-apps/ui/components/button";
import { Checkbox } from "@pocket-apps/ui/components/checkbox";
import { Input } from "@pocket-apps/ui/components/input";
import { Label } from "@pocket-apps/ui/components/label";
import { NativeSelect, NativeSelectOption } from "@pocket-apps/ui/components/native-select";
import { X } from "lucide-react";
import { useId } from "react";
import type { DraftLine } from "./draft.ts";
import { EuroInput } from "./euro-input.tsx";
import type { Category } from "./schema.ts";

export type LineRowProps = {
  line: DraftLine;
  /** The number of the line on the screen, from 1. */
  number: number;
  categories: readonly Category[];
  disabled: boolean;
  onChange: (line: DraftLine) => void;
  onRemove: () => void;
};

/** One line of a receipt in the form: the check mark, the text, the amount and the category. */
export function LineRow({ line, number, categories, disabled, onChange, onRemove }: LineRowProps) {
  const id = useId();
  const name = line.text.trim() === "" ? `Position ${String(number)}` : line.text.trim();
  return (
    <li
      className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border p-2 ${
        line.checked ? "bg-card" : "bg-muted/40 text-muted-foreground"
      }`}
    >
      <Checkbox
        aria-label={`${name} übernehmen`}
        className="ml-1 pointer-coarse:size-6"
        checked={line.checked}
        disabled={disabled}
        onCheckedChange={(checked) => {
          onChange({ ...line, checked: checked === true });
        }}
      />
      <div>
        <Label htmlFor={`${id}-text`} className="sr-only">
          Text von Position {number}
        </Label>
        <Input
          id={`${id}-text`}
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
        <Label htmlFor={`${id}-amount`} className="sr-only">
          Betrag von {name}
        </Label>
        <EuroInput
          id={`${id}-amount`}
          boxClassName="w-28 shrink-0"
          value={line.amount}
          placeholder="0,00"
          disabled={disabled}
          onChange={(event) => {
            onChange({ ...line, amount: event.target.value });
          }}
        />
        <Label htmlFor={`${id}-category`} className="sr-only">
          Kategorie von {name}
        </Label>
        <NativeSelect
          id={`${id}-category`}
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
