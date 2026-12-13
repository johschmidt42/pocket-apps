import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type Texture } from "three";
import { FLOOD } from "../content/flood.ts";
import { FIELD } from "../sim/field.ts";
import { floodJets, floodPart, type JetNow } from "../sim/flood.ts";
import type { GameState } from "../sim/state.ts";
import {
  paintCrack,
  paintFoam,
  paintStream,
  paintWater,
  paintWay,
  paintWayEnd,
} from "./flood-painter.ts";
import { LAYER } from "./stage.ts";

/**
 * The flood (`sim/flood.ts`): shallow water with a net of light flows over the floor of the nest, and jets of water shoot
 * out of the walls. Before a jet, its place in the wall cracks and gets wet, water dribbles out of it, and a faint band
 * shows its way. The rafts are enemies: `enemies-view.ts` draws them.
 */
export type FloodView = {
  /** The water on the floor and the marks of the jets that come: under the enemies. */
  floor: Group;
  /** The jets: over the enemies. */
  jets: Group;
  /** `flow`: the way of the ground since the last update, in field units. `seconds` since then. */
  update: (state: GameState, flow: number, seconds: number) => void;
  dispose: () => void;
};

/** A tile of the water is this wide in the field. */
const WATER_TILE = 760;
/** The water comes up to this in the first part of the flood, and it runs off at the end. */
const WATER_OPACITY = 0.44;
/** The stream of the jet: its picture is this wide and runs at this speed. Its foam needs more room than its water. */
const STREAM_TILE = 420;
const STREAM_SPEED = 1500;
const STREAM_HEIGHT = FLOOD.jet.half * 2.9;
/** The arrows on the way of a jet that comes: one in each `WAY_TILE` units. They run with this speed. */
const WAY_TILE = 130;
const WAY_SPEED = 260;
/** The balls of foam of a jet: at its wall, at its head and along its rims. */
const FOAM_BALLS = 14;
/** At most this many jets at the same time. */
const MOST_JETS = 4;
/** The crack in the wall is this large. */
const CRACK = 230;

/** The width of the way of a jet that comes, in half widths of the jet. */
const WAY_WIDTH = 2.2;

function material(map: Texture): MeshBasicMaterial {
  return new MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false });
}

/** A texture with the same picture that moves on its own. */
function copyOf(texture: Texture): Texture {
  const copy = texture.clone();
  copy.needsUpdate = true;
  return copy;
}

/** The pictures of one jet. */
type JetPicture = {
  floor: Group;
  crack: MeshBasicMaterial;
  band: MeshBasicMaterial;
  way: Texture;
  bandMesh: Mesh;
  over: Group;
  stream: Mesh;
  streamMaterial: MeshBasicMaterial;
  streamTexture: Texture;
  foam: Mesh[];
  foamMaterial: MeshBasicMaterial;
};

