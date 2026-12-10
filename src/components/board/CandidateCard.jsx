import { Link } from "react-router-dom";
import { BOARD_VERDICT_STYLE } from "@/constants/board";
import { SUPPLY_OPTIONS } from "@/constants/orderSettings";
import { PREP_DAYS, SUPPLY_CHOICES } from "@/hooks/useProductSettings";
import { verdictOf } from "@/utils/boardRules";

// 후보 카드 한 장. 카드 전체가 눌리면 상세 분석(/detail/:id)으로 이동하고, ×는 따로 동작한다.
// serverLineOk: 내 설정이 서버 계산 기준과 같아서 서버가 준 안내 문장(summaryLine)을 그대로 써도 될 때
// settings / onSettingsChange: 이 상품의 공급 방식·판매 준비 기간과, 바꿀 때 부르는 함수 (카드 맨 아래 선택 칸)
// "예상 정점"(peakDaysLeft, V1)은 새 판정(V2, 곡선)과 다른 모델이라 같이 보여주면 모순돼 보일 수 있어 아예 뺀다.
export default function CandidateCard({ item, ev, serverLineOk, settings, onSettingsChange, onRemove }) {
  const verdict = verdictOf(ev);

  // 안내 문장: 서버 문장(summaryLine)은 추천 공급 방식 기준이라, 내 설정이 같을 때만 쓴다. 아니면 판정별 기본 안내를 쓴다
  const serverLine = item.summaryLine?.trim();
  const line = serverLine && serverLineOk && !ev.switchedToSea ? serverLine : verdict.note;

  return (
    <article className="relative flex h-[324px] cursor-pointer flex-col rounded-2xl border border-bd-line bg-surface px-[22px] pt-[20px] pb-[18px] shadow-[0px_3px_12px_rgba(16,32,51,0.05)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_14px_32px_rgba(0,0,0,0.12)]">
      <div className="relative h-6">
        <span className="inline-block rounded-full bg-bd-tag px-3 py-1 text-xs leading-[17px] font-medium text-bd-muted">
          {item.category}
        </span>
        <button
          type="button"
          onClick={() => onRemove(item.keywordId)}
          aria-label={`${item.name} 후보에서 삭제`}
          className="absolute -top-1.5 -right-2 z-10 flex size-8 cursor-pointer items-center justify-center rounded-full text-[22px] leading-none text-bd-icon transition-colors hover:bg-surface-soft hover:text-ink-1"
        >
          ×
        </button>
      </div>

      <h3 className="mt-[9px] truncate text-2xl leading-[37px] font-bold text-bd-ink">{item.name}</h3>

      <div
        className={`mt-4 flex h-12 items-center justify-center rounded-xl text-base leading-[23px] font-bold whitespace-pre ${BOARD_VERDICT_STYLE[ev.judgment] ?? BOARD_VERDICT_STYLE.UNKNOWN}`}
      >
        {verdict.label}
      </div>

      <p className="mt-[13px] text-sm leading-5 text-bd-muted">
        {ev.switchedToSea && <span className="font-bold">해운 기준 · </span>}
        {line}
      </p>

      {/* 이 상품만의 발주 조건. 카드 전체를 덮는 링크(아래) 위에 올려서 이 칸만 따로 눌린다 */}
      <div className="relative z-10 mt-auto flex flex-col gap-2 pt-3">
        {/* 공급 방식: 알약 모양 선택 버튼 (고른 것은 검게) */}
        <div role="radiogroup" aria-label={`${item.name} 공급 방식`} className="flex rounded-full bg-surface-soft p-0.5 ring-1 ring-bd-line">
          {[...SUPPLY_CHOICES, ...(settings.supplyType === "CUSTOM" ? ["CUSTOM"] : [])].map((type) => {
            const o = SUPPLY_OPTIONS.find((x) => x.type === type);
            const days = type === "CUSTOM" ? settings.customDays : o.days;
            const active = settings.supplyType === type;
            return (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onSettingsChange({ supplyType: type })}
                className={`flex h-8 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center rounded-full leading-none transition-colors ${
                  active ? "bg-ink-1 text-white shadow-sm" : "text-bd-muted hover:text-ink-1"
                }`}
              >
                <span className="text-xs font-bold whitespace-nowrap">{type === "CUSTOM" ? "직접" : o.label.split(" ")[0]}</span>
                <span className={`mt-0.5 text-[10px] ${active ? "text-white/70" : "text-bd-faint"}`}>{days}일</span>
              </button>
            );
          })}
        </div>

        {/* 판매 준비 기간: 빼기(−) / 숫자 / 더하기(+) */}
        <div className="flex h-9 items-center justify-between rounded-full bg-surface-soft pr-1 pl-4 ring-1 ring-bd-line">
          <span className="text-xs text-bd-muted">판매 준비</span>
          <div className="flex items-center gap-1" role="group" aria-label={`${item.name} 판매 준비 기간`}>
            <button
              type="button"
              onClick={() => onSettingsChange({ prepDays: Math.max(0, settings.prepDays - 1) })}
              disabled={settings.prepDays <= 0}
              aria-label="준비 기간 하루 줄이기"
              className="flex size-7 cursor-pointer items-center justify-center rounded-full bg-surface text-base leading-none text-ink-2 ring-1 ring-bd-line transition-colors hover:bg-bd-field disabled:cursor-default disabled:opacity-30"
            >
              −
            </button>
            <span className="w-11 text-center text-sm font-bold text-ink-1 tabular-nums">{settings.prepDays}일</span>
            <button
              type="button"
              onClick={() => onSettingsChange({ prepDays: Math.min(PREP_DAYS[PREP_DAYS.length - 1], settings.prepDays + 1) })}
              disabled={settings.prepDays >= PREP_DAYS[PREP_DAYS.length - 1]}
              aria-label="준비 기간 하루 늘리기"
              className="flex size-7 cursor-pointer items-center justify-center rounded-full bg-surface text-base leading-none text-ink-2 ring-1 ring-bd-line transition-colors hover:bg-bd-field disabled:cursor-default disabled:opacity-30"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <Link
        to={`/detail/${item.keywordId}`}
        className="absolute inset-0 rounded-2xl"
        aria-label={`${item.name} 상세 분석 보기`}
      />
    </article>
  );
}
