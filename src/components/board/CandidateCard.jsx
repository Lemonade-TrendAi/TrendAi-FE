import { Link } from "react-router-dom";
import { BOARD_VERDICT_STYLE } from "@/constants/board";
import { peakText, verdictOf } from "@/utils/boardRules";

// 후보 카드 한 장. 카드 전체가 눌리면 상세 분석(/detail/:id)으로 이동하고, ×는 따로 동작한다.
// serverLineOk: 내 설정이 서버 계산 기준과 같아서 서버가 준 안내 문장(summaryLine)을 그대로 써도 될 때
export default function CandidateCard({ item, ev, serverLineOk, onRemove }) {
  const verdict = verdictOf(ev);
  const hasPeak = ev.used !== null; // 정점 정보가 없으면(null) 줄째 숨긴다

  // 안내 문장: 서버 문장(summaryLine)은 추천 공급 방식 기준이라, 내 설정이 같을 때만 쓴다. 아니면 판정별 기본 안내를 쓴다
  const serverLine = item.summaryLine?.trim();
  const line = serverLine && serverLineOk && !ev.switchedToSea ? serverLine : verdict.note;

  return (
    <article className={`relative flex ${hasPeak ? "h-[271px]" : "h-[230px]"} cursor-pointer flex-col rounded-xl border border-bd-line bg-surface px-[19px] pt-[19px] pb-[18px] shadow-[0px_3px_12px_rgba(16,32,51,0.05)] transition-all duration-200 hover:-translate-y-1 hover:shadow-md`}>
      <div className="relative h-6">
        <span className="inline-block rounded-[5px] bg-bd-tag px-2.5 py-[3px] text-[11px] leading-[17px] font-medium text-bd-muted">
          {item.category}
        </span>
        <button
          type="button"
          onClick={() => onRemove(item.keywordId)}
          aria-label={`${item.name} 후보에서 삭제`}
          className="absolute -top-1 -right-1 z-10 flex size-8 cursor-pointer items-start justify-center text-[23px] leading-9 text-bd-icon"
        >
          ×
        </button>
      </div>

      <h3 className="mt-[9px] truncate text-2xl leading-[37px] font-bold text-bd-ink">{item.name}</h3>

      {hasPeak && (
        <div className="mt-4 flex h-[25px] items-center gap-2">
          <span className="text-xs leading-[19px] text-bd-faint">예상 정점</span>
          <span className="text-base leading-[25px] font-bold text-bd-text">{peakText(ev.used)}</span>
        </div>
      )}

      <div
        className={`${hasPeak ? "mt-[13px]" : "mt-4"} flex h-11 items-center justify-center rounded-[7px] text-[15px] leading-[23px] font-bold whitespace-pre ${BOARD_VERDICT_STYLE[ev.judgment] ?? BOARD_VERDICT_STYLE.UNKNOWN}`}
      >
        {verdict.label}
      </div>

      <p className="mt-[13px] text-[13px] leading-5 text-bd-muted">
        {ev.switchedToSea && <span className="font-bold">해운 기준 · </span>}
        {line}
      </p>

      <Link
        to={`/detail/${item.keywordId}`}
        className="absolute inset-0 rounded-xl"
        aria-label={`${item.name} 상세 분석 보기`}
      />
    </article>
  );
}
