import { SCENES, type SceneName } from "../content/scenes.ts";
import { MenuChoice } from "./menu-choice.tsx";
import { useTexts } from "./texts.ts";
import { SCENE_ICONS } from "./scene-icons.tsx";

/**
 * The choice of the location on the setup screen: the garden, the pond, the sunflower field or the garden at night,
 * in one row. The background changes at once.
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
      names={{
        garden: texts.sceneGarden,
        pond: texts.scenePond,
        sunflowers: texts.sceneSunflowers,
        night: texts.sceneNight,
      }}
      icons={SCENE_ICONS}
      columns="4-fit"
      value={scene}
      onChange={onChange}
    />
  );
}
