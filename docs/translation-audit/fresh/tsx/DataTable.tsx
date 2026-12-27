import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

type SortDirection = "asc" | "desc";

interface Column<T> {
  key: keyof T;
  header: string;
  render?: (row: T) => ReactNode;
  sortable?: boolean;
}

interface DataTableProps<T> {
  rows: T[];
  columns: Column<T>[];
  pageSize?: number;
  onRowClick?: (row: T) => void;
}

export function DataTable<T extends { id: string }>({ rows, columns, pageSize = 10, onRowClick }: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<keyof T | null>(null);
  const [direction, setDirection] = useState<SortDirection>("asc");
  const [page, setPage] = useState(0);

  const sorted = useMemo(() => {
    if (!sortKey) return rows;
    return [...rows].sort((a, b) => {
      const order = String(a[sortKey]).localeCompare(String(b[sortKey]));
      return direction === "asc" ? order : -order;
    });
  }, [rows, sortKey, direction]);

  const pages = Math.ceil(sorted.length / pageSize);
  const visible = sorted.slice(page * pageSize, (page + 1) * pageSize);

  const toggleSort = (key: keyof T) => {
    if (key === sortKey) {
      setDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setDirection("asc");
    }
  };

  return (
    <div className="rounded-lg border">
      <table className="w-full text-sm">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={String(col.key)} className="p-2 text-left">
                <button onClick={() => toggleSort(col.key)} disabled={!col.sortable}>
                  {col.header}
                  {sortKey === col.key && (direction === "asc" ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map((row) => (
            <tr key={row.id} className={cn("border-t", onRowClick && "cursor-pointer")} onClick={() => onRowClick?.(row)}>
              {columns.map((col) => (
                <td key={String(col.key)} className="p-2">
                  {col.render ? col.render(row) : String(row[col.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Page {page + 1} of {pages}
      </p>
    </div>
  );
}
