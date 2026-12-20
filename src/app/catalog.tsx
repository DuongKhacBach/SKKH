import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  SlidersHorizontal,
} from "lucide-react";
import type { DivingSignal } from "../types/signal";

export const makeCategories = (data: DivingSignal[]) =>
  Array.from(new Set(data.map((s) => s.subGroup)), (name) => {
    const entries = data.filter((s) => s.subGroup === name);
    return {
      name,
      id: entries[0].id,
      group: entries[0].group,
      count: entries.length,
    };
  });
export function CategoryFilter({
  categories,
  group,
  title,
  selected,
  onChange,
}: {
  categories: ReturnType<typeof makeCategories>;
  group: string;
  title: string;
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  const [open, toggle] = useState(false);
  return (
    <div className={open ? "side expanded" : "side"}>
      <button
        className="summary"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <SlidersHorizontal />
        Danh mục con {selected.length > 0 && <code>({selected.length})</code>}
        <ChevronDown />
      </button>
      <div className="categoryBody">
        <div className="filterTitle">
          <h2>{title}</h2>
          {selected.length > 0 && (
            <button onClick={() => onChange([])}>Xóa bộ lọc</button>
          )}
        </div>
        {categories
          .filter((c) => !group || c.group === group)
          .map((c) => (
            <label key={c.id}>
              <input
                type="checkbox"
                checked={selected.includes(c.id)}
                onChange={(e) =>
                  onChange(
                    e.target.checked
                      ? [...selected, c.id]
                      : selected.filter((id) => id !== c.id),
                  )
                }
              />
              <span>{c.name}</span>
              <small>({c.count})</small>
            </label>
          ))}
      </div>
    </div>
  );
}
export function PageSize({
  size,
  onSize,
}: {
  size: number;
  onSize: (n: number) => void;
}) {
  return (
    <select
      aria-label="Số ký hiệu mỗi trang"
      value={size}
      onChange={(e) => onSize(Number(e.target.value))}
    >
      <option value={9}>9 / trang</option>
      <option value={12}>12 / trang</option>
      <option value={0}>Tất cả</option>
    </select>
  );
}
export function Pagination({
  position,
  total,
  page,
  size,
  onPage,
  onSize,
}: {
  position: "top" | "bottom";
  total: number;
  page: number;
  size: number;
  onPage: (p: number) => void;
  onSize: (n: number) => void;
}) {
  const limit = size || total || 1;
  const pages = Math.ceil(total / limit);
  if (pages <= 1) return null;
  return (
    <div className={"paging " + position}>
      <div>
        <span>
          Hiển thị {(page - 1) * limit + 1}–{Math.min(page * limit, total)}{" "}
          trong tổng số {total} ký hiệu
        </span>
        <PageSize size={size} onSize={onSize} />
      </div>
      <section
        aria-label={
          position === "top"
            ? "Phân trang đầu danh sách"
            : "Phân trang cuối danh sách"
        }
      >
        <button disabled={page === 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft />
          Trước
        </button>
        {Array.from({ length: pages }, (_, i) => (
          <button
            key={i}
            aria-current={page === i + 1 ? "page" : undefined}
            onClick={() => onPage(i + 1)}
          >
            {i + 1}
          </button>
        ))}
        <button disabled={page === pages} onClick={() => onPage(page + 1)}>
          Sau
          <ChevronRight />
        </button>
      </section>
    </div>
  );
}
