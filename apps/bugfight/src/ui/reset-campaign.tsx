import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useState } from "react";
import { MENU_ITEM } from "./choice-style.ts";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/**
 * The row of the settings that starts the campaign again from its first level. The first click only asks: the progress
 * does not come back. The question is in the row, not in a dialog: a dialog would be outside of the field, with other
 * sizes.
 */
export function ResetCampaign({ started, onReset }: { started: boolean; onReset: () => void }) {
  const texts = useTexts();
  const play = useUiSound();
  const [asking, setAsking] = useState(false);
  const item = cn(MENU_ITEM, "py-[0.6cqw] text-[1.5cqw]");
  return (
    <div className="flex items-center gap-[1cqw]">
      {asking ? (
        <>
          {/* First "Cancel": it lies where the first button was, so a double click deletes nothing. */}
          <Button
            variant="ghost"
            onClick={() => {
              play("uiBack");
              setAsking(false);
            }}
            className={item}
          >
            {texts.resetNo}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              play("uiClick");
              setAsking(false);
              onReset();
            }}
            className={item}
          >
            {texts.resetYes}
          </Button>
        </>
      ) : (
        <Button
          variant="ghost"
          disabled={!started}
          onClick={() => {
            play("uiClick");
            setAsking(true);
          }}
          className={item}
        >
          {texts.resetCampaign}
        </Button>
      )}
      <p role="status" className="text-[1.15cqw] text-[#e6d2ad]">
        {asking ? texts.resetQuestion : started ? texts.resetInfo : texts.resetDone}
      </p>
    </div>
  );
}
