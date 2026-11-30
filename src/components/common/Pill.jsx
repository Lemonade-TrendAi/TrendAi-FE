// 둥근 알약 버튼
//  - variant="chip": 추천 검색어 (#스탠리텀블러)
//  - variant="tab" : 카테고리 필터 (active면 초록 테두리)
const VARIANTS = {
  chip: "h-9 border border-border bg-surface px-4 text-ink-3 transition-colors hover:bg-bg",
  tab: "h-8 px-3.5 transition-colors",
};

export default function Pill({ variant = "chip", active = false, className = "", children, ...props }) {
  const tabState =
    variant === "tab" ? (active ? "border border-primary bg-surface text-primary" : "text-ink-5 hover:bg-divider") : "";
  return (
    <button
      type="button"
      className={`flex shrink-0 cursor-pointer items-center rounded-[20px] text-[13px] leading-5 whitespace-nowrap ${VARIANTS[variant]} ${tabState} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
