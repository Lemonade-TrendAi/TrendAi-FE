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

// 판정 배지: 카드 오른쪽 빈 자리에 크게 놓는다. 위에 작은 "판정" 글자, 아래에 큰 결과.
// "가능 — 늦어질 수 있음"처럼 " — "로 이어진 긴 문구는 앞 단어("가능")만 크게 쓰고, 뒤 설명은 작게 아래 줄에 붙여서 칸에 맞춘다.
function VerdictBadge({ label, className, blocked }) {
  const [main, sub] = label.split(" — ");
  if (blocked) {
    // 사용 불가: 색 없이 회색, 금지(🚫) 모양 아이콘 + 점선 테두리로 "못 쓴다"는 느낌을 준다
    return (
      <div className="flex max-w-[46%] shrink-0 flex-col items-center justify-center gap-2 self-center rounded-2xl border-2 border-dashed border-ink-6 bg-ink-1/[0.04] px-6 py-4 text-center text-ink-4 break-keep">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M5.6 5.6 18.4 18.4" />
        </svg>
        <span className="text-[22px] leading-[1.15] font-extrabold tracking-[-0.02em]">{main}</span>
      </div>
    );
  }
  return (
    <div className={`flex max-w-[46%] shrink-0 flex-col items-center justify-center self-center rounded-2xl px-6 py-4 text-center break-keep ring-1 ring-current/10 ${className}`}>
      <span className="text-[11px] leading-none font-semibold tracking-[0.12em] opacity-60">판정</span>
      <span className="mt-2 text-[28px] leading-[1.15] font-extrabold tracking-[-0.02em]">{main}</span>
      {sub && <span className="mt-1.5 text-[13px] leading-[1.4] font-semibold opacity-80">{sub}</span>}
    </div>
  );
}

