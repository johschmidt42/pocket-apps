import { LANGUAGES, type Language } from "@pocket-apps/core/language";
import { MenuChoice } from "./menu-choice.tsx";
import { LANGUAGE_NAMES, useTexts } from "./texts.ts";

/**
 * The choice of the language in the settings: "English" and "Deutsch". Each name is in its own language, so that a
 * player who does not read the current language finds the own one.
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
    <MenuChoice
      label={texts.language}
      choices={LANGUAGES}
      names={LANGUAGE_NAMES}
      namesInOwnLanguage
      columns={2}
      value={language}
      onChange={onChange}
    />
  );
}
