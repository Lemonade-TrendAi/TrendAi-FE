// 급상승 순위 계산. 트렌드 지수(trendScore)가 아직 null이라, 백엔드 TOP6와 같은 임시 기준을 쓴다:
//  "유튜브·검색·쇼핑 신호별 가장 최근 증가 비율의 평균" (높을수록 급상승). 점수 공식이 확정되면 trendScore 순으로 바꾸면 된다.
// 어제 순위도 같은 방식으로(신호별 바로 전날 값) 구해서, 순위가 얼마나 올랐는지(+2 같은 단계 상승)를 만든다.
const CHANNELS = ["youtube", "search", "shopping"];
const mean = (nums) => nums.reduce((a, b) => a + b, 0) / nums.length;

// 분석 응답 하나 → { today, prev }. 계산할 수 없으면 null.
//  - today: 신호별 마지막으로 값이 있는 날의 증가 비율 평균
//  - prev: 같은 신호들의 바로 전날 값 평균 (하나라도 전날 값이 없으면 null)
export function growthOf(analysis) {
  const signals = analysis?.signals;
  if (!signals) return { today: null, prev: null };
  const lasts = [];
  const prevs = [];
  for (const ch of CHANNELS) {
    const series = signals[ch];
    if (!Array.isArray(series)) continue;
    let i = series.length - 1;
    while (i >= 0 && series[i] == null) i -= 1;
    if (i < 0) continue;
    lasts.push(series[i]);
    prevs.push(series[i - 1]);
  }
  if (lasts.length === 0) return { today: null, prev: null };
  return { today: mean(lasts), prev: prevs.every((v) => v != null) ? mean(prevs) : null };
}

// 순위 매기기. rows: [{ id, today, prev }] → 순서대로 정렬된 id 배열과, id별 { rank, delta }
//  delta: 어제보다 몇 계단 올랐는지 (+2 = 2계단 상승, -1 = 1계단 하락, 0 = 그대로, null = 어제 기록 없음)
export function rankByGrowth(rows) {
  const rankOf = (key) => {
    const sorted = rows.filter((r) => r[key] != null).sort((a, b) => b[key] - a[key] || a.id - b.id);
    return new Map(sorted.map((r, i) => [r.id, i + 1]));
  };
  const today = rankOf("today");
  const prev = rankOf("prev");
  const order = [...rows].sort((a, b) => (today.get(a.id) ?? Infinity) - (today.get(b.id) ?? Infinity) || a.id - b.id).map((r) => r.id);
  const info = new Map();
  for (const r of rows) {
    const rank = today.get(r.id) ?? null;
    const before = prev.get(r.id);
    info.set(r.id, { rank, delta: rank != null && before != null ? before - rank : null });
  }
  return { order, info };
}
