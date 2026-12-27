import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { ReactNode } from "react";
import styles from "./Shop.module.css";

interface Product {
  id: number;
  name: string;
  price: number;
  image?: string;
}

type Action = { type: "add"; product: Product } | { type: "remove"; id: number } | { type: "clear" };

function cartReducer(state: Product[], action: Action): Product[] {
  switch (action.type) {
    case "add":
      return [...state, action.product];
    case "remove":
      return state.filter((p) => p.id !== action.id);
    default:
      return [];
  }
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.panel}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

const ProductCard: React.FC<{ product: Product; onAdd: (p: Product) => void }> = ({ product, onAdd }) => (
  <li className="card">
    <img src={product.image ?? "/placeholder.png"} alt={product.name} />
    <strong>{product.name}</strong>
    <span style={{ color: "green", fontWeight: 600 }}>£{product.price.toFixed(2)}</span>
    <button onClick={() => onAdd(product)}>Add</button>
  </li>
);

export default function Shop() {
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [cart, dispatch] = useReducer(cartReducer, []);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/products", { signal: controller.signal })
      .then((res) => res.json())
      .then((data: Product[]) => setProducts(data))
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  const visible = useMemo(
    () => products.filter((p) => p.name.toLowerCase().includes(query.toLowerCase())),
    [products, query]
  );
  const total = cart.reduce((sum, p) => sum + p.price, 0);
  const add = useCallback((product: Product) => dispatch({ type: "add", product }), []);

  if (loading) return <p>Loading...</p>;

  return (
    <main>
      <input
        ref={searchRef}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search products"
      />
      <Panel title="Products">
        <ul>
          {visible.map((p) => (
            <ProductCard key={p.id} product={p} onAdd={add} />
          ))}
        </ul>
        {visible.length === 0 && <p>No matches for "{query}"</p>}
      </Panel>
      <Panel title={`Cart (${cart.length})`}>
        {cart.length > 0 ? (
          <>
            <p>Total: £{total.toFixed(2)}</p>
            <button onClick={() => dispatch({ type: "clear" })} disabled={!cart.length}>Clear</button>
          </>
        ) : (
          <p>Your cart is empty.</p>
        )}
      </Panel>
    </main>
  );
}
