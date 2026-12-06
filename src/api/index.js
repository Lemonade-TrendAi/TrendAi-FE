// API 9개 (docs/backend-guide.md) + V2 3개: 피드·소싱 도우미·주간 요약 (docs/api-v2-notes.md는 BE 저장소)
// 지금은 mock JSON을 돌려주고, 백엔드가 준비되면 USE_MOCK=false로 바꾸면 끝.
import keywords from "@mock/keywords.json";
import trendingTop6 from "@mock/trending-top6.json";
import inputParse from "@mock/input-parse.json";
import board from "@mock/board.json";
import analysis from "@mock/analysis.json";
import videos from "@mock/videos.json";
import strategy from "@mock/strategy.json";
import replay from "@mock/replay.json";
import meta from "@mock/meta.json";
import feed from "@mock/feed.json";
import sourcing from "@mock/sourcing.json";
import weekly from "@mock/weekly.json";
import timeline from "@mock/timeline.json";

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

// 서버 에러 응답 { error: { code, message, retryable } } 를 담는 에러.
// retryable이 false면 화면에서 "다시 시도" 버튼을 숨긴다. (서버가 안 알려주면 5xx/네트워크 실패만 재시도 가능으로 본다)
export class ApiError extends Error {
  constructor(message, { status, code, retryable } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.retryable = retryable;
  }
}

async function request(path, options) {
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    throw new ApiError("서버에 연결할 수 없습니다.", { retryable: true });
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const error = body?.error;
    throw new ApiError(error?.message ?? `API ${path} 실패: ${res.status}`, {
      status: res.status,
      code: error?.code,
      retryable: error?.retryable ?? res.status >= 500,
    });
  }
  return res.json();
}

const mock = (data) => Promise.resolve(data);

// mock 전용: analysis.json은 전기요 하나뿐이라, 다른 상품 id도 상품 정보(이름/단계/지수/정점/공급 방식)만
// board.json의 해당 상품 값으로 바꿔서 돌려준다. (그래프와 문장은 전기요 샘플 그대로) 실제 백엔드에서는 쓰이지 않는다.
function mockAnalysisFor(id) {
  const item = board.items.find((i) => String(i.keywordId) === String(id));
  if (!item || item.keywordId === analysis.keywordId) return analysis;
  const { keywordId, name, category, poolRole, isBattery, stage, trendScore, scoreChangeRate, peakDaysLeft, supplyOptions, bestOption } =
    item;
  return { ...analysis, keywordId, name, category, poolRole, isBattery, stage, trendScore, scoreChangeRate, peakDaysLeft, supplyOptions, bestOption };
}

// prepDays는 0~30 범위로 맞춘다 (백엔드 범위 밖이면 400 INVALID_PARAMETER)
const clampPrep = (n) => Math.min(30, Math.max(0, n));

export const api = {
  getKeywords: () => (USE_MOCK ? mock(keywords) : request("/api/keywords")),
  // TODO: 백엔드가 TOP6 계산에서 BACKTEST/NEXT_SEASON/CONTROL을 빼도록 고치면 request("/api/trending/top6")로 되돌린다.
  // 지금은 실서버가 지원 안 하는 상품을 섞어서 줘서, 실제 지원 상품(mock/trending-top6.json)으로 임시 대체한다.
  getTrendingTop6: () => mock(trendingTop6),
  parseInput: (text) =>
    USE_MOCK
      ? mock(inputParse)
      : request("/api/input/parse", { method: "POST", body: JSON.stringify({ text }) }),
  // keywordIds(배열)와 prepDays(0~30)를 받는다. mock은 board.json에서 해당 상품만 걸러서 돌려준다.
  getBoard: (keywordIds, prepDays = 3, asOf) =>
    USE_MOCK
      ? mock(keywordIds ? { ...board, items: board.items.filter((i) => keywordIds.includes(i.keywordId)) } : board)
      : request(
          `/api/board?keywordIds=${(keywordIds ?? []).join(",")}&prepDays=${clampPrep(prepDays)}${asOf ? `&asOf=${asOf}` : ""}`,
        ),
  // analysis와 strategy는 prepDays(0~30)가 필수 파라미터다. 없으면 백엔드가 400 INVALID_PARAMETER를 돌려준다.
  getAnalysis: (id, prepDays = 3, asOf) =>
    USE_MOCK
      ? mock(mockAnalysisFor(id))
      : request(`/api/analysis/${id}?prepDays=${clampPrep(prepDays)}${asOf ? `&asOf=${asOf}` : ""}`),
  getVideos: (id, asOf) =>
    USE_MOCK ? mock(videos) : request(`/api/analysis/${id}/videos${asOf ? `?asOf=${asOf}` : ""}`),
  getStrategy: (id, prepDays = 3, asOf) =>
    USE_MOCK
      ? mock(strategy)
      : request(`/api/analysis/${id}/strategy?prepDays=${clampPrep(prepDays)}${asOf ? `&asOf=${asOf}` : ""}`),
  getReplay: (id, asOf) =>
    USE_MOCK ? mock(replay) : request(`/api/analysis/${id}/replay${asOf ? `?asOf=${asOf}` : ""}`),
  getMeta: () => (USE_MOCK ? mock(meta) : request("/api/meta")),
  // V2 ⑬: 발주 타임라인(56일 수요 곡선 + 도착 마감 + 공급 방식별 도착일). prepDays는 0~30. 곡선이 없으면 200 + curve/deadline이 null
  getTimeline: (keywordId, prepDays = 3, asOf) =>
    USE_MOCK
      ? mock(timeline)
      : request(`/api/analysis/${keywordId}/timeline?prepDays=${clampPrep(prepDays)}${asOf ? `&asOf=${asOf}` : ""}`),
  // V2: 오늘 뜨는 상품 피드. 피드가 하나도 없으면 503 DATA_NOT_READY, 그날 피드가 비면 200 + items: []
  getFeed: (asOf) => (USE_MOCK ? mock(feed) : request(`/api/feed${asOf ? `?asOf=${asOf}` : ""}`)),
  // V2: 소싱 도우미. keywordId(시즌 상품) 또는 productKey(피드 상품) 중 정확히 하나만 넣는다. 안내가 아직 없으면 503
  getSourcing: (keywordId, productKey) =>
    USE_MOCK
      ? mock(sourcing)
      : request(`/api/sourcing?${keywordId != null ? `keywordId=${keywordId}` : `productKey=${encodeURIComponent(productKey)}`}`),
  // V2: 주간 요약. 첫 요약은 일요일 배치 뒤에 생겨서, 그 전에는 503 DATA_NOT_READY가 정상이다
  getWeekly: (asOf) => (USE_MOCK ? mock(weekly) : request(`/api/weekly${asOf ? `?asOf=${asOf}` : ""}`)),
};
