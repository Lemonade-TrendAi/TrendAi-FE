import { useCallback, useSyncExternalStore } from "react";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";

// 상품별 발주 조건(공급 방식 + 판매 준비 기간). 관심상품 카드와 상세 페이지가 같은 값을 쓴다.
// 브라우저(localStorage)에 { [상품 id]: { supplyType, prepDays, customDays } } 로 저장한다. customDays는 공급 방식을 "직접 입력"으로 골랐을 때 내가 쓴 걸리는 일수.
// 저장한 적 없는 상품은 공통 발주 설정(OrderSettingsContext)을 기본값으로 쓴다.
// 공급 방식은 국내 도매·항공·해운 세 가지만 고를 수 있다 (직접 입력은 서버가 판정을 못 줘서 뺐다. 공통 설정이 직접 입력이면 국내 도매로 읽는다).
const STORAGE_KEY = "jettae.productSettings";
export const SUPPLY_CHOICES = ["DOMESTIC", "AIR", "SEA"];
export const PREP_DAYS = Array.from({ length: 31 }, (_, i) => i); // 0~30일
export const MAX_CUSTOM_DAYS = 120; // 직접 입력 일수 상한

function read() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}

let cache = read();
const listeners = new Set();
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getSnapshot = () => cache;

function write(next) {
  cache = next;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

const clampPrep = (n) => Math.min(30, Math.max(0, Number(n) || 0));
const clampCustom = (n) => Math.min(MAX_CUSTOM_DAYS, Math.max(0, Math.floor(Number(n)) || 0));

// 저장된 값(saved)이 없거나 비어 있으면 공통 설정(base)으로 채운다
function resolve(saved, base) {
  return {
    supplyType: saved?.supplyType ?? (SUPPLY_CHOICES.includes(base.supplyType) ? base.supplyType : "DOMESTIC"),
    prepDays: saved?.prepDays ?? base.prepDays,
    customDays: saved?.customDays ?? 0,
  };
}

export default function useProductSettings() {
  const { settings: base } = useOrderSettings();
  const all = useSyncExternalStore(subscribe, getSnapshot);

  // 상품 id의 현재 조건: { supplyType, prepDays, customDays }
  const getFor = useCallback((id) => resolve(all[id], base), [all, base]);

  // 일부만 바꿔도 나머지는 지금 값으로 같이 저장한다. 예) update(21, { prepDays: 5 })
  const update = useCallback(
    (id, patch) => {
      const next = { ...resolve(cache[id], base), ...patch };
      write({ ...cache, [id]: { supplyType: next.supplyType, prepDays: clampPrep(next.prepDays), customDays: clampCustom(next.customDays) } });
    },
    [base],
  );

  return { getFor, update };
}
