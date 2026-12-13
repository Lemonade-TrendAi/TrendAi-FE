// 후보 보드(결과 페이지)에서 쓰는 이름표와 색 (Figma 값, 색은 index.css의 bd- 토큰)

// 판정 박스 색: 곡선 판정 5가지 (가능 / 위험 / 늦음 / 판정 불가 / 사용 불가)
export const BOARD_VERDICT_STYLE = {
  AVAILABLE: "bg-bd-ok-bg text-bd-ok",
  RISKY: "bg-bd-watch-bg text-bd-watch",
  LATE: "bg-bd-late-bg text-bd-late",
  EARLY: "bg-bd-early-bg text-bd-early",
  UNKNOWN: "bg-bd-sat-bg text-bd-sat",
  NOT_ALLOWED: "bg-bd-sat-bg text-bd-sat",
};

// 수요 단계 칩
export const STAGE_CHIP = {
  LEADING: { label: "선행", className: "bg-bd-lead-bg text-bd-lead" },
  SPREADING: { label: "확산", className: "bg-bd-spread-bg text-bd-spread" },
  CONVERTING: { label: "구매전환", className: "bg-bd-convert-bg text-bd-convert" },
  SATURATED: { label: "포화", className: "bg-bd-sat-bg text-bd-sat" },
};

// 판단 필터. "기타"는 판정 불가 + 사용 불가 (시즌 전은 따로)
export const JUDGMENT_FILTERS = [
  { key: "ALL", label: "전체", activeClassName: "bg-ink-1 text-bg" },
  { key: "AVAILABLE", label: "가능만", activeClassName: "bg-bd-ok-bg text-bd-ok" },
  { key: "RISKY", label: "위험만", activeClassName: "bg-bd-watch-bg text-bd-watch" },
  { key: "LATE", label: "늦음만", activeClassName: "bg-bd-late-bg text-bd-late" },
  { key: "EARLY", label: "시즌 전만", activeClassName: "bg-bd-early-bg text-bd-early" },
  { key: "OTHER", label: "기타", activeClassName: "bg-bd-sat-bg text-bd-sat" },
];

export const SORT_OPTIONS = [
  { key: "judgment", label: "판단순(가능→위험→늦음)" },
  { key: "peak", label: "정점까지 남은 일수순" },
];

export const ALL_CATEGORY = "전체";
