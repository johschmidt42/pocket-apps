import { ActionButton } from "./action-button.tsx";
import { useTexts } from "./texts.ts";

/** "← Back" at the top left of a menu screen. The Esc key does the same. */
export function BackButton({ onBack }: { onBack: () => void }) {
  const texts = useTexts();
  return (
    <div className="absolute top-[3%] left-[2%]">
      <ActionButton onClick={onBack}>← {texts.back}</ActionButton>
    </div>
  );
}
