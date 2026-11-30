import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { DEFAULT_ORDER_SETTINGS } from "@/constants/orderSettings";

// 발주 설정값 보관함. 백엔드 API가 없어서 브라우저(localStorage)에 저장한다.
const STORAGE_KEY = "jettae.orderSettings";

const OrderSettingsContext = createContext(null);

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved ? { ...DEFAULT_ORDER_SETTINGS, ...saved } : DEFAULT_ORDER_SETTINGS;
  } catch {
    return DEFAULT_ORDER_SETTINGS;
  }
}

export function OrderSettingsProvider({ children }) {
  const [settings, setSettings] = useState(load);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const save = useCallback((next) => {
    setSettings(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  // 문장에서 뽑아낸 공급 방식을 화면에만 1회성으로 반영한다 (localStorage는 안 건드려서 새로고침하면 저장해둔 기본값으로 돌아간다)
  const applySupplyTypeOnce = useCallback((supplyType) => {
    setSettings((prev) => ({ ...prev, supplyType: supplyType ?? load().supplyType }));
  }, []);

  const value = useMemo(
    () => ({
      settings,
      save,
      applySupplyTypeOnce,
      isModalOpen,
      openModal: () => setIsModalOpen(true),
      closeModal: () => setIsModalOpen(false),
    }),
    [settings, save, applySupplyTypeOnce, isModalOpen],
  );

  return <OrderSettingsContext.Provider value={value}>{children}</OrderSettingsContext.Provider>;
}

export function useOrderSettings() {
  const ctx = useContext(OrderSettingsContext);
  if (!ctx) throw new Error("useOrderSettings는 OrderSettingsProvider 안에서만 쓸 수 있어요");
  return ctx;
}
