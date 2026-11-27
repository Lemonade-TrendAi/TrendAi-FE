const JUDGMENT_MAP = {
  ORDER_NOW: { label: "발주 가능", className: "bg-order-now/10 text-order-now border-order-now/30" },
  WATCH: { label: "관찰", className: "bg-watch/10 text-watch border-watch/30" },
  TOO_LATE: { label: "늦음", className: "bg-too-late/10 text-too-late border-too-late/30" },
};

export default function JudgmentBadge({ judgment }) {
  const config = JUDGMENT_MAP[judgment] || JUDGMENT_MAP.WATCH;
  return (
    <span className={`inline-block rounded-md border px-2 py-0.5 text-xs font-semibold ${config.className}`}>
      {config.label}
    </span>
  );
}
