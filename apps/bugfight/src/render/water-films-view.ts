import {
  Color,
  CustomBlending,
  DataTexture,
  Group,
  LinearFilter,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  RedFormat,
  RepeatWrapping,
  ShaderMaterial,
  Vector2,
} from "three";
import { FIELD } from "../sim/field.ts";
import type { Film } from "./scene-art.ts";
import { LAYER } from "./stage.ts";

/**
 * The films of a scene with water (`Film` in `scene-art.ts`): thin sheets of light, mist, foam or clouds that move over a
 * painted layer. A film costs one small gray picture and one plane as large as the field. All films are behind the
 * figures: the mist never hides an enemy or a shot.
 */
export type FilmsView = {
  object: Group;
  /**
   * `time` in seconds, `way`: how far the ground went, in field units. `size`: the size of the field, which is narrow and
   * high in a level from the side.
   */
  update: (time: number, way: number, size?: Size) => void;
  dispose: () => void;
};

type Size = { width: number; height: number };

/** The depth of the films on each layer: a little in front of it. */
const DEPTH: Record<Film["over"], number> = {
  ground: LAYER.background + 12,
  plants: LAYER.plants + 10,
  near: LAYER.nearPlants + 10,
};
/** The pattern shows a second time, this much larger. */
export const SECOND_SIZE = 1.37;

const JOINS: Record<Film["join"], string> = {
  least: "min(one, two)",
  both: "one * two",
  one: "one",
};

const VERTEX = `
  varying vec2 vAt;
  void main() {
    vAt = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragment = (join: Film["join"]) => `
  uniform sampler2D map;
  uniform vec2 size;
  uniform vec2 first;
  uniform vec2 second;
  uniform vec2 part;
  uniform vec3 color;
  uniform float strength;
  uniform float cover;
  varying vec2 vAt;
  void main() {
    float one = texture2D(map, vAt / size - first).r;
    float two = texture2D(map, vAt / (size * ${SECOND_SIZE.toFixed(2)}) - second).r;
    float alpha = smoothstep(part.x, part.y, ${JOINS[join]}) * strength;
    // With "cover" 0, the color adds to the picture. With 1, it lies over the picture.
    gl_FragColor = vec4(color * alpha, alpha * cover);
    #include <colorspace_fragment>
  }
`;

/**
 * How far a copy of the pattern moved, as a part of its size, from 0 to 1: the number stays small, and the film never
 * jumps.
 */
export function filmShift(way: number, size: number): number {
  const part = (way / size) % 1;
  return part < 0 ? part + 1 : part;
}

export function createFilmsView(films: Film[], random: () => number): FilmsView {
  const object = new Group();
  object.name = "water-films";
  let geometry = new PlaneGeometry(FIELD.width, FIELD.height);
  let high = FIELD.height;
  const parts = films.map((film, index) => {
    const { pixels, wide, high } = film.pattern(random);
    const texture = new DataTexture(pixels, wide, high, RedFormat);
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearFilter;
    // The rows have any number of pixels, not only a multiple of four.
    texture.unpackAlignment = 1;
    texture.needsUpdate = true;
    const first = new Vector2();
    const second = new Vector2();
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: fragment(film.join),
      transparent: true,
      depthWrite: false,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      uniforms: {
        map: { value: texture },
        size: { value: new Vector2(film.size.x, film.size.y) },
        first: { value: first },
        second: { value: second },
        part: { value: new Vector2(film.from, film.to) },
        color: { value: new Color(film.color) },
        strength: { value: film.strength },
        cover: { value: film.mode === "cover" ? 1 : 0 },
      },
    });
    const mesh = new Mesh(geometry, material);
    mesh.position.z = DEPTH[film.over] + index * 0.5;
    object.add(mesh);
    return { film, mesh, texture, material, first, second };
  });
  const fitTo = ({ width, height }: Size) => {
    if (height === high) return;
    high = height;
    geometry.dispose();
    geometry = new PlaneGeometry(width, height);
    for (const { mesh } of parts) mesh.geometry = geometry;
  };
  const update = (time: number, way: number, size: Size = FIELD) => {
    fitTo(size);
    for (const { film, first, second } of parts) {
      const [one, two] = film.drifts;
      const down = way * film.flow;
      const { x, y } = film.size;
      first.set(filmShift(one.x * time, x), filmShift(one.y * time - down, y));
      // The second one starts at another place: the two copies never lie on each other.
      second.set(
        filmShift(two.x * time + x * 0.5, x * SECOND_SIZE),
        filmShift(two.y * time - down + y * 0.3, y * SECOND_SIZE),
      );
    }
  };
  update(0, 0);
  return {
    object,
    update,
    dispose() {
      geometry.dispose();
      for (const { texture, material } of parts) {
        texture.dispose();
        material.dispose();
      }
    },
  };
}
