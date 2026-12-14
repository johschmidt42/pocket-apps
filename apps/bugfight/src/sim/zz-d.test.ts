import { test } from "vitest";
import { writeFileSync } from "node:fs";
import { WAVES } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { createState } from "./state.ts";
import { step } from "./step.ts";
test("d", () => {
  let out = "";
  const s = createState(1, WAVES.mayflies);
  Object.assign(s.player, { level: 5, barrel: "double" });
  const bot = createBot();
  while (s.over === null && s.tick < 50 * 120) {
    const input = bot(s);
    step(s, input);
    if (s.tick > 40 * 120 && s.tick % 30 === 0) {
      out +=
        `${(s.tick / 120).toFixed(2)} at ${s.player.x.toFixed(0)},${s.player.y.toFixed(0)} fire ${JSON.stringify(input)} seeds ${s.seeds.length} skins ${s.attacks.mayfly.skins.length} ` +
        s.enemies
          .map((e: any) => `${e.state[0]}${e.bright ? "b" : ""}${e.x.toFixed(0)},${e.y.toFixed(0)}`)
          .join(" ") +
        "\n";
    }
  }
  writeFileSync(process.env.D + "/d.txt", out);
});
