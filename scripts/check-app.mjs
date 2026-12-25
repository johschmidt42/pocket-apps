// Checks one app: `pnpm check:app <app>`. It takes much less time than `pnpm check:all`.
// Use it for a change in only one app. A change in packages/, launcher/ or the config of the
// repository can break each app: use `pnpm check:all` for it.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { listApps, ROOT_DIR } from "../packages/vite-config/index.js";

const name = process.argv[2] ?? "";
const names = listApps().map((app) => app.name);
if (!names.includes(name)) {
  console.error(`Use: pnpm check:app <app>\nApps: ${names.toSorted().join(", ")}`);
  process.exit(1);
}

const appDir = `apps/${name}`;
const spec = `e2e/${name}.spec.ts`;
const specs = existsSync(join(ROOT_DIR, spec)) ? [spec] : [];

/**
 * Runs a tool of the repository. It stops the check if the tool fails.
 *
 * @param {string[]} args
 */
function pnpm(...args) {
  console.log(`\n> pnpm ${args.join(" ")}`);
  const { status } = spawnSync("pnpm", args, {
    cwd: ROOT_DIR,
    stdio: "inherit",
    env: { ...process.env, NODE_OPTIONS: "--max-old-space-size=8192" },
  });
  if (status !== 0) process.exit(status ?? 1);
}

pnpm("--filter", name, "typecheck");
pnpm("exec", "tsc", "--noEmit", "-p", "e2e/tsconfig.json");
pnpm("exec", "eslint", appDir, ...specs);
pnpm("exec", "prettier", "--check", appDir, ...specs);
// The limits for the data shape and the migrations stay. The general limits are for the code of all
// apps together: the CI checks them. Here, the table only shows the coverage of the app.
pnpm(
  ...["exec", "vitest", "run", `${appDir}/`, "--coverage", `--coverage.include=${appDir}/src/**`],
  ...["lines", "functions", "branches", "statements"].map(
    (kind) => `--coverage.thresholds.${kind}=0`,
  ),
);
pnpm("--filter", name, "--filter", "./launcher", "build");
pnpm("exec", "node", "scripts/build-release.mjs", name);
// The browser test of the app, and its part of the tests that run for every app.
pnpm(
  "exec",
  "playwright",
  "test",
  ...specs,
  "e2e/all-apps.spec.ts",
  "e2e/pwa.spec.ts",
  "--grep",
  `(^| )${name}(\\.spec\\.ts)? `,
);
