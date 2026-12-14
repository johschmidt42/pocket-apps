import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type ColorRepresentation } from "three";
import { SWATTER } from "../content/swatter.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICKS_PER_SECOND } from "../sim/field.ts";
import type { GameState, SwatNow } from "../sim/state.ts";
import { inField, swatHole, swatsOf, swatSize } from "../sim/swatter.ts";
import { between } from "./between.ts";
import { canvasOf, shadowOf, textureOf } from "./canvas-of.ts";
import { createChainNumbers } from "./chain-numbers.ts";
import { LAYER } from "./stage.ts";
import {
  paintCheekyFly,
  paintDustRing,
  paintFlatFly,
  paintFoods,
  paintHandle,
  paintHoleLight,
  paintPaper,
  paintSwatRim,
  paintSweepLane,
  paintSwatterHead,
  PICTURE,
} from "./swatter-painter.ts";

/**
 * The fly swatter of the picnic (`sim/swatter.ts`). On the blanket: the food of the flies and the squashed flies. Over
 * it: the shadow of the swatter. While it follows Seven, it is large, soft and pale. At the mark, it gets small, sharp
 * and dark, with a pink rim (danger) and a pale blue light in its round hole (safe). Then the swatter itself falls down.
 * A sweep shows its head at the side and its lane. At the end, the person pulls back only the handle, and a fly sits down
 * on the broken swatter.
 */
export type SwatterView = {
  /** On the cloth: the food, the flat flies, the light and the rim of a mark. */
  floor: Group;
  /** Over the insects: the shadows, the swatters and the numbers. */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  /** Forgets the flat flies. For a new game. */
  reset: () => void;
  dispose: () => void;
};

/** The pink of danger. */
const DANGER = "#ff4f7d";
const SHADOW = "#0b0a24";
/** Two swatters swing in turn, and a third stroke can begin while the first one goes up. */
const SLOTS = 3;
const HANDLE_LENGTH = 1800;
/** The middle of the newspaper, from the place of its aim. */
const PAPER_Y = SWATTER.paper.beyond - SWATTER.paper.length / 2;
/** Where the handle starts, from the middle of the head. */
const HANDLE_Y = -SWATTER.head.height / 2 - 72;
/** The flat flies that lie on the cloth at most, and the time of each. */
const FLAT = { most: 26, seconds: 9, fade: 1.5 };
/** The cloth jumps after a slam: the food goes up and comes down. */
const JUMP_SECONDS = 0.4;
/** At the end, the handle goes back after this time, and the fly comes. */
const END = { pullAt: 0.55, flyAt: 1, sitAt: 2, seat: { x: -110, y: -120 } };

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
const soft = (value: number) => clamp(value) * clamp(value) * (3 - 2 * clamp(value));

type Plane = Mesh<PlaneGeometry, MeshBasicMaterial>;
type Flat = { mesh: Plane; age: number };
/** The meshes of one stroke. */
type Slot = {
  /** The light and the rim of the mark, on the cloth. */
  mark: Group;
  rim: Plane;
  paperRim: Plane;
  hole: Plane;
  lane: Plane;
  /** The shadow: the soft one and the sharp one of the head, and the handle. */
  shadow: Group;
  softHead: Plane;
  sharpHead: Plane;
  shadowHandle: Plane;
  shadowPaper: Plane;
  /** The swatter itself. */
  tool: Group;
  head: Plane;
  handle: Plane;
  paper: Plane;
};

