import { api } from "@/api";

// 셀러에게 보여줄 "지원 상품" = /api/keywords 응답 중 poolRole이 MONITORING(시즌 모니터링) 또는 SHOWCASE(시연용 대표)인 것.
// DISCOVERED(매일 영상에서 새로 발견해 승격한 피드 상품)도 지원 상품이다 (오늘 뜨는 상품 → 분석 보기가 미지원으로 튕기지 않게).
// BACKTEST / NEXT_SEASON / CONTROL은 연구용·대조군이라 화면 어디에도 노출하지 않는다.
export const VISIBLE_POOL_ROLES = ["MONITORING", "SHOWCASE", "DISCOVERED"];

// poolRole 필터를 안 거치고 시연용으로 예외 허용하는 상품 (판정이 정상인 것만, BE 버그 있는 #43/45/46/47/50은 넣지 않음)
const DEMO_EXTRA_KEYWORD_IDS = [44, 48, 49];

// 지원 상품의 이름/별칭 (검색 매칭, 상품 페이지, 후보 추가용). 키워드 목록을 한 번만 불러와 기억해 둔다.
let keywordsCache = null;
export function loadSupportedKeywords() {
  keywordsCache ??= api
    .getKeywords()
    .then((data) => (data?.keywords ?? []).filter((k) => VISIBLE_POOL_ROLES.includes(k.poolRole) || DEMO_EXTRA_KEYWORD_IDS.includes(k.keywordId)))
    .catch((e) => {
      keywordsCache = null; // 실패하면 다음에 다시 시도
      throw e;
    });
  return keywordsCache;
}

// 지원 상품의 판정/점수 (추천 상품용). 보드 API는 한 번에 최대 10개라 앞 10개만 부른다.
let boardCache = null;
export function loadSupportedBoard() {
  boardCache ??= loadSupportedKeywords()
    .then((list) => api.getBoard(list.slice(0, 10).map((k) => k.keywordId), 3))
    .then((data) => data?.items ?? [])
    .catch((e) => {
      boardCache = null;
      throw e;
    });
  return boardCache;
}
