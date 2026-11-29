import { isOneOf } from "@pocket-apps/core/one-of";
import { LANGUAGES, type Language } from "@pocket-apps/core/language";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { LANGUAGE_NAMES, useTexts } from "./texts.ts";

/**
 * The choice of the language in the menus: "EN" and "DE". The name of each button also has the name
 * of its language, for example "EN – English". It starts with the visible text, so that voice control finds it.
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
      size="sm"
      spacing={0}
      aria-label={texts.language}
      className="rounded-lg bg-secondary text-secondary-foreground"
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
          // The language that is on has the colors of the main button of the game.
          className="font-semibold uppercase data-[state=on]:bg-[linear-gradient(180deg,#ffe45c,#ff9a1f)] data-[state=on]:text-[#1a0508] pointer-coarse:h-8"
        >
          {one}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
