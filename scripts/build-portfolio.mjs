// Build separately so the local app keeps reading the freshly checked dataset.
import { cpSync, mkdirSync, mkdtempSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
mkdirSync(".work", { recursive: true });
const root = mkdtempSync(path.resolve(".work", "portfolio-"));
for (const name of [
  "app",
  "public",
  "data/snapshot.json",
  "package.json",
  "tsconfig.json",
  "next.config.mjs",
  "postcss.config.mjs",
]) {
  cpSync(name, path.join(root, name), { recursive: true });
}
const result = spawnSync(
  process.execPath,
  [path.resolve("node_modules/next/dist/bin/next"), "build", "--webpack"],
  {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, SAKA_PORTFOLIO: "1" },
  },
);
if (result.status !== 0) process.exit(result.status ?? 1);
console.log("Static dashboard:", path.join(root, "out"));
