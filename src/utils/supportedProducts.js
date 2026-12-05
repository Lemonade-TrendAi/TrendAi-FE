import { api } from "@/api";
import { PRODUCT_CATALOG } from "@/constants/products";

// 분석 데이터가 있는 "지원 상품" = 데이터팀 45개 (id 1~10, 16~50). 2026-12-05부터 실서버가 45개 모두 200으로 응답한다.
// (mock 모드에서는 board.json의 6개만 응답하므로 나머지는 비어 보일 수 있다)
export const SUPPORTED_KEYWORD_IDS = PRODUCT_CATALOG.map((p) => p.keywordId);

// 지원 상품의 이름/별칭 (검색 매칭과 칩 목록용). 키워드 목록을 한 번만 불러와 기억해 둔다.
let keywordsCache = null;
export function loadSupportedKeywords() {
  keywordsCache ??= api
    .getKeywords()
    .then((data) => (data?.keywords ?? []).filter((k) => SUPPORTED_KEYWORD_IDS.includes(k.keywordId)))
    .catch((e) => {
      keywordsCache = null; // 실패하면 다음에 다시 시도
      throw e;
    });
  return keywordsCache;
}

// 지원 상품의 판정/점수 (추천 상품용). 미지원 안내 화면에서만 한 번 부른다.
let boardCache = null;
export function loadSupportedBoard() {
  boardCache ??= api
    .getBoard(SUPPORTED_KEYWORD_IDS.slice(0, 10), 3) // 보드 API는 최대 10개
    .then((data) => data?.items ?? [])
    .catch((e) => {
      boardCache = null;
      throw e;
    });
  return boardCache;
}
