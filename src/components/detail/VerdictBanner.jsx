import Skeleton from "@/components/common/Skeleton";
import { SUPPLY_OPTIONS } from "@/constants/orderSettings";
import { VERDICT_STYLE } from "@/constants/ui";
import { evaluateItem, verdictOf } from "@/utils/boardRules";
import { formatMonthDay } from "@/utils/format";

const labelOf = (type) => SUPPLY_OPTIONS.find((o) => o.type === type)?.label ?? type;

// 상세 페이지 맨 위 한 줄 결론: "내가 고른 공급 방식 기준 판정" + "언제까지 도착하면 되는지"
// bare: 상품 카드 안에 넣을 때 쓰는 모양(테두리·배경·바깥 여백 없음). 판정 라벨 아래에 설명 문장이 놓인다.
// 판정 색은 이용 가이드·요약 카드와 같다. 도착 마감 날짜는 타임라인 응답(deadline.goDate)이 있을 때만 붙인다.
// settings: 이 상품의 공급 방식·판매 준비 기간 (useProductSettings)
export default function VerdictBanner({ analysis, timeline, settings, loading = false, bare = false }) {
  const wrapClass = bare ? "" : "rounded-xl border border-border bg-surface px-[23px] py-4";

  if (loading || !analysis) {
    return (
      <div className={`flex items-center gap-4 ${wrapClass}`} aria-busy="true">
        <Skeleton className="h-10 w-[150px] rounded-lg" />
        <Skeleton className="h-5 w-[320px] max-w-full rounded" />
      </div>
    );
  }

  const deadline = timeline?.data?.judgeable ? timeline.data.deadline : null;
  const ev = evaluateItem(analysis, settings, deadline);
  const verdict = verdictOf(ev);
  const style = VERDICT_STYLE[ev.judgment] ?? VERDICT_STYLE.UNKNOWN;
  const goDate = timeline?.data?.judgeable ? timeline.data.deadline?.goDate : null;
  const supply = ev.supplyType === "CUSTOM" ? `직접 입력 (${ev.leadDays}일)` : labelOf(ev.supplyType);

  return (
    <div className={`flex flex-col gap-3 ${bare ? "items-start" : "md:flex-row md:items-center md:gap-5"} ${wrapClass}`}>
      <span className={`inline-flex h-10 w-fit shrink-0 items-center rounded-lg px-4 text-lg font-bold whitespace-nowrap ${style.boxClassName}`}>
        {verdict.label}
      </span>
      <div className="min-w-0 text-sm leading-[1.6] text-ink-3">
        <p>
          <span className="font-bold text-ink-1">{ev.switchedToSea ? "해운" : supply}</span> 기준 · {verdict.note}
        </p>
        {goDate && (
          <p>
            <span className="font-bold text-ink-1">{formatMonthDay(goDate)}</span>까지 도착하면 팔 수 있어요
          </p>
        )}
      </div>
    </div>
  );
}
