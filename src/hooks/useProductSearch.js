import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api";
import { matchCandidates } from "@/utils/keywordMatch";
import { loadSupportedKeywords } from "@/utils/supportedProducts";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";

// 검색 분기: 지원 상품과 매칭되면 상세 분석(/detail/:id), 안 되면 미지원 안내(/search/unsupported?q=)로 이동한다.
// 홈 화면과 미지원 안내 화면의 검색창이 같이 쓴다.
export default function useProductSearch() {
  const navigate = useNavigate();
  const { applySupplyTypeOnce } = useOrderSettings();
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const [choices, setChoices] = useState([]); // 비슷하게 맞는 상품이 여러 개일 때 셀러가 고르게 보여줄 목록
  const busy = useRef(false); // 연속 제출 방지
  const lastQuery = useRef("");

  // 상품을 정했으면 상세 분석으로 이동하고, 문장에 공급 방식이 있으면 1회성으로 반영한다
  const go = (hit, q) => {
    setChoices([]);
    navigate(`/detail/${hit.keywordId}`);
    // 공급 방식만 1회성으로 반영. 실패해도 이미 이동은 끝났으니 조용히 무시한다.
    api
      .parseInput(q)
      .then((parsed) => {
        applySupplyTypeOnce(parsed?.supplyType ?? null);
      })
      .catch(() => null);
  };

  const search = async (text) => {
    const q = (text ?? "").trim();
    if (!q || busy.current) return;
    busy.current = true;
    lastQuery.current = q;
    setSearching(true);
    setError(null);
    setChoices([]);
    try {
      const hits = matchCandidates(q, await loadSupportedKeywords());
      if (hits.length === 1) go(hits[0], q);
      else if (hits.length > 1) setChoices(hits.slice(0, 8)); // 여러 개면 이동하지 않고 고르게 한다
      else navigate(`/search/unsupported?q=${encodeURIComponent(q)}`);
    } catch (e) {
      setError(e ?? new Error("상품 목록을 불러오지 못했어요."));
    } finally {
      busy.current = false;
      setSearching(false);
    }
  };

  return {
    search,
    searching,
    error,
    retry: () => search(lastQuery.current),
    choices,
    pick: (hit) => go(hit, lastQuery.current),
    clearChoices: () => setChoices([]),
  };
}
