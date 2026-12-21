import { SCENES, type SceneName } from "../content/scenes.ts";
import { MenuChoice } from "./menu-choice.tsx";
import { useTexts } from "./texts.ts";
import { SCENE_ICONS } from "./scene-icons.tsx";

/**
 * The choice of the location on the setup screen: all scenes of `content/scenes.ts` as a row of icons, as the choice
 * of the enemies. The name of the chosen location shows next to the label, and the name of the location under the
 * mouse while it is there. The row has room for 12 locations. The background changes at once.
 */
export function SceneChoice({
  scene,
  onChange,
}: {
  scene: SceneName;
  onChange: (scene: SceneName) => void;
}) {
  const texts = useTexts();
  return (
    <MenuChoice
      label={texts.location}
      section
      choices={SCENES}
      names={texts.sceneNames}
      icons={SCENE_ICONS}
      columns={12}
      iconsOnly
      smallNames
      value={scene}
      onChange={onChange}
    />
  );
}
