import {
  AdditiveBlending,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  NormalBlending,
  PlaneGeometry,
  type Texture,
} from "three";
import { ONE_PASS } from "./stage.ts";

/**
 * Flat pictures that a view draws new in each frame: `begin()`, then `show()` for each picture, then `end()`. The view needs
 * no list of meshes of its own, and a picture that the view does not show again is gone. The meshes stay for the next
 * frame: after the first frames, nothing new is made.
 */
export type Sprites = {
  object: Group;
  begin: () => void;
  show: (map: Texture, place: Sprite) => void;
  end: () => void;
  dispose: () => void;
};

/** A pull of the picture in one direction: `along` times as long there, and so much thinner across. */
export type Stretch = { angle: number; along: number };

export type Sprite = {
  x: number;
  y: number;
  z: number;
  /** The size in field units. A negative width mirrors the picture. */
  wide: number;
  high: number;
  turn?: number;
  stretch?: readonly Stretch[];
  opacity?: number;
  color?: string;
  /** The picture adds its light. */
  shining?: boolean;
  /** More than 1: brighter than the picture, for the flash of a hit. */
  light?: number;
};

/** The rows of a 2x2 matrix. */
type Flat = [number, number, number, number];

function times([a, b, c, d]: Flat, [e, f, g, h]: Flat): Flat {
  return [a * e + b * g, a * f + b * h, c * e + d * g, c * f + d * h];
}

/** The matrix of a pull: the picture does not turn, so the light on it stays at its place. */
export function pulled({ angle, along }: Stretch): Flat {
  const across = 1 / Math.max(along, 0.2);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const mixed = (along - across) * cos * sin;
  return [
    along * cos * cos + across * sin * sin,
    mixed,
    mixed,
    along * sin * sin + across * cos * cos,
  ];
}

export function createSprites(name: string): Sprites {
  const object = new Group();
  object.name = name;
  const plane = new PlaneGeometry(1, 1);
  const meshes: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  const white = new Color("#ffffff");
  let used = 0;

  const next = (map: Texture) => {
    let mesh = meshes[used];
    if (mesh === undefined) {
      // The map is there from the start: the program of the material never changes.
      const material = new MeshBasicMaterial({
        map,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        ...ONE_PASS,
      });
      mesh = new Mesh(plane, material);
      mesh.matrixAutoUpdate = false;
      meshes.push(mesh);
      object.add(mesh);
    }
    used += 1;
    return mesh;
  };

  return {
    object,
    begin() {
      used = 0;
    },
    show(map, place) {
      const { x, y, z, wide, high, turn = 0, stretch = [], opacity = 1, light = 1 } = place;
      if (opacity <= 0.01 || wide === 0 || high === 0) return;
      const mesh = next(map);
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      const flat = stretch.reduce<Flat>(
        (matrix, one) => times(pulled(one), matrix),
        [cos * wide, -sin * high, sin * wide, cos * high],
      );
      const [a, b, c, d] = flat;
      mesh.matrix.set(a, b, 0, x, c, d, 0, y, 0, 0, 1, z, 0, 0, 0, 1);
      mesh.matrixWorldNeedsUpdate = true;
      mesh.visible = true;
      const { material } = mesh;
      material.map = map;
      material.opacity = opacity;
      material.blending = place.shining === true ? AdditiveBlending : NormalBlending;
      if (place.color === undefined) material.color.copy(white);
      else material.color.set(place.color);
      if (light !== 1) material.color.multiplyScalar(light);
    },
    end() {
      for (const mesh of meshes.slice(used)) mesh.visible = false;
    },
    dispose() {
      plane.dispose();
      for (const { material } of meshes) material.dispose();
    },
  };
}
