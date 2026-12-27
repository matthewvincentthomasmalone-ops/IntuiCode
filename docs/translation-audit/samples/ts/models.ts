export type Status = "todo" | "doing" | "done";

export interface Task {
  readonly id: number;
  title: string;
  status: Status;
  tags?: string[];
  assignee: User | null;
  meta: Record<string, unknown>;
}

export interface User {
  id: string;
  name: string;
  email?: string;
}

export interface Admin extends User {
  permissions: Set<string>;
}

export enum Priority {
  Low,
  Medium = 5,
  High = "high",
}

type TaskUpdate = Partial<Omit<Task, "id">>;
type Handler<T> = (value: T, index?: number) => void;
type Result<T> = { ok: true; value: T } | { ok: false; error: string };
type Keys = keyof Task;

export class TaskStore {
  private tasks: Map<number, Task> = new Map();
  private static nextId = 1;

  constructor(private readonly owner: User, public limit: number = 100) {}

  add(title: string, status: Status = "todo"): Task {
    if (this.tasks.size >= this.limit) {
      throw new RangeError("Too many tasks");
    }
    const task: Task = { id: TaskStore.nextId++, title, status, assignee: this.owner, meta: {} };
    this.tasks.set(task.id, task);
    return task;
  }

  update(id: number, changes: TaskUpdate): Result<Task> {
    const task = this.tasks.get(id);
    if (!task) return { ok: false, error: `No task ${id}` };
    const updated = { ...task, ...changes };
    this.tasks.set(id, updated);
    return { ok: true, value: updated };
  }

  get all(): Task[] {
    return Array.from(this.tasks.values());
  }

  forEach(handler: Handler<Task>): void {
    this.all.forEach((task, i) => handler(task, i));
  }
}

export function groupBy<T, K extends string>(items: T[], key: (item: T) => K): Record<K, T[]> {
  return items.reduce((acc, item) => {
    const k = key(item);
    (acc[k] ||= []).push(item);
    return acc;
  }, {} as Record<K, T[]>);
}

export const isUser = (value: unknown): value is User =>
  typeof value === "object" && value !== null && "id" in value;
