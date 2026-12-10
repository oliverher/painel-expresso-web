import { useMemo, useState, useCallback } from "react";
import { ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";

export type SortDir = "asc" | "desc" | null;

export function useSort<T>(items: T[], accessors: Record<string, (row: T) => unknown>) {
  const [key, setKey] = useState<string | null>(null);
  const [dir, setDir] = useState<SortDir>(null);

  const onSort = useCallback((k: string) => {
    setKey((prevKey) => {
      if (prevKey !== k) {
        setDir("asc");
        return k;
      }
      setDir((prevDir) => {
        if (prevDir === "asc") return "desc";
        if (prevDir === "desc") return null;
        return "asc";
      });
      return k;
    });
  }, []);

  const sorted = useMemo(() => {
    if (!key || !dir) return items;
    const acc = accessors[key];
    if (!acc) return items;
    const mul = dir === "asc" ? 1 : -1;
    return [...items].sort((a, b) => {
      const va = acc(a);
      const vb = acc(b);
      // nulls last
      const an = va == null || (typeof va === "number" && !isFinite(va));
      const bn = vb == null || (typeof vb === "number" && !isFinite(vb));
      if (an && bn) return 0;
      if (an) return 1;
      if (bn) return -1;
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * mul;
      return (
        String(va).localeCompare(String(vb), "pt-BR", { numeric: true, sensitivity: "base" }) * mul
      );
    });
  }, [items, key, dir, accessors]);

  return { sorted, key, dir, onSort };
}

export function SortHeader({
  label,
  sortKey,
  activeKey,
  dir,
  onSort,
  className,
}: {
  label: React.ReactNode;
  sortKey: string;
  activeKey: string | null;
  dir: SortDir;
  onSort: (k: string) => void;
  className?: string;
}) {
  const active = activeKey === sortKey && dir;
  const Icon = active === "asc" ? ArrowUp : active === "desc" ? ArrowDown : ArrowUpDown;
  return (
    <th className={`py-2 pr-3 ${className ?? ""}`}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="inline-flex items-center gap-1 text-left uppercase tracking-wide hover:text-foreground transition"
      >
        <span>{label}</span>
        <Icon className={`h-3 w-3 ${active ? "text-primary" : "opacity-50"}`} />
      </button>
    </th>
  );
}
