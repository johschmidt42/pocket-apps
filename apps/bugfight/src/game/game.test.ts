import { COATING_FORK, NO_FORKS, WAY_PRICE } from "../content/forks.ts";
import { TALISMAN } from "../content/talismans.ts";
import { swivelLimitOf } from "../content/barrel-aims.ts";
import userEvent from "@testing-library/user-event";
import { LEAST_SPOTS, magazineOf, NO_UPGRADES, spotPrice, UPGRADES } from "../content/upgrades.ts";
import { MAGAZINE_SPECS, SPECIAL } from "../content/weapons.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { dropFactorOf } from "../sim/loot.ts";
import {
  CAMPAIGN_LEVELS,
  LEVEL_IDS,
  NEW_PROGRESS,
  progressBefore,
  STOCKS_OF_CHAPTER_5,
  withAllOwned,
} from "../content/campaign.ts";
import { NO_DAMAGE_BONUS } from "../content/tuning.ts";
import { openForkIn } from "../content/workshop.ts";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import type { SceneName } from "../content/scenes.ts";
import type { Part } from "../models/model.ts";
import type { PictureOptions } from "../render/stage.ts";
import type { Moment, View } from "../render/view.ts";
import type { SoundFrame } from "../audio/game-sounds.ts";
import type { GameState } from "../sim/state.ts";
import { DEFAULT_ROUND, RANDOM, roundOf, type Round } from "../content/rounds.ts";
import type { FrameLimit } from "../content/frame-limits.ts";
import { connectFakePad } from "./fake-gamepad.ts";
import { FIGHTS } from "./self-test.ts";
import { createGame, readOptions, savesWith, type Game, type GameOptions } from "./game.ts";
import { schema, type CampaignProgress, type SavedSetup } from "../schema.ts";

let game: Game | undefined;

/**
 * The frames of the screen in a test: the test gives them, one after the other (`until`, `runFrames`), and each frame
 * is 1/60 second later than the one before. Thus the game time does not depend on the speed of the computer. Before,
 * the tests waited for real frames, and on a busy computer (or in CI) a test sometimes failed: the game was slower
 * than the wait.
 */
type TestFrames = { step: (milliseconds?: number) => void };

let frames: TestFrames | undefined;

/** Replaces the frames of the browser with the frames of the test (once per test, for all games of the test). */
function testFrames(): TestFrames {
  if (frames !== undefined) return frames;
  const waiting = new Map<number, FrameRequestCallback>();
  let next = 0;
  // The clock starts at the first frame, not here: the game takes its start time when it is made, after this. With a
  // start here, a slow computer (CI) made the game later than 3.3 ms after it, and the first frame had no picture.
  let time: number | undefined;
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    next += 1;
    waiting.set(next, callback);
    return next;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation((handle) => {
    waiting.delete(handle);
  });
  frames = {
    step(milliseconds = 1000 / 60) {
      time = (time ?? performance.now()) + milliseconds;
      const now = [...waiting.values()];
      waiting.clear();
      for (const callback of now) callback(time);
    },
  };
  return frames;
}

/** Gives `count` frames, each `milliseconds` after the one before. */
function runFrames(count: number, milliseconds?: number): void {
  for (let frame = 0; frame < count; frame++) testFrames().step(milliseconds);
}

/**
 * Gives frames until `check` does not throw, for at most `timeout` milliseconds of game frames (as `vi.waitFor` waits
 * for real time). The promises of the game (for example a save) and the timers of `userEvent` run between the frames.
 */
