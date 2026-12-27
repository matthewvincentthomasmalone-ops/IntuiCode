import axios, { type AxiosInstance } from "axios";
import type { Task, User } from "./models";
import * as fs from "node:fs/promises";

const BASE_URL = process.env.API_URL ?? "http://localhost:3000";
const RETRIES = 3 as const;

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

const client: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 5000,
});

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  if (!res.ok) {
    throw new ApiError(res.status, await res.text());
  }
  return (await res.json()) as T;
}

export const getTasks = (page = 1): Promise<Task[]> => request<Task[]>(`/tasks?page=${page}`);

export async function createTask(task: Omit<Task, "id">): Promise<Task> {
  const { data } = await client.post<Task>("/tasks", task);
  return data;
}

export async function loadAll(ids: string[]): Promise<User[]> {
  const users = await Promise.all(ids.map((id) => request<User>(`/users/${id}`)));
  return users.filter((u): u is User => Boolean(u)).sort((a, b) => a.name.localeCompare(b.name));
}

export async function backup(file: string): Promise<void> {
  for (let attempt = 0; attempt < RETRIES; attempt++) {
    try {
      const tasks = await getTasks();
      await fs.writeFile(file, JSON.stringify(tasks, null, 2));
      return;
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        console.warn("Nothing to back up");
        return;
      }
      if (attempt === RETRIES - 1) throw err;
    }
  }
}
