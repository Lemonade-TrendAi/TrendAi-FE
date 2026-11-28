import { api } from "@/api";

// 분석 데이터가 있는 "지원 상품" = mock/board.json의 6개 (전기요, 발열 내의, 가습기, 미니 크리스마스 트리, 온풍기, 휴대용 손난로).
// 백엔드 연동 시점에 다시 검토 필요: 데이터가 없는 키워드에 대한 백엔드 응답(에러/빈 값)이 아직 확인되지 않아서,
// 검색할 때마다 board를 조회해 지원 여부를 가리는 방식은 쓰지 않고 id를 고정해 둔다.
export const SUPPORTED_KEYWORD_IDS = [1, 2, 3, 4, 5, 6];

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
    .getBoard(SUPPORTED_KEYWORD_IDS, 3)
    .then((data) => data?.items ?? [])
    .catch((e) => {
      boardCache = null;
      throw e;
    });
  return boardCache;
}
