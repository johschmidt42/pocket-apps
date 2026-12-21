import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { MENU_ITEM, SETTING_INFO } from "./choice-style.ts";
import { useUiSound } from "./ui-sound.ts";

/** A button of the settings that opens another screen (for example the music page), and a short text about it. */
export function MenuLink({
  label,
  info,
  onOpen,
}: {
  label: string;
  info: string;
  onOpen: () => void;
}) {
  const play = useUiSound();
  return (
    <div className="flex items-center gap-[1.2cqw]">
      <Button
        variant="ghost"
        onClick={() => {
          play("uiClick");
          onOpen();
        }}
        className={cn(MENU_ITEM, "shrink-0 py-[0.6cqw] text-[1.5cqw]")}
      >
        {label}
      </Button>
      <p className={SETTING_INFO}>{info}</p>
    </div>
  );
}
