import { useEffect, useState } from "react";
import { loadSupportedKeywords } from "@/utils/supportedProducts";

// 지원 상품 목록을 불러온다. list: 불러오기 전에는 null, 실패하면 error가 채워진다.
export default function useSupportedKeywords() {
  const [state, setState] = useState({ list: null, error: null });
  useEffect(() => {
    let alive = true;
    loadSupportedKeywords()
      .then((list) => alive && setState({ list, error: null }))
      .catch((error) => alive && setState({ list: null, error }));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
