import { createContext, useCallback, useContext, useMemo, useState } from "react";

// 분석 히스토리: 내가 검색한 문장을 브라우저(localStorage)에 저장한다. 처음엔 비어 있다.
const STORAGE_KEY = "jettae.searchHistory";
const MAX_ITEMS = 8;

const SearchHistoryContext = createContext(null);

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function SearchHistoryProvider({ children }) {
  const [history, setHistory] = useState(load);

  const addHistory = useCallback((query) => {
    setHistory((prev) => {
      const next = [query, ...prev.filter((q) => q !== query)].slice(0, MAX_ITEMS);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo(() => ({ history, addHistory }), [history, addHistory]);

  return <SearchHistoryContext.Provider value={value}>{children}</SearchHistoryContext.Provider>;
}

export function useSearchHistory() {
  const ctx = useContext(SearchHistoryContext);
  if (!ctx) throw new Error("useSearchHistory는 SearchHistoryProvider 안에서만 쓸 수 있어요");
  return ctx;
}
