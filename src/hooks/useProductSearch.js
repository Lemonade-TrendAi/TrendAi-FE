import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api";
import { matchKeyword } from "@/utils/keywordMatch";
import { loadSupportedKeywords } from "@/utils/supportedProducts";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";

// 검색 분기: 지원 상품과 매칭되면 상세 분석(/detail/:id), 안 되면 미지원 안내(/search/unsupported?q=)로 이동한다.
// 홈 화면과 미지원 안내 화면의 검색창이 같이 쓴다.
export default function useProductSearch() {
  const navigate = useNavigate();
  const { applySupplyTypeOnce } = useOrderSettings();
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
      if (hit) {
        navigate(`/detail/${hit.keywordId}`);
        // 공급 방식만 1회성으로 반영. 실패해도 이미 이동은 끝났으니 조용히 무시한다.
        api
          .parseInput(q)
          .then((parsed) => {
            if (parsed?.supplyType) applySupplyTypeOnce(parsed.supplyType);
          })
          .catch(() => null);
      } else {
        navigate(`/search/unsupported?q=${encodeURIComponent(q)}`);
      }
    } catch (e) {
      setError(e ?? new Error("상품 목록을 불러오지 못했어요."));
    } finally {
      busy.current = false;
      setSearching(false);
    }
  };

  return { search, searching, error, retry: () => search(lastQuery.current) };
}
