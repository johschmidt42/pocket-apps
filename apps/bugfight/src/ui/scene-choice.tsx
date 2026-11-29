import { isOneOf } from "@pocket-apps/core/one-of";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { SCENES, type SceneName } from "../content/scenes.ts";
import { ACTION_FONT } from "./action-font.ts";
import { CHOICE_ITEM } from "./choice-style.ts";
import { useTexts } from "./texts.ts";

/**
 * The choice of the scene on the title screen: the garden or the pond. It is a setting, as the language: it stands
 * at the top right, next to the choice of the language, in the same look and with a fixed size.
 */
export function SceneChoiceSwitch({
  scene,
  onChange,
}: {
  scene: SceneName;
  onChange: (scene: SceneName) => void;
}) {
  const texts = useTexts();
  const names: Record<SceneName, string> = { garden: texts.sceneGarden, pond: texts.scenePond };
  return (
    <ToggleGroup
      type="single"
      spacing={0}
      aria-label={texts.scene}
      className={cn(ACTION_FONT, "tracking-wider")}
      value={scene}
      onValueChange={(value) => {
        // A click on the scene that is already on gives no value. The scene stays.
        if (isOneOf(SCENES, value)) onChange(value);
      }}
    >
      {SCENES.map((one) => (
        <ToggleGroupItem
          key={one}
          value={one}
          className={cn(
            CHOICE_ITEM,
            "h-8 border-2 px-3 text-lg first:rounded-l-lg last:rounded-r-lg",
          )}
        >
          {names[one]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
