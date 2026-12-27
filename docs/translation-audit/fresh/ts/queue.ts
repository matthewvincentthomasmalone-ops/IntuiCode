import fs from "node:fs/promises";
import path from "node:path";

type Job<T = unknown> = {
  id: string;
  run: () => Promise<T>;
  retries?: number;
};

type Result<T> = { ok: true; value: T } | { ok: false; error: Error };

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function retry<T>(fn: () => Promise<T>, attempts = 3, delay = 200): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      await sleep(delay * 2 ** i);
    }
  }
  throw lastError;
}

export async function runAll<T>(jobs: Job<T>[], limit = 4): Promise<Result<T>[]> {
  const results: Result<T>[] = [];
  const pending = [...jobs];

  const worker = async () => {
    while (pending.length > 0) {
      const job = pending.shift();
      if (!job) break;
      try {
        const value = await retry(job.run, job.retries);
        results.push({ ok: true, value });
      } catch (err) {
        results.push({ ok: false, error: err instanceof Error ? err : new Error(String(err)) });
      }
    }
  };

  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

export async function readConfig<T extends object>(file: string, defaults: T): Promise<T> {
  try {
    const text = await fs.readFile(path.join(process.cwd(), file), "utf8");
    return { ...defaults, ...(JSON.parse(text) as Partial<T>) };
  } catch {
    return defaults;
  }
}

export function groupBy<T, K extends string>(items: T[], key: (item: T) => K): Record<K, T[]> {
  return items.reduce((groups, item) => {
    const k = key(item);
    (groups[k] ??= []).push(item);
    return groups;
  }, {} as Record<K, T[]>);
}
