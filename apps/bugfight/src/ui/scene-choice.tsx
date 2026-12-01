import { SCENES, type SceneName } from "../content/scenes.ts";
import { MenuChoice } from "./menu-choice.tsx";
import { useTexts } from "./texts.ts";
import { SCENE_ICONS } from "./scene-icons.tsx";

/**
 * The choice of the location on the setup screen: all scenes of `content/scenes.ts`, each with its name and its icon,
 * in two rows of five. The background changes at once.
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
      choices={SCENES}
      names={texts.sceneNames}
      icons={SCENE_ICONS}
      columns="5-fit"
      smallNames
      value={scene}
      onChange={onChange}
    />
  );
}
