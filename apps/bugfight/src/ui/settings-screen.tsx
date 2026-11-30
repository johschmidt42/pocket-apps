import type { Language } from "@pocket-apps/core/language";
import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { MENU_ITEM, MENU_LABEL } from "./choice-style.ts";
import { LanguageSwitch } from "./language-switch.tsx";
import { MenuScreen } from "./menu-screen.tsx";
import { useTexts } from "./texts.ts";

/** The settings, after "Settings" on the title: the language, and the way to the gallery of the figures. */
export function SettingsScreen({
  language,
  onLanguage,
  onFigures,
  onBack,
}: {
  language: Language;
  onLanguage: (language: Language) => void;
  onFigures: () => void;
  onBack: () => void;
}) {
  const texts = useTexts();
  return (
    <MenuScreen title={texts.settings} onBack={onBack}>
      <LanguageSwitch language={language} onChange={onLanguage} />
      <div className="flex flex-col gap-[0.35cqw]">
        <p className={MENU_LABEL}>{texts.extras}</p>
        <div className="flex items-center gap-[1cqw]">
          <Button
            variant="ghost"
            onClick={onFigures}
            className={cn(MENU_ITEM, "py-[0.6cqw] text-[1.5cqw]")}
          >
            {texts.figures}
          </Button>
          <p className="text-[1.15cqw] text-[#b9c4b0]">{texts.figuresInfo}</p>
        </div>
      </div>
    </MenuScreen>
  );
}