export function createSwatterView(): SwatterView {
  const floor = new Group();
  floor.name = "swatterFloor";
  const over = new Group();
  over.name = "swatterOver";
  const numbers = createChainNumbers();
  over.add(numbers.object);
  const plane = new PlaneGeometry(1, 1);
  const materials: MeshBasicMaterial[] = [];
  /** Painted when the level first shows: most games have no fly swatter. */
  let pictures: ReturnType<typeof paint> | null = null;
  const flats: Flat[] = [];
  let jump = JUMP_SECONDS;
  const rings: Flat[] = [];
  let time = 0;

  const planeOf = (
    map: MeshBasicMaterial["map"],
    width: number,
    height: number,
    color: ColorRepresentation = "#ffffff",
  ): Plane => {
    const material = new MeshBasicMaterial({ map, color, transparent: true, depthWrite: false });
    materials.push(material);
    const mesh = new Mesh(plane, material);
    mesh.scale.set(width, height, 1);
    return mesh;
  };

  const paint = () => {
    const heads = { red: paintSwatterHead("red"), green: paintSwatterHead("green") };
    const paper = paintPaper();
    // The whole head for the soft shadow, with no small holes: they vanish in it, but the round one stays.
    const maps = {
      red: textureOf(heads.red),
      green: textureOf(heads.green),
      broken: textureOf(paintSwatterHead("red", true)),
      redSoft: textureOf(shadowOf(heads.red, SHADOW, 22)),
      greenSoft: textureOf(shadowOf(heads.green, SHADOW, 22)),
      redSharp: textureOf(shadowOf(heads.red, SHADOW, 420)),
      greenSharp: textureOf(shadowOf(heads.green, SHADOW, 420)),
      redHandle: textureOf(paintHandle("red")),
      greenHandle: textureOf(paintHandle("green")),
      paper: textureOf(paper),
      paperShadow: textureOf(shadowOf(paper, SHADOW, 12)),
      handleShadow: textureOf(
        canvasOf(64, 8, 1, (context) => {
          const line = context.createLinearGradient(-32, 0, 32, 0);
          line.addColorStop(0, "rgba(11,10,36,0)");
          line.addColorStop(0.35, "rgba(11,10,36,1)");
          line.addColorStop(0.65, "rgba(11,10,36,1)");
          line.addColorStop(1, "rgba(11,10,36,0)");
          context.fillStyle = line;
          context.fillRect(-32, -4, 64, 8);
        }),
      ),
      rim: textureOf(paintSwatRim(SWATTER.head.width, SWATTER.head.height, 58)),
      paperRim: textureOf(paintSwatRim(SWATTER.paper.half * 2, SWATTER.paper.length, 18)),
      hole: textureOf(paintHoleLight()),
      lane: textureOf(paintSweepLane(SWATTER.head.width)),
      ring: textureOf(paintDustRing()),
      flat: textureOf(paintFlatFly()),
      cheeky: textureOf(paintCheekyFly()),
    };
    const foods = paintFoods().map((canvas, index) => {
      const mesh = planeOf(textureOf(canvas), PICTURE.food, PICTURE.food, "#d4d6e2");
      const at = SWATTER.food[index] ?? { x: 0, y: 0 };
      mesh.position.set(at.x, at.y, LAYER.mark - 8);
      floor.add(mesh);
      return mesh;
    });
    const { head } = PICTURE;
    const slots = Array.from({ length: SLOTS }, (): Slot => {
      const slot: Slot = {
        mark: new Group(),
        rim: planeOf(maps.rim, SWATTER.head.width + 40, SWATTER.head.height + 40, DANGER),
        paperRim: planeOf(
          maps.paperRim,
          SWATTER.paper.half * 2 + 40,
          SWATTER.paper.length + 40,
          DANGER,
        ),
        hole: planeOf(maps.hole, 1, 1),
        lane: planeOf(maps.lane, FIELD.width, SWATTER.head.width, DANGER),
        shadow: new Group(),
        softHead: planeOf(maps.redSoft, head.width, head.height),
        sharpHead: planeOf(maps.redSharp, head.width, head.height),
        shadowHandle: planeOf(maps.handleShadow, 62, HANDLE_LENGTH),
        shadowPaper: planeOf(maps.paperShadow, PICTURE.paper.width, PICTURE.paper.height),
        tool: new Group(),
        head: planeOf(maps.red, head.width, head.height),
        handle: planeOf(maps.redHandle, PICTURE.handle.width, HANDLE_LENGTH),
        paper: planeOf(maps.paper, PICTURE.paper.width, PICTURE.paper.height),
      };
      slot.mark.add(slot.rim, slot.paperRim, slot.hole);
      slot.paperRim.position.y = PAPER_Y;
      slot.shadowPaper.position.y = PAPER_Y;
      slot.paper.position.y = PAPER_Y;
      slot.shadowHandle.position.y = HANDLE_Y - HANDLE_LENGTH / 2;
      slot.shadow.add(slot.softHead, slot.sharpHead, slot.shadowHandle, slot.shadowPaper);
      slot.handle.position.z = -0.1;
      slot.tool.add(slot.handle, slot.head, slot.paper);
      slot.mark.position.z = LAYER.mark + 4;
      slot.lane.position.z = LAYER.mark + 2;
      floor.add(slot.mark, slot.lane);
      over.add(slot.shadow, slot.tool);
      return slot;
    });
    const cheeky = planeOf(maps.cheeky, PICTURE.fly, PICTURE.fly);
    over.add(cheeky);
    return { maps, foods, slots, cheeky };
  };

  /** The light, the rim and the lane of a mark. `dark`: from 0 (it just stopped) to 1 (it hits now). */
  const showMark = (slot: Slot, now: SwatNow, dark: number) => {
    const { swat } = now;
    const paper = swat.tool === "paper";
    const sweep = swat.move === "sweep";
    const marked = now.phase === "lock";
    // It blinks faster and faster.
    const blink = 0.62 + 0.38 * Math.cos(dark * dark * 34);
    slot.mark.visible = marked && !sweep;
    slot.rim.visible = !paper;
    slot.paperRim.visible = paper;
    slot.rim.material.opacity = blink;
    slot.paperRim.material.opacity = blink;
    const hole = swatHole(swat);
    slot.hole.visible = hole !== null;
    if (hole !== null) {
      const size = swatSize(swat);
      slot.hole.position.set(hole.x / size, hole.y / size, 0);
      slot.hole.scale.setScalar((hole.radius / size / 78) * 200 * (1 + 0.04 * Math.sin(time * 9)));
      slot.hole.material.opacity = 0.5 + 0.5 * soft(dark * 4);
    }
    slot.lane.visible = marked && sweep;
    slot.lane.position.y = now.y;
    slot.lane.scale.x = Math.sign(now.x) * -FIELD.width;
    slot.lane.material.opacity = 0.34 + 0.3 * blink;
  };

  /** The swatter itself: it falls in the last moment of the mark, lies on the cloth, and goes up again. */
  const showTool = (slot: Slot, now: SwatNow, seconds: number) => {
    const { swat, phase } = now;
    const { fallSeconds, liftSeconds } = SWATTER.slam;
    const paper = swat.tool === "paper";
    const sweep = swat.move === "sweep";
    /** How high it is over the cloth, from 0 to 1. */
    let high = 0;
    let shown = true;
    let wobble = 0;
    if (sweep) {
      // Before its sweep, its head looks in at the side and shakes.
      wobble = phase === "lock" ? 0.05 * Math.sin(time * 46) : 0;
    } else if (phase === "follow") shown = false;
    else if (phase === "lock") {
      high = clamp((swat.lock - seconds) / fallSeconds);
      shown = high < 1;
    } else if (phase === "lift") high = soft(seconds / liftSeconds);
    else wobble = 0.07 * Math.exp(-seconds * 12) * Math.cos(seconds * 60);
    slot.tool.visible = shown;
    if (!shown) return;
    const size = swatSize(swat) * (1 + 0.75 * high);
    slot.tool.scale.set(size * (1 + wobble), size * (1 - wobble), 1);
    const opacity = phase === "lift" ? 1 - high : clamp((1 - high) * 3);
    for (const { material } of [slot.head, slot.handle, slot.paper]) material.opacity = opacity;
    slot.head.visible = !paper;
    slot.handle.visible = !paper;
    slot.paper.visible = paper;
    // At the end, the person pulls back the handle alone.
    const pulled = swat.move === "last" && phase === "down" ? seconds - END.pullAt : -1;
    const bent = swat.move === "last" && phase === "down" ? 1 : 0;
    slot.handle.position.set(
      bent * 26,
      HANDLE_Y - HANDLE_LENGTH / 2 - bent * 34 - 900 * Math.max(pulled, 0) ** 2,
      -0.1,
    );
    slot.handle.rotation.z = bent * 0.05 + (pulled > 0 ? 0.015 * Math.sin(pulled * 20) : 0);
  };

  const showSlot = (
    slot: Slot,
    now: SwatNow | undefined,
    maps: ReturnType<typeof paint>["maps"],
    alpha: number,
    order: number,
  ) => {
    for (const part of [slot.mark, slot.shadow, slot.tool, slot.lane])
      part.visible = now !== undefined;
    if (now === undefined) return;
    const { swat, phase } = now;
    const { x, y } = between(now, alpha);
    const seconds = (now.ticks + alpha) / TICKS_PER_SECOND;
    const green = swat.tool === "green";
    const paper = swat.tool === "paper";
    const broken = swat.move === "last" && phase === "down";
    slot.head.material.map = broken ? maps.broken : green ? maps.green : maps.red;
    slot.handle.material.map = green ? maps.greenHandle : maps.redHandle;
    slot.softHead.material.map = green ? maps.greenSoft : maps.redSoft;
    slot.sharpHead.material.map = green ? maps.greenSharp : maps.redSharp;
    for (const part of [slot.mark, slot.shadow, slot.tool]) {
      part.rotation.z = swat.turn;
      part.position.x = x;
      part.position.y = y;
    }
    slot.mark.scale.setScalar(swatSize(swat));
    const dark = phase === "follow" ? 0 : phase === "lock" ? clamp(seconds / swat.lock) : 1;
    showMark(slot, now, dark);
    slot.tool.position.z = LAYER.shots + 30 + order;
    showTool(slot, now, seconds);
    // The shadow: a swatter that is high over the cloth has a large, soft and pale one.
    const near = soft(dark * 2.4);
    const lifted = phase === "lift" ? soft(seconds / SWATTER.slam.liftSeconds) : 0;
    const there = swat.move === "sweep" ? 0.5 : soft(phase === "follow" ? seconds * 3 : 1);
    const strong = there * (1 - lifted);
    slot.shadow.position.z = LAYER.shots - 60 + order;
    slot.shadow.position.x = x + 14 + 20 * (1 - near);
    slot.shadow.position.y = y - 18 - 26 * (1 - near);
    slot.shadow.scale.setScalar(swatSize(swat) * (1 + 0.24 * (1 - near) + 0.3 * lifted));
    slot.softHead.visible = !paper;
    slot.sharpHead.visible = !paper;
    slot.shadowHandle.visible = !paper && !broken;
    slot.shadowPaper.visible = paper;
    slot.softHead.material.opacity = 0.68 * (1 - near) * strong;
    slot.sharpHead.material.opacity = 0.66 * near * strong;
    slot.shadowHandle.material.opacity = (0.4 + 0.22 * near) * strong;
    slot.shadowPaper.material.opacity = (0.42 + 0.28 * near) * strong;
  };

  /** The events of the level: a slam lets the cloth jump, and a squashed fly lies flat on it. */
  const hear = (events: readonly SimEvent[], maps: ReturnType<typeof paint>["maps"]) => {
    for (const event of events) {
      if (event.type === "swat-slam") {
        jump = 0;
        const ring = rings.find(({ age }) => age > 1) ?? { mesh: planeOf(maps.ring, 1, 1), age: 0 };
        if (ring.mesh.parent === null) {
          floor.add(ring.mesh);
          rings.push(ring);
        }
        ring.age = 0;
        ring.mesh.position.set(event.x, event.y, LAYER.mark + 6);
        ring.mesh.visible = true;
      }
      if (event.type === "fly-squashed") {
        const flat =
          flats.find(({ age }) => age >= FLAT.seconds) ??
          (flats.length < FLAT.most
            ? { mesh: planeOf(maps.flat, 1, 1), age: 0 }
            : flats.reduce((old, one) => (one.age > old.age ? one : old)));
        if (flat.mesh.parent === null) {
          floor.add(flat.mesh);
          flats.push(flat);
        }
        flat.age = 0;
        flat.mesh.position.set(event.x, event.y, LAYER.mark - 2 + (event.id % 10) * 0.1);
        flat.mesh.rotation.z = event.id * 2.4;
        flat.mesh.visible = true;
        if (event.count > 1) numbers.show(0, event.count, event.x, event.y);
      }
    }
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const show = state.wave.swatter !== undefined;
      floor.visible = show;
      over.visible = show;
      if (!show) return;
      pictures ??= paint();
      const { maps, foods, slots, cheeky } = pictures;
      time += seconds;
      jump += seconds;
      hear(events, maps);
      const swats = swatsOf(state);
      slots.forEach((slot, index) => {
        showSlot(slot, swats[index], maps, alpha, index * 0.5);
      });
      foods.forEach((food, index) => {
        const up = Math.sin(clamp(jump / JUMP_SECONDS) * Math.PI);
        food.scale.setScalar(PICTURE.food * (1 + 0.13 * up));
        food.rotation.z = 0.12 * up * (index % 2 === 0 ? 1 : -1);
      });
      for (const { mesh, age } of flats) {
        // It is flat at once, and it springs a little.
        const spring = 1 + 0.35 * Math.exp(-age * 9) * Math.cos(age * 30);
        mesh.scale.set(96 * spring, 96 * (2 - spring), 1);
        mesh.material.opacity = clamp((FLAT.seconds - age) / FLAT.fade);
      }
      for (const { mesh, age } of rings) {
        const part = clamp(age / 0.45);
        mesh.scale.setScalar(300 + 620 * Math.sqrt(part));
        mesh.material.opacity = 0.7 * (1 - part);
      }
      for (const thing of [...flats, ...rings]) thing.age += seconds;
      numbers.update(seconds);
      const last = swats.find(({ swat, phase }) => swat.move === "last" && phase === "down");
      cheeky.visible = last !== undefined;
      if (last === undefined) return;
      const after = (last.ticks + alpha) / TICKS_PER_SECOND;
      // It sits down on the plate, away from the round hole: there Seven is.
      const place = inField(last, END.seat);
      const way = soft((after - END.flyAt) / (END.sitAt - END.flyAt));
      const buzz = way < 1 ? Math.sin(time * 70) * 0.06 : 0;
      const laugh = way < 1 ? 0 : Math.abs(Math.sin(time * 9)) * 0.1;
      cheeky.visible = after > END.flyAt;
      cheeky.position.set(
        place.x + (1 - way) * 560,
        place.y + (1 - way) * 520 + Math.sin(way * Math.PI) * 150,
        LAYER.shots + 40,
      );
      cheeky.rotation.z = (1 - way) * 2.2 + 0.2;
      const size = PICTURE.fly * (1.5 + 0.4 * (1 - way));
      cheeky.scale.set(size * (1 + buzz + laugh), size * (1 + laugh), 1);
    },
    reset() {
      // The old pictures wait for the next fly and the next slam.
      for (const thing of [...flats, ...rings]) {
        thing.age = FLAT.seconds;
        thing.mesh.visible = false;
      }
      jump = JUMP_SECONDS;
      numbers.reset();
    },
    dispose() {
      plane.dispose();
      numbers.dispose();
      if (pictures !== null) {
        for (const map of Object.values(pictures.maps)) map.dispose();
        for (const { material } of pictures.foods) material.map?.dispose();
      }
      for (const material of materials) material.dispose();
    },
  };
}
