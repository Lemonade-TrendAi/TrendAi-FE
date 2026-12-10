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
    <article className="relative flex h-[274px] cursor-pointer flex-col rounded-2xl border border-bd-line bg-surface px-[22px] pt-[20px] pb-[18px] shadow-[0px_3px_12px_rgba(16,32,51,0.05)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_14px_32px_rgba(0,0,0,0.12)]">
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

      {/* 이 상품만의 발주 조건. 카드 전체를 덮는 링크(아래) 위에 올려서 선택 칸만 따로 눌린다 */}
      <div className="relative z-10 mt-auto flex items-center gap-2 pt-3">
        <select
          value={settings.supplyType}
          onChange={(e) => onSettingsChange({ supplyType: e.target.value })}
          aria-label={`${item.name} 공급 방식`}
          className="h-8 min-w-0 flex-1 cursor-pointer rounded-lg border border-bd-line bg-surface-soft px-2 text-xs text-bd-text"
        >
          {SUPPLY_CHOICES.map((type) => {
            const o = SUPPLY_OPTIONS.find((x) => x.type === type);
            return (
              <option key={type} value={type}>
                {o.label} ({o.days}일)
              </option>
            );
          })}
          {settings.supplyType === "CUSTOM" && <option value="CUSTOM">직접 입력 ({settings.customDays}일)</option>}
        </select>
        <select
          value={settings.prepDays}
          onChange={(e) => onSettingsChange({ prepDays: Number(e.target.value) })}
          aria-label={`${item.name} 판매 준비 기간`}
          className="h-8 w-[92px] shrink-0 cursor-pointer rounded-lg border border-bd-line bg-surface-soft px-2 text-xs text-bd-text"
        >
          {PREP_DAYS.map((d) => (
            <option key={d} value={d}>
              준비 {d}일
            </option>
          ))}
        </select>
      </div>

      <Link
        to={`/detail/${item.keywordId}`}
        className="absolute inset-0 rounded-2xl"
        aria-label={`${item.name} 상세 분석 보기`}
      />
    </article>
  );
}