export function createFloodView(): FloodView {
  const floor = new Group();
  floor.name = "flood";
  const jets = new Group();
  jets.name = "jets";
  jets.position.z = LAYER.shots - 10;
  const plane = new PlaneGeometry(1, 1);
  let time = 0;
  let flowed = 0;
  /** The pictures are painted when the first flood shows: painting them costs time, and most games have none. */
  let pictures: ReturnType<typeof paint> | null = null;

  const paint = () => {
    const water = paintWater();
    water.repeat.set((FIELD.width * 1.2) / WATER_TILE, (FIELD.height * 1.2) / WATER_TILE);
    const second = copyOf(water);
    second.repeat.multiplyScalar(0.62);
    const layers = [water, second].map((texture, index) => {
      const paintOf = material(texture);
      const mesh = new Mesh(plane, paintOf);
      mesh.scale.set(FIELD.width * 1.2, FIELD.height * 1.2, 1);
      mesh.position.z = LAYER.mark - 12 + index;
      floor.add(mesh);
      return { texture, material: paintOf };
    });
    const streamTexture = paintStream();
    const foamTexture = paintFoam();
    const crackTexture = paintCrack();
    const wayTexture = paintWay();
    const wayEnd = paintWayEnd(FLOOD.jet.reach / (FLOOD.jet.half * WAY_WIDTH));
    const jetPictures = Array.from({ length: MOST_JETS }, (): JetPicture => {
      const crack = material(crackTexture);
      const way = copyOf(wayTexture);
      way.repeat.x = FLOOD.jet.reach / WAY_TILE;
      const band = material(way);
      band.alphaMap = wayEnd;
      const below = new Group();
      const crackMesh = new Mesh(plane, crack);
      crackMesh.scale.set(CRACK, CRACK, 1);
      crackMesh.position.set(CRACK / 2 - 24, 0, LAYER.mark + 1);
      const bandMesh = new Mesh(plane, band);
      bandMesh.position.z = LAYER.mark;
      below.add(bandMesh, crackMesh);
      floor.add(below);
      // Each jet has its own picture of the stream: it shows another part of it.
      const own = copyOf(streamTexture);
      const streamMaterial = material(own);
      const foamMaterial = material(foamTexture);
      const over = new Group();
      const stream = new Mesh(plane, streamMaterial);
      const foam = Array.from({ length: FOAM_BALLS }, () => new Mesh(plane, foamMaterial));
      over.add(stream, ...foam);
      jets.add(over);
      return {
        floor: below,
        crack,
        band,
        way,
        bandMesh,
        over,
        stream,
        streamMaterial,
        streamTexture: own,
        foam,
        foamMaterial,
      };
    });
    return {
      layers,
      jetPictures,
      textures: [streamTexture, foamTexture, crackTexture, wayTexture, wayEnd],
    };
  };

  /** A jet now: first the crack and the band, then the stream with its foam. */
  const showJet = (picture: JetPicture, jet: JetNow) => {
    const { half, reach } = FLOOD.jet;
    const wall = (-jet.side * FIELD.width) / 2;
    for (const group of [picture.floor, picture.over]) {
      group.position.x = wall;
      group.position.y = jet.y;
      // The pictures are for the left wall.
      group.rotation.z = jet.side === 1 ? 0 : Math.PI;
    }
    const shooting = jet.power > 0;
    picture.crack.opacity = shooting ? jet.power : Math.min(jet.warning * 2, 1);
    // The band pulses faster and faster.
    const pulse = 0.5 + 0.5 * Math.sin(time * (10 + 14 * jet.warning));
    picture.band.opacity = shooting ? 0 : (0.35 + 0.65 * jet.warning) * (0.45 + 0.4 * pulse);
    picture.way.offset.x = (-time * WAY_SPEED) / WAY_TILE;
    picture.bandMesh.scale.set(reach, half * WAY_WIDTH * (0.6 + 0.4 * jet.warning), 1);
    picture.bandMesh.position.x = reach / 2;
    // While it warns, only a thin dribble comes out.
    const long = shooting ? jet.reach : 70 * jet.warning ** 2;
    const thick = shooting ? STREAM_HEIGHT * (0.35 + 0.65 * jet.power) : STREAM_HEIGHT * 0.3;
    const tremble = 1 + 0.05 * Math.sin(time * 47 + jet.index);
    picture.stream.visible = long > 1;
    picture.stream.scale.set(Math.max(long, 1), thick * tremble, 1);
    picture.stream.position.x = long / 2;
    picture.streamTexture.repeat.x = long / STREAM_TILE;
    picture.streamTexture.offset.x = (-time * STREAM_SPEED) / STREAM_TILE + jet.index * 0.37;
    picture.streamMaterial.opacity = shooting ? jet.power : 0.7 * jet.warning;
    picture.foamMaterial.opacity = shooting ? jet.power : 0.6 * jet.warning;
    picture.foam.forEach((ball, index) => {
      // A third of the foam boils at the wall, a third at the head of the jet; the rest runs along its rims.
      const beat = (time * 3.1 + index * 0.618) % 1;
      const rim = index % 2 === 0 ? 1 : -1;
      const spread = Math.sin(index * 2.4);
      const group = index % 3;
      ball.visible = shooting || group === 0;
      const size = (shooting ? half : half * 0.45) * (1 + 0.9 * beat);
      ball.scale.setScalar(size * (group === 2 ? 1 : 2));
      ball.rotation.z = index + time * 2;
      if (group === 0) ball.position.set(14 + 30 * beat, spread * half * (shooting ? 1.1 : 0.4), 2);
      else if (group === 1)
        ball.position.set(long - 10 + 46 * beat, spread * half * (0.8 + beat), 2);
      else ball.position.set(long * ((beat + index * 0.1) % 1), rim * half * (1 + 0.3 * beat), 1);
    });
  };

  return {
    floor,
    jets,
    update(state, flow, seconds) {
      const show = state.wave.flood !== undefined;
      floor.visible = show;
      jets.visible = show;
      if (!show) return;
      pictures ??= paint();
      time += seconds;
      flowed += flow;
      const part = floodPart(state);
      const high = Math.min(part / 0.06, 1) * (state.over === "won" ? 0.7 : 1);
      pictures.layers.forEach((layer, index) => {
        layer.material.opacity = WATER_OPACITY * high * (index === 0 ? 1 : 0.6);
        // The water runs with the ground, a little faster, and each layer drifts to its own side.
        layer.texture.offset.y = (flowed * (1.1 + index * 0.25)) / WATER_TILE;
        layer.texture.offset.x = (index === 0 ? 1 : -1) * time * 0.018;
      });
      const now = floodJets(state);
      pictures.jetPictures.forEach((picture, index) => {
        const jet = now[index];
        picture.floor.visible = jet !== undefined;
        picture.over.visible = jet !== undefined;
        if (jet !== undefined) showJet(picture, jet);
      });
    },
    dispose() {
      plane.dispose();
      if (pictures === null) return;
      for (const layer of pictures.layers) {
        layer.texture.dispose();
        layer.material.dispose();
      }
      for (const texture of pictures.textures) texture.dispose();
      for (const picture of pictures.jetPictures) {
        picture.streamTexture.dispose();
        picture.way.dispose();
        for (const paintOf of [
          picture.crack,
          picture.band,
          picture.streamMaterial,
          picture.foamMaterial,
        ])
          paintOf.dispose();
      }
    },
  };
}
