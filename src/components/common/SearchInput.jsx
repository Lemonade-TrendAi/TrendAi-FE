import { useEffect, useState } from "react";
import searchIcon from "@/assets/icons/search.svg";
import arrowIcon from "@/assets/icons/arrow-right.svg";
import { normalize } from "@/utils/keywordMatch";
import { loadSupportedKeywords } from "@/utils/supportedProducts";

const MAX_SUGGESTIONS = 6;

function isMatch(name, q) {
  return name.includes(q) || (q.length >= 2 && q.includes(name));
}

// 둥근 검색창 + 오른쪽 초록 화살표 버튼 + 지원 상품 자동완성 드롭다운
export default function SearchInput({ value, onChange, onSubmit, placeholder, className = "", large = false }) {
  const [products, setProducts] = useState([]);
  const [focused, setFocused] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const [dismissed, setDismissed] = useState(false); // 자동완성에서 고른 뒤, 다시 타이핑하기 전까지는 목록을 닫아둔다
  const [selectedName, setSelectedName] = useState(null); // 마지막으로 고른 상품명. 문장에 그대로 남아있으면 목록을 계속 닫아둔다

  useEffect(() => {
    loadSupportedKeywords()
      .then(setProducts)
      .catch(() => setProducts([])); // 실패해도 자동완성만 조용히 없어지고, 검색 자체는 그대로 동작
  }, []);

  const q = normalize(value ?? "");
  const suggestions = q
    ? products
        .filter((p) => [p.name, ...(p.aliases ?? [])].some((n) => isMatch(normalize(n), q)))
        .slice(0, MAX_SUGGESTIONS)
    : [];
  const open = focused && !dismissed && suggestions.length > 0;

  // 상세 페이지로 바로 넘어가지 않고, 검색어만 그 상품명으로 채운다 (뒤에 "~1688에서 사고 싶어" 같은
  // 말을 계속 입력할 수 있어야 해서 제출/이동은 하지 않는다). 이미 문장에 그 상품명이 들어 있으면
  // (뒤에 다른 말을 이어 쓴 상태) 값은 그대로 두고 목록만 닫는다.
  const select = (p) => {
    if (!q.includes(normalize(p.name))) onChange(p.name);
    setSelectedName(p.name);
    setHighlighted(-1);
    setDismissed(true);
  };

  return (
    <div className={`relative ${className}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (open && highlighted >= 0) select(suggestions[highlighted]);
          else onSubmit?.(value);
        }}
        className={
          large
            ? "flex h-[68px] items-center gap-4 rounded-full bg-surface pr-2 pl-7 shadow-[0_2px_20px_rgba(0,0,0,0.08)] ring-1 ring-black/5 transition-all duration-300 hover:shadow-[0_6px_30px_rgba(0,0,0,0.12)] focus-within:shadow-[0_8px_40px_rgba(0,0,0,0.16)] focus-within:ring-2 focus-within:ring-ink-1"
            : "flex h-[52px] items-center gap-3 rounded-[28px] border border-border bg-surface pr-[5px] pl-[19px]"
        }
      >
        <img src={searchIcon} alt="" className={large ? "size-6 shrink-0 opacity-60" : "size-5 shrink-0"} />
        <input
          type="text"
          value={value}
          onChange={(e) => {
            const next = e.target.value;
            onChange(next);
            setHighlighted(-1);
            // 이미 골라서 문장에 넣어둔 상품명이 그대로 남아있는 동안은 계속 닫아두고,
            // 그 부분을 지우거나 바꾸면 다시 열리게 한다
            setDismissed(selectedName != null && normalize(next).includes(normalize(selectedName)));
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (!open) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setHighlighted((i) => Math.min(i + 1, suggestions.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHighlighted((i) => Math.max(i - 1, -1));
            } else if (e.key === "Escape") {
              e.target.blur();
            }
          }}
          placeholder={placeholder}
          aria-label="검색어"
          aria-expanded={open}
          role="combobox"
          aria-autocomplete="list"
          className={`min-w-0 flex-1 bg-transparent text-ink-1 outline-none placeholder:text-ink-6 ${large ? "text-lg" : "text-sm leading-[21px]"}`}
        />
        <button
          type="submit"
          aria-label="검색 실행"
          className={`flex shrink-0 cursor-pointer items-center justify-center ${large ? "size-[52px] rounded-full bg-[#1c1c1e] hover:bg-black" : "size-10 rounded-[20px] bg-primary"}`}
        >
          <img src={arrowIcon} alt="" className="size-5" />
        </button>
      </form>

      {open && (
        <ul
          role="listbox"
          className={`absolute top-full left-0 z-20 mt-2 w-full border-border bg-surface py-2 text-left shadow-[0px_10px_30px_rgba(0,0,0,0.08)] ${large ? "rounded-3xl" : "rounded-2xl border"}`}
        >
          {suggestions.map((p, i) => (
            <li key={p.keywordId} role="option" aria-selected={i === highlighted}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => select(p)}
                className={`flex w-full cursor-pointer items-center px-5 py-2.5 text-left text-sm leading-[21px] text-ink-2 ${
                  i === highlighted ? "bg-bg" : "hover:bg-bg"
                }`}
              >
                {p.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
