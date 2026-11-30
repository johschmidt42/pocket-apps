import { SCENES, type SceneName } from "../content/scenes.ts";
import { MenuChoice } from "./menu-choice.tsx";
import { useTexts } from "./texts.ts";

/** The choice of the location on the setup screen: the garden or the pond. The background changes at once. */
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
      names={{ garden: texts.sceneGarden, pond: texts.scenePond }}
      columns={2}
      value={scene}
      onChange={onChange}
    />
  );
}
