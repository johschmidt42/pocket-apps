import { AmbientLight, DirectionalLight, Group } from "three";

/** A light from one direction, for example the sun. `from` is the place of the light: it shines to the middle of the field. */
export type Beam = { color: string; strength: number; from: [number, number, number] };

/**
 * The lights of a scene. They light the figures: the painted background has its light in the picture.
 * `beams` are the lights from one direction each. `around` is the light from all sides.
 */
export type SceneLights = { beams: Beam[]; around: { color: string; strength: number } };

/** The light of a day: the white sun from the top left, and some white light from all sides. */
export const DAY_LIGHTS: SceneLights = {
  beams: [{ color: "#ffffff", strength: 2.2, from: [-0.6, 0.8, 1] }],
  around: { color: "#ffffff", strength: 0.9 },
};

/**
 * The light of a night in the garden. The moon is where the sun is by day, and its light is a cool silver.
 * The lantern of the garden is low at the right and a little behind the figures. Thus only the right edge of
 * a figure gets its full light: a warm rim on the side that the moon does not light. The light from all sides
 * is violet and nearly as strong as by day: only the background is dark, the figures stay easy to read.
 * For each of red, green and blue, the sum of the three lights is less than the sum of the lights of the day.
 * Thus no surface is brighter than by day, and no figure starts to glow.
 */
export const NIGHT_LIGHTS: SceneLights = {
  beams: [
    { color: "#dfe6ff", strength: 1.9, from: [-0.6, 0.8, 1] },
    { color: "#ffb066", strength: 1, from: [1, -0.3, -0.35] },
  ],
  around: { color: "#c9c2ff", strength: 0.85 },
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
