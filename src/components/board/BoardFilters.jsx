import { useEffect, useRef, useState } from "react";
import { ALL_CATEGORY, JUDGMENT_FILTERS, SORT_OPTIONS } from "@/constants/board";

// 판단 필터 + 정렬 드롭다운 + 카테고리 필터
export default function BoardFilters({
  judgment,
  onJudgment,
  sortKey,
  onSort,
  categories,
  category,
  onCategory,
  showSort = true,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // 메뉴 밖을 누르거나 Esc를 누르면 닫는다
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e) => !menuRef.current?.contains(e.target) && setMenuOpen(false);
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const sortLabel = SORT_OPTIONS.find((o) => o.key === sortKey)?.label;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-y-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="판단 필터">
          {JUDGMENT_FILTERS.map(({ key, label, activeClassName }) => {
            const active = judgment === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onJudgment(key)}
                aria-pressed={active}
                className={`flex h-10 w-auto shrink-0 cursor-pointer items-center justify-center rounded-lg px-3 text-center text-[13px] leading-5 whitespace-nowrap md:w-[120px] md:justify-start md:px-2.5 md:text-left ${
                  active ? `font-bold ${activeClassName}` : "bg-surface font-medium text-bd-faint hover:bg-bd-field transition-colors"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {showSort && (
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
              className="flex h-[47px] w-[270px] cursor-pointer items-center justify-between gap-4 rounded-lg border border-bd-line bg-surface p-2.5 text-left whitespace-nowrap"
            >
              <span className="text-[13px] leading-5 font-medium text-bd-sub">{sortLabel}</span>
              <svg
                viewBox="0 0 16 16"
                className={`size-4 shrink-0 text-bd-faint transition-transform ${menuOpen ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6l4 4 4-4" />
              </svg>
            </button>
            {menuOpen && (
              <ul
                role="listbox"
                className="absolute top-full right-0 z-20 mt-1.5 w-[300px] rounded-[10px] border border-bd-line bg-surface px-[7px] py-[11px] shadow-[0px_5px_20px_rgba(13,26,51,0.12)]"
              >
                {SORT_OPTIONS.map(({ key, label }) => (
                  <li key={key} role="option" aria-selected={key === sortKey}>
                    <button
                      type="button"
                      onClick={() => {
                        onSort(key);
                        setMenuOpen(false);
                      }}
                      className={`h-11 w-full cursor-pointer rounded-md px-3 text-left text-[13px] leading-5 font-medium text-bd-sub hover:bg-bd-field ${
                        key === sortKey ? "bg-bd-field font-bold" : ""
                      }`}
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs leading-[19px] font-medium text-bd-faint">카테고리</span>
        {[ALL_CATEGORY, ...categories].map((name) => {
          const active = category === name;
          return (
            <button
              key={name}
              type="button"
              onClick={() => onCategory(name)}
              aria-pressed={active}
              className={`cursor-pointer rounded-md p-2 text-xs leading-[19px] whitespace-nowrap ${
                active ? "bg-bd-brand-soft font-bold text-bd-brand-ink" : "bg-surface text-bd-faint hover:bg-bd-field transition-colors"
              }`}
            >
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
