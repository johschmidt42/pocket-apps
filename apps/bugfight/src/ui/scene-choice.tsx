import { SCENES, type SceneName } from "../content/scenes.ts";
import { MenuChoice } from "./menu-choice.tsx";
import { useTexts } from "./texts.ts";
import { SCENE_ICONS } from "./scene-icons.tsx";

/**
 * The choice of the location in its tab of the setup: all scenes of `content/scenes.ts`, each one with its picture over
 * its name, in rows of six. The background changes at once.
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
      columns={6}
      iconsAbove
      // The long German names ("Gewächshaus") fit only in the smaller letters.
      smallNames
      value={scene}
      onChange={onChange}
    />
  );
}
