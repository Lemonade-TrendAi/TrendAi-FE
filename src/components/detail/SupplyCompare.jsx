import Skeleton from "@/components/common/Skeleton";
import { SUPPLY_OPTIONS } from "@/constants/orderSettings";
import { VERDICT_STYLE } from "@/constants/ui";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";
import { evaluateItem, verdictOf } from "@/utils/boardRules";
import { formatMonthDay } from "@/utils/format";

const labelOf = (type) => SUPPLY_OPTIONS.find((o) => o.type === type)?.label ?? type;

// 공급 방식 3종 비교: 국내·항공·해운을 나란히 놓고 "오늘 주문하면 판매 시작일"과 판정을 보여 준다.
// 타임라인 응답의 options를 쓴다. 지금 내 설정인 방식은 테두리로, 서버 추천 방식은 "추천" 뱃지로 표시한다.
// 응답이 없거나 실패하면 이 카드는 조용히 숨긴다 (상세 페이지를 막지 않는다).
export default function SupplyCompare({ analysis, timeline }) {
  const { settings } = useOrderSettings();

  if (timeline.state === "loading") {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[130px] rounded-xl" />
        ))}
      </div>
    );
  }
  const options = timeline.data?.options ?? [];
  if (timeline.state !== "done" || options.length === 0) return null;

  const selected = analysis ? evaluateItem(analysis, settings).supplyType : settings.supplyType;
  const best = analysis?.bestOption ?? null;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {options.map((o) => {
        const verdict = verdictOf(o);
        const style = VERDICT_STYLE[o.judgment] ?? VERDICT_STYLE.UNKNOWN;
        const isSelected = o.supplyType === selected;
        return (
          <div
            key={o.supplyType}
            className={`flex flex-col rounded-xl bg-surface px-[23px] py-5 ${isSelected ? "border-2 border-ink-1" : "border border-border"}`}
          >
            <div className="flex items-center gap-2">
              <p className="text-base font-bold text-ink-1">{labelOf(o.supplyType)}</p>
              {o.supplyType === best && (
                <span className="rounded-md bg-tag px-1.5 py-0.5 text-[11px] font-bold text-primary">추천</span>
              )}
              {isSelected && <span className="ml-auto text-[11px] text-ink-5">내 설정</span>}
            </div>
            <p className="mt-3 text-xs text-ink-5">오늘 주문하면 판매 시작</p>
            <p className="mt-0.5 text-2xl leading-[1.4] font-bold text-ink-1">{o.arrivalDate ? formatMonthDay(o.arrivalDate) : "-"}</p>
            <span className={`mt-3 inline-block w-fit rounded-md px-2.5 py-1 text-[13px] font-bold ${style.boxClassName}`}>{verdict.label}</span>
            {o.judgment === "NOT_ALLOWED" && <p className="mt-2 text-xs leading-[1.5] text-ink-5">{verdict.note}</p>}
          </div>
        );
      })}
    </div>
  );
}
