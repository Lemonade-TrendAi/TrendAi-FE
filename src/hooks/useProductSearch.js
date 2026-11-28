import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { matchKeyword } from "@/utils/keywordMatch";
import { loadSupportedKeywords } from "@/utils/supportedProducts";

// 검색 분기: 지원 상품과 매칭되면 상세 분석(/detail/:id), 안 되면 미지원 안내(/search/unsupported?q=)로 이동한다.
// 홈 화면과 미지원 안내 화면의 검색창이 같이 쓴다.
export default function useProductSearch() {
  const navigate = useNavigate();
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const busy = useRef(false); // 연속 제출 방지
  const lastQuery = useRef("");

  const search = async (text) => {
    const q = (text ?? "").trim();
    if (!q || busy.current) return;
    busy.current = true;
    lastQuery.current = q;
    setSearching(true);
    setError(null);
    try {
      const hit = matchKeyword(q, await loadSupportedKeywords());
      navigate(hit ? `/detail/${hit.keywordId}` : `/search/unsupported?q=${encodeURIComponent(q)}`);
    } catch (e) {
      setError(e ?? new Error("상품 목록을 불러오지 못했어요."));
    } finally {
      busy.current = false;
      setSearching(false);
    }
  };

  return { search, searching, error, retry: () => search(lastQuery.current) };
}
