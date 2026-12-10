import { useCallback, useSyncExternalStore } from "react";

// 저장해 둔 "오늘 뜨는 상품" (분석 번호가 없는 피드 상품용). 백엔드 저장 API가 없어서 브라우저(localStorage)에 보관한다.
// 분석 번호(keywordId)가 있는 시즌 상품은 여기가 아니라 관심상품 보드 후보(useCandidates)에 저장한다.
// 항목: { productKey, name, kind, savedAt }
const STORAGE_KEY = "jettae.savedFeed";
const MAX_SAVED = 50;

function read() {
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

let cache = read();
const listeners = new Set();
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const getSnapshot = () => cache;

function write(next) {
  cache = next;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export default function useSavedFeed() {
  const list = useSyncExternalStore(subscribe, getSnapshot);
  const has = useCallback((productKey) => list.some((x) => x.productKey === productKey), [list]);
  // 있으면 빼고, 없으면 맨 앞에 넣는다
  const toggle = useCallback((item) => {
    if (cache.some((x) => x.productKey === item.productKey)) {
      write(cache.filter((x) => x.productKey !== item.productKey));
    } else {
      write([{ productKey: item.productKey, name: item.name, kind: item.kind ?? null, savedAt: Date.now() }, ...cache].slice(0, MAX_SAVED));
    }
  }, []);
  const remove = useCallback((productKey) => write(cache.filter((x) => x.productKey !== productKey)), []);
  return { list, has, toggle, remove };
}
