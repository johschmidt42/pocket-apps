import { test } from "vitest";
import { waveOfHazard, type Hazard } from "../../content/campaign.ts";
import { createBot } from "../bot.ts";
import { NO_INPUT, type Input } from "../input.ts";
import { createState, type GameState } from "../state.ts";
import { step } from "../step.ts";
import { appendFileSync } from "node:fs";
const log = (...a: unknown[]) =>
  appendFileSync(
    "/private/tmp/claude-501/s/623311774171/scratchpad/ch4/weather/bal.txt",
    a.join(" ") + "\n",
  );
const GUNS = {
  chiliD: { level: 5, barrel: "double", core: "chili" },
  resinL: { level: 5, barrel: "long", core: "resin" },
  pierce: { level: 5, barrel: "double", core: "pierce" },
} as const;
function run(h: string, seed: number, gun: object, bot: (s: GameState) => Input) {
  const s = createState(seed, waveOfHazard(h as Exclude<Hazard, "rain">), { budget: 100 });
  Object.assign(s.player, { weapon: "seeds", primary: "seeds", hasGas: false, ...gun });
  const n: Record<string, number> = {};
  const hits: string[] = [];
  while (s.over === null && s.tick < 100 * 120) {
    const ev = step(s, bot(s));
    for (const e of ev) {
      n[e.type] = (n[e.type] ?? 0) + 1;
      if (e.type === "player-hit") hits.push((s.tick / 120).toFixed(1));
    }
  }
  return { s, n, hits };
}
for (const h of (process.env.HZ ?? "frog,storm").split(","))
  test(
    h,
    () => {
      for (const [name, gun] of Object.entries(GUNS)) {
        const out: string[] = [];
        for (let seed = 1; seed <= Number(process.env.N ?? 6); seed++) {
          const { s, hits } = run(h, seed, gun, createBot());
          out.push(
            `${s.over}:${s.player.spots}sp/${s.score}p@${(s.tick / 120).toFixed(0)}[${hits.join(" ")}]`,
          );
        }
        log(h, name, "\n " + out.join("\n "));
      }
      const idle = run(h, 1, GUNS.chiliD, () => NO_INPUT);
      log(
        "idle",
        idle.s.over,
        idle.s.player.spots,
        (idle.s.tick / 120).toFixed(1),
        idle.hits.join(" "),
      );
      const fire = run(h, 1, GUNS.chiliD, () => ({ ...NO_INPUT, fire: true }));
      log(
        "idle fire",
        fire.s.over,
        fire.s.player.spots,
        (fire.s.tick / 120).toFixed(1),
        fire.s.score,
        fire.hits.join(" "),
      );
      log(JSON.stringify(run(h, 1, GUNS.chiliD, createBot()).n));
    },
    300000,
  );
