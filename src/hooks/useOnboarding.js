import { useCallback, useState } from "react";

const STORAGE_KEY = "jettae.onboardingSeen";

function load() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

// 온보딩 배너를 한 번이라도 봤는지. 닫으면 localStorage에 저장해서 다시 안 보이게 한다.
export default function useOnboarding() {
  const [seen, setSeen] = useState(load);

  const dismiss = useCallback(() => {
    setSeen(true);
    localStorage.setItem(STORAGE_KEY, "true");
  }, []);

  return { seen, dismiss };
}
