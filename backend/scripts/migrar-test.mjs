import { execFileSync } from "node:child_process";

const url = process.env.TEST_DATABASE_URL;
if (!url || !new URL(url).pathname.endsWith("_test") || url === process.env.DATABASE_URL) {
  throw new Error("Usa una base TEST_DATABASE_URL independiente con sufijo _test.");
}

execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
  env: { ...process.env, DATABASE_URL: url },
  stdio: "inherit",
});
