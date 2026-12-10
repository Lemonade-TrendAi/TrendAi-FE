import Skeleton from "@/components/common/Skeleton";
import { SUPPLY_OPTIONS } from "@/constants/orderSettings";
import { VERDICT_STYLE } from "@/constants/ui";
import { evaluateItem, verdictOf } from "@/utils/boardRules";
import { formatMonthDay } from "@/utils/format";

// 날짜(YYYY-MM-DD)에 일수를 더한다 (시간대 영향 없게 UTC로 계산)
function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// 판정 배지: 카드 오른쪽 빈 자리에 크게 놓는다.
// "가능 — 늦어질 수 있음"처럼 " — "로 이어진 긴 문구는 앞 단어("가능")만 크게(26px) 쓰고, 뒤 설명은 작게(14px) 아래 줄에 붙여서 칸에 맞춘다.
function VerdictBadge({ label, className }) {
  const [main, sub] = label.split(" — ");
  return (
    <span className={`max-w-[48%] shrink-0 self-center rounded-xl px-5 py-3 text-center break-keep ${className}`}>
      <span className="block text-[26px] leading-[1.25] font-bold">{main}</span>
      {sub && <span className="mt-1 block text-sm leading-[1.4] font-bold opacity-80">{sub}</span>}
    </span>
  );
}

const labelOf = (type) => SUPPLY_OPTIONS.find((o) => o.type === type)?.label ?? type;

// 판매 구간(windowStart~windowEnd) 동안의 예상 수요(q50) 평균 = "정점 대비 몇 %" 시기에 파는지.
// q50은 판정 기준(가능 40% / 위험 20%)과 같은 척도(정점 대비 0~1)라서 숫자만 봐도 판정 이유가 보인다.
// 구간이 곡선 날짜(56일) 밖이면 null.
function windowDemand(curve, start, end) {
  if (!start || !end || !curve?.dates || !curve?.q50) return null;
  const values = curve.dates.flatMap((d, i) => (d >= start && d <= end && typeof curve.q50[i] === "number" ? [curve.q50[i]] : []));
  if (values.length === 0) return null;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100);
}

// 공급 방식 3종 비교: 국내·항공·해운을 나란히 놓고 도착일·판매 구간·그 시기 수요 수준·판정을 보여 준다.
// 타임라인 응답의 options를 쓴다. 지금 내 설정인 방식은 테두리로, 서버 추천 방식은 "추천" 뱃지로 표시한다.
// 응답이 없거나 실패하면 이 카드는 조용히 숨긴다 (상세 페이지를 막지 않는다).
export default function SupplyCompare({ analysis, timeline, settings }) {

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

  const deadline = timeline.data.judgeable ? timeline.data.deadline : null;
  const customEv = settings.supplyType === "CUSTOM" && analysis ? evaluateItem(analysis, settings, deadline) : null;
  const selected = analysis ? evaluateItem(analysis, settings, deadline).supplyType : settings.supplyType;
  // 직접 입력 카드: 기준일(곡선 첫 날 = 오늘)에 내가 쓴 일수를 더해 도착일로 보여 준다
  const baseDate = timeline.data.curve?.dates?.[0];
  const customArrival = customEv && customEv.leadDays > 0 && baseDate ? addDays(baseDate, customEv.leadDays) : null;
  const best = analysis?.bestOption ?? null;
  // 곡선을 못 믿을 때(curveStatus가 OK가 아니거나 판정 불가)는 수요 숫자를 숨기고 기존 판정만 보여 준다
  const showDemand = timeline.data.curveStatus === "OK" && timeline.data.judgeable === true;

  return (
    <div className="flex flex-col gap-3">
    <div className={`grid grid-cols-1 gap-4 ${customEv ? "md:grid-cols-4" : "md:grid-cols-3"}`}>
      {options.map((o) => {
        const verdict = verdictOf(o);
        const style = VERDICT_STYLE[o.judgment] ?? VERDICT_STYLE.UNKNOWN;
        const isSelected = o.supplyType === selected;
        const demand = showDemand ? windowDemand(timeline.data.curve, o.windowStart, o.windowEnd) : null;
        return (
          <div
            key={o.supplyType}
            className={`relative flex items-stretch justify-between gap-3 rounded-xl bg-surface px-[23px] py-5 ${isSelected ? "border-2 border-ink-1" : "border border-border"}`}
          >
            <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center gap-2">
              <p className="text-base font-bold text-ink-1">{labelOf(o.supplyType)}</p>
              {o.supplyType === best && (
                <span className="rounded-md bg-tag px-1.5 py-0.5 text-[11px] font-bold text-primary">추천</span>
              )}
            </div>
            {/* "내 설정"은 판정 배지 쪽, 카드 오른쪽 위 모서리에 둔다 */}
            {isSelected && <span className="absolute top-5 right-[23px] text-[11px] text-ink-5">내 설정</span>}
            <p className="mt-3 text-xs text-ink-5">오늘 주문하면 도착</p>
            <p className="mt-0.5 text-2xl leading-[1.4] font-bold text-ink-1">{o.arrivalDate ? formatMonthDay(o.arrivalDate) : "-"}</p>
            {o.windowStart && o.windowEnd && (
              <p className="mt-2 text-[13px] leading-[1.5] text-ink-3">
                <span className="text-ink-5">판매 구간 </span>
                {formatMonthDay(o.windowStart)} ~ {formatMonthDay(o.windowEnd)}
              </p>
            )}
            {demand !== null && (
              <p className="mt-0.5 text-[13px] leading-[1.5] text-ink-3">
                <span className="text-ink-5">그때 수요 </span>
                <span className="font-bold text-ink-1">정점 대비 {demand}%</span>
              </p>
            )}
            {o.judgment === "NOT_ALLOWED" && <p className="mt-2 text-xs leading-[1.5] text-ink-5">{verdict.note}</p>}
            </div>
            <VerdictBadge label={verdict.label} className={style.boxClassName} />
          </div>
        );
      })}
      {customEv && (
        <div className="relative flex items-stretch justify-between gap-3 rounded-xl border-2 border-ink-1 bg-surface px-[23px] py-5">
          <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-2">
            <p className="text-base font-bold text-ink-1">직접 입력 ({customEv.leadDays}일)</p>
          </div>
          <span className="absolute top-5 right-[23px] text-[11px] text-ink-5">내 설정</span>
          <p className="mt-3 text-xs text-ink-5">오늘 주문하면 도착</p>
          <p className="mt-0.5 text-2xl leading-[1.4] font-bold text-ink-1">{customArrival ? formatMonthDay(customArrival) : "-"}</p>
          <p className="mt-2 text-xs leading-[1.5] text-ink-5">{verdictOf(customEv).note}</p>
          </div>
          <VerdictBadge label={verdictOf(customEv).label} className={(VERDICT_STYLE[customEv.judgment] ?? VERDICT_STYLE.UNKNOWN).boxClassName} />
        </div>
      )}
    </div>
    <p className="text-xs leading-[1.6] text-ink-5">
      도착해서 팔기 시작할 때의 수요를 기준으로 판정해요. 수요는 오르내릴 수 있어서, 더 빨리 도착해도 수요가 낮은 시기에 걸리면 판정이 나쁠 수 있어요.
    </p>
    </div>
  );
}
