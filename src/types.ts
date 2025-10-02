import { Pool } from "pg";

export const Status = {
  NEW: "NEW",
  PROCESSING: "PROCESSING",
  DONE: "DONE",
  ERROR: "ERROR",
} as const;

export type Status = typeof Status[keyof typeof Status];

export type Task = {
  id: number;
  url: string;
};

export type WorkerConfig = {
  pool: Pool;
  batchSize: number;
  sleepMs: number;
  concurrency: number;
  httpTimeoutMs: number;
}
