import Card from "@/components/common/Card";
import SectionTitle from "@/components/common/SectionTitle";
import { SUPPLY_OPTIONS } from "@/constants/orderSettings";

const PHASE_LABEL = { OPEN: "오픈", PEAK: "정점", DISCOUNT: "할인", CLEARANCE: "소진" };

// AI 판매 전략 카드.
// 발주 가능한 공급 방식이 없으면(WATCH/TOO_LATE) orderAdvice.supplyType은 null, salePlan은 []로 내려온다.
// → 추천 뱃지와 일정표는 숨기고 안내 문장만 보여준다.
// status가 UNAVAILABLE이거나 응답이 없는 것은 에러가 아니라 정상이므로 빈 상태 안내만 보여준다.
export default function StrategyAdvice({ strategy }) {
  const title = <SectionTitle title="AI 판매 전략" />;

  if (!strategy || strategy.status === "UNAVAILABLE") {
    return (
      <Card className="px-[23px] pt-[23px] pb-6">
        {title}
        <p className="mt-4 text-sm text-ink-5">아직 준비된 AI 판매 전략이 없어요.</p>
      </Card>
    );
  }

  const { summaryLine, orderAdvice, salePlan } = strategy;
  const supplyLabel = SUPPLY_OPTIONS.find((o) => o.type === orderAdvice?.supplyType)?.label;
  const plan = Array.isArray(salePlan) ? salePlan : [];

  return (
    <Card className="px-[23px] pt-[23px] pb-6">
      {title}
      {summaryLine && <p className="mt-4 text-sm leading-[1.6] text-ink-2">{summaryLine}</p>}

      {/* 추천 공급 방식 뱃지: supplyType이 있을 때만 */}
      {supplyLabel && (
        <p className="mt-3 flex flex-wrap items-center gap-2 text-[13px] leading-[1.5] text-ink-2">
          <span className="rounded-xl bg-tag px-3 py-1 text-xs font-bold text-primary">추천 {supplyLabel}</span>
          {orderAdvice?.text}
        </p>
      )}
      {/* 공급 방식이 없으면 안내 문장만 */}
      {!supplyLabel && orderAdvice?.text && (
        <p className="mt-3 text-[13px] leading-[1.5] text-ink-note">{orderAdvice.text}</p>
      )}

      {/* 판매 일정표: 내용이 있을 때만 */}
      {plan.length > 0 && (
        <ol className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {plan.map(({ phase, period, text }) => (
            <li key={phase} className="rounded-[10px] bg-surface-soft p-4">
              <p className="text-xs font-bold text-primary">{PHASE_LABEL[phase] ?? phase}</p>
              <p className="mt-1 text-xs text-ink-5">{period}</p>
              <p className="mt-2 text-[13px] leading-[1.5] text-ink-2">{text}</p>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
