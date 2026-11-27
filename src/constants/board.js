// 후보 보드(결과 페이지)에서 쓰는 이름표와 색 (Figma 값, 색은 index.css의 bd- 토큰)

// 판정 박스: 발주 검토 / 관찰 / 늦음
export const BOARD_VERDICT = {
  ORDER_NOW: { label: "발주 검토", icon: "✓", boxClassName: "bg-bd-ok-bg text-bd-ok" },
  WATCH: { label: "관찰", icon: "◷", boxClassName: "bg-bd-watch-bg text-bd-watch" },
  TOO_LATE: { label: "늦음", icon: "!", boxClassName: "bg-bd-late-bg text-bd-late" },
};

// 수요 단계 칩
export const STAGE_CHIP = {
  LEADING: { label: "선행", className: "bg-bd-lead-bg text-bd-lead" },
  SPREADING: { label: "확산", className: "bg-bd-spread-bg text-bd-spread" },
  CONVERTING: { label: "구매전환", className: "bg-bd-convert-bg text-bd-convert" },
  SATURATED: { label: "포화", className: "bg-bd-sat-bg text-bd-sat" },
};

// 판단 필터 (선택됐을 때 색은 "전체"만 Figma에 있고, 나머지는 각 판정 박스 색을 썼다)
export const JUDGMENT_FILTERS = [
  { key: "ALL", label: "전체", activeClassName: "bg-bd-strong text-white" },
  { key: "ORDER_NOW", label: "발주 검토만", activeClassName: "bg-bd-ok-bg text-bd-ok" },
  { key: "WATCH", label: "관찰만", activeClassName: "bg-bd-watch-bg text-bd-watch" },
  { key: "TOO_LATE", label: "늦음만", activeClassName: "bg-bd-late-bg text-bd-late" },
];

export const SORT_OPTIONS = [
  { key: "score", label: "트렌드 지수순" },
  { key: "judgment", label: "판단순(검토→관찰→늦음)" },
  { key: "peak", label: "정점까지 남은 일수순" },
];

export const ALL_CATEGORY = "전체";
