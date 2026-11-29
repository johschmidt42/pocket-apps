import { isOneOf } from "@pocket-apps/core/one-of";
import { LANGUAGES, type Language } from "@pocket-apps/core/language";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { ACTION_FONT } from "./action-font.ts";
import { CHOICE_ITEM } from "./choice-style.ts";
import { LANGUAGE_NAMES, useTexts } from "./texts.ts";

/**
 * The choice of the language in the menus: "EN" and "DE", in the look of the choice of the enemies.
 * It has a fixed size, as the button for the full screen next to it.
 * The name of each button also has the name of its language, for example "EN – English".
 * It starts with the visible text, so that voice control finds it.
 */
export function LanguageSwitch({
  language,
  onChange,
}: {
  language: Language;
  onChange: (language: Language) => void;
}) {
  const texts = useTexts();
  return (
    <ToggleGroup
      type="single"
      spacing={0}
      aria-label={texts.language}
      className={cn(ACTION_FONT, "tracking-wider")}
      value={language}
      onValueChange={(value) => {
        // A click on the language that is already on gives no value. The language stays.
        if (isOneOf(LANGUAGES, value)) onChange(value);
      }}
    >
      {LANGUAGES.map((one) => (
        <ToggleGroupItem
          key={one}
          value={one}
          lang={one}
          aria-label={`${one.toUpperCase()} – ${LANGUAGE_NAMES[one]}`}
          title={LANGUAGE_NAMES[one]}
          className={cn(
            CHOICE_ITEM,
            "h-8 border-2 px-3 text-lg uppercase first:rounded-l-lg last:rounded-r-lg",
          )}
        >
          {one}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