async function until(check: () => void, { timeout = 1000 } = {}): Promise<void> {
  const most = Math.ceil((timeout / 1000) * 60);
  for (let frame = 0; ; frame++) {
    try {
      check();
      return;
    } catch (error) {
      if (frame >= most) throw error;
    }
    testFrames().step();
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

afterEach(() => {
  game?.dispose();
  game = undefined;
  frames = undefined;
  document.body.replaceChildren();
});

/** A picture without WebGL. It records what the game asks for. */
function setup(options: GameOptions = {}, progress?: CampaignProgress, saved?: SavedSetup) {
  testFrames();
  const container = document.createElement("div");
  document.body.append(container);
  const view = {
    canvas: document.createElement("canvas"),
    update: vi.fn<(state: GameState, moment: Moment) => void>(),
    draw: vi.fn<() => void>(),
    reset: vi.fn<() => void>(),
    setScene: vi.fn<View["setScene"]>(),
    passTo: vi.fn<View["passTo"]>(),
    setSevenColor: vi.fn<View["setSevenColor"]>(),
    setSevenLook: vi.fn<View["setSevenLook"]>(),
    hideFigures: vi.fn<View["hideFigures"]>(),
    setPicture: vi.fn<View["setPicture"]>(),
    pixelFactor: () => 0.75,
    dispose: vi.fn<() => void>(),
  } satisfies View;
  // jsdom has no layout. The picture of the field is 800 x 450 pixels at the top left of the window.
  vi.spyOn(view.canvas, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 800,
    bottom: 450,
    width: 800,
    height: 450,
    toJSON: () => ({}),
  });
  const createView = vi.fn<
    (container: HTMLElement, scene: SceneName, picture?: PictureOptions) => View
  >(() => view);
  const onFrame = vi.fn<(frame: SoundFrame) => void>();
  // The random numbers start at the number of the game, as in a replay.
  const created = createGame(
    container,
    { seed: 0, ...options },
    createView,
    saved,
    progress,
    onFrame,
  );
  game = created;
  /** The state of the sim that the game showed last. */
  const state = () => view.update.mock.lastCall![0];
  return { game: created, view, createView, container, state, onFrame, user: userEvent.setup() };
}

/** Waits until the game runs and the sim made some ticks. */
async function untilTick(state: () => GameState, tick: number): Promise<void> {
  await until(() => {
    expect(state().tick).toBeGreaterThanOrEqual(tick);
  });
}

/** Seven before the entrance of the nest, with both ways of the stones, both special weapons and one talisman. */
const OWNER: CampaignProgress = {
  ...progressBefore("nest-entrance"),
  pollen: 7,
  ways: { pierce: 1, split: 2 },
  specials: { owned: ["rocket", "silk"], worn: ["rocket"], places: 1 },
  talismans: { owned: ["amber"], worn: [], places: 1 },
};

/** Starts the workshop of the map, and waits until Seven is there. */
async function openWorkshop(game: Game): Promise<void> {
  game.openCampaign();
  game.start();
  game.setTimeFactor(10);
  await until(
    () => {
      expect(game.info().screen).toBe("workshop");
    },
    { timeout: 5000 },
  );
  game.setTimeFactor(1);
}

describe("the fixed pixels of the picture (?pixels)", () => {
  it("come from the address, and the game still saves with them", () => {
    expect(readOptions("?pixels=0.5")).toMatchObject({ pixels: 0.5 });
    expect(readOptions("?pixels=many")).not.toHaveProperty("pixels");
    expect(savesWith("?fps&pixels=0.5")).toBe(true);
    expect(savesWith("?pixels=0.5&level=5")).toBe(false);
  });

  it("go to the picture", () => {
    const { createView } = setup({ pixels: 0.5 });
    expect(createView).toHaveBeenCalledWith(expect.any(HTMLElement), expect.any(String), {
      pixels: 0.5,
    });
  });
});

describe("the self-test (?selftest)", () => {
  it("comes from the address, and the game does not save with it", () => {
    expect(readOptions("?selftest")).toMatchObject({ selfTest: true });
    expect(readOptions("?log")).not.toHaveProperty("selfTest");
    expect(savesWith("?selftest")).toBe(false);
  });

  it("plays each fight with the settings of the picture, the bot shoots while it measures, and the table shows", () => {
    const { game, view, state, onFrame } = setup({ selfTest: true });
    const { progress } = game.info();
    runFrames(2);
    expect(game.info()).toMatchObject({ screen: "playing", mode: "campaign", immortal: true });
    let fights = 0;
    const quiet: string[] = [];
    const crowds: { level: string; enemies: number }[] = [];
    for (let { selfTest } = game.info(); selfTest?.step != null; { selfTest } = game.info()) {
      const { step, number } = selfTest;
      expect(game.info().level?.id).toBe(step.level);
      // The resolution "Auto" starts again with all pixels.
      expect(view.setPicture.mock.calls.slice(-2)).toEqual([
        [{ pixels: 1, glow: true }],
        [{ pixels: null, glow: true }],
      ]);
      const { enemies } = game.info().stats;
      if (game.info().level?.kind === "waves") crowds.push({ level: step.level, enemies });
      fights++;
      let shots = 0;
      while (game.info().selfTest?.step != null && game.info().selfTest?.number === number) {
        runFrames(1);
        shots += view.update.mock.lastCall![1].events.filter(
          ({ type }) => type === "seed-shot",
        ).length;
      }
      if (shots === 0) quiet.push(step.level);
    }
    expect(fights).toBe(FIGHTS.length + 1);
    expect(quiet).toEqual([]);
    // A fight with waves starts in the middle of one: many figures are a large part of the work.
    expect(crowds.filter(({ enemies }) => enemies <= 20)).toEqual([]);
    expect(onFrame).not.toHaveBeenCalled();
    const test = game.info().selfTest;
    expect(test?.lines).toHaveLength(FIGHTS.length + 1);
    // The part of the pixels comes from the picture.
    expect(test?.lines[0]).toMatchObject({ pixels: 0.75, late: 0 });
    expect(test?.lines[0]?.picturesPerSecond).toBeCloseTo(60, 0);
    expect(game.info().screen).toBe("title");
    // The fights do not count for the player.
    expect(game.info().progress).toBe(progress);
    expect(state().player.immortal).toBe(false);
    // The test does not start again. "Back" closes the table.
    runFrames(5);
    expect(game.info()).toMatchObject({ screen: "title", immortal: false });
    game.back();
    expect(game.info()).toMatchObject({ selfTest: null, screen: "title" });
    // About 6 s here, and 31 s on the CI.
  }, 180_000);
});

describe("the self-test from the settings", () => {
  it("starts only on its page, and not without a fight, stops with Esc, and gives the setup back", () => {
    const { game, view } = setup();
    game.startSelfTest(["queen", "flood"]);
    expect(game.info().selfTest).toBeNull();
    game.openSetup();
    game.setScene("pond");
    game.setFirePower(3);
    const { round } = game.info();
    game.back();
    game.openSettings();
    game.openBenchmark();
    game.closeSelfTest();
    game.startSelfTest([]);
    expect(game.info().selfTest).toBeNull();
    expect(game.info().screen).toBe("benchmark");

    game.startSelfTest(["queen", "flood"]);
    runFrames(3);
    expect(game.info()).toMatchObject({ screen: "playing", mode: "campaign" });
    expect(game.info().selfTest?.number).toBe(1);
    window.dispatchEvent(new Event("blur"));
    runFrames(1);
    expect(game.info()).toMatchObject({
      selfTest: null,
      screen: "benchmark",
      scene: "pond",
      firePower: 3,
    });
    expect(game.info().round).toBe(round);
    expect(view.setScene).toHaveBeenLastCalledWith("pond", undefined);
    runFrames(3);
    expect(game.info().screen).toBe("benchmark");

    // The close button does the same while the test plays.
    game.startSelfTest(["queen", "flood"]);
    runFrames(3);
    game.closeSelfTest();
    expect(game.info()).toMatchObject({ selfTest: null, screen: "benchmark" });
  });

  it("takes the frame rate of the settings: 60, or each frame of the screen", () => {
    const { game, view } = setup();
    game.openSettings();
    game.openBenchmark();
    /** The pictures of one second on a screen of 120 Hz. */
    const pictures = (limit: FrameLimit) => {
      game.setFrameLimit(limit);
      game.startSelfTest(["queen", "flood"]);
      runFrames(10, 1000 / 120);
      expect(game.info().selfTest?.settings.limit).toBe(limit);
      view.draw.mockClear();
      runFrames(120, 1000 / 120);
      game.closeSelfTest();
      return view.draw.mock.calls.length;
    };
    expect(pictures("60")).toBe(60);
    expect(pictures("screen")).toBe(120);
  });

  it("gives the campaign its scene back", () => {
    const { game, view } = setup();
    game.openCampaign();
    game.back();
    const { mode, level } = game.info();
    game.openSettings();
    game.openBenchmark();
    const [scene] = view.setScene.mock.lastCall ?? [];
    game.startSelfTest(["queen", "flood"]);
    runFrames(3);
    game.closeSelfTest();
    expect(game.info()).toMatchObject({ mode, level, screen: "benchmark" });
    expect(view.setScene.mock.lastCall?.[0]).toBe(scene);
  });
});

describe("the settings of the graphics", () => {
  it("give the picture the resolution and the glow, and show the counter of the frames", () => {
    const { game, view } = setup();
    expect(game.info().fps).toBe(false);
    game.setGraphics({ resolution: "half", glow: false, showFps: true });
    expect(view.setPicture).toHaveBeenLastCalledWith({ pixels: 0.5, glow: false });
    expect(game.info().fps).toBe(true);
    // The factor of the pixels that the picture draws now.
    expect(game.info().stats.pixelFactor).toBe(0.75);
    game.setGraphics({ resolution: "auto", glow: true, showFps: false });
    expect(view.setPicture).toHaveBeenLastCalledWith({ pixels: null, glow: true });
    expect(game.info().fps).toBe(false);
  });

  it("come after the test options of the address: ?pixels, ?bloom=0 and ?fps win", () => {
    const { game, view } = setup({ pixels: 0.6, bloom: false, fps: true });
    game.setGraphics({ resolution: "full", glow: true, showFps: false });
    expect(view.setPicture).toHaveBeenLastCalledWith({ pixels: 0.6, glow: false });
    expect(game.info().fps).toBe(true);
  });

  it("have their benchmark in the settings: back from it goes to the settings", () => {
    const { game } = setup();
    game.openSettings();
    game.openBenchmark();
    expect(game.info().screen).toBe("benchmark");
    game.back();
    expect(game.info().screen).toBe("settings");
  });
});

describe("the layers of the painted ground (?ground=apart)", () => {
  it("draw one after the other, and the game still saves with it", () => {
    expect(readOptions("?ground=apart")).toMatchObject({ ground: "apart" });
    expect(readOptions("?ground=0.5")).not.toHaveProperty("ground");
    expect(savesWith("?fps&ground=apart")).toBe(true);
    const { createView } = setup({ ground: "apart" });
    expect(createView).toHaveBeenCalledWith(expect.any(HTMLElement), expect.any(String), {
      ground: "apart",
    });
  });
});

describe("the hidden layers of the picture (?hide)", () => {
  it("reads the list of ?hide=, gives it to the view, and the game still saves with it", () => {
    expect(readOptions("?hide=seeds,shake")).toMatchObject({ hide: ["seeds", "shake"] });
    expect(readOptions("?hide=")).not.toHaveProperty("hide");
    expect(savesWith("?fps&hide=seeds")).toBe(true);
    const { createView } = setup({ hide: ["seeds"] });
    expect(createView).toHaveBeenCalledWith(expect.any(HTMLElement), expect.any(String), {
      hide: ["seeds"],
    });
  });
});

describe("the short sounds (?effects)", () => {
  it("go off with ?effects=0 or ?effects=false, and the game still saves with it", () => {
    expect(readOptions("?effects=0")).toMatchObject({ effects: false });
    expect(readOptions("?effects=false")).toMatchObject({ effects: false });
    expect(readOptions("?effects=1")).not.toHaveProperty("effects");
    expect(savesWith("?fps&effects=0")).toBe(true);
  });
});

describe("the glow of the picture (?bloom)", () => {
  it("goes off with ?bloom=0 or ?bloom=false, and the game still saves with it", () => {
    expect(readOptions("?bloom=0")).toMatchObject({ bloom: false });
    expect(readOptions("?bloom=false")).toMatchObject({ bloom: false });
    expect(readOptions("?bloom=1")).not.toHaveProperty("bloom");
    expect(savesWith("?fps&bloom=0")).toBe(true);
  });

  it("goes to the picture", () => {
    const { createView } = setup({ bloom: false, pixels: 0.5 });
    expect(createView).toHaveBeenCalledWith(expect.any(HTMLElement), expect.any(String), {
      pixels: 0.5,
      bloom: false,
    });
  });
});

describe("the pictures per second", () => {
  it("are on with ?fps or ?fps=true, off with ?fps=false, and the game still saves with them", () => {
    expect(readOptions("?fps")).toMatchObject({ fps: true });
    expect(readOptions("?fps=true")).toMatchObject({ fps: true });
    expect(readOptions("?fps=false")).not.toHaveProperty("fps");
    expect(savesWith("?fps=true")).toBe(true);
    expect(savesWith("?log&fps")).toBe(true);
    expect(savesWith("?fps&level=5")).toBe(false);
  });

  it("tell the listeners the measured number with ?fps, also without the debug panel", async () => {
    expect(setup().game.info().fps).toBe(false);
    game?.dispose();
    const { game: counted } = setup({ fps: true });
    const listener = vi.fn();
    counted.subscribe(listener);
    expect(counted.info().fps).toBe(true);
    await until(() => {
      expect(counted.info().stats.picturesPerSecond).toBeGreaterThan(0);
    });
    expect(listener).toHaveBeenCalled();
  });
});

describe("the log of the play", () => {
  it("is off without the option: no log, and the campaign is saved", () => {
    expect(setup().game.playLog()).toBeNull();
    expect(savesWith("")).toBe(true);
  });

  it("writes the start, the wins and the purchases, and the campaign is still saved", async () => {
    const write = vi.spyOn(console, "log").mockImplementation(() => undefined);
    expect(readOptions("?log")).toEqual({ debug: false, hitAreas: false, bot: false, log: true });
    expect(savesWith("?log")).toBe(true);
    expect(savesWith("?log&level=5")).toBe(false);
    const { game } = setup(
      { log: true, journey: true },
      { ...progressBefore("rain"), pollen: 60, spots: 5 },
    );
    game.openCampaign();
    game.start();
    game.setImmortal(true);
    game.setTimeFactor(40);
    await until(
      () => {
        expect(game.info().screen).toBe("workshop");
      },
      { timeout: 15000 },
    );
    game.buy("silk");
    game.buy("spot");
    const text = game.playLog() ?? "";
    expect(text).toMatch(
      /^START rain \(normal\): fire power 1, starts with 5 spots \| has pollen 60, spots 5/,
    );
    expect(text).toContain("WON after");
    // A workshop is not a game: only what the player buys there is in the log.
    expect(text).not.toContain("START workshop");
    expect(text).toMatch(/BOUGHT spot for \d+ \| has pollen \d+, spots 6/);
    expect(write).toHaveBeenCalled();
  }, 30000);
});

describe("the options in the address", () => {
  it("are all off without a query", () => {
    expect(readOptions("")).toEqual({ debug: false, hitAreas: false, bot: false });
  });

  it("give Seven all things of the workshops", () => {
    expect(readOptions("?campaign=mantis-workshop&owned=all")).toMatchObject({ allOwned: true });
    expect(readOptions("?owned=some")).not.toHaveProperty("allOwned");
  });

  it("come from the query", () => {
    expect(
      readOptions(
        "?debug&hit&bot&level=5&spots=1&rows=2&weapon=spray&enemies=mosquitoes&scene=pond&special=silk",
      ),
    ).toEqual({
      debug: true,
      hitAreas: true,
      bot: true,
      level: 5,
      spots: 1,
      rows: 2,
      weapon: "spray",
      enemies: "mosquitoes",
      scene: "pond",
      special: "silk",
    });
    expect(readOptions("?scene=sunflowers")).toMatchObject({ scene: "sunflowers" });
    expect(readOptions("?scene=night")).toMatchObject({ scene: "night" });
    expect(readOptions("?scene=autumn")).toMatchObject({ scene: "autumn" });
    expect(readOptions("?scene=cellar")).toMatchObject({ scene: "cellar" });
    expect(readOptions("?scene=greenhouse")).toMatchObject({ scene: "greenhouse" });
    expect(readOptions("?scene=antnest")).toMatchObject({ scene: "antnest" });
    expect(readOptions("?scene=picnic")).toMatchObject({ scene: "picnic" });
    expect(readOptions("?scene=cave")).toMatchObject({ scene: "cave" });
    expect(readOptions("?scene=forest")).toMatchObject({ scene: "forest" });
    expect(readOptions("?hide_ui=true")).toMatchObject({ hideUi: true });
    expect(readOptions("?boss=bigcaterpillar")).toMatchObject({ boss: "bigcaterpillar" });
    expect(readOptions("?hazard=popcorn")).toMatchObject({ hazard: "popcorn" });
    expect(readOptions("?hazard=lava")).not.toHaveProperty("hazard");
    // The rain has no wave of its own: its level says how long it is.
    expect(readOptions("?hazard=rain").hazard).toBeUndefined();
    expect(readOptions("?boss=dragon")).not.toHaveProperty("boss");
    expect(readOptions("?core=split")).toMatchObject({ core: "split" });
    expect(readOptions("?core=pierce")).toMatchObject({ core: "pierce" });
    expect(readOptions("?core=split&coat=chili")).toMatchObject({ core: "split", coat: "chili" });
    expect(readOptions("?coat=mud").coat).toBeUndefined();
    expect(readOptions("?top=fan").top).toBe("fan");
    expect(readOptions("?top=sight").top).toBe("sight");
    expect(readOptions("?top=hat").top).toBeUndefined();
    expect(readOptions("?trigger=drawn").trigger).toBe("drawn");
    expect(readOptions("?trigger=glue").trigger).toBeUndefined();
    // The old addresses: plain stones with the coating.
    expect(readOptions("?core=chili")).toMatchObject({ core: "plain", coat: "chili" });
    expect(readOptions("?core=resin")).toMatchObject({ core: "plain", coat: "resin" });
    expect(readOptions("?form=hollow")).toMatchObject({ form: "hollow" });
    expect(readOptions("?form=cellar")).not.toHaveProperty("form");
    expect(readOptions("?core=laser")).not.toHaveProperty("core");
    expect(readOptions("?barrel=double&drum=fast")).toMatchObject({
      barrel: "double",
      drum: "fast",
    });
    expect(readOptions("?barrel=long&drum=big")).toMatchObject({ barrel: "long", drum: "big" });
    expect(readOptions("?drum=refill")).toMatchObject({ drum: "refill" });
    expect(readOptions("?drum=finale")).toMatchObject({ drum: "finale" });
    expect(readOptions("?barrel=triple&drum=huge")).not.toHaveProperty("barrel");
    expect(readOptions("?barrel=triple&drum=huge")).not.toHaveProperty("drum");
    expect(readOptions("?hide_ui=false")).not.toHaveProperty("hideUi");
    expect(readOptions("?formation=ring&entry=loop&flights=2")).toMatchObject({
      pattern: { formation: "ring", entry: "loop", flights: 2 },
    });
    expect(readOptions("?entry=rain")).toMatchObject({ pattern: { entry: "rain" } });
    expect(readOptions("?formation=wheels&entry=rise&motion=flyby")).toMatchObject({
      pattern: { formation: "wheels", entry: "rise", motion: "flyby" },
    });
    // An unknown weapon or enemy and a value that is no number are no options.
    expect(
      readOptions(
        "?weapon=laser&level=abc&spots=&rows=x&enemies=dragonflies&scene=moon&special=swatter&formation=star&entry=tunnel&motion=loops&flights=many",
      ),
    ).toEqual({
      debug: false,
      hitAreas: false,
      bot: false,
    });
  });
});

describe("the game", () => {
  it("gives the block the pattern of the address in each game", async () => {
    const { game, state } = setup({ pattern: { formation: "ring", entry: "rain" } });
    game.openSetup();
    game.start();
    await untilTick(state, 1);
    expect(state().wave.ants).toMatchObject({ formation: "ring", entry: "rain", flights: 1 });
  });

  it("shows the title first: the picture runs, the sim waits", async () => {
    const { game, view, container, state } = setup();
    expect(game.info().screen).toBe("title");
    expect(container.dataset.screen).toBe("title");
    await until(() => {
      expect(view.update.mock.calls.length).toBeGreaterThan(2);
    });
    expect(state().tick).toBe(0);
    // The garden moves on behind the title.
    expect(view.update.mock.lastCall![1].seconds).toBeGreaterThan(0);
  });

  it("does not draw the scene behind the title and the map: their pictures cover it", () => {
    const { game, view } = setup();
    runFrames(6);
    expect(view.draw).not.toHaveBeenCalled();
    game.openCampaign();
    runFrames(6);
    expect(view.draw).not.toHaveBeenCalled();
    game.back();
    game.openSetup();
    runFrames(6);
    expect(view.draw).toHaveBeenCalledTimes(6);
  });

  it("draws the scene behind the map of a part that has no painted picture", () => {
    const { game, view } = setup({}, progressBefore("jungle"));
    game.openCampaign();
    runFrames(6);
    expect(view.draw).toHaveBeenCalledTimes(6);
  });

  it("draws the scene behind the title with ?hide_ui=true: no screen covers it", () => {
    const { view } = setup({ hideUi: true });
    runFrames(6);
    expect(view.draw).toHaveBeenCalledTimes(6);
  });

  it("gives Seven the barrel and the drum of the address options: a big drum shows its full size", async () => {
    const { game, state } = setup({ barrel: "long", drum: "big" });
    game.openSetup();
    game.start();
    await untilTick(state, 1);
    expect(state().player).toMatchObject({ barrel: "long", drum: "big" });
    expect(game.info().hud.gauge).toMatchObject({ kind: "magazine", rounds: 48, full: 48 });
  });

  it("starts the sim with the start, and tells each new value of a display", async () => {
    const { game, container, state, user } = setup();
    game.openSetup();
    const listener = vi.fn();
    const stop = game.subscribe(listener);
    game.start();
    expect(game.info().screen).toBe("playing");
    expect(container.dataset.screen).toBe("playing");
    expect(listener).toHaveBeenCalledTimes(1);
    await untilTick(state, 5);

    // The player shoots: the drum loses stones, and the displays get it.
    await user.keyboard("{ >}");
    await until(() => {
      const { gauge } = game.info().hud;
      expect(gauge.kind === "magazine" && gauge.weapon === "seeds" && gauge.rounds < 24).toBe(true);
    });
    expect(listener.mock.calls.length).toBeGreaterThan(1);

    stop();
    const calls = listener.mock.calls.length;
    await user.keyboard("{/ }{Escape}");
    expect(game.info().screen).toBe("paused");
    expect(listener).toHaveBeenCalledTimes(calls);
  });

  it("holds the sim in the pause and goes on after it", async () => {
    const { game, view, state, user } = setup();
    game.openSetup();
    game.start();
    await untilTick(state, 5);

    // The pointer is free in jsdom. Then the Esc key pauses the game.
    await user.keyboard("{Escape}");
    expect(game.info().screen).toBe("paused");
    const tick = state().tick;
    const pictures = view.draw.mock.calls.length;
    await until(() => {
      expect(view.draw.mock.calls.length).toBeGreaterThan(pictures + 2);
    });
    expect(state().tick).toBe(tick);
    // The picture stands still too.
    expect(view.update.mock.lastCall![1].seconds).toBe(0);

    game.singleTick();
    expect(state().tick).toBe(tick + 1);

    game.resume();
    expect(game.info().screen).toBe("playing");
    await untilTick(state, tick + 5);
  });

  it("ends the game of the pause and goes to the setup in the free play, but not in the campaign", async () => {
    const { game, state, user } = setup();
    game.openSetup();
    game.start();
    await untilTick(state, 5);
    await user.keyboard("{Escape}");
    game.openSetup();
    expect(game.info().screen).toBe("setup");
    // The setup shows the next game.
    expect(state().tick).toBeLessThan(5);

    game.back();
    game.openCampaign();
    game.start();
    await untilTick(state, 5);
    await user.keyboard("{Escape}");
    game.openSetup();
    expect(game.info()).toMatchObject({ screen: "paused", mode: "campaign" });
    game.dispose();
  });

  it("makes a single tick only in the pause", async () => {
    const { game, state } = setup();
    game.singleTick();
    await until(() => {
      expect(state().tick).toBe(0);
    });
  });

  it("goes back to the title from the pause, with a new game", async () => {
    const { game, view, state, user } = setup();
    game.openSetup();
    game.start();
    await untilTick(state, 10);
    game.quit();
    // The game runs. Only a paused game can end.
    expect(game.info().screen).toBe("playing");

    await user.keyboard("{Escape}");
    game.quit();
    expect(game.info().screen).toBe("title");
    expect(view.reset).toHaveBeenCalledOnce();
    await until(() => {
      expect(state().tick).toBe(0);
    });
  });

  it("is won when the bot killed all ants, after a moment of slow motion", async () => {
    const { game, view, state } = setup({ bot: true, level: 10 });
    // The test does not wait for a real fight: the time runs 30 times as fast.
    game.setTimeFactor(30);
    game.openSetup();
    game.start();
    await until(
      () => {
        expect(game.info().screen).toBe("won");
      },
      { timeout: 15000 },
    );
    expect(state().enemies).toHaveLength(0);
    const events = view.update.mock.calls.flatMap(([, moment]) => moment.events);
    expect(events).toContainEqual({ type: "wave-cleared" });
    // The displays have the score: one point for each grain of pollen that Seven collected.
    const grains = events
      .filter((event) => event.type === "loot-collected")
      .reduce((sum, event) => sum + event.grains, 0);
    // A capsule at the highest level gives points too.
    expect(game.info().hud.score).toBeGreaterThanOrEqual(grains);

    // A new game: all ants are back, and the level of the debug panel stays. The first game had the classic block
    // from the corners; the new one comes in another pattern.
    expect(state().wave.ants).toMatchObject({ formation: "block", entry: "corners" });
    game.again();
    expect(game.info().screen).toBe("playing");
    expect(view.reset).toHaveBeenCalledOnce();
    await until(() => {
      expect(state().enemies).toHaveLength(40);
    });
    expect(state().wave.ants).toMatchObject({ formation: "wedge", entry: "rise", motion: "dive" });
    expect(game.info().hud.level).toBe(10);
  }, 20000);

  it("is lost when Seven loses his last spot", async () => {
    const { game, state, user } = setup({ spots: 1 });
    game.setTimeFactor(30);
    game.openSetup();
    game.start();
    // The pointer is at the center of the second row of the block. Seven goes there and waits,
    // and the block moves its ants into him.
    await user.pointer({ target: document.body, coords: { clientX: 400, clientY: 102.5 } });
    await until(
      () => {
        expect(game.info().screen).toBe("lost");
      },
      { timeout: 15000 },
    );
    expect(game.info().hud.spots).toBe(0);
    expect(state().over).toBe("lost");

    game.quit();
    expect(game.info().screen).toBe("title");
    expect(game.info().hud.spots).toBe(1);
  }, 20000);

  it("goes back to the setup of the free play after a lost game, with a new game of the same round", async () => {
    const { game, state, user } = setup({ spots: 1 });
    game.setTimeFactor(30);
    game.openSetup();
    game.start();
    await user.pointer({ target: document.body, coords: { clientX: 400, clientY: 102.5 } });
    await until(
      () => {
        expect(game.info().screen).toBe("lost");
      },
      { timeout: 15000 },
    );
    game.openSetup();
    expect(game.info().screen).toBe("setup");
    await until(() => {
      expect(state().over).toBeNull();
      expect(state().player.spots).toBe(1);
    });
  }, 20000);

  it("can have a small wave, for a computer that draws slowly", async () => {
    const { game, state, user } = setup({ rows: 1 });
    game.openSetup();
    game.start();
    await untilTick(state, 3);
    expect(state().enemies).toHaveLength(10);
    // A new game has the same small wave.
    await user.keyboard("{Escape}");
    game.quit();
    await until(() => {
      expect(state().tick).toBe(0);
    });
    expect(state().enemies).toHaveLength(10);
  });

  it("uses the nearest number of rows for a number out of the range", async () => {
    const { state } = setup({ rows: 99 });
    await until(() => {
      expect(state().enemies).toHaveLength(40);
    });
  });

  it("fights a boss alone: the setup shows the boss at its sides, and the game has the boss and no wave", async () => {
    const { game, state, view } = setup();
    game.openSetup();
    game.setRound({ ...game.info().round, fight: "boss" }, 0);
    expect(game.info().round.fight).toBe("boss");
    await until(() => {
      expect(view.update.mock.lastCall![1].showcase).toEqual(["bigcaterpillar"]);
    });
    game.start();
    await untilTick(state, 3);
    expect(state().enemies.map((enemy) => enemy.kind)).toEqual(["bigcaterpillar"]);
    expect(state().round.count).toBe(1);
  });

  it("starts with a boss fight with the option `boss`", () => {
    const { game } = setup({ boss: "bigcaterpillar" });
    expect(game.info().round).toMatchObject({ fight: "boss", boss: "bigcaterpillar" });
    expect(game.info().hud.boss).toBeNull();
  });

  it("plays a hazard of the campaign in the free play with the option `hazard`", async () => {
    const { game, view } = setup({ hazard: "popcorn" });
    game.start();
    await until(() => {
      expect(view.update.mock.lastCall?.[0].wave.popcorn?.rattles).toHaveLength(5);
    });
  });

  it("goes to the right with the option `view`: the keys steer on the screen, and the sign shows at the start", async () => {
    expect(readOptions("?view=side")).toMatchObject({ view: "side" });
    expect(readOptions("?view=top")).not.toHaveProperty("view");
    const { game, state, user } = setup({ view: "side" });
    game.openSetup();
    game.start();
    await untilTick(state, 1);
    runFrames(100);
    expect(state().field.view).toBe("side");
    expect(game.info().hud.toRight).toBe(true);
    const { x, y } = state().player;
    // Right on the screen is up in the field: to the enemies.
    await user.keyboard("{d>}");
    runFrames(12);
    await user.keyboard("{/d}");
    expect(state().player.y).toBeGreaterThan(y + 60);
    expect(state().player.x).toBeCloseTo(x);
    // Up on the screen is left in the field.
    await user.keyboard("{w>}");
    runFrames(12);
    await user.keyboard("{/w}");
    expect(state().player.x).toBeLessThan(x - 60);
    // The pause keeps the place.
    const place = { x: state().player.x, y: state().player.y };
    await user.keyboard("{Escape}");
    expect(game.info().screen).toBe("paused");
    game.resume();
    runFrames(3);
    expect(state().player.x).toBeCloseTo(place.x);
    expect(state().player.y).toBeCloseTo(place.y);
  });

  it("goes to the right again after the end of a game, with Seven at the left", async () => {
    const { game, state } = setup({ view: "side", spots: 1, hazard: "bales" });
    game.openSetup();
    game.start();
    await until(
      () => {
        expect(game.info().screen).toBe("lost");
      },
      { timeout: 60_000 },
    );
    game.again();
    await until(() => {
      expect(state().tick).toBeLessThan(60);
    });
    expect(state().field.view).toBe("side");
    expect(state().player.y).toBeLessThan(-1000);
  }, 20_000);

  it("stays in front for a boss and for enemies that can not come from the side", () => {
    for (const options of [{ boss: "bigcaterpillar" }, { hazard: "popcorn" }] as const) {
      const { game, state } = setup({ view: "side", ...options });
      game.openSetup();
      game.start();
      runFrames(5);
      expect(state().field.view).toBe("front");
      game.dispose();
    }
  });

  it("lets the player build the round on the setup screen, and keeps it for the next game", async () => {
    const { game, state, view, user } = setup();
    expect(game.info().round.waves[0]).toEqual(["ants"]);
    // The title shows no enemies, and the round waits for the setup.
    await until(() => {
      expect(view.update.mock.lastCall![1].showcase).toEqual([]);
    });
    const mosquitoes = roundOf("mosquitoes");
    game.setRound(mosquitoes, 0);
    expect(game.info().round.waves[0]).toEqual(["ants"]);
    // The setup shows the enemies of the wave that is on.
    game.openSetup();
    await until(() => {
      expect(view.update.mock.lastCall![1].showcase).toEqual(["ant"]);
    });
    game.setRound(mosquitoes, 0);
    expect(game.info().round).toBe(mosquitoes);
    expect(view.reset).toHaveBeenCalledOnce();
    // The same round again changes nothing. Another wave that is on changes only the figures at the sides.
    game.setRound(mosquitoes, 0);
    expect(view.reset).toHaveBeenCalledOnce();
    game.setRound(mosquitoes, 1);
    expect(game.info().shownWave).toBe(1);
    expect(view.reset).toHaveBeenCalledOnce();
    await until(() => {
      expect(view.update.mock.lastCall![1].showcase).toEqual([]);
    });
    // A round with no enemy: the setup shows none, and the fight does not start.
    const empty = { ...mosquitoes, waves: [[], [], [], [], []] };
    game.setRound(empty, 0);
    expect(game.info().round).toBe(empty);
    await until(() => {
      expect(view.update.mock.lastCall![1].showcase).toEqual([]);
    });
    game.start();
    expect(game.info().screen).toBe("setup");
    game.setRound(mosquitoes, 0);
    await until(() => {
      expect(view.update.mock.lastCall![1].showcase).toEqual(["mosquito"]);
    });
    game.start();
    await untilTick(state, 3);
    expect(state().enemies.every((enemy) => enemy.kind === "mosquito")).toBe(true);
    // The game shows no enemies of the setup.
    expect(view.update.mock.lastCall![1].showcase).toEqual([]);
    // During the game, the round does not change.
    game.setRound(roundOf("ants"), 0);
    expect(game.info().round).toBe(mosquitoes);
    // The next game has the same enemies.
    await user.keyboard("{Escape}");
    game.quit();
    expect(game.info().screen).toBe("title");
    expect(state().enemies.every((enemy) => enemy.kind === "mosquito")).toBe(true);
  });

  it("rolls the dice of a random wave in each new game, and shows the roll on the setup screen", async () => {
    const { game, state, view } = setup();
    game.openSetup();
    game.setRound({ ...roundOf("ants"), waves: [[RANDOM], [], [], [], []] }, 0);
    await until(() => {
      expect(state().enemies.length).toBeGreaterThan(0);
    });
    const kinds = new Set(state().enemies.map((enemy) => enemy.kind));
    await until(() => {
      expect(view.update.mock.lastCall![1].showcase!.length).toBeGreaterThan(0);
    });
    // The figures at the sides are the rolled enemies. (In a mix, the weavers come without the ants of their figures.)
    expect(view.update.mock.lastCall![1].showcase!.some((kind) => kinds.has(kind))).toBe(true);
  });

  it("plays the waves of the round one after the other, with the settings, and shows the number of the wave", async () => {
    const { game, state } = setup({ bot: true, level: 10 });
    game.setTimeFactor(30);
    game.openSetup();
    const round = {
      ...DEFAULT_ROUND,
      waves: [["hornets"], [], ["mothers"], [], []],
      settings: { amount: "low", toughness: "low", pollen: "high" },
    } satisfies Round;
    game.setRound(round, 0);
    await until(() => {
      expect(state().round).toMatchObject({ count: 2, toughness: 0.5, pollen: 2, drops: 1 });
    });
    expect(state().enemies.filter((enemy) => enemy.kind === "hornet")).toHaveLength(2);
    game.start();
    // The first wave shows its number at its start.
    await until(() => {
      expect(game.info().hud.wave).toEqual({ number: 1, count: 2, banner: true });
    });
    await until(
      () => {
        expect(game.info().hud.wave).toEqual({ number: 2, count: 2, banner: true });
      },
      { timeout: 15000 },
    );
    await until(
      () => {
        expect(game.info().screen).toBe("won");
      },
      { timeout: 15000 },
    );
    expect(game.info().hud.wave.banner).toBe(false);
  }, 30000);

  it("paints the form of the ant nest of the address at the start", () => {
    const { view } = setup({ scene: "antnest", form: "hollow", boss: "giantcutter" });
    expect(view.setScene).toHaveBeenCalledExactlyOnceWith("antnest", "hollow");
  });

  it("paints the garden first, and lets the player choose the pond on the setup screen", async () => {
    const { game, view, createView, state } = setup();
    expect(createView).toHaveBeenCalledWith(expect.any(HTMLElement), "garden", {});
    expect(game.info().scene).toBe("garden");
    // Not on the title.
    game.setScene("pond");
    expect(game.info().scene).toBe("garden");

    game.openSetup();
    game.setScene("pond");
    expect(game.info().scene).toBe("pond");
    expect(view.setScene).toHaveBeenCalledExactlyOnceWith("pond");
    // The same scene again changes nothing. The scene changes only the picture, not the game.
    game.setScene("pond");
    expect(view.setScene).toHaveBeenCalledOnce();
    expect(view.reset).not.toHaveBeenCalled();

    // During the game, the scene does not change. The next game has the same scene.
    game.start();
    await untilTick(state, 3);
    game.setScene("garden");
    expect(game.info().scene).toBe("pond");
    expect(view.setScene).toHaveBeenCalledOnce();
  });

  it("opens the gallery of the figures from the settings, shows the chosen figure big, and goes back", async () => {
    const { game, view } = setup();
    const lastMoment = () => view.update.mock.lastCall![1];
    // Only in the gallery: the gallery changes nothing on other screens, and it opens only from the settings.
    game.chooseFigure("beetle");
    expect(game.info().gallery.figure).toBe("seven");
    game.openFigures();
    expect(game.info().screen).toBe("title");

    game.openSettings();
    game.openFigures();
    expect(game.info().screen).toBe("figures");
    await until(() => {
      expect(lastMoment().gallery?.figure.name).toBe("seven");
    });
    // The title shows no enemies in the gallery.
    expect(lastMoment().showcase).toEqual([]);

    game.chooseFigure("beetle");
    game.chooseMotion("ram");
    game.setGallerySpeed(0.25);
    game.turnFigure(100, 0);
    await until(() => {
      expect(lastMoment().gallery).toMatchObject({ motion: "ram", speed: 0.25, turnY: 1 });
    });
    expect(game.info().gallery).toMatchObject({ figure: "beetle", motion: "ram", speed: 0.25 });
    game.frontView();
    expect(game.info().gallery).toMatchObject({ turnX: 0, turnY: 0 });

    game.back();
    expect(game.info().screen).toBe("settings");
    await until(() => {
      expect(lastMoment().gallery).toBeUndefined();
    });
    // Away from the gallery, a turn changes nothing.
    game.turnFigure(100, 0);
    expect(game.info().gallery.turnY).toBe(0);
  });

  it("gives each picture to its listener: the events, the state and the screen", async () => {
    const { game, onFrame } = setup({ bot: true });
    // In the menu, Seven does not fly.
    await until(() => {
      expect(onFrame).toHaveBeenCalled();
    });
    expect(onFrame.mock.lastCall![0]).toMatchObject({ events: [], screen: "title" });
    game.openSetup();
    game.start();
    await until(() => {
      expect(onFrame.mock.calls.flatMap(([frame]) => frame.events)).toContainEqual({
        type: "seed-shot",
      });
    });
    const playing = onFrame.mock.lastCall![0];
    expect(playing.screen).toBe("playing");
    expect(playing.state.enemies.length).toBeGreaterThan(0);
    // The end of the game ends the lasting sounds.
    game.dispose();
    expect(onFrame.mock.lastCall![0]).toMatchObject({ events: [], ended: true });
  });

  it("opens the overview of all upgrades only from the settings, and goes back to the settings", () => {
    const { game } = setup();
    game.openCatalog();
    expect(game.info().screen).toBe("title");
    game.openSettings();
    game.openCatalog();
    expect(game.info().screen).toBe("catalog");
    game.back();
    expect(game.info().screen).toBe("settings");
  });

  it("opens the sound lab only from the settings, and goes back to the settings", () => {
    const { game } = setup();
    game.openSounds();
    expect(game.info().screen).toBe("title");
    game.openSettings();
    game.openSounds();
    expect(game.info().screen).toBe("sounds");
    game.back();
    expect(game.info().screen).toBe("settings");
  });

  it("opens the music page only from the settings, plays the chosen piece there, and starts with the menu music", () => {
    const { game, onFrame } = setup();
    game.openMusic();
    expect(game.info().screen).toBe("title");
    game.openSettings();
    game.playPiece("musicBossQueen");
    expect(game.info().piece).toBe("musicMenu");
    game.openMusic();
    expect(game.info().screen).toBe("music");
    game.playPiece("musicBossQueen");
    expect(game.info().piece).toBe("musicBossQueen");
    game.dispose();
    expect(onFrame.mock.lastCall![0]).toMatchObject({ screen: "music", piece: "musicBossQueen" });
  });

  it("gives the aim of the barrels from the settings to Seven, also in a running game and in the next game", async () => {
    const { game, state } = setup();
    game.openSetup();
    game.start();
    await untilTick(state, 3);
    expect(state().player.swivelLimit).toBe(0);
    game.setBarrelAim("swivel");
    expect(state().player.swivelLimit).toBeCloseTo(swivelLimitOf("swivel"));
    game.quit();
    expect(state().player.swivelLimit).toBeCloseTo(swivelLimitOf("swivel"));
    game.setBarrelAim("straight");
    expect(state().player.swivelLimit).toBe(0);
    game.dispose();
  });

  it("gives the look of Seven from the settings to the picture, once for each change", () => {
    const { game, view } = setup();
    game.setSevenLook("classic");
    expect(view.setSevenLook).not.toHaveBeenCalled();
    game.setSevenLook("new");
    game.setSevenLook("new");
    expect(view.setSevenLook).toHaveBeenCalledExactlyOnceWith("new");
    game.dispose();
  });

  it("starts the picture with the color of Seven from the save game", async () => {
    const { game, view } = setup({}, undefined, {
      ...schema.initial().setup,
      sevenColor: "black-yellow",
    });
    expect(game.info().sevenColor).toBe("black-yellow");
    expect(view.setSevenColor).toHaveBeenCalledExactlyOnceWith("black-yellow");
    // The gallery shows Seven in his color too.
    game.openSettings();
    game.openFigures();
    const cover = (part: Part): Part | undefined =>
      part.name === "elytron-right"
        ? part
        : part.parts?.map(cover).find((found) => found !== undefined);
    await until(() => {
      // The black of the classic look, the default (the user, 2026-12-21).
      expect(cover(view.update.mock.lastCall![1].gallery!.figure.spec.root)?.color).toBe("#1b1b22");
    });
  });

  it("goes from the title to the setup or the settings, and back", () => {
    const { game } = setup();
    // The game starts only from the setup.
    game.start();
    expect(game.info().screen).toBe("title");
    game.openSetup();
    expect(game.info().screen).toBe("setup");
    game.back();
    expect(game.info().screen).toBe("title");
    game.openSettings();
    expect(game.info().screen).toBe("settings");
    game.back();
    expect(game.info().screen).toBe("title");
  });

  it("starts with the scene of the option", () => {
    const { game, createView } = setup({ scene: "pond" });
    expect(createView).toHaveBeenCalledWith(expect.any(HTMLElement), "pond", {});
    expect(game.info().scene).toBe("pond");
  });

  it("starts with the enemies of the option, and the rows make only the block of ants smaller", async () => {
    const all = setup({ enemies: "all", rows: 1 });
    await until(() => {
      expect(all.state().enemies).toHaveLength(10 + 8 + 8 + 2 + 1 + 2);
    });
    game?.dispose();
    const mosquitoes = setup({ enemies: "mosquitoes", rows: 1 });
    await until(() => {
      expect(mosquitoes.state().enemies).toHaveLength(16);
    });
  });

  it("starts a new game only after a game that is over", () => {
    const { game, view } = setup();
    game.again();
    expect(game.info().screen).toBe("title");
    game.openSetup();
    game.start();
    game.again();
    expect(game.info().screen).toBe("playing");
    expect(view.reset).not.toHaveBeenCalled();
  });

  it("starts with the weapon of the option and changes it with a key", async () => {
    const { game, state, user } = setup({ weapon: "spray" });
    expect(game.info().hud.weapon).toBe("spray");
    game.openSetup();
    game.start();
    await untilTick(state, 5);
    await user.keyboard("{ >}");
    await until(() => {
      const { gauge } = game.info().hud;
      expect(gauge.kind === "tank" && gauge.percent < 100).toBe(true);
    });
    // The key 1 gives the primary weapon (the "Kernspucker"), the key 2 the gas again.
    await user.keyboard("{/ }1");
    await until(() => {
      expect(game.info().hud.weapon).toBe("seeds");
    });
    await user.keyboard("2");
    await until(() => {
      expect(game.info().hud.weapon).toBe("spray");
    });
  });

  it("lets the player choose the primary weapon on the setup screen, shows it there, and keeps it", async () => {
    const { game, state, view, user } = setup();
    expect(game.info().primary).toBe("seeds");
    // Not on the title.
    game.setPrimary("lens");
    expect(game.info().primary).toBe("seeds");

    game.openSetup();
    await until(() => {
      expect(view.update.mock.lastCall![1].armory).toEqual({ primary: "seeds", special: "rocket" });
    });
    game.setPrimary("seeds");
    // The same choice again changes nothing.
    game.setPrimary("seeds");
    expect(game.info().primary).toBe("seeds");
    expect(game.info().hud).toMatchObject({ weapon: "seeds" });
    await until(() => {
      expect(view.update.mock.lastCall![1].armory).toEqual({ primary: "seeds", special: "rocket" });
    });

    game.start();
    await untilTick(state, 3);
    expect(state().player.primary).toBe("seeds");
    // The game shows no weapon on a stand.
    expect(view.update.mock.lastCall![1].armory).toBeUndefined();
    // The next game starts with the same primary weapon, also after a game that ended with the gas.
    state().player.weapon = "spray";
    await user.keyboard("{Escape}");
    game.quit();
    expect(state().player.weapon).toBe("seeds");
  });

  it("lets the player choose the special weapon on the setup screen, and keeps it for the next game", async () => {
    const { game, state, view } = setup();
    expect(game.info().special).toBe("rocket");
    expect(game.info().hud).toMatchObject({ special: "rocket", charges: 3, emptyPresses: 0 });
    // Not on the title.
    game.setSpecial("silk");
    expect(game.info().special).toBe("rocket");

    game.openSetup();
    game.setSpecial("silk");
    // The same choice again changes nothing.
    game.setSpecial("silk");
    expect(game.info().special).toBe("silk");
    expect(game.info().hud.special).toBe("silk");
    await until(() => {
      expect(view.update.mock.lastCall![1].armory).toEqual({ primary: "seeds", special: "silk" });
    });

    game.start();
    await untilTick(state, 3);
    expect(state().player.special).toBe("silk");
    game.quit();
    expect(state().player.special).toBe("silk");
  });

  it("gives Seven the parts of the Kernspucker of the parts screen in the free play, also in the next game", async () => {
    const { game, state } = setup();
    game.openSetup();
    // Only on the parts screen.
    game.setFreeWay("core", "pierce");
    expect(game.info().freeGear.forks.core).toBe("plain");
    game.openParts();
    expect(game.info().screen).toBe("parts");
    game.setFreeWay("core", "pierce");
    game.setFreeStep("core", 3);
    game.setFreeWay("top", "fan");
    // A way of another part changes nothing.
    game.setFreeWay("top", "long");
    expect(game.info().freeGear.forks).toMatchObject({ core: "pierce", top: "fan" });
    game.back();
    expect(game.info().screen).toBe("setup");
    game.start();
    await untilTick(state, 3);
    expect(state().player).toMatchObject({ core: "pierce", coreStep: 3, top: "fan", topStep: 1 });
    game.quit();
    expect(state().player).toMatchObject({ core: "pierce", coreStep: 3 });
    game.dispose();
  });

  it("gives Seven the magazine and the charges of the setup in the free play", async () => {
    const { game, state } = setup();
    // Not on the title.
    game.setFreeUpgrade("magazine", 2);
    expect(game.info().freeUpgrades).toEqual({ magazine: 0, charges: 0 });
    game.openSetup();
    game.setFreeUpgrade("magazine", 2);
    // More steps than the workshops sell: the most steps.
    game.setFreeUpgrade("charges", 9);
    expect(game.info().freeUpgrades).toEqual({
      magazine: 2,
      charges: UPGRADES.charges.prices.length,
    });
    const charges = SPECIAL.charges + UPGRADES.charges.prices.length;
    const rounds = magazineOf(MAGAZINE_SPECS.seeds, { ...NO_UPGRADES, magazine: 2 }).rounds;
    game.start();
    await untilTick(state, 3);
    expect(state().player).toMatchObject({ charges, upgrades: { magazine: 2 } });
    expect(state().player.gauges.seeds).toMatchObject({ rounds });
    game.dispose();
  });

  it("puts the talismans of the setup on Seven in the free play, and keeps them for the next game", async () => {
    const { game, state } = setup();
    // Not on the title.
    game.toggleTalisman("maple");
    expect(game.info().talismans).toEqual([]);

    game.openSetup();
    game.toggleTalisman("maple");
    game.toggleTalisman("clover");
    expect(game.info().talismans).toEqual(["maple", "clover"]);
    // The clover makes more drops.
    await until(() => {
      expect(state().player).toMatchObject({ talismans: ["maple", "clover"], maple: { angle: 0 } });
      expect(dropFactorOf(state())).toBeCloseTo(TALISMAN.clover.drops);
    });
    game.toggleTalisman("clover");
    await until(() => {
      expect(dropFactorOf(state())).toBeCloseTo(1);
    });

    game.start();
    await untilTick(state, 3);
    expect(state().player.talismans).toEqual(["maple"]);
    game.quit();
    expect(state().player.talismans).toEqual(["maple"]);
  });

  it("starts the free play with the saved talismans", async () => {
    const { game, state } = setup({}, undefined, {
      ...schema.initial().setup,
      talismans: ["acorn", "rubber"],
    });
    expect(game.info().talismans).toEqual(["acorn", "rubber"]);
    await until(() => {
      expect(state().player).toMatchObject({ talismans: ["acorn", "rubber"], acorn: true });
    });
  });

  it("shows the signs of the worn talismans, and lights one when it worked", async () => {
    const { game } = setup({ bot: true, level: 10 }, undefined, {
      ...schema.initial().setup,
      talismans: ["rubber", "horn"],
    });
    game.setTimeFactor(30);
    game.openSetup();
    game.start();
    const sign = () => game.info().hud.talismans.find(({ talisman }) => talisman === "rubber");
    await until(() => {
      expect(game.info().hud.talismans.map(({ talisman }) => talisman)).toEqual(["rubber", "horn"]);
    });
    expect(sign()).toMatchObject({ lit: 0, fresh: false, on: false });
    // The bot misses some time: a stone comes back from the edge.
    await until(
      () => {
        expect(sign()).toMatchObject({ fresh: true });
      },
      { timeout: 15000 },
    );
    expect(sign()?.lit).toBeGreaterThan(0);
  });

  it("starts with the special weapon of the option", () => {
    const { game } = setup({ special: "silk" });
    expect(game.info().special).toBe("silk");
    expect(game.info().hud.special).toBe("silk");
  });

  it("fires the special weapon with the right mouse button, counts the presses with no charge, and holds the moment of a burst", async () => {
    const { game, state, view, container, user } = setup();
    game.openSetup();
    game.start();
    await untilTick(state, 3);
    // The press of each charge comes after the pause between two shots.
    for (let charge = 3; charge > 0; charge--) {
      await user.pointer({ keys: "[MouseRight]", target: container });
      await until(() => {
        expect(game.info().hud.charges).toBe(charge - 1);
      });
      const tick = state().tick;
      await untilTick(state, tick + 60);
    }
    // The rockets burst: the picture gets the bursts.
    await until(() => {
      const bursts = view.update.mock.calls.flatMap(([, moment]) =>
        moment.events.filter((event) => event.type === "rocket-burst"),
      );
      expect(bursts.length).toBeGreaterThan(0);
    });
    // With no charge left, a press does nothing but tells the cockpit.
    await user.pointer({ keys: "[MouseRight]", target: container });
    await until(() => {
      expect(game.info().hud.emptyPresses).toBe(1);
    });
    expect(game.info().hud.charges).toBe(0);
    // The debug panel gives the charges back.
    game.refillCharges();
    expect(game.info().hud.charges).toBe(3);
    // A new game starts with no empty press.
    await user.keyboard("{Escape}");
    game.quit();
    expect(game.info().hud.emptyPresses).toBe(0);
  });

  it("has the tools of the debug panel", async () => {
    const { game, view, state } = setup({ debug: true, hitAreas: true, level: 99 });
    expect(game.info()).toMatchObject({ debug: true, hitAreas: true, immortal: false });
    // A level out of the range counts as the nearest level.
    expect(game.info().hud.level).toBe(10);

    game.setLevel(3);
    game.setImmortal(true);
    game.setHitAreas(false);
    game.setTimeFactor(0.5);
    expect(game.info()).toMatchObject({ hitAreas: false, immortal: true, timeFactor: 0.5 });
    expect(game.info().hud.level).toBe(3);

    // With the open panel, the numbers come some times per second.
    game.openSetup();
    game.start();
    await untilTick(state, 3);
    await until(() => {
      expect(game.info().stats.picturesPerSecond).toBeGreaterThan(0);
    });
    expect(game.info().stats).toMatchObject({ pointer: "free", enemies: 40 });
    // The time of the JavaScript of one picture: some time, and less than a test frame gives.
    expect(game.info().stats.pictureMilliseconds).toBeGreaterThanOrEqual(0);
    expect(game.info().stats.pictureMilliseconds).toBeLessThan(1000);
    expect(view.update.mock.lastCall![1].hitAreas).toBe(false);

    game.toggleDebug();
    expect(game.info().debug).toBe(false);
  });

  it("stops the picture and frees all at its end", async () => {
    const { game, view, container } = setup();
    game.openSetup();
    await until(() => {
      expect(view.draw).toHaveBeenCalled();
    });
    game.dispose();
    expect(view.dispose).toHaveBeenCalledOnce();
    expect(container.dataset.screen).toBeUndefined();
    const pictures = view.draw.mock.calls.length;
    runFrames(6);
    expect(view.draw).toHaveBeenCalledTimes(pictures);
  });
});

describe("the death of a boss", () => {
  it("holds back the win until the blast: the cheer of Seven and the fanfare come with it", async () => {
    const { game, view } = setup({ bot: true, level: 10, boss: "bigcaterpillar" });
    game.setImmortal(true);
    game.setTimeFactor(30);
    game.openSetup();
    game.start();
    await until(
      () => {
        expect(game.info().screen).toBe("won");
      },
      { timeout: 20000 },
    );
    const frames = view.update.mock.calls.map(([, moment]) => moment.events);
    const death = frames.findIndex((events) =>
      events.some((event) => event.type === "enemy-died" && event.kind === "bigcaterpillar"),
    );
    const cleared = frames.findIndex((events) =>
      events.some((event) => event.type === "wave-cleared"),
    );
    expect(death).toBeGreaterThanOrEqual(0);
    expect(cleared).toBeGreaterThan(death);
  }, 40000);
});

describe("the campaign", () => {
  it("opens the map with the first level, in the scene of its part, and with the weapons of the campaign", async () => {
    const { game, view, state, onFrame } = setup({
      weapon: "lens",
      special: "silk",
      scene: "pond",
    });
    game.openCampaign();
    // The sounds get the scene that the picture shows: the garden of the level, not the pond of the free play.
    await until(() => {
      expect(onFrame.mock.lastCall?.[0]).toMatchObject({ screen: "campaign", scene: "garden" });
    });
    expect(game.info().screen).toBe("campaign");
    expect(game.info().mode).toBe("campaign");
    expect(game.info().level?.id).toBe("first-wings");
    expect(view.setScene).toHaveBeenLastCalledWith("garden", null);
    game.start();
    await untilTick(state, 1);
    // No drops yet: the Toolbox teaches them.
    expect(state().round.drops).toBe(0);
    // The workshop sells spots: a spot drop is rare in the campaign.
    expect(state().round.rareSpots).toBe(true);
    expect(state().player.primary).toBe("seeds");
    expect(state().player.special).toBe("silk");
    // The first level teaches the primary weapon alone: no gas, no special weapon.
    expect(state().player.onlyPrimary).toBe(true);
    expect(game.info().hud.onlyPrimary).toBe(true);
    // The bar at the top shows the way to the goal, not the waves.
    expect(game.info().hud.progress).toBe(0);
    // The first level is a lesson: its first step asks Seven to fly to the flowers.
    expect(state().lesson?.flowers).toHaveLength(3);
    expect(game.info().hud.lesson).toBe("fly");
  });

  it("gives the bonus for no damage also in the level whose raindrop takes a spot from Seven", async () => {
    const { game, state } = setup(
      { bot: true, level: 10 },
      { ...NEW_PROGRESS, cleared: ["first-wings"] },
    );
    game.setTimeFactor(30);
    game.openCampaign();
    expect(game.info().level?.id).toBe("toolbox");
    game.start();
    await until(() => {
      expect(state().player.spots).toBe(6);
    });
    // Nothing else hurts him.
    game.setImmortal(true);
    await until(
      () => {
        expect(game.info().screen).toBe("won");
      },
      { timeout: 30000 },
    );
    expect(game.info().result?.noDamage).toBeGreaterThan(0);
  }, 40000);

  it("plays the own music of a level: the brood chambers do not sound as calm as the levels before", async () => {
    const { game, onFrame } = setup({ campaign: "brood-chambers" });
    game.openCampaign();
    game.start();
    await until(() => {
      expect(onFrame.mock.lastCall?.[0]).toMatchObject({ screen: "playing", own: "musicCave" });
    });
  });

  it("counts a won level, with its pollen and the bonus for no damage, and the map shows the next level", async () => {
    const { game } = setup({ bot: true, level: 10 });
    game.setImmortal(true);
    game.setTimeFactor(30);
    game.openCampaign();
    game.start();
    await until(
      () => {
        expect(game.info().screen).toBe("won");
      },
      { timeout: 15000 },
    );
    const { score } = game.info().hud;
    expect(score).toBeGreaterThan(0);
    const noDamage = Math.round(score * NO_DAMAGE_BONUS);
    const allPollen = score === 15 ? 2 : 0;
    const bonus = noDamage + allPollen;
    // The number at the top left is what Seven has now, with the bonuses.
    expect(game.info().hud.pollen).toBe(score + bonus);
    // The level drops exactly its fixed sum of pollen.
    expect(game.info().result).toEqual({
      pollen: score,
      all: 15,
      noDamage,
      allPollen,
      gained: score + bonus,
      pouch: 0,
      thistle: 0,
      part: null,
    });
    expect(game.info().hud.progress).toBe(1);
    expect(game.info().progress).toEqual({
      ...NEW_PROGRESS,
      cleared: ["first-wings"],
      pollen: score + bonus,
      earned: { "first-wings": score + bonus },
      bonuses: { noDamage: ["first-wings"], allPollen: allPollen > 0 ? ["first-wings"] : [] },
    });
    game.toMap();
    expect(game.info().screen).toBe("campaign");
    expect(game.info().level?.id).toBe("toolbox");
    expect(game.info().result).toBeNull();
    // A save and a reload: the file holds the progress as JSON, and the schema reads it again.
    const { progress } = game.info();
    const saved = schema.validate.parse(
      JSON.parse(JSON.stringify({ ...schema.initial(), campaign: progress })),
    ).campaign;
    const reloaded = setup({}, saved).game;
    reloaded.openCampaign();
    expect(reloaded.info().progress).toEqual(progress);
    expect(reloaded.info().level?.id).toBe("toolbox");
  }, 30000);

  it("starts at the next level of the saved progress, and lets the player choose only the open levels", () => {
    const { game } = setup({}, { ...NEW_PROGRESS, cleared: ["first-wings"], pollen: 30 });
    game.openCampaign();
    expect(game.info().level?.id).toBe("toolbox");
    expect(game.info().progress.pollen).toBe(30);
    game.chooseLevel("mini-boss");
    expect(game.info().level?.id).toBe("toolbox");
    game.chooseLevel("first-wings");
    expect(game.info().level?.id).toBe("first-wings");
    // Only on the map.
    game.back();
    game.chooseLevel("toolbox");
    expect(game.info().level?.id).toBe("first-wings");
  });

  it("asks before it starts a won level again, and does not open a visited workshop again", () => {
    const { game } = setup({}, { ...progressBefore("mini-boss"), spots: 4 });
    game.openCampaign();
    expect(game.info().level?.id).toBe("mini-boss");
    game.chooseLevel("workshop");
    expect(game.info().level?.id).toBe("mini-boss");
    game.chooseLevel("rain");
    game.start();
    expect(game.info()).toMatchObject({ screen: "campaign", replayAsked: true });
    // "Back" and "Cancel" take the question away, and another level too.
    game.back();
    expect(game.info()).toMatchObject({ screen: "campaign", replayAsked: false });
    game.start();
    game.cancelReplay();
    expect(game.info().replayAsked).toBe(false);
    game.cancelReplay();
    game.start();
    game.chooseLevel("toolbox");
    expect(game.info().replayAsked).toBe(false);
    game.start();
    game.start();
    expect(game.info()).toMatchObject({ screen: "playing", replayAsked: false });
    // The next level needs no question.
    const next = setup({}, progressBefore("mini-boss")).game;
    next.openCampaign();
    next.start();
    expect(next.info().screen).toBe("playing");
  });

  it("shows each level of chapter 1 in its own form of the ant nest", () => {
    const { game, view } = setup(
      {},
      { ...NEW_PROGRESS, cleared: ["first-wings", "toolbox", "rain", "workshop", "mini-boss"] },
    );
    game.openCampaign();
    // The fork of the stones comes first, at the entrance of the nest: on its trails.
    expect(game.info().level?.id).toBe("fork-workshop");
    expect(view.setScene).toHaveBeenLastCalledWith("antnest", "trails");
    game.chooseLevel("rain");
    expect(view.setScene).toHaveBeenLastCalledWith("garden", null);
  });

  it("starts the first level with the primary weapon, also with the gas of the address option", async () => {
    const { game, state } = setup({ weapon: "spray" });
    game.openCampaign();
    game.start();
    await untilTick(state, 1);
    expect(state().player.weapon).toBe("seeds");
    expect(state().player.hasGas).toBe(false);
  });

  it("has no gas, also in the levels with the special weapon: the key 2 does not take it, the free play keeps it", async () => {
    const { game, state, user } = setup(
      { weapon: "spray" },
      { ...NEW_PROGRESS, cleared: ["first-wings"] },
    );
    game.openCampaign();
    expect(game.info().level?.id).toBe("toolbox");
    game.start();
    await untilTick(state, 1);
    expect(state().player).toMatchObject({ weapon: "seeds", hasGas: false, onlyPrimary: false });
    await user.keyboard("2");
    const tick = state().tick;
    await untilTick(state, tick + 3);
    expect(game.info().hud.weapon).toBe("seeds");
    // The free play has the gas: the option starts the game with it.
    await user.keyboard("{Escape}");
    game.toMap();
    game.back();
    game.openSetup();
    game.start();
    await until(() => {
      expect(state().player).toMatchObject({ weapon: "spray", hasGas: true });
    });
  });

  it("opens the workshop at the shop of the mechanic: an upgrade costs pollen and lasts in the next levels", async () => {
    const [price = 0] = UPGRADES.strength.prices;
    const before = { ...progressBefore("nest-workshop"), pollen: price + 10 };
    const { game, state } = setup({}, before);
    game.openCampaign();
    expect(game.info().level?.id).toBe("nest-workshop");
    game.start();
    await untilTick(state, 1);
    // A scene: no hint, no bar of the way to the goal.
    expect(game.info().hud.lesson).toBeNull();
    expect(game.info().hud.progress).toBeNull();
    // Nothing to buy outside of the workshop.
    game.buy("strength");
    expect(game.info().progress.pollen).toBe(price + 10);
    // Seven flies to the shop by himself: the workshop opens.
    game.setTimeFactor(10);
    await until(
      () => {
        expect(game.info().screen).toBe("workshop");
      },
      { timeout: 5000 },
    );
    game.setTimeFactor(1);
    game.buy("strength");
    const after = { pollen: 10, upgrades: { ...NO_UPGRADES, strength: 1 }, spots: 7 };
    expect(game.info().progress).toMatchObject(after);
    // Too few pollen for the second one, and no second step of the first one.
    game.buy("magazine");
    game.buy("strength");
    expect(game.info().progress).toMatchObject(after);
    game.leaveWorkshop();
    expect(game.info().screen).toBe("campaign");
    expect(game.info().progress.cleared).toContain("nest-workshop");
    expect(game.info().level?.id).toBe("storerooms");
    // The next level has the upgrade: the fire power starts one level higher.
    game.start();
    await untilTick(state, 1);
    expect(state().player.level).toBe(2);
  });

  it("sells no upgrade in the workshop of the tutorial, also to a rich player", async () => {
    const { game } = setup({}, { ...progressBefore("workshop"), pollen: 999 });
    game.openCampaign();
    game.start();
    game.setTimeFactor(10);
    await until(
      () => {
        expect(game.info().screen).toBe("workshop");
      },
      { timeout: 5000 },
    );
    game.buy("strength");
    game.buy("magazine");
    expect(game.info().progress).toMatchObject({ pollen: 999, upgrades: NO_UPGRADES });
  });

  it("gives the pollen of a level one time: a replay after a reload gives nothing new", async () => {
    const win = async (progress: CampaignProgress) => {
      const { game } = setup({ bot: true, level: 10 }, progress);
      game.setImmortal(true);
      game.setTimeFactor(30);
      game.openCampaign();
      game.chooseLevel("first-wings");
      // He won this level before: the first start only asks.
      game.start();
      expect(game.info()).toMatchObject({ screen: "campaign", replayAsked: true });
      game.start();
      await until(
        () => {
          expect(game.info().screen).toBe("won");
        },
        { timeout: 15000 },
      );
      return game.info();
    };
    // The saved progress says that the player has all the pollen of the level, with the bonus.
    const saved = { ...progressBefore("toolbox"), pollen: 20, earned: { "first-wings": 20 } };
    const again = await win(saved);
    expect(again.result).toMatchObject({ all: 15, gained: 0 });
    // Only the marks of the map can change: this time Seven was not hit.
    expect(again.progress).toEqual({
      ...saved,
      bonuses: {
        noDamage: ["first-wings"],
        allPollen: again.hud.score === 15 ? ["first-wings"] : [],
      },
    });
    // Seven has all these grains: the number at the top left stays.
    expect(again.hud.score).toBeGreaterThan(0);
    expect(again.hud.pollen).toBe(20);
  }, 30000);

  it("counts each level of a journey for itself, in the save game and in the log", async () => {
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    const before = { ...progressBefore("first-wings"), pollen: 0 };
    const { game, state, user } = setup({ bot: true, level: 10, log: true, journey: true }, before);
    game.setImmortal(true);
    game.setTimeFactor(40);
    game.openCampaign();
    game.start();
    await until(
      () => {
        expect(game.info().level?.id).toBe("rain");
      },
      { timeout: 25000 },
    );
    const { earned, pollen } = game.info().progress;
    expect(Object.keys(earned)).toEqual(["first-wings", "toolbox"]);
    expect(pollen).toBe((earned["first-wings"] ?? 0) + (earned.toolbox ?? 0));
    const gains = [...(game.playLog() ?? "").matchAll(/^WON .* new (\d+), /gm)].map(([, gain]) =>
      Number(gain),
    );
    expect(gains).toEqual([earned["first-wings"], earned.toolbox]);
    // The player leaves the level from the pause: the log says so.
    await untilTick(state, 5);
    await user.keyboard("{Escape}");
    game.toMap();
    expect(game.playLog()).toMatch(/\nLEFT after [^\n]*$/);
  }, 60000);

  it("keeps the spots of Seven from level to level: a level starts with them, and a won level keeps what is left", async () => {
    const { game, state } = setup(
      {},
      { ...NEW_PROGRESS, cleared: ["first-wings", "toolbox"], spots: 6 },
    );
    game.openCampaign();
    expect(game.info().level?.id).toBe("rain");
    game.start();
    await untilTick(state, 1);
    expect(state().player.spots).toBe(6);
    // Seven loses two spots in the rain; the immortal Seven loses no more. The level is won.
    state().player.spots = 4;
    game.setImmortal(true);
    game.setTimeFactor(40);
    await until(
      () => {
        expect(game.info().screen).toBe("won");
      },
      { timeout: 15000 },
    );
    expect(game.info().progress.spots).toBe(4);
  });

  it.each(["levels", "journey"] as const)(
    "starts a boss again after a death with the 7 spots that Seven had before (%s)",
    async (flow) => {
      const { game, state } = setup({}, { ...progressBefore("bullet-ant"), spots: 7 });
      game.setFlow(flow);
      game.openCampaign();
      expect(game.info().level?.id).toBe("bullet-ant");
      game.start();
      await untilTick(state, 5);
      expect(state().player.spots).toBe(7);
      state().player.spots = 0;
      state().over = "lost";
      await until(
        () => {
          expect(game.info().screen).toBe("lost");
        },
        { timeout: 10000 },
      );
      expect(game.info().progress.spots).toBe(7);
      game.again();
      await until(() => {
        expect(state().over).toBeNull();
      });
      expect(state().player.spots).toBe(7);
    },
  );

  it("starts each level with at least 3 spots, also after a death", async () => {
    const { game, state } = setup(
      {},
      { ...NEW_PROGRESS, cleared: ["first-wings", "toolbox"], spots: 1 },
    );
    game.openCampaign();
    game.start();
    await untilTick(state, 1);
    expect(state().player.spots).toBe(LEAST_SPOTS);
    state().over = "lost";
    await until(
      () => {
        expect(game.info().screen).toBe("lost");
      },
      { timeout: 10000 },
    );
    // "Play again": the new try starts with at least 3 spots too.
    game.again();
    await untilTick(state, 1);
    expect(state().player.spots).toBe(LEAST_SPOTS);
  });

  it("starts a level on hard only with the spots that are left", async () => {
    const { game, state } = setup(
      {},
      { ...NEW_PROGRESS, cleared: ["first-wings", "toolbox"], spots: 1 },
    );
    game.setDifficulty("hard");
    game.openCampaign();
    game.start();
    await untilTick(state, 1);
    expect(state().player.spots).toBe(1);
    expect(state().round).toMatchObject({ drops: 1 });
  });

  it("starts a level on easy with all spots, more drops, and no question before a won level", async () => {
    const { game, state } = setup(
      {},
      { ...NEW_PROGRESS, cleared: ["first-wings", "toolbox", "rain"], spots: 1 },
    );
    game.setDifficulty("easy");
    game.openCampaign();
    // He cannot lose spots for the next level: there is nothing to ask.
    game.chooseLevel("rain");
    game.start();
    expect(game.info()).toMatchObject({ screen: "playing", replayAsked: false });
    await untilTick(state, 1);
    expect(state().player.spots).toBe(7);
    expect(state().round.drops).toBe(2);
  });

  it("sells spots in the workshop, for pollen, up to all of them", async () => {
    const { game, state } = setup(
      {},
      {
        ...NEW_PROGRESS,
        cleared: ["first-wings", "toolbox", "rain"],
        pollen: spotPrice(5) + spotPrice(6) + 5,
        spots: 5,
      },
    );
    game.openCampaign();
    expect(game.info().level?.id).toBe("workshop");
    // Out of the workshop, nothing is for sale.
    game.buy("spot");
    expect(game.info().progress.spots).toBe(5);
    game.start();
    game.setTimeFactor(10);
    await until(
      () => {
        expect(game.info().screen).toBe("workshop");
      },
      { timeout: 5000 },
    );
    game.setTimeFactor(1);
    // The workshop of the tutorial sells only spots: no special weapon.
    game.buy("rocket");
    expect(game.info().progress.specials).toEqual(NEW_PROGRESS.specials);
    game.buy("spot");
    expect(game.info().progress).toMatchObject({ spots: 6, pollen: spotPrice(6) + 5 });
    expect(state().player.spots).toBe(6);
    game.buy("spot");
    expect(game.info().progress).toMatchObject({ spots: 7, pollen: 5 });
    // All spots: nothing more to buy.
    game.buy("spot");
    expect(game.info().progress).toMatchObject({ spots: 7, pollen: 5 });
    game.leaveWorkshop();
    expect(game.info().progress.spots).toBe(7);
  });

  it("takes one way at the fork for free, before anything else, and plays the next level with it", async () => {
    const tutorial = ["first-wings", "toolbox", "rain", "workshop", "mini-boss"];
    const { game, state, view } = setup({}, { ...NEW_PROGRESS, cleared: tutorial, pollen: 10 });
    game.openCampaign();
    expect(game.info().level?.id).toBe("fork-workshop");
    // Out of the workshop, the player takes no way.
    game.buy("pierce");
    expect(game.info().progress.forks.core).toBe("plain");
    game.start();
    game.setTimeFactor(10);
    await until(
      () => {
        expect(game.info().screen).toBe("workshop");
      },
      { timeout: 5000 },
    );
    game.setTimeFactor(1);
    // The bench shows only the two ways. Without a choice, the player can neither buy nor go on.
    expect(view.update.mock.lastCall![1].workbench).toMatchObject({
      layout: "choice",
      items: ["pierce", "split"],
    });
    const before = game.info().progress;
    game.buy("spot");
    expect(game.info().progress).toBe(before);
    game.leaveWorkshop();
    expect(game.info().screen).toBe("workshop");
    game.buy("split");
    // The choice counts at once: the other way costs pollen now.
    game.buy("pierce");
    await until(() => {
      expect(view.update.mock.lastCall![1].workbench?.layout).toBe("basics");
    });
    expect(game.info().progress).toMatchObject({
      pollen: 10,
      forks: { core: "split" },
    });
    game.leaveWorkshop();
    expect(game.info().screen).toBe("campaign");
    expect(game.info().level?.id).toBe("nest-entrance");
    // The next level: the stones of the "Kernspucker" split.
    expect(state().player.core).toBe("split");
  });

  it("starts a level with the ways of the address, also in the progress: a workshop then sells the other way", () => {
    const { game } = setup({ campaign: "leafcutter-workshop", core: "split", barrel: "long" });
    expect(game.info().progress.forks).toMatchObject({ core: "split", barrel: "long" });
  });

  it("sells the other way of a fork in a later workshop, for many pollen", async () => {
    const before = progressBefore("nest-workshop");
    const { game, state } = setup(
      {},
      { ...before, pollen: WAY_PRICE + 5, forks: { ...NO_FORKS, core: "pierce" }, earned: {} },
    );
    game.openCampaign();
    expect(game.info().level?.id).toBe("nest-workshop");
    game.start();
    game.setTimeFactor(10);
    await until(
      () => {
        expect(game.info().screen).toBe("workshop");
      },
      { timeout: 5000 },
    );
    game.setTimeFactor(1);
    // The workshop dealt two talismans.
    expect(new Set(game.info().progress.shelf)).toHaveProperty("size", 2);
    // Seven flew to the workshop with his piercing stones.
    expect(state().player.core).toBe("pierce");
    game.buy("split");
    expect(game.info().progress).toMatchObject({ pollen: 5, forks: { core: "split" } });
    // Too few pollen to buy the next step.
    game.buy("pierce");
    expect(game.info().progress.forks.core).toBe("split");
    game.leaveWorkshop();
    expect(game.info().screen).toBe("campaign");
  });

  it("sells the upgrades, the chestnut rocket and the talismans at the fork too", async () => {
    // The game dealt the talismans of this workshop before a reload: they stay the same.
    const before: CampaignProgress = {
      ...progressBefore("fork-workshop"),
      pollen: 600,
      shelf: ["horn", "acorn"],
    };
    const { game, state } = setup({}, before);
    await openWorkshop(game);
    for (const item of ["split", "strength", "rocket", "acorn"] as const) game.buy(item);
    expect(game.info().progress).toMatchObject({
      pollen: 600 - 100 - 90 - 200,
      upgrades: { ...NO_UPGRADES, strength: 1 },
      specials: { owned: ["silk", "rocket"], worn: ["rocket"], places: 1 },
      talismans: { owned: ["acorn"], worn: ["acorn"], places: 1 },
      forks: { core: "split" },
      shelf: ["horn", "acorn"],
    });
    game.leaveWorkshop();
    expect(game.info().progress.shelf).toBeNull();
    // The next level starts with all of it.
    game.start();
    await untilTick(state, 1);
    expect(state().player).toMatchObject({
      level: 2,
      core: "split",
      special: "rocket",
      acorn: true,
      talismans: ["acorn"],
    });
  });

  it("keeps the things of chapter 3 over a save and a reload, changes them on the map, and starts the level with them", async () => {
    const owner: CampaignProgress = {
      ...progressBefore("stag-beetle"),
      upgrades: { strength: 4, magazine: 3, charges: 2 },
      powers: { berries: 3 },
      forks: {
        core: "pierce",
        coat: "none",
        barrel: "long",
        drum: "refill",
        top: "none",
        trigger: "plain",
      },
      ways: { pierce: 1, long: 1, refill: 1, finale: 2 },
      specials: { owned: ["rocket", "berries"], worn: ["rocket"], places: 2 },
      talismans: { owned: ["maple", "nettle", "horn"], worn: ["horn"], places: 3 },
    };
    const first = setup({}, owner).game;
    first.openCampaign();
    first.openGear();
    for (const item of ["finale", "berries", "maple", "nettle"] as const) first.wear(item);
    const saved = schema.validate.parse(
      JSON.parse(JSON.stringify({ ...schema.initial(), campaign: first.info().progress })),
    ).campaign;
    const { game, state } = setup({}, saved);
    game.openCampaign();
    expect(game.info().progress).toMatchObject({
      forks: { drum: "finale" },
      specials: { worn: expect.arrayContaining(["berries", "rocket"]) as unknown },
      talismans: { worn: expect.arrayContaining(["maple", "nettle", "horn"]) as unknown },
    });
    game.start();
    await untilTick(state, 1);
    const { player } = state();
    expect(player).toMatchObject({ level: 5, drum: "finale", drumStep: 2, charges: 5 });
    expect(player.maple).not.toBeNull();
    expect([player.special, ...player.spareSpecials]).toContain("berries");
  });

  it("takes a coating at its fork: it goes on top of his stones, stays over a reload, and changes on the map", async () => {
    // The workshop of chapter 3 gets the stock of chapter 5 for this test.
    const { level } = CAMPAIGN_LEVELS.find((entry) => entry.level.id === "drum-workshop")!;
    const before = { ...level, fork: undefined };
    Object.assign(level, { stock: STOCKS_OF_CHAPTER_5.fork, fork: COATING_FORK, gifts: undefined });
    onTestFinished(() => void Object.assign(level, before));
    const { game, state } = setup(
      {},
      {
        ...progressBefore("drum-workshop"),
        pollen: 0,
        forks: {
          core: "pierce",
          coat: "none",
          barrel: "double",
          drum: "refill",
          top: "fan",
          trigger: "plain",
        },
        ways: { pierce: 3, double: 2, refill: 1, fan: 1 },
      },
    );
    await openWorkshop(game);
    game.buy("chili");
    const chosen = {
      pollen: 0,
      forks: {
        core: "pierce",
        coat: "chili",
        barrel: "double",
        drum: "refill",
        top: "fan",
        trigger: "plain",
      },
      ways: { pierce: 3, chili: 1, double: 2, refill: 1, fan: 1 },
    };
    expect(game.info().progress).toMatchObject(chosen);
    // A reload before "Continue": the choice counts, and the fork does not open again.
    const reload = (): CampaignProgress =>
      schema.validate.parse(
        JSON.parse(JSON.stringify({ ...schema.initial(), campaign: game.info().progress })),
      ).campaign;
    expect(reload()).toMatchObject(chosen);
    expect(openForkIn({ fork: COATING_FORK }, reload())).toBeNull();
    game.leaveWorkshop();
    game.start();
    await untilTick(state, 1);
    expect(state().player).toMatchObject({
      ...{ core: "pierce", coreStep: 3, coat: "chili", coatStep: 1, barrelStep: 2 },
    });

    // On the map after a reload, he changes between his two coatings for free. Each one has its own steps.
    const owner = { ...reload(), ways: { ...chosen.ways, resin: 2 } };
    const second = setup({}, owner);
    second.game.openCampaign();
    second.game.openGear();
    second.game.wear("resin");
    expect(second.game.info().progress).toMatchObject({
      pollen: 0,
      forks: { core: "pierce", coat: "resin" },
      ways: owner.ways,
    });
    second.game.back();
    second.game.start();
    await untilTick(second.state, 1);
    expect(second.state().player).toMatchObject({
      ...{ core: "pierce", coreStep: 3, coat: "resin", coatStep: 2 },
    });
  });

  it("starts a test with a coating: on the stones of the progress, or on plain ones in the free play", async () => {
    const options = readOptions("?campaign=stag-beetle&coat=resin&steps=2");
    expect(setup(options).game.info().progress).toMatchObject({
      forks: { core: "pierce", coat: "resin" },
      ways: { resin: 2 },
    });
    const free = setup(readOptions("?core=chili&steps=3"));
    free.game.start();
    await until(() => {
      expect(free.view.update).toHaveBeenCalled();
    });
    expect(free.state().player).toMatchObject({
      ...{ core: "plain", coat: "chili", coatStep: 3 },
    });
  });

  it("starts a test of the drums with their way and their step", () => {
    const options = readOptions("?campaign=stag-beetle&drum=finale&steps=3&special=berries");
    const { game } = setup(options);
    expect(game.info().progress).toMatchObject({
      forks: { drum: "finale" },
      ways: { finale: 3 },
      specials: { worn: expect.arrayContaining(["berries"]) as unknown },
    });
  });

  it("changes the gear on the map for free, and the next level starts with it, also after a reload", async () => {
    const { game, state } = setup({}, OWNER);
    game.openCampaign();
    // Only the screen of the gear changes it.
    game.wear("split");
    expect(game.info().progress.forks.core).toBe("pierce");
    game.openGear();
    expect(game.info().screen).toBe("gear");
    game.hoverWorkbench("split");
    for (const item of ["split", "silk", "amber"] as const) game.wear(item);
    // A thing that he does not own changes nothing.
    game.wear("horn");
    const worn = {
      pollen: OWNER.pollen,
      ways: OWNER.ways,
      forks: { core: "split" },
      specials: { worn: ["silk"] },
      talismans: { worn: ["amber"] },
    };
    expect(game.info().progress).toMatchObject(worn);
    game.back();
    expect(game.info().screen).toBe("campaign");
    game.start();
    await untilTick(state, 1);
    expect(state().player).toMatchObject({ core: "split", special: "silk", talismans: ["amber"] });
    // A save and a reload: the file holds the progress as JSON, and the schema reads it again.
    const saved = schema.validate.parse(
      JSON.parse(JSON.stringify({ ...schema.initial(), campaign: game.info().progress })),
    ).campaign;
    const reloaded = setup({}, saved).game;
    reloaded.openCampaign();
    expect(reloaded.info().progress).toMatchObject(worn);
    // The gear opens only from the map and from a workshop.
    reloaded.back();
    reloaded.openGear();
    expect(reloaded.info().screen).toBe("title");
  });

  it("opens the gear from a workshop and goes back to it, and the mechanic paints Seven for 10 pollen", async () => {
    const owner = { ...progressBefore("nest-workshop"), pollen: 15 };
    const { game, view } = setup(
      {},
      { ...owner, talismans: { owned: ["amber", "wing"], worn: [], places: 1 } },
    );
    await openWorkshop(game);
    game.wear("amber");
    expect(game.info().progress.talismans.worn).toEqual(["amber"]);
    game.openGear();
    expect(game.info().screen).toBe("gear");
    // Nobody sells or paints in the gear.
    game.paint("yellow");
    game.wear("wing");
    expect(game.info()).toMatchObject({ sevenColor: "red", progress: { pollen: 15 } });
    game.back();
    expect(game.info()).toMatchObject({
      screen: "workshop",
      progress: { talismans: { worn: ["wing"] } },
    });
    game.paint("red");
    expect(game.info().progress.pollen).toBe(15);
    game.paint("yellow");
    expect(view.setSevenColor).toHaveBeenLastCalledWith("yellow");
    expect(game.info()).toMatchObject({ sevenColor: "yellow", progress: { pollen: 5 } });
    // Too few pollen for one more color.
    game.paint("orange");
    expect(game.info()).toMatchObject({ sevenColor: "yellow", progress: { pollen: 5 } });
    game.leaveWorkshop();
    expect(game.info().screen).toBe("campaign");
  });

  it("shows the gear in a game only to look at: the fight stands still, and goes on after it", async () => {
    const pad = connectFakePad();
    const { game, state, view } = setup({}, OWNER);
    game.openCampaign();
    game.start();
    await untilTick(state, 5);
    pad.press("view");
    await until(() => {
      expect(game.info()).toMatchObject({ screen: "gear", gearLocked: true });
    });
    pad.release("view");
    const { tick } = state();
    const before = game.info().progress;
    game.wear("split");
    runFrames(5);
    expect(state().tick).toBe(tick);
    expect(game.info().progress).toBe(before);
    // The game behind the workbench stands still, the workbench does not.
    const moment = view.update.mock.lastCall![1];
    expect(moment.seconds).toBe(0);
    expect(moment.benchSeconds).toBeGreaterThan(0);
    game.back();
    expect(game.info()).toMatchObject({ screen: "playing", gearLocked: false });
    await untilTick(state, tick + 3);
    // From the pause, it goes back to the pause.
    window.dispatchEvent(new Event("blur"));
    expect(game.info().screen).toBe("paused");
    game.openGear();
    expect(game.info()).toMatchObject({ screen: "gear", gearLocked: true });
    game.back();
    expect(game.info().screen).toBe("paused");
    pad.disconnect();
  });

  it("opens no gear in the free play, and none while Seven owns only his first special weapon", async () => {
    const free = setup();
    free.game.openSetup();
    free.game.start();
    await untilTick(free.state, 1);
    free.game.openGear();
    expect(free.game.info().screen).toBe("playing");
    free.game.dispose();
    const { game, state } = setup();
    game.openCampaign();
    game.start();
    await untilTick(state, 1);
    game.openGear();
    expect(game.info().screen).toBe("playing");
  });

  it("keeps the open page of a large workshop over the gear, and only a workshop has pages", async () => {
    const { game } = setup({}, { ...progressBefore("dragonfly-workshop"), pollen: 50 });
    game.openCampaign();
    game.openBenchPage("talismans");
    expect(game.info().benchPage).toBe("basics");
    await openWorkshop(game);
    game.openBenchPage("talismans");
    expect(game.info().benchPage).toBe("talismans");
    game.openGear();
    game.back();
    expect(game.info()).toMatchObject({ screen: "workshop", benchPage: "talismans" });
  });

  it("opens the first page with something to buy only after the choice at a fork", async () => {
    // He has all but the ways of the drum: the page of the "Kernspucker" is for sale only after the choice.
    const { game } = setup(
      {},
      {
        ...withAllOwned(progressBefore("field-workshop")),
        ways: { pierce: 4, split: 4, double: 4, long: 4, chili: 4, resin: 4, fan: 4, sight: 4 },
        forks: { ...NO_FORKS, core: "pierce" },
        pollen: 900,
      },
    );
    await openWorkshop(game);
    expect(game.info().benchPage).not.toBe("spitter");
    game.buy("refill");
    expect(game.info().benchPage).toBe("spitter");
  });

  it("gives one of the two companions in chapter 3 before the workshop sells anything, and it flies with Seven from then on", async () => {
    const { game, state, view } = setup({}, { ...progressBefore("drum-workshop"), pollen: 200 });
    await openWorkshop(game);
    expect(view.update.mock.lastCall![1].workbench).toMatchObject({
      ...{ layout: "choice", items: ["firefly", "butterfly"], helper: "scarab", companion: null },
    });
    // First the gift: no gear, no sale, and no way on.
    game.openGear();
    game.buy("strength");
    game.leaveWorkshop();
    expect(game.info()).toMatchObject({ screen: "workshop", progress: { pollen: 200, gifts: [] } });
    game.buy("butterfly");
    game.buy("firefly");
    expect(game.info().progress).toMatchObject({ pollen: 200, gifts: ["butterfly"] });
    game.leaveWorkshop();
    game.start();
    await until(() => {
      expect(state().player.companion?.kind).toBe("butterfly");
    });
  });

  it("opens neither the gear nor the paint pots while the choice at a fork is open", async () => {
    const { game } = setup({}, { ...progressBefore("fork-workshop"), pollen: 50 });
    await openWorkshop(game);
    game.openGear();
    expect(game.info().screen).toBe("workshop");
    game.paint("yellow");
    expect(game.info()).toMatchObject({ sevenColor: "red", progress: { pollen: 50 } });
  });

  it("gives Seven only the silk bomb in a lesson, also when he wears another special weapon", async () => {
    const { game, state } = setup(
      {},
      { ...OWNER, specials: { ...OWNER.specials, worn: ["rocket"] } },
    );
    game.openCampaign();
    await until(() => {
      expect(state().player.special).toBe("rocket");
    });
    game.chooseLevel("toolbox");
    await until(() => {
      expect(state().player).toMatchObject({ special: "silk", spareSpecials: [] });
    });
  });

  it("lets more drops fall with the lucky clover", async () => {
    const dropsWith = async (worn: "clover"[]) => {
      const { game, state } = setup(
        {},
        { ...OWNER, talismans: { owned: ["clover"], worn, places: 1 } },
      );
      game.openCampaign();
      game.start();
      await untilTick(state, 1);
      return dropFactorOf(state());
    };
    expect(await dropsWith(["clover"])).toBeCloseTo((await dropsWith([])) * TALISMAN.clover.drops);
  });

  it("gives more pollen for a won level with the pollen pouch, and says so at its end", async () => {
    const { game } = setup(
      { bot: true, level: 10 },
      { ...OWNER, earned: {}, talismans: { owned: ["pouch"], worn: ["pouch"], places: 1 } },
    );
    game.setImmortal(true);
    game.setTimeFactor(30);
    game.openCampaign();
    game.chooseLevel("first-wings");
    game.start();
    game.start();
    await until(
      () => {
        expect(game.info().screen).toBe("won");
      },
      { timeout: 15000 },
    );
    const { result, progress } = game.info();
    expect(result?.gained).toBeGreaterThan(0);
    expect(result?.pouch).toBe(Math.round((result?.gained ?? 0) * TALISMAN.pouch.extra));
    expect(progress.pollen).toBe(OWNER.pollen + (result?.gained ?? 0) + (result?.pouch ?? 0));
  }, 30000);

  it("starts a test of the campaign with the gear of the address", () => {
    const { game } = setup(
      readOptions("?campaign=queen&core=pierce&steps=2&special=silk&talisman=horn"),
    );
    expect(game.info().progress).toMatchObject({
      ways: { pierce: 2 },
      specials: { owned: ["silk"], worn: ["silk"] },
      talismans: { owned: ["horn"], worn: ["horn"] },
    });
    expect(readOptions("?steps=9")).toMatchObject({ steps: 4 });
    expect(readOptions("?talisman=ring")).not.toHaveProperty("talismans");
  });

  it("gives him all talismans of a list in the address, with a place for each one", () => {
    const { game } = setup(
      readOptions("?campaign=old-vault&talisman=pouch,ring,clover,jelly,pouch"),
    );
    expect(game.info().progress.talismans).toMatchObject({
      owned: ["pouch", "clover", "jelly"],
      worn: ["pouch", "clover", "jelly"],
      places: 3,
    });
  });

  it("keeps the spots in the journey: a checkpoint saves them, and a death starts again from it", async () => {
    const { game, state } = setup(readOptions("?flow=journey"), {
      ...NEW_PROGRESS,
      cleared: ["first-wings", "toolbox"],
      spots: 5,
    });
    game.openCampaign();
    game.start();
    await untilTick(state, 1);
    expect(state().player.spots).toBe(5);
    // Seven loses three spots in the rain and flies on: the next level starts with at least 3, and the checkpoint saves
    // them.
    state().player.spots = 2;
    game.setImmortal(true);
    game.setTimeFactor(40);
    await until(
      () => {
        expect(game.info().level?.id).toBe("workshop");
      },
      { timeout: 15000 },
    );
    expect(game.info().progress.spots).toBe(LEAST_SPOTS);
    expect(state().player.spots).toBe(LEAST_SPOTS);
    // He dies in the next level: the new try starts from the checkpoint.
    game.setImmortal(false);
    state().over = "lost";
    await until(
      () => {
        expect(game.info().screen).toBe("lost");
      },
      { timeout: 10000 },
    );
    expect(game.info().progress.spots).toBe(LEAST_SPOTS);
  });

  it("waits in the journey for the pollen of a mini boss, which falls only when the boss bursts", async () => {
    const { game, state } = setup(readOptions("?campaign=bullet-ant&flow=journey"));
    game.openCampaign();
    game.start();
    await untilTick(state, 1);
    // The boss is dead: its shower still waits for the blast.
    const fight = state();
    fight.enemies = [];
    fight.over = "won";
    fight.showers = [{ x: 0, y: 250, clumps: 12, ticks: 1.8 * TICKS_PER_SECOND }];
    fight.player.x = -700;
    const died = fight.tick;
    // The next level uses the same state: look at the last moment of this one.
    let last = { tick: died, dropped: 0 };
    game.setTimeFactor(10);
    await until(
      () => {
        if (game.info().level?.id === "bullet-ant")
          last = { tick: fight.tick, dropped: fight.dropped };
        expect(game.info().level?.id).toBe("nest-workshop");
      },
      { timeout: 10000 },
    );
    expect(last.dropped).toBe(50);
    // After the blast, Seven has time to collect them.
    expect((last.tick - died) / TICKS_PER_SECOND).toBeGreaterThan(1.8 + 5.5);
  });

  it("starts the campaign with all levels won: the workshops are closed, and Seven has their upgrades", () => {
    const { game } = setup(readOptions("?campaign=all"));
    expect(game.info().progress).toMatchObject({
      cleared: [...LEVEL_IDS],
      upgrades: { strength: 8, magazine: 5 },
      forks: { core: "pierce", barrel: "double", drum: "refill", coat: "chili" },
    });
    game.openCampaign();
    game.chooseLevel("queen-workshop");
    expect(game.info().level?.id).not.toBe("queen-workshop");
    game.chooseLevel("queen");
    expect(game.info().level?.id).not.toBe("queen");
    game.chooseLevel("tunnels");
    expect(game.info().level?.id).toBe("tunnels");
  });

  it("ends the fight with an end boss only after Seven took its heart: he has all his spots again, and the boss is closed", async () => {
    const { game, state } = setup({}, { ...progressBefore("queen"), spots: 3 });
    game.openCampaign();
    game.start();
    await untilTick(state, 1);
    const fight = state();
    expect(fight.round.heart).toBe("heart");
    fight.enemies = [];
    fight.over = "won";
    fight.showers = [{ x: 600, y: 250, clumps: 12, ticks: 30 }];
    fight.player.x = -700;
    const died = fight.tick;
    game.setTimeFactor(20);
    // Much longer than the pollen lies in the field: the heart waits for Seven.
    await untilTick(state, died + 15 * TICKS_PER_SECOND);
    expect(game.info()).toMatchObject({ screen: "playing", hud: { lesson: "heart" } });
    expect(fight.loot.map((piece) => piece.kind)).toEqual(["drop"]);
    const [heart] = fight.loot;
    heart!.x = fight.player.x;
    heart!.y = fight.player.y;
    await until(
      () => {
        expect(game.info().screen).toBe("won");
      },
      { timeout: 10000 },
    );
    expect(game.info().progress.spots).toBe(7);
    // "Play again" does nothing: each boss comes only one time.
    game.again();
    expect(game.info()).toMatchObject({ screen: "won", replayAsked: false });
    game.toMap();
    // Chapter 2 is open: it starts with its fork.
    expect(game.info()).toMatchObject({ screen: "campaign", level: { id: "barrel-workshop" } });
  });

  it("lets a mini boss drop a little heart of one spot: the level waits until Seven took it or it is gone", async () => {
    const win = async (take: boolean) => {
      const { game, state } = setup({}, { ...progressBefore("bullet-ant"), spots: 3 });
      game.openCampaign();
      game.start();
      await untilTick(state, 1);
      const fight = state();
      fight.enemies = [];
      fight.over = "won";
      fight.showers = [{ x: 600, y: 350, clumps: 12, ticks: 30 }];
      fight.player.x = -700;
      const died = fight.tick;
      game.setTimeFactor(20);
      await untilTick(state, died + 5 * TICKS_PER_SECOND);
      const heart = fight.loot.find((piece) => piece.kind === "drop");
      expect(heart).toMatchObject({ drop: "little-heart" });
      expect(game.info()).toMatchObject({ screen: "playing", hud: { lesson: null } });
      if (take) {
        fight.player.x = heart!.x;
        fight.player.y = heart!.y;
      }
      await until(
        () => {
          expect(game.info().screen).toBe("won");
        },
        { timeout: 10000 },
      );
      expect(fight.loot.some((piece) => piece.kind === "drop")).toBe(false);
      return game.info().progress.spots;
    };
    expect(await win(true)).toBe(4);
    expect(await win(false)).toBe(3);
  });

  it("forgets the question of a won level when the player skips the tutorial", () => {
    const { game } = setup(readOptions("?campaign=rain"));
    game.openCampaign();
    game.chooseLevel("toolbox");
    game.start();
    expect(game.info().replayAsked).toBe(true);
    game.skipTutorial();
    expect(game.info()).toMatchObject({ level: { id: "fork-workshop" }, replayAsked: false });
  });

  it("flies on in the journey: a won level is a checkpoint, and Seven leaves the workshop to the next level", async () => {
    const { game, state, view } = setup(readOptions("?flow=journey"), {
      ...NEW_PROGRESS,
      cleared: ["first-wings", "toolbox"],
      pollen: 30,
    });
    game.openCampaign();
    expect(game.info().level?.id).toBe("rain");
    game.start();
    game.setImmortal(true);
    game.setTimeFactor(40);
    // The shower of rain ends: no screen, no map. The workshop comes at once.
    await until(
      () => {
        expect(game.info().level?.id).toBe("workshop");
      },
      { timeout: 15000 },
    );
    expect(game.info().screen).toBe("playing");
    expect(game.info().hud.checkpoint).toBe(1);
    expect(game.info().progress.cleared).toContain("rain");
    // The picture passes softly to the place of the next level (in the tutorial, the same garden).
    expect(view.passTo).toHaveBeenCalledWith("garden", null, false, false);
    // Seven flies to the shop by himself: the workshop opens.
    await until(
      () => {
        expect(game.info().screen).toBe("workshop");
      },
      { timeout: 15000 },
    );
    // There is no choice: he can go at once.
    game.leaveWorkshop();
    // He leaves the shop: the game runs again, and the mini boss comes when the tree is gone.
    expect(game.info().screen).toBe("playing");
    expect(state().player.perched).toBe(false);
    await until(
      () => {
        expect(game.info().level?.id).toBe("mini-boss");
      },
      { timeout: 15000 },
    );
    expect(game.info().screen).toBe("playing");
    expect(game.info().progress.cleared).toContain("workshop");
    expect(state().player.immortal).toBe(true);
  }, 60000);

  it("draws a picture in each second frame of a screen of 120 Hz with the limit 60 (the default), and in each frame without it", () => {
    const { game, view } = setup();
    // The setup screen: the scene shows behind it.
    game.openSetup();
    const run = (count: number) => {
      runFrames(count, 1000 / 120);
    };
    run(2);
    view.draw.mockClear();
    run(12);
    expect(view.draw).toHaveBeenCalledTimes(6);
    game.setFrameLimit("screen");
    view.draw.mockClear();
    run(12);
    expect(view.draw).toHaveBeenCalledTimes(12);
  });

  it("makes the journey a setting: with the flow of one flight, a won level is a checkpoint; level by level, it ends", async () => {
    const progress = { ...NEW_PROGRESS, cleared: ["first-wings", "toolbox"], pollen: 30 };
    const flight = setup({}, progress);
    flight.game.setFlow("journey");
    flight.game.openCampaign();
    flight.game.start();
    flight.game.setImmortal(true);
    flight.game.setTimeFactor(40);
    await until(
      () => {
        expect(flight.game.info().level?.id).toBe("workshop");
      },
      { timeout: 15000 },
    );
    expect(flight.game.info().screen).toBe("playing");
    expect(flight.game.info().hud.checkpoint).toBe(1);
    // The setting back to level by level: the next won level ends with its screen.
    const levels = setup({}, progress);
    levels.game.setFlow("journey");
    levels.game.setFlow("levels");
    levels.game.openCampaign();
    levels.game.start();
    levels.game.setImmortal(true);
    levels.game.setTimeFactor(40);
    await until(
      () => {
        expect(levels.game.info().screen).toBe("won");
      },
      { timeout: 15000 },
    );
    expect(levels.game.info().level?.id).toBe("rain");
  }, 60000);

  it("shows no bar of the way to the goal in a boss fight, also while the boss comes in", async () => {
    const { game, state } = setup(
      {},
      { ...NEW_PROGRESS, cleared: ["first-wings", "toolbox", "rain", "workshop"] },
    );
    game.openCampaign();
    expect(game.info().level?.id).toBe("mini-boss");
    game.start();
    await untilTick(state, 1);
    expect(game.info().hud.boss).toBeNull();
    expect(game.info().hud.progress).toBeNull();
  });

  it("starts the campaign at the level of the address option: the levels before it count as won", () => {
    const { game } = setup(readOptions("?campaign=mini-boss"), {
      ...NEW_PROGRESS,
      cleared: [],
      pollen: 50,
    });
    game.openCampaign();
    expect(game.info().level?.id).toBe("mini-boss");
    expect(game.info().progress.cleared).toEqual(["first-wings", "toolbox", "rain", "workshop"]);
    expect(readOptions("?campaign=moon")).not.toHaveProperty("campaign");
  });

  it("gives Seven the pollen of the address option: the workshop can be tested at once", () => {
    const { game } = setup(readOptions("?campaign=workshop&pollen=60"));
    expect(game.info().progress.pollen).toBe(60);
    expect(readOptions("?pollen=-5").pollen).toBe(0);
    expect(readOptions("?pollen=many")).not.toHaveProperty("pollen");
  });

  it("makes some kinds of enemies tougher in chapter 2, and none in chapter 1", async () => {
    const start = async (level: string) => {
      const { game, state } = setup(readOptions(`?campaign=${level}`));
      game.openCampaign();
      game.start();
      await until(() => {
        expect(state().tick).toBeGreaterThan(0);
      });
      return state().round.tougher;
    };
    expect(await start("forest-edge")).toMatchObject({ ant: 1.5, beetle: 1.5 });
    expect(await start("rain")).toEqual({});
  });

  it("gives the way of the address option to a test start of the campaign: the second way can be tested at once", () => {
    const { game } = setup(readOptions("?campaign=nest-workshop&core=pierce"));
    expect(game.info().progress.forks.core).toBe("pierce");
    expect(setup(readOptions("?core=pierce")).game.info().progress.forks.core).toBe("plain");
  });

  it("keeps the choice at the fork after a reload before Continue", async () => {
    // The player took a way and then reloaded the page: the way is saved, but the fork is not cleared.
    const tutorial = ["first-wings", "toolbox", "rain", "workshop", "mini-boss"];
    const { game, state } = setup(
      {},
      {
        ...NEW_PROGRESS,
        cleared: tutorial,
        pollen: 10,
        forks: { ...NO_FORKS, core: "pierce" },
        ways: { pierce: 1 },
      },
    );
    game.openCampaign();
    expect(game.info().level?.id).toBe("fork-workshop");
    game.start();
    game.setTimeFactor(10);
    await until(
      () => {
        expect(game.info().screen).toBe("workshop");
      },
      { timeout: 5000 },
    );
    game.setTimeFactor(1);
    game.buy("split");
    expect(game.info().progress).toMatchObject({
      pollen: 10,
      forks: { core: "pierce" },
    });
    game.leaveWorkshop();
    expect(state().player.core).toBe("pierce");
    expect(game.info().progress.cleared).toContain("fork-workshop");
  });

  it("shows no level after the last level: start does nothing", () => {
    const { game } = setup({}, { ...NEW_PROGRESS, cleared: [...LEVEL_IDS] });
    game.openCampaign();
    expect(game.info().level).toBeNull();
    game.start();
    expect(game.info().screen).toBe("campaign");
  });

  it("after a lost level, plays the same level again, or goes to the map; the progress stays", async () => {
    const { game, state } = setup(
      { spots: 1 },
      { ...NEW_PROGRESS, cleared: ["first-wings", "toolbox", "rain", "workshop"], pollen: 12 },
    );
    // Seven waits at the bottom and does not shoot: the mini boss hits him soon.
    game.setTimeFactor(30);
    game.openCampaign();
    game.start();
    await until(
      () => {
        expect(game.info().screen).toBe("lost");
      },
      { timeout: 15000 },
    );
    expect(game.info().result).toBeNull();
    expect(game.info().progress).toEqual({
      ...NEW_PROGRESS,
      cleared: ["first-wings", "toolbox", "rain", "workshop"],
      pollen: 12,
    });
    game.again();
    expect(game.info().screen).toBe("playing");
    expect(game.info().level?.id).toBe("mini-boss");
    await until(() => {
      expect(state().tick).toBeLessThan(30);
    });
    game.setTimeFactor(30);
    await until(
      () => {
        expect(game.info().screen).toBe("lost");
      },
      { timeout: 15000 },
    );
    game.toMap();
    expect(game.info().screen).toBe("campaign");
  }, 40000);

  it("goes from the pause back to the map, and the free play gets its scene back", async () => {
    const { game, view, state, user } = setup({ scene: "pond" });
    game.openCampaign();
    game.start();
    await untilTick(state, 5);
    await user.keyboard("{Escape}");
    expect(game.info().screen).toBe("paused");
    game.toMap();
    expect(game.info().screen).toBe("campaign");
    game.back();
    game.openSetup();
    expect(game.info().mode).toBe("free");
    expect(view.setScene).toHaveBeenLastCalledWith("pond");
    // The free play has all weapons, and no bar of the way to the goal.
    expect(game.info().hud.onlyPrimary).toBe(false);
    expect(game.info().hud.progress).toBeNull();
  });
});
