import { SCENES, type SceneName } from "../content/scenes.ts";
import { TitleChoice } from "./title-choice.tsx";
import { useTexts } from "./texts.ts";

/** The choice of the scene on the title screen: the garden or the pond. */
export function SceneChoiceSwitch({
  scene,
  onChange,
}: {
  scene: SceneName;
  onChange: (scene: SceneName) => void;
}) {
  const texts = useTexts();
  return (
    <TitleChoice
      label={texts.scene}
      choices={SCENES}
      names={{ garden: texts.sceneGarden, pond: texts.scenePond }}
      value={scene}
      onChange={onChange}
    />
  );
}
