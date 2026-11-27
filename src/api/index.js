// API 9개 (docs/backend-guide.md)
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

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

async function request(path, options) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error(`API ${path} 실패: ${res.status}`);
  return res.json();
}

const mock = (data) => Promise.resolve(data);

export const api = {
  getKeywords: () => (USE_MOCK ? mock(keywords) : request("/api/keywords")),
  getTrendingTop6: () => (USE_MOCK ? mock(trendingTop6) : request("/api/trending/top6")),
  parseInput: (text) =>
    USE_MOCK
      ? mock(inputParse)
      : request("/api/input/parse", { method: "POST", body: JSON.stringify({ text }) }),
  // keywordIds(배열)와 prepDays(0~30)를 받는다. mock은 board.json에서 해당 상품만 걸러서 돌려준다.
  getBoard: (keywordIds, prepDays = 3) =>
    USE_MOCK
      ? mock(keywordIds ? { ...board, items: board.items.filter((i) => keywordIds.includes(i.keywordId)) } : board)
      : request(
          `/api/board?keywordIds=${(keywordIds ?? []).join(",")}&prepDays=${Math.min(30, Math.max(0, prepDays))}`,
        ),
  getAnalysis: (id) => (USE_MOCK ? mock(analysis) : request(`/api/analysis/${id}`)),
  getVideos: (id) => (USE_MOCK ? mock(videos) : request(`/api/analysis/${id}/videos`)),
  getStrategy: (id) => (USE_MOCK ? mock(strategy) : request(`/api/analysis/${id}/strategy`)),
  getReplay: (id) => (USE_MOCK ? mock(replay) : request(`/api/analysis/${id}/replay`)),
  getMeta: () => (USE_MOCK ? mock(meta) : request("/api/meta")),
};
