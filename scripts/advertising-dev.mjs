import { spawn } from "node:child_process";
const database =
  process.env.DATABASE_URL ||
  "postgresql://journal_test@127.0.0.1:55457/journal_advertising_dev_test";
const parsed = new URL(database);
if (
  !["localhost", "127.0.0.1"].includes(parsed.hostname) ||
  !parsed.pathname.endsWith("_test")
)
  throw new Error(
    "Advertising review requires a disposable localhost _test database.",
  );
const child = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "dev",
    "--hostname",
    "127.0.0.1",
    "--port",
    process.env.PORT || "3110",
  ],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      NODE_ENV: "development",
      DATABASE_URL: database,
      ADMIN_PASSWORD:
        process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review",
      JOURNAL_LOCAL_MEDIA_DIR:
        process.env.JOURNAL_LOCAL_MEDIA_DIR || "/tmp/journal-local-media",
      JOURNAL_DIST_DIR: ".next-advertising-design",
    },
  },
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code || 0));
