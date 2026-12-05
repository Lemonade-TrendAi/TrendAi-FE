import { useCallback, useEffect, useState } from "react";
import useSupportedKeywords from "@/hooks/useSupportedKeywords";
import { MAX_CANDIDATES } from "@/utils/boardRules";

// 후보 상품 목록(keywordId). 백엔드에 보드 저장 API가 없어서 브라우저(localStorage)에 저장한다.
// 지원 상품(MONITORING/SHOWCASE) 목록은 서버에서 불러오므로, 불러온 뒤에 지원하지 않는 id를 걸러낸다.
const STORAGE_KEY = "jettae.boardCandidates";

// allowed: 지원 id 집합 (아직 못 불러왔으면 null → 숫자/중복/개수만 검사)
function normalize(list, allowed) {
  return [...new Set(list.filter((id) => Number.isInteger(id) && (!allowed || allowed.has(id))))].slice(0, MAX_CANDIDATES);
}

function readSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : null;
  } catch {
    return null;
  }
}

export default function useCandidates() {
  const { list: supported } = useSupportedKeywords();
  const [ids, setIds] = useState(() => normalize(readSaved() ?? [], null));
  const allowed = supported ? new Set(supported.map((k) => k.keywordId)) : null;

  // 지원 목록이 오면: 저장해 둔 게 있으면 지원 안 하는 id를 정리하고, 처음이면 시연용 대표 상품(SHOWCASE)을 기본 후보로 쓴다
  useEffect(() => {
    if (!supported) return;
    const set = new Set(supported.map((k) => k.keywordId));
    const saved = readSaved();
    if (saved) {
      const next = normalize(saved, set);
      if (next.length !== saved.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setIds(next);
    } else {
      setIds(normalize(supported.filter((k) => k.poolRole === "SHOWCASE").map((k) => k.keywordId), set));
    }
  }, [supported]);

  // 항상 최대 10개까지만 저장한다
  const setAll = useCallback(
    (list) => {
      const next = normalize(list, allowed);
      setIds(next);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    },
    [allowed],
  );

  const remove = useCallback((id) => setAll(ids.filter((x) => x !== id)), [ids, setAll]);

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
