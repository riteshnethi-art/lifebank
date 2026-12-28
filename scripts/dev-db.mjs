import fs from "node:fs";
import EmbeddedPostgres from "embedded-postgres";

const dataDir = new URL("../.pgdata", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const port = Number(process.env.LIFE_BANK_DB_PORT || 5433);
const database = process.env.LIFE_BANK_DB_NAME || "lifebank_db";

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: "postgres",
  password: "postgres",
  port,
  persistent: true,
  autoRehydrateSymlinks: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  onLog: (message) => console.log("[pg]", String(message).trim()),
  onError: (error) => console.error("[pg]", error),
});

const initialised = fs.existsSync(`${dataDir}/PG_VERSION`);

if (!initialised) {
  console.log("Initialising Postgres cluster in", dataDir);
  await pg.initialise();
}

await pg.start();
console.log(`Postgres is running on 127.0.0.1:${port}`);

try {
  await pg.createDatabase(database);
  console.log(`Created database ${database}`);
} catch (error) {
  const message = String(error?.message ?? error);
  if (/already exists/i.test(message)) {
    console.log(`Database ${database} already exists`);
  } else {
    throw error;
  }
}

console.log("Ready. Press Ctrl+C to stop.");

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  console.log("Stopping Postgres...");
  try {
    await pg.stop();
  } finally {
    process.exit(0);
  }
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
process.stdin.resume();
