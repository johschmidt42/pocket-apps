import { AmbientLight, DirectionalLight, Group } from "three";

/** A light from one direction, for example the sun. `from` is the place of the light: it shines to the middle of the field. */
export type Beam = { color: string; strength: number; from: [number, number, number] };

/**
 * The lights of a scene. They light the figures: the painted background has its light in the picture.
 * `beams` are the lights from one direction each. `around` is the light from all sides.
 */
export type SceneLights = { beams: Beam[]; around: { color: string; strength: number } };

/**
 * The light of a day: the white sun from the top left, and some white light from all sides.
 * The scenes of the day share it. A scene with its own lights keeps them with its painter, for example the night.
 */
export const DAY_LIGHTS: SceneLights = {
  beams: [{ color: "#ffffff", strength: 2.2, from: [-0.6, 0.8, 1] }],
  around: { color: "#ffffff", strength: 0.9 },
};

/** The lights of the picture. `object` holds them. */
export type Lights = {
  object: Group;
  /** Puts these lights in place of the lights before. */
  set: (lights: SceneLights) => void;
};

/** Makes the lights of the game. A change of the scene changes them. */
export function createLights(first: SceneLights): Lights {
  const object = new Group();
  object.name = "lights";
  const set = (lights: SceneLights) => {
    for (const old of object.children) {
      if (old instanceof DirectionalLight || old instanceof AmbientLight) old.dispose();
    }
    object.clear();
    for (const beam of lights.beams) {
      const light = new DirectionalLight(beam.color, beam.strength);
      light.position.set(...beam.from);
      object.add(light);
    }
    object.add(new AmbientLight(lights.around.color, lights.around.strength));
  };
  set(first);
  return { object, set };
}
