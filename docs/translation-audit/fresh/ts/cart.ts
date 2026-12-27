import { EventEmitter } from "events";
import type { Currency, Product } from "./catalog";

export interface CartLine {
  product: Product;
  quantity: number;
  note?: string;
}

export type Discount =
  | { kind: "percent"; value: number }
  | { kind: "fixed"; amount: number; currency: Currency };

type Listener<T> = (payload: T) => void;

const MAX_QUANTITY = 99;
const rates: Record<Currency, number> = { AUD: 1, USD: 0.66, EUR: 0.61 };

export class Cart {
  private lines = new Map<string, CartLine>();
  private readonly events = new EventEmitter();
  private discount?: Discount;

  constructor(public readonly currency: Currency = "AUD") {}

  add(product: Product, quantity = 1): void {
    const existing = this.lines.get(product.id);
    const next = Math.min((existing?.quantity ?? 0) + quantity, MAX_QUANTITY);
    this.lines.set(product.id, { ...existing, product, quantity: next });
    this.events.emit("change", this.total);
  }

  remove(id: string): boolean {
    const removed = this.lines.delete(id);
    if (removed) {
      this.events.emit("change", this.total);
    }
    return removed;
  }

  onChange(listener: Listener<number>): () => void {
    this.events.on("change", listener);
    return () => this.events.off("change", listener);
  }

  get subtotal(): number {
    return [...this.lines.values()].reduce((sum, line) => sum + line.product.price * line.quantity, 0);
  }

  get total(): number {
    if (!this.discount) return this.subtotal;
    switch (this.discount.kind) {
      case "percent":
        return this.subtotal * (1 - this.discount.value / 100);
      case "fixed":
        return Math.max(0, this.subtotal - this.discount.amount);
    }
  }
}

export function convert(amount: number, from: Currency, to: Currency): number {
  return Math.round((amount / rates[from]) * rates[to] * 100) / 100;
}
