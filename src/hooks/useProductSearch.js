import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api";
import { matchCandidates } from "@/utils/keywordMatch";
import { loadSupportedKeywords } from "@/utils/supportedProducts";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";

// 검색 분기: 지원 상품과 매칭되면 상세 분석(/detail/:id). 못 찾으면 서버의 문장 해석(/api/input/parse, LLM이라 1~10초 걸릴 수 있음)에 한 번 더 물어보고,
// 그 후보 중 지원 상품이 1개면 상세로, 여러 개면 고르게 하고, 없으면 미지원 안내(/search/unsupported?q=)로 이동한다.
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
  // parsed: 이미 문장 해석을 받아 둔 경우(하루 호출 수 제한이 있어서 다시 부르지 않는다)
  const go = (hit, q, parsed) => {
    setChoices([]);
    navigate(`/detail/${hit.keywordId}`);
    if (parsed !== undefined) {
      applySupplyTypeOnce(parsed?.supplyType ?? null);
      return;
    }
    // 공급 방식만 1회성으로 반영. 실패해도 이미 이동은 끝났으니 조용히 무시한다.
    api
      .parseInput(q)
      .then((p) => {
        applySupplyTypeOnce(p?.supplyType ?? null);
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
      const supported = await loadSupportedKeywords();
      const hits = matchCandidates(q, supported);
      if (hits.length === 1) go(hits[0], q);
      else if (hits.length > 1) setChoices(hits.slice(0, 8)); // 여러 개면 이동하지 않고 고르게 한다
      else {
        // 이름으로 못 찾았으면 서버가 문장을 해석한 후보에서 지원 상품만 남긴다. 해석이 실패해도 오류 화면 대신 미지원 안내로 보낸다
        const parsed = await api.parseInput(q).catch(() => null);
        const seen = new Set();
        const found = (parsed?.candidates ?? []).flatMap((c) => {
          const hit = supported.find((k) => k.keywordId === c.keywordId);
          if (!hit || seen.has(hit.keywordId)) return [];
          seen.add(hit.keywordId);
          return [hit];
        });
        if (found.length === 1) go(found[0], q, parsed);
        else if (found.length > 1) setChoices(found.slice(0, 8));
        else navigate(`/search/unsupported?q=${encodeURIComponent(q)}`);
      }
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
