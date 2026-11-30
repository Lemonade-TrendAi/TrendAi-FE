import { useEffect, useState } from "react";

const STORAGE_KEY = "jettae.theme";

function load() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

// 다크 모드 on/off. localStorage에 저장해서 새로고침해도 유지되고,
// <html>에 .dark 클래스를 붙여서 index.css의 다크 팔레트가 적용되게 한다.
export default function useTheme() {
  const [theme, setTheme] = useState(load);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const toggle = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  return { theme, toggle };
}
