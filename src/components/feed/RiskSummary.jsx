import Card from "@/components/common/Card";
import SectionTitle from "@/components/common/SectionTitle";
import { FLAG_LABEL } from "@/components/feed/FeedCard";

// 발주 전 리스크 요약: 영상에서 AI가 뽑은 표시(flags)와 소싱 도우미의 제약을 한 박스에 모아 보여준다.
// flags·제약 중 confirmed가 아닌 것은 전부 "확인 필요"로 표시한다 (AI가 추정한 값이라 확정이 아님).
export default function RiskSummary({ flags, sourcing }) {
  const rows = [];

  // 영상 분석(AI)이 뽑은 표시
  Object.entries(flags ?? {})
    .filter(([, on]) => on)
    .forEach(([key]) => rows.push({ id: `flag-${key}`, text: FLAG_LABEL[key] ?? key, tag: "확인 필요" }));

  // 소싱 도우미가 알려준 제약
  const d = sourcing?.state === "done" ? sourcing.data : null;
  if (d) {
    if (d.airBanned) rows.push({ id: "air", text: "항공 운송이 어려워요", tag: "항공 불가", firm: true });
    if (d.domesticOnly) rows.push({ id: "dom", text: "국내 도매로만 구할 수 있어요", tag: "국내만", firm: true });
    if (d.delayCheck) rows.push({ id: "delay", text: "입고가 늦어질 수 있는 상품이에요", tag: "확인 필요" });
    (d.constraints ?? []).forEach((c) =>
      rows.push({ id: `c-${c.code}`, text: c.label, tag: c.confirmed ? "확인됨" : "확인 필요", firm: c.confirmed }),
    );
  }

  const loading = sourcing?.state === "loading";

  return (
    <Card className="px-[23px] pt-[23px] pb-6">
      <SectionTitle title="발주 전 리스크 요약" description="주문하기 전에 꼭 확인해야 할 점을 한곳에 모았어요." />
      {loading ? (
        <p className="mt-4 text-sm text-ink-5">소싱 정보를 불러오는 중이에요…</p>
      ) : rows.length === 0 ? (
        <p className="mt-4 rounded-lg bg-surface-soft px-4 py-3 text-sm text-ink-3">
          지금까지 알려진 제약은 없어요. 그래도 구매 전에 아래 체크리스트는 꼭 확인해 주세요.
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 rounded-lg bg-surface-soft px-4 py-2.5">
              <span className="text-sm text-ink-2">{r.text}</span>
              <span
                className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${
                  r.firm ? "bg-tag text-ink-3" : "border border-warn bg-warn-soft text-warn"
                }`}
              >
                {r.tag}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-ink-5">영상에서 AI가 추정한 값은 확정이 아니에요. 판매 페이지에서 직접 확인해 주세요.</p>
    </Card>
  );
}
