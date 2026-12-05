import { useCallback, useState } from "react";
import { MAX_CANDIDATES } from "@/utils/boardRules";
import { SUPPORTED_KEYWORD_IDS } from "@/utils/supportedProducts";

// 후보 상품 목록(keywordId). 백엔드에 보드 저장 API가 없어서 브라우저(localStorage)에 저장한다.
const STORAGE_KEY = "jettae.boardCandidates";
const DEFAULT_IDS = [1, 2, 3, 4, 5, 6];

function normalize(list) {
  return [...new Set(list.filter((id) => Number.isInteger(id) && SUPPORTED_KEYWORD_IDS.includes(id)))].slice(
    0,
    MAX_CANDIDATES,
  );
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(saved)) return DEFAULT_IDS;
    const next = normalize(saved);
    // 지원 안 하는 id가 걸러졌으면 localStorage도 바로 정리해서 다음에 안 걸리게 한다
    if (next.length !== saved.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return DEFAULT_IDS;
  }
}

export default function useCandidates() {
  const [ids, setIds] = useState(load);

  // 항상 최대 10개까지만 저장한다
  const setAll = useCallback((list) => {
    const next = normalize(list);
    setIds(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const remove = useCallback(
    (id) => setAll(ids.filter((x) => x !== id)),
    [ids, setAll],
  );

  // 있으면 빼고, 없으면 넣는다. 가득 찬 상태에서 넣으려 하면 넣지 않고 false를 돌려준다.
  const toggle = useCallback(
    (id) => {
      if (ids.includes(id)) {
        setAll(ids.filter((x) => x !== id));
        return true;
      }
      if (ids.length >= MAX_CANDIDATES) return false;
      setAll([...ids, id]);
      return true;
    },
    [ids, setAll],
  );

  return { ids, setAll, remove, toggle, isFull: ids.length >= MAX_CANDIDATES };
}