// 공급 방식 카드 한 장 (국내·항공·해운·직접 입력 공통)
//  왼쪽: 이름(+추천) → 도착일(크게) → 판매 구간·예상 수요(수요는 막대로도 보여 준다)  /  오른쪽: 판정 배지  /  오른쪽 위: "내 설정"
// 공급 방식 아이콘 (국내=트럭, 항공=비행기, 해운=배, 직접 입력=연필)
const ICON_PATHS = {
  DOMESTIC: ["M3 7h11v9H3z", "M14 10h4l3 3v3h-7z", "M9 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0z", "M19 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0z"],
  AIR: ["M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"],
  SEA: ["M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1", "M19.4 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.9 5.3 2.8 7.8", "M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6", "M12 10v4", "M12 2v3"],
  CUSTOM: ["M12 20h9", "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"],
};
function SupplyIcon({ type, selected }) {
  return (
    <span className={`flex size-8 shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${selected ? "bg-ink-1 text-white" : "bg-surface-soft text-ink-3"}`}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {(ICON_PATHS[type] ?? ICON_PATHS.CUSTOM).map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    </span>
  );
}

function SupplyCard({ type, title, recommended, selected, arrival, windowText, demand, verdict, style, note, blocked = false }) {
  return (
    <div
      aria-current={selected ? "true" : undefined}
      aria-disabled={blocked || undefined}
      // 사용 불가 카드는 사선 줄무늬 바탕 + 흑백으로 눌러 둔다
      style={blocked ? { backgroundImage: "repeating-linear-gradient(135deg, transparent 0 9px, rgba(0,0,0,0.035) 9px 10px)" } : undefined}
      className={`relative flex items-stretch justify-between gap-4 rounded-2xl bg-surface px-6 py-6 transition-all duration-300 ${blocked ? "grayscale" : ""} ${
        selected
          ? "-translate-y-1.5 shadow-[0_14px_36px_rgba(0,0,0,0.16)] ring-[3px] ring-ink-1"
          : "opacity-75 shadow-[0_1px_3px_rgba(0,0,0,0.05)] ring-1 ring-border hover:-translate-y-0.5 hover:opacity-100 hover:shadow-[0_8px_22px_rgba(0,0,0,0.1)]"
      }`}
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2.5">
          <SupplyIcon type={type} selected={selected} />
          <p className="text-base leading-[1.4] font-bold text-ink-1">{title}</p>
          {recommended && <span className="rounded-full bg-ink-1 px-2 py-0.5 text-[10px] leading-[1.4] font-bold text-white">추천</span>}
        </div>

        <p className="mt-4 text-[11px] leading-[1.4] font-medium tracking-[0.04em] text-ink-5">오늘 주문하면 도착</p>
        <p className={`mt-0.5 text-[34px] leading-[1.15] font-extrabold tracking-[-0.03em] tabular-nums ${blocked ? "text-ink-6 line-through decoration-2" : "text-ink-1"}`}>{arrival ? formatMonthDay(arrival) : "-"}</p>

        {(windowText || demand !== null) && (
          <dl className="mt-4 flex flex-col gap-1.5 border-t border-divider pt-3 text-[13px] leading-[1.4]">
            {windowText && (
              <div className="flex items-baseline gap-3">
                <dt className="w-[52px] shrink-0 text-ink-5">판매 구간</dt>
                <dd className="font-medium text-ink-2 tabular-nums">{windowText}</dd>
              </div>
            )}
            {demand !== null && (
              <div className="flex items-center gap-3">
                <dt className="w-[52px] shrink-0 text-ink-5">예상 수요</dt>
                <dd className="flex min-w-0 flex-1 items-center gap-2">
                  <span className={`h-2 min-w-[40px] flex-1 overflow-hidden rounded-full bg-track ${style.noteClassName}`}>
                    <span className="block h-full rounded-full bg-current" style={{ width: `${Math.min(100, Math.max(2, demand))}%` }} />
                  </span>
                  <span className="shrink-0 font-bold text-ink-1 tabular-nums">{demand}%</span>
                </dd>
              </div>
            )}
          </dl>
        )}

        {note && <p className="mt-3 text-xs leading-[1.5] text-ink-5">{note}</p>}
      </div>

      {selected && (
        <span role="img" aria-label="선택됨" className="absolute top-3 right-3 flex size-6 items-center justify-center rounded-full bg-ink-1 text-white">
          <svg width="12" height="12" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 5.2 4.2 7.4 8 2.8" />
          </svg>
        </span>
      )}
      <VerdictBadge label={verdict.label} className={style.boxClassName} blocked={blocked} />
    </div>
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
// 타임라인 응답의 options를 쓴다. 지금 고른 방식은 위로 살짝 뜨고 진한 테두리·그림자·체크 아이콘으로(나머지는 살짝 흐리게), 서버 추천 방식은 "추천" 뱃지로 표시한다.
// 응답이 없거나 실패하면 이 카드는 조용히 숨긴다 (상세 페이지를 막지 않는다).
export default function SupplyCompare({ analysis, timeline, settings }) {
  if (timeline.state === "loading") {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[130px] rounded-2xl" />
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
          return (
            <SupplyCard
              key={o.supplyType}
              type={o.supplyType}
              title={labelOf(o.supplyType)}
              recommended={o.supplyType === best}
              selected={o.supplyType === selected}
              arrival={o.arrivalDate}
              windowText={o.windowStart && o.windowEnd ? `${formatMonthDay(o.windowStart)} ~ ${formatMonthDay(o.windowEnd)}` : null}
              demand={showDemand ? windowDemand(timeline.data.curve, o.windowStart, o.windowEnd) : null}
              verdict={verdict}
              style={VERDICT_STYLE[o.judgment] ?? VERDICT_STYLE.UNKNOWN}
              note={o.judgment === "NOT_ALLOWED" ? verdict.note : null}
              blocked={o.judgment === "NOT_ALLOWED"}
            />
          );
        })}
        {customEv && (
          <SupplyCard
            type="CUSTOM"
            title={`직접 입력 (${customEv.leadDays}일)`}
            selected
            arrival={customArrival}
            verdict={verdictOf(customEv)}
            style={VERDICT_STYLE[customEv.judgment] ?? VERDICT_STYLE.UNKNOWN}
            demand={null}
            note={verdictOf(customEv).note}
          />
        )}
      </div>
      <p className="text-xs leading-[1.6] text-ink-5">
        도착해서 팔기 시작할 때의 수요를 기준으로 판정해요. 수요는 오르내릴 수 있어서, 더 빨리 도착해도 수요가 낮은 시기에 걸리면 판정이 나쁠 수 있어요.
      </p>
    </div>
  );
}
