import {
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  type CanvasTexture,
} from "three";
import { STAG_BEETLE } from "../content/stagbeetle.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import { snapMark, stagLane } from "../sim/stagbeetle.ts";
import type { GameState, StagBeetle, YearRing } from "../sim/state.ts";
import { halfGap } from "../sim/year-rings.ts";
import {
  ARROW_PICTURE,
  CRACK_PICTURE,
  DISC_PICTURE,
  JAW_PICTURE,
  paintArrow,
  paintDisc,
  paintJaw,
  paintSapFlow,
  paintWoodCrack,
  SAP_PICTURE,
} from "./stag-painter.ts";
import { GLOW, LAYER } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";

/**
 * The marks of the stag beetle (`sim/stagbeetle.ts`) on the floor of his stump, under the enemies:
 * - the reach of his snap: a dark disc with the pictures of two antlers that close around it while he aims. When the mark
 *   is fixed, they burn hot;
 * - the crack in the wood where his antlers stick;
 * - the waves of his stamps: splintered ridges in the wood with a hot pink crest, and fine year rings behind them;
 * - the lanes of his flight: the shadow of his way, and small pairs of antlers that run along it;
 * - the flow of sap at which he stands in his entrance. It comes with the ground.
 */
export type StagMarksView = {
  object: Group;
  /**
   * `alpha`: the part of the tick that is over. `arrival`: the way of the ground that is still to come. `onStump`: the
   * floor is his stump (`sap-stump-view.ts`). It has its own sap: then the flow here does not show.
   */
  update: (state: GameState, alpha: number, arrival: number, onStump: boolean) => void;
  dispose: () => void;
};

/** The most waves in the year rings at the same time: in his hardest phase, two attacks with rings can overlap. */
const MOST_RINGS = 6;
/** One arrow in each `ARROW_GAP` units of a lane. They run with `ARROW_SPEED`. */
const ARROW_GAP = 150;
const MOST_ARROWS = 16;
const ARROW_SPEED = 330;
const ARROW_SIZE = 120;
/** The width of the shadow of a lane: as wide as his body with his wing covers open. */
const LANE_WIDTH = 190;
/** The crack and the flow of sap are this wide in the field. */
const CRACK_WIDTH = 270;
const SAP_WIDTH = 560;
/** The middle of the flow of sap is this far over the place where he stands: his mouth is in it. */
const SAP_OVER = 175;

const RING_VERTEX = /* glsl */ `
  varying vec2 vPlace;
  void main() {
    vPlace = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// A wave is drawn around the middle of a large plane: `vPlace` is the place from his feet in field units.
const RING_FRAGMENT = /* glsl */ `
  uniform float radius;
  uniform float gap;
  uniform float halfGap;
  uniform float fade;
  uniform vec3 hot;
  varying vec2 vPlace;

  const float APART = ${((2 * Math.PI) / STAG_BEETLE.ring.gaps).toFixed(6)};

  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }

  /** Splinters: uneven teeth along the wave. */
  float teeth(float along, float size) {
    float cell = along / size;
    float at = fract(cell);
    float high = 0.4 + 0.6 * hash(floor(cell));
    return high * (1.0 - abs(at - 0.35) / 0.65);
  }

  void main() {
    float far = length(vPlace);
    float off = far - radius;
    if (off > 34.0 || off < -96.0) discard;
    float angle = atan(vPlace.y, vPlace.x);
    float turns = (angle - gap) / APART;
    // The way along the wave to the edge of the nearest gap: negative in the gap.
    float way = (abs(turns - floor(turns + 0.5)) * APART - halfGap) * radius;
    if (way < -10.0) discard;
    // The ridge gets thin at the gap.
    float body = smoothstep(-6.0, 34.0, way);
    float along = angle * radius;
    float splinter = teeth(along + 400.0, 19.0);
    float front = (7.0 + 13.0 * splinter) * body;
    float back = -(13.0 + 5.0 * teeth(along + 900.0, 31.0)) * body;
    vec3 wood = mix(vec3(0.34, 0.17, 0.07), vec3(0.8, 0.5, 0.25), smoothstep(back, front, off));
    float grain = 0.85 + 0.15 * sin(off * 1.9 + hash(floor(along / 44.0)) * 6.0);
    vec4 color = vec4(0.0);
    // The soft pink light around the crest.
    float glow = body * (1.0 - smoothstep(0.0, 22.0, abs(off - 3.0)));
    color = vec4(hot * 0.5, glow * 0.55);
    // The old year rings behind the wave shine for a moment.
    float trail = max(1.0 - smoothstep(0.0, 1.0, (back - off) / 78.0), 0.0);
    float line = smoothstep(0.72, 0.95, sin(off * 0.36 + 0.4 * sin(angle * 9.0)));
    if (off < back) color = vec4(hot * 0.35, body * trail * line * 0.5);
    if (off > back && off < front) {
      color = vec4(wood * grain, 1.0);
      // The dark outline at the back, the burning crest at the front.
      if (off < back + 4.0) color.rgb = vec3(0.12, 0.03, 0.04);
      float crest = smoothstep(front - 9.0, front - 5.0, off);
      color.rgb = mix(color.rgb, hot, crest);
    }
    color.a *= fade;
    if (color.a < 0.01) discard;
    gl_FragColor = color;
    #include <colorspace_fragment>
  }
