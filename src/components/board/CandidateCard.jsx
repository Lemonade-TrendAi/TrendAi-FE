import { Link } from "react-router-dom";
import { BOARD_VERDICT, STAGE_CHIP } from "@/constants/board";
import { marginText, peakText } from "@/utils/boardRules";
import { formatChange } from "@/utils/format";

// 후보 카드 한 장. 카드 전체가 눌리면 상세 분석(/detail/:id)으로 이동하고, ×는 따로 동작한다.
// serverLineOk: 내 설정이 서버 계산 기준과 같아서 서버가 준 안내 문장(summaryLine)을 그대로 써도 될 때
export default function CandidateCard({ item, ev, serverLineOk, onRemove }) {
  const verdict = BOARD_VERDICT[ev.judgment];
  const stage = STAGE_CHIP[item.stage] ?? { label: item.stage ?? "-", className: "bg-bd-sat-bg text-bd-sat" };
  const rate = item.scoreChangeRate;
  const up = (rate ?? 0) >= 0;

  // 안내 문장: summaryLine이 비었거나 내 설정이 서버 기준과 다르면 직접 계산한 문장을 쓴다
  const serverLine = item.summaryLine?.trim();
  const line = serverLine && serverLineOk && !ev.switchedToSea ? serverLine : marginText(ev.marginDays);

  return (
    <article className="relative flex h-[420px] flex-col rounded-xl border border-bd-line bg-white px-[19px] pt-[19px] pb-[18px] shadow-[0px_3px_12px_rgba(16,32,51,0.05)]">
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

      <div className="mt-[11px] flex h-9 items-center justify-between rounded-md bg-bd-field px-3">
        <span className="text-xs leading-[19px] text-bd-faint">현재 단계</span>
        <span
          className={`flex h-6 w-[78px] items-center justify-center rounded-[5px] text-[11px] leading-[17px] font-bold ${stage.className}`}
        >
          {stage.label}
        </span>
      </div>

      <p className="mt-4 text-xs leading-[19px] text-bd-faint">트렌드 지수</p>
      <div className="-mt-px grid grid-cols-[211px_1fr] items-center">
        <p className="flex items-baseline gap-2">
          <span className="text-[30px] leading-[47px] font-bold text-bd-strong">{item.trendScore ?? "-"}</span>
          <span className="text-xs leading-[19px] text-bd-faint">점</span>
        </p>
        {rate != null && (
          <span className={`text-sm leading-[22px] font-bold ${up ? "text-rise" : "text-fall"}`}>{formatChange(rate)}</span>
        )}
      </div>

      <div className="-mt-[3px] flex h-[25px] items-center justify-between">
        <span className="text-xs leading-[19px] text-bd-faint">예상 정점</span>
        <span className="text-base leading-[25px] font-bold text-bd-text">{peakText(ev.used)}</span>
      </div>

      <div
        className={`mt-[13px] flex h-11 items-center justify-center rounded-[7px] text-[15px] leading-[23px] font-bold whitespace-pre ${verdict.boxClassName}`}
      >
        {`${verdict.icon}  ${verdict.label}`}
      </div>

      <p className="mt-[13px] text-[13px] leading-5 text-bd-muted">
        {ev.switchedToSea && <span className="font-bold">해운 기준 · </span>}
        {line}
      </p>

      <Link
        to={`/detail/${item.keywordId}`}
        className="mt-auto flex h-9 items-center justify-center rounded-md border border-bd-line bg-white text-xs leading-[19px] font-bold whitespace-pre text-bd-brand after:absolute after:inset-0 after:rounded-xl"
      >
        {"상세 리포트 보기   →"}
      </Link>
    </article>
  );
}
