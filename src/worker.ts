import { Pool } from "pg";
import { Status, Task, WorkerConfig } from "./types";

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export class Worker {
  private stopped = false;
  private readonly pool: Pool;
  private readonly batchSize: number;
  private readonly sleepMs: number;
  private readonly concurrency: number;
  private readonly httpTimeoutMs: number;

  constructor(cfg: WorkerConfig) {
    this.pool = cfg.pool;
    this.batchSize = cfg.batchSize;
    this.sleepMs = cfg.sleepMs;
    this.concurrency = cfg.concurrency;
    this.httpTimeoutMs = cfg.httpTimeoutMs;
  }

  async start(): Promise<void> {
    console.log(`[worker] started (batch=${this.batchSize}, concurrency=${this.concurrency})`);
    while (!this.stopped) {
      const tasks = await this.claimBatch();
      if (tasks.length === 0) {
        await sleep(this.sleepMs);
        continue;
      }
      await this.processTasksChunked(tasks);
    }
  }

  stop(): void {
    this.stopped = true;
  }

  private async claimBatch(): Promise<Task[]> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const res = await client.query<Task>(`
        WITH cte AS (
          SELECT id
          FROM urls
          WHERE status = $1
          ORDER BY id
          FOR UPDATE SKIP LOCKED
          LIMIT $2
        )
        UPDATE urls u
        SET status = $3
        FROM cte
        WHERE u.id = cte.id
        RETURNING u.id, u.url
        `,
        [Status.NEW, this.batchSize, Status.PROCESSING]
      );
      await client.query("COMMIT");
      return res.rows;
    } catch (e) {
      await client.query("ROLLBACK");
      console.error("[worker] claim failed:", e);
      return [];
    } finally {
      client.release();
    }
  }

  private async processTasksChunked(tasks: Task[]): Promise<void> {
    for (let i = 0; i < tasks.length; i += this.concurrency) {
      const chunk = tasks.slice(i, i + this.concurrency);
      await Promise.allSettled(chunk.map(t => this.handleTask(t)));
    }
  }

  private async handleTask(task: Task): Promise<void> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.httpTimeoutMs);

    try {
      const res = await fetch(task.url, { signal: controller.signal });
      console.log(`[worker] task ${task.id} (${task.url}) - ${res.status}`);
      await this.pool.query(
          "UPDATE urls SET status=$1, http_code=$2 WHERE id=$3 AND status=$4",
          [Status.DONE, res.status, task.id, Status.PROCESSING]
      );
    } catch {
      await this.pool.query(
          "UPDATE urls SET status=$1, http_code=NULL WHERE id=$2 AND status=$3",
          [Status.ERROR, task.id, Status.PROCESSING]
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
