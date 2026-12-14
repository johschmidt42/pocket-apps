import { Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { ROACH_BONE, ROACH_KING, ROACH_POTATO, ROACH_STEAM } from "../content/roachking.ts";
import { CROWN_PICTURE, KING_SIZE } from "../models/roachking-parts.ts";
import { clamp, smooth } from "../sim/curves.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import { headOf, hopHeight } from "../sim/roachkinghead.ts";
import { roachKingOf } from "../sim/roachking.ts";
import { blowingSeconds, bonePlace, boneSeconds, potatoPlace } from "../sim/roachking-things.ts";
import { chargePath, flutterShadow } from "../sim/roachking-ways.ts";
import type { GameState, RoachKing } from "../sim/state.ts";
import { textureOf } from "./canvas-of.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { createInstances, MARK_VERTEX } from "./mark-instances.ts";
import { createRibbons, softCurve } from "./ribbons.ts";
import {
  BONE_PICTURE,
  paintCrownCork,
  paintFishBone,
  paintFlutterShadow,
  paintPotato,
  paintSign,
  POTATO_PICTURE,
  SHADOW_PICTURE,
  SIGN_PICTURE,
} from "./roachking-painter.ts";
import { LAYER } from "./stage.ts";

/**
 * The things of the Cockroach King (`sim/roachking-things.ts`) and the marks of his ways:
 * - his fish bones, which turn around themselves, and his moldy potatoes with the ring where they land next;
 * - the steam: drops and wisps at a valve that hisses, then the jet;
 * - the lane of the next run of his body, and his shadow that flies before him;
 * - the signs over his head: its curse and its question marks;
 * - at his death, his crown falls down, rolls in a curve and lies still.
 */
export type RoachKingThingsView = {
  object: Group;
  /** `arrival`: the way of the ground that is still to come. Less than 0 when Seven leaves the hall. */
  update: (state: GameState, seconds: number, arrival: number) => void;
  /** A new game: the crown of the last fight is gone. */
  reset: () => void;
  dispose: () => void;
};

const MOST_BONES = 4;
const MOST_POTATOES = 3;
const PINK = new Color("#ff2e88");
const LANE = new Color("#2a0614");
/** The crown rolls for this long after he burst. */
const ROLL_SECONDS = 1.7;

// The steam of a valve in its box: `vUv.x` goes along the jet. `vLook` is (part of the hiss, seconds that it blows, a number
// for its own waves, strength). The edges of the jet are soft clouds that run along it. While the valve hisses, thin wisps
// run the same way: the player sees where the steam comes.
const STEAM_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  float hash(vec2 at) { return fract(sin(dot(at, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 at) {
    vec2 cell = floor(at);
    vec2 part = fract(at);
    part = part * part * (3.0 - 2.0 * part);
    return mix(
      mix(hash(cell), hash(cell + vec2(1.0, 0.0)), part.x),
      mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), part.x),
      part.y);
  }
  float clouds(vec2 at) { return noise(at) * 0.6 + noise(at * 2.3 + 7.0) * 0.3 + noise(at * 5.1) * 0.1; }
  void main() {
    float along = vUv.x * vSize.x;
    float across = (vUv.y - 0.5) * vSize.y;
    float wide = mix(${ROACH_STEAM.near.toFixed(1)}, ${ROACH_STEAM.far.toFixed(1)}, vUv.x);
    float seed = vLook.z * 17.0;
    vec2 flow = vec2(along / 62.0 - time * 17.0, across / 34.0 + seed);
    float cloud = clouds(flow);
    // Big billows push the edge in and out, more and more with the distance from the valve.
    float billow = noise(vec2(along / 105.0 - time * 13.0, sign(across) * 5.0 + seed));
    float beside = abs(across) / (wide * (0.82 + 0.3 * cloud + 0.5 * billow * (0.3 + vUv.x)));
    float jet = 1.0 - smoothstep(0.62, 1.0, beside);
    float front = vLook.y > 0.0 ? 1.0 - smoothstep(0.82, 1.0, vUv.x * ${ROACH_STEAM.growSeconds.toFixed(2)} / max(vLook.y, 0.001)) : 0.0;
    // Its end is a ragged, round cloud, no straight edge.
    float end = 1.0 - smoothstep(0.7, 0.94, vUv.x + 0.22 * (cloud - 0.5) + 0.12 * beside * beside);
    end *= 1.0 - smoothstep(0.9, 1.0, vUv.x);
    float blow = jet * front * vLook.w * (0.62 + 0.5 * cloud) * end;
    // The hiss: a puff at the valve that gets bigger, and thin wisps along the whole way.
    float hiss = vLook.x * (1.0 - step(0.0001, vLook.y));
    float puffs = clouds(vec2(along / 22.0 - time * 8.0, across / 15.0 + seed));
    float reach = 40.0 + 110.0 * vLook.x;
    float near = (1.0 - smoothstep(0.4, 1.0, along / reach)) * (1.0 - smoothstep(0.3, 1.0, abs(across) / (12.0 + along * 0.2)));
    float wisps = smoothstep(0.56, 0.8, noise(vec2(along / 90.0 - time * 5.0, across / 9.0 + seed)));
    float lane = (1.0 - smoothstep(0.5, 1.0, abs(across) / wide)) * (1.0 - smoothstep(0.8, 1.0, vUv.x));
    float warn = hiss * (near * (0.35 + 0.6 * puffs) + lane * (0.1 + 0.34 * wisps));
    // The edge of the steam that hurts is pink, its middle is white.
    float rim = smoothstep(0.45, 0.85, beside);
    vec3 white = mix(vec3(0.5, 0.47, 0.52), vec3(0.95, 0.93, 0.92), smoothstep(0.25, 0.72, cloud));
    vec3 hot = mix(white, vec3(1.0, 0.2, 0.46), rim * 0.8);
    vec3 cool = mix(vec3(0.95, 0.94, 0.98), vec3(1.0, 0.3, 0.52), lane * 0.55 * (1.0 - near));
    float alpha = max(blow, warn);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(blow > warn ? hot : cool, min(alpha, 0.95));
  }
`;

export function createRoachKingThingsView(): RoachKingThingsView {
  const object = new Group();
  object.name = "roachking-things";
  object.visible = false;
  let parts: ReturnType<typeof paint> | null = null;
  /** The last place of the living king, and the seconds since his death. */
  let end: Point | null = null;
  let dead = 0;

  const paint = () => {
    const unit = new PlaneGeometry(1, 1);
    const glow = createGlowTexture();
    const textures = [glow];
    const materials: MeshBasicMaterial[] = [];
    const picture = (canvas: HTMLCanvasElement) => {
      const texture = textureOf(canvas);
      textures.push(texture);
      return texture;
    };
    const place = (map: typeof glow, z: number, color?: Color) => {
      const material = new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
      if (color !== undefined) material.color.copy(color);
      const mesh = new Mesh(unit, material);
      mesh.position.z = z;
      mesh.visible = false;
      object.add(mesh);
      materials.push(material);
      return mesh;
    };
    const dark = new Color("#12050c");
    const bonePicture = picture(paintFishBone());
    const potatoPicture = picture(paintPotato());
    const bones = Array.from({ length: MOST_BONES }, () => ({
      shade: place(glow, LAYER.mark + 5, dark),
      glow: place(glow, LAYER.shots - 22, PINK),
      mesh: place(bonePicture, LAYER.shots - 20),
    }));
    const potatoes = Array.from({ length: MOST_POTATOES }, () => ({
      mark: place(glow, LAYER.mark + 4, PINK),
      shade: place(glow, LAYER.mark + 5, dark),
      mesh: place(potatoPicture, LAYER.shots - 21),
    }));
    const lanes = createRibbons(40 * 5);
    lanes.mesh.position.z = LAYER.mark + 2;
    const target = place(glow, LAYER.mark + 3, PINK);
    const shadow = place(picture(paintFlutterShadow()), LAYER.mark + 4);
    const signs = {
      curse: place(picture(paintSign("curse")), LAYER.shots - 10),
      question: place(picture(paintSign("question")), LAYER.shots - 10),
    };
    const crown = place(picture(paintCrownCork()), 60);
    const time = { value: 0 };
    const cone = new PlaneGeometry(1, 1);
    const steam = createInstances(
      cone,
      ROACH_STEAM.valves.length,
      MARK_VERTEX,
      STEAM_FRAGMENT,
      time,
    );
    steam.mesh.position.z = LAYER.shots - 24;
    object.add(lanes.mesh, steam.mesh);
    const dispose = () => {
      for (const each of [unit, cone, ...textures, ...materials, lanes, steam]) each.dispose();
    };
    return { bones, potatoes, lanes, target, shadow, signs, crown, steam, time, dispose };
  };
  type Parts = ReturnType<typeof paint>;

  const put = (mesh: Mesh, at: Point, width: number, height = width, turn = 0) => {
    mesh.visible = true;
    mesh.position.x = at.x;
    mesh.position.y = at.y;
    mesh.scale.set(width, height, 1);
    mesh.rotation.z = turn;
  };

  const showBones = (view: Parts, boss: RoachKing) => {
    view.bones.forEach(({ shade, glow, mesh }, index) => {
      const bone = boss.bones[index];
      for (const each of [shade, glow, mesh]) each.visible = bone !== undefined;
      if (bone === undefined) return;
      const seconds = boneSeconds(bone);
      const at = bonePlace(bone, seconds);
      const size = (ROACH_BONE.radius * 2.35) / BONE_PICTURE.height;
      const grown = smooth(Math.min(seconds / 0.15, 1));
      put(
        mesh,
        at,
        BONE_PICTURE.width * size * grown,
        BONE_PICTURE.height * size * grown,
        seconds * 13 * bone.side,
      );
      put(glow, at, 170);
      glow.material.opacity = 0.75;
      put(shade, { x: at.x + 12, y: at.y - 30 }, 130, 90);
      shade.material.opacity = 0.5;
    });
  };

  const showPotatoes = (view: Parts, boss: RoachKing) => {
    view.potatoes.forEach(({ mark, shade, mesh }, index) => {
      const potato = boss.potatoes[index];
      for (const each of [mark, shade, mesh]) each.visible = potato !== undefined;
      if (potato === undefined) return;
      const { x, y, part, high } = potatoPlace(potato);
      // The last hop ends with the burst: its ring is wider and stronger.
      const last = potato.hops === ROACH_POTATO.hops - 1;
      const size = (ROACH_POTATO.radius * 2.6 * (1 + ROACH_POTATO.high * high)) / POTATO_PICTURE;
      // Squash when it lands, stretch in the air.
      const flat = Math.max(1 - part * 7, part * 7 - 6, 0);
      put(
        mesh,
        { x, y: y + high * 26 },
        POTATO_PICTURE * size * (1 + 0.28 * flat),
        POTATO_PICTURE * size * (1 - 0.24 * flat),
        potato.ticks * 0.035 + potato.hops,
      );
      const swell = last ? 1 + 0.1 * part * Math.sin(potato.ticks * 0.5) : 1;
      mesh.scale.multiplyScalar(swell);
      put(shade, { x, y: y - 12 }, 110 - 30 * high, 80 - 24 * high);
      shade.material.opacity = 0.65;
      put(mark, { x: potato.toX, y: potato.toY }, ROACH_POTATO.reach * (last ? 4.6 : 3));
      mark.material.opacity = (0.25 + 0.6 * part) * (last ? 1 : 0.7);
    });
  };

  const showSteam = (view: Parts, boss: RoachKing) => {
    view.steam.clear();
    for (const jet of boss.jets) {
      const valve = ROACH_STEAM.valves[jet.valve];
      if (valve === undefined) continue;
      const { length, far, warnSeconds, blowSeconds } = ROACH_STEAM;
      const blows = blowingSeconds(jet);
      const fade = 1 - smooth(clamp((blows - blowSeconds + 0.22) / 0.22, 0, 1));
      const high = far * 3.4;
      view.steam.add(
        [
          valve.x + (Math.cos(valve.angle) * length) / 2,
          valve.y + (Math.sin(valve.angle) * length) / 2,
          length,
          high,
        ],
        valve.angle,
        [clamp(blows / warnSeconds + 1, 0, 1), Math.max(blows, 0), jet.valve + 1, fade],
      );
    }
    view.steam.done();
  };

  /** The next run of his body: a soft dark lane on the floor through the place that his head shows. */
  const showLane = (view: Parts, state: GameState, boss: RoachKing) => {
    const head = headOf(state);
    const { lanes, target } = view;
    lanes.clear();
    const paws = boss.state === "pawing" && head?.state === "pointing";
    const part = clamp((boss.stateTicks * TICK_SECONDS) / ROACH_KING.order.seconds, 0, 1);
    const mark = { x: head?.markX ?? 0, y: head?.markY ?? 0 };
    const ways = paws
      ? [{ x: boss.x, y: boss.y }, ...chargePath(boss, mark, 2)]
      : boss.state === "charging" && !boss.wrong
        ? [{ x: boss.x, y: boss.y }, ...boss.path.slice(boss.leg, boss.leg + 2)]
        : [];
    ways.slice(1).forEach((to, index) => {
      const from = ways[index] ?? to;
      const strong = (index === 0 ? 1 : 0.5) * (paws ? 0.35 + 0.65 * part : 0.9);
      const line = softCurve([from, to], 12);
      const fade = (at: number) => strong * Math.min(at * 5 + 0.2, 1) * Math.min((1 - at) * 6, 1);
      lanes.add(line, (at) => ({ half: 92, color: PINK, alpha: 0.1 * fade(at) }), true);
      lanes.add(line, (at) => ({ half: 62, color: LANE, alpha: 0.55 * fade(at) }), true);
    });
    lanes.done();
    target.visible = paws;
    if (paws) {
      put(target, mark, 300 - 110 * part);
      target.material.opacity = 0.4 + 0.5 * part;
    }
  };

  const showShadow = (view: Parts, boss: RoachKing) => {
    const at = flutterShadow(boss);
    view.shadow.visible = at !== null;
    if (at === null) return;
    const roll = Math.sin(boss.stateTicks * 0.06) * 0.25;
    put(view.shadow, at, SHADOW_PICTURE * (0.5 + 0.5 * at.part), undefined, roll);
    view.shadow.material.opacity = 0.85 * at.part;
  };

  const showSigns = (view: Parts, state: GameState) => {
    const head = headOf(state);
    const { curse, question } = view.signs;
    for (const [sign, shows] of [
      [curse, head?.state === "cursing"],
      [question, head?.state === "confused"],
    ] as const) {
      sign.visible = shows;
      if (!shows || head === undefined) continue;
      const seconds = head.stateTicks * TICK_SECONDS;
      // It pops up with a small swing.
      const grown = 1 - Math.exp(-seconds * 11) * Math.cos(seconds * 24);
      const shake = sign === curse ? Math.sin(seconds * 34) * 0.05 : Math.sin(seconds * 5) * 0.08;
      const at = { x: head.x, y: head.y + 108 + 20 * hopHeight(head) };
      put(sign, at, SIGN_PICTURE.width * grown, SIGN_PICTURE.height * grown, shake);
    }
  };

  /** His crown after his death: it falls down, rolls in a curve and tips over. */
  const showCrown = (view: Parts, arrival: number) => {
    const seconds = dead - BOSS_DEATH.blastSeconds;
    view.crown.visible = end !== null && seconds > 0;
    if (end === null || seconds <= 0) return;
    const part = clamp(seconds / ROLL_SECONDS, 0, 1);
    const rolled = 1 - (1 - part) ** 2;
    const high = Math.abs(Math.cos(part * Math.PI * 2.5)) * (1 - part) ** 2;
    const x = end.x + 150 * Math.sin(rolled * 2.4);
    const y = end.y - 120 * rolled + high * 70;
    const size = KING_SIZE * (1 + 0.4 * high);
    const wobble = Math.sin(seconds * 16) * 0.35 * (1 - part);
    const width = CROWN_PICTURE.width * size;
    put(
      view.crown,
      { x, y: y + arrival },
      width,
      CROWN_PICTURE.height * size,
      -rolled * Math.PI * 4 + wobble,
    );
  };

  return {
    object,
    update(state, seconds, arrival) {
      const boss = roachKingOf(state);
      object.visible = state.wave.roachKing !== undefined && boss?.state !== "waiting";
      if (!object.visible) return;
      parts ??= paint();
      parts.time.value = state.tick * TICK_SECONDS;
      showSigns(parts, state);
      if (boss === undefined) {
        dead += seconds;
        parts.lanes.mesh.visible = false;
        parts.steam.mesh.visible = false;
        for (const { shade, glow, mesh } of parts.bones)
          for (const each of [shade, glow, mesh]) each.visible = false;
        for (const { shade, mark, mesh } of parts.potatoes)
          for (const each of [shade, mark, mesh]) each.visible = false;
        parts.shadow.visible = false;
        parts.target.visible = false;
        showCrown(parts, arrival);
        return;
      }
      dead = 0;
      end = { x: boss.x, y: boss.y };
      parts.crown.visible = false;
      parts.lanes.mesh.visible = true;
      parts.steam.mesh.visible = true;
      showBones(parts, boss);
      showPotatoes(parts, boss);
      showSteam(parts, boss);
      showLane(parts, state, boss);
      showShadow(parts, boss);
    },
    reset() {
      end = null;
      dead = 0;
    },
    dispose() {
      parts?.dispose();
    },
  };
}
