import "dotenv/config";
import { pool, closePool } from "./db";
import { Worker } from "./worker";

const worker = new Worker({
  pool,
  batchSize: Number(process.env.BATCH_SIZE) || 50,
  sleepMs: Number(process.env.SLEEP_MS) || 3000,
  concurrency: Number(process.env.CONCURRENCY) || 10,
  httpTimeoutMs: Number(process.env.HTTP_TIMEOUT_MS) || 10000,
});

let shuttingDown = false;

async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[main] ${signal} received, shutting down...`);
  try {
    worker.stop();
    await closePool();
    console.log("[main] pool closed");
  } catch (e) {
    console.error("[main] close error:", e);
  }
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

(async () => {
  try {
    await worker.start();
  } catch (e) {
    console.error("[main] fatal error:", e);
    await shutdown("ERROR");
  }
})();