`;

/** The picture of one wave: its plane and what its shader must know. */
type RingPicture = {
  mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  set: (ring: YearRing, alpha: number) => void;
};

/** A picture with its texture and its material. */
type Picture = { texture: CanvasTexture; material: MeshBasicMaterial };

function picture(
  size: { width: number; height: number },
  paint: (context: CanvasRenderingContext2D) => void,
): Picture {
  const texture = canvasTexture(size.width, size.height, paint);
  const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
  return { texture, material };
}

function createRing(): RingPicture {
  const uniforms = {
    radius: { value: 0 },
    gap: { value: 0 },
    halfGap: { value: 0 },
    fade: { value: 0 },
    hot: { value: new Color("#ff2e88").multiplyScalar(GLOW * 0.5) },
  };
  const size = 2 * (STAG_BEETLE.ring.end + 40);
  const mesh = new Mesh(
    new PlaneGeometry(size, size),
    new ShaderMaterial({
      vertexShader: RING_VERTEX,
      fragmentShader: RING_FRAGMENT,
      uniforms,
      transparent: true,
      depthWrite: false,
    }),
  );
  return {
    mesh,
    set(ring, alpha) {
      const radius = ring.prevRadius + (ring.radius - ring.prevRadius) * alpha;
      mesh.position.x = ring.x;
      mesh.position.y = ring.y;
      uniforms.radius.value = radius;
      uniforms.gap.value = ring.gap;
      uniforms.halfGap.value = halfGap(radius);
      // It comes out from under his feet.
      uniforms.fade.value = Math.min((radius - STAG_BEETLE.ring.start) / 40 + 0.3, 1);
    },
  };
}

export function createStagMarksView(): StagMarksView {
  const object = new Group();
  object.name = "stag-marks";
  object.visible = false;
  /** The pictures are painted when he shows the first time: painting them costs time, and most games have none. */
  let parts: ReturnType<typeof create> | null = null;

  const create = () => {
    const plane = new PlaneGeometry(1, 1);
    const jaw = picture(JAW_PICTURE, paintJaw);
    const arrow = picture(ARROW_PICTURE, paintArrow);
    const crack = picture(CRACK_PICTURE, paintWoodCrack);
    const sap = picture(SAP_PICTURE, paintSapFlow);
    const reachDisc = picture(DISC_PICTURE, paintDisc);
    const laneShade = new MeshBasicMaterial({
      color: "#20040c",
      transparent: true,
      depthWrite: false,
    });

    const sapFlow = new Mesh(plane, sap.material);
    sapFlow.scale.set(SAP_WIDTH, (SAP_WIDTH * SAP_PICTURE.height) / SAP_PICTURE.width, 1);
    sapFlow.position.z = LAYER.mark - 5;
    const crackMesh = new Mesh(plane, crack.material);
    crackMesh.scale.set(CRACK_WIDTH, CRACK_WIDTH, 1);
    crackMesh.position.z = LAYER.mark;

    // The snap: the disc of the reach, and the two antlers. Each turns around its joint at the top of the reach.
    const snap = new Group();
    snap.position.z = LAYER.mark + 4;
    const { reach } = STAG_BEETLE.snap;
    const disc = new Mesh(plane, reachDisc.material);
    disc.scale.set(2 * reach, 2 * reach, 1);
    const pixel = reach / JAW_PICTURE.unit;
    const jaws = [1, -1].map((side) => {
      const joint = new Group();
      joint.position.set(0, reach, 1);
      const mesh = new Mesh(plane, jaw.material);
      mesh.scale.set(JAW_PICTURE.width * pixel, JAW_PICTURE.height * pixel, 1);
      mesh.position.set(
        (JAW_PICTURE.width / 2 - JAW_PICTURE.middleX) * pixel,
        -reach - (JAW_PICTURE.height / 2 - JAW_PICTURE.middleY) * pixel,
        0,
      );
      joint.scale.x = side;
      joint.add(mesh);
      return { joint, side };
    });
    snap.add(disc, ...jaws.map(({ joint }) => joint));

    const laneShadow = new Mesh(plane, laneShade);
    laneShadow.position.z = LAYER.mark + 1;
    const arrows = Array.from({ length: MOST_ARROWS }, () => {
      const mesh = new Mesh(plane, arrow.material);
      mesh.position.z = LAYER.mark + 2;
      return mesh;
    });
    const rings = Array.from({ length: MOST_RINGS }, createRing);
    rings.forEach(({ mesh }, index) => {
      mesh.position.z = LAYER.mark + 6 + index;
    });
    object.add(sapFlow, crackMesh, laneShadow, ...arrows, snap, ...rings.map(({ mesh }) => mesh));
    return {
      plane,
      pictures: [jaw, arrow, crack, sap, reachDisc],
      jaw,
      arrow,
      crack,
      reachDisc,
      laneShade,
      sapFlow,
      crackMesh,
      snap,
      jaws,
      laneShadow,
      arrows,
      rings,
    };
  };

  type Parts = ReturnType<typeof create>;

  const showSnap = ({ snap, jaws, jaw, reachDisc }: Parts, boss: StagBeetle, time: number) => {
    const mark = snapMark(boss);
    snap.visible = mark !== null;
    if (mark === null) return;
    snap.position.x = mark.x;
    snap.position.y = mark.y;
    // The joints are on his side of the mark.
    snap.rotation.z = Math.atan2(boss.aimY, boss.aimX) + Math.PI / 2;
    const pulse = 0.5 + 0.5 * Math.sin(time * (9 + 9 * mark.part));
    for (const { joint, side } of jaws) {
      // They come from wide open and close around the reach. While it is fixed, they tremble.
      const open = mark.locked ? 0.03 * Math.sin(time * 70) : 0.75 * (1 - mark.part) ** 1.4;
      joint.rotation.z = side * open;
    }
    jaw.material.color.setScalar(mark.locked ? GLOW * 0.7 : 0.85 + 0.35 * pulse);
    jaw.material.opacity = Math.min(0.45 + mark.part * 1.2, 1);
    reachDisc.material.color.setScalar(mark.locked ? 1.7 : 1);
    reachDisc.material.opacity = mark.locked ? 1 : 0.3 + 0.5 * mark.part;
  };

  const showCrack = ({ crackMesh, crack }: Parts, boss: StagBeetle) => {
    const back = boss.state === "returning";
    // He pulled them back from Seven: there is no crack.
    crackMesh.visible = (boss.state === "stuck" || back) && !boss.caught;
    if (!crackMesh.visible) return;
    crackMesh.position.x = boss.markX;
    crackMesh.position.y = boss.markY;
    const seconds = boss.stateTicks * TICK_SECONDS;
    crack.material.opacity = back ? Math.max(1 - seconds / STAG_BEETLE.snap.backSeconds, 0) : 1;
  };

  const showLane = (
    { laneShadow, laneShade, arrows, arrow }: Parts,
    boss: StagBeetle,
    time: number,
  ) => {
    const lane = stagLane(boss);
    laneShadow.visible = lane !== null;
    for (const mesh of arrows) mesh.visible = false;
    if (lane === null) return;
    const dx = lane.to.x - lane.from.x;
    const dy = lane.to.y - lane.from.y;
    const length = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    laneShadow.position.x = (lane.from.x + lane.to.x) / 2;
    laneShadow.position.y = (lane.from.y + lane.to.y) / 2;
    laneShadow.rotation.z = angle;
    laneShadow.scale.set(length, LANE_WIDTH * (0.5 + 0.5 * Math.min(lane.part * 3, 1)), 1);
    laneShade.opacity = 0.16 + 0.3 * lane.part;
    const run = (time * ARROW_SPEED) % ARROW_GAP;
    const pulse = 0.5 + 0.5 * Math.sin(time * (10 + 12 * lane.part));
    arrow.material.color.setScalar(lane.charging ? GLOW * 0.7 : 0.8 + 0.7 * lane.part * pulse);
    arrow.material.opacity = lane.charging ? 0.5 : Math.min(0.35 + lane.part * 1.6, 1);
    arrows.forEach((mesh, index) => {
      const along = run + index * ARROW_GAP;
      if (along > length) return;
      mesh.visible = true;
      mesh.position.x = lane.from.x + Math.cos(angle) * along;
      mesh.position.y = lane.from.y + Math.sin(angle) * along;
      mesh.rotation.z = angle;
      mesh.scale.setScalar(ARROW_SIZE);
    });
  };

  return {
    object,
    update(state, alpha, arrival, onStump) {
      const boss = state.enemies.find((enemy): enemy is StagBeetle => enemy.kind === "stagbeetle");
      object.visible = boss !== undefined && boss.state !== "waiting";
      if (boss === undefined || !object.visible) return;
      parts ??= create();
      const now = parts;
      const time = state.tick * TICK_SECONDS;
      now.sapFlow.visible = !onStump;
      now.sapFlow.position.x = 0;
      now.sapFlow.position.y = STAG_BEETLE.entrance.floorY + SAP_OVER + arrival;
      showSnap(now, boss, time);
      showCrack(now, boss);
      showLane(now, boss, time);
      now.rings.forEach((ring, index) => {
        const wave = boss.rings[index];
        ring.mesh.visible = wave !== undefined;
        if (wave !== undefined) ring.set(wave, alpha);
      });
    },
    dispose() {
      if (parts === null) return;
      parts.plane.dispose();
      for (const { texture, material } of parts.pictures) {
        texture.dispose();
        material.dispose();
      }
      parts.laneShade.dispose();
      for (const { mesh } of parts.rings) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
