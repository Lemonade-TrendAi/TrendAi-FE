import { BOARD_VERDICT_STYLE } from "@/constants/board";
import { peakDate, peakText, verdictOf } from "@/utils/boardRules";
import { formatMonthDay } from "@/utils/format";

function ddayLabel(used) {
  if (used === 0) return "D-DAY";
  if (used < 0) return "지남";
  return `D-${used}`;
}

// 예상 정점일 기준 날짜순 리스트. 같은 날짜는 묶어서 한 번만 보여주고, 정점 미정 상품은 맨 아래에 모은다.
// (V2: 판정에 여유일이 없어져서, 발주 마감일 대신 예상 정점일로 줄 세운다)
export default function CandidateTimeline({ rows, dataAsOf }) {
  if (rows.length === 0) return null;

  const withDate = [];
  const undated = [];
  for (const row of rows) {
    const date = peakDate(dataAsOf, row.ev.used);
    if (date === null) undated.push(row);
    else withDate.push({ ...row, date });
  }
  withDate.sort((a, b) => a.date.localeCompare(b.date));

  const groups = [];
  for (const row of withDate) {
    const last = groups[groups.length - 1];
    if (last && last.date === row.date) last.rows.push(row);
    else groups.push({ date: row.date, rows: [row] });
  }

  return (
    <div className="rounded-xl border border-bd-line bg-surface">
      {groups.map(({ date, rows: groupRows }) => {
        const overdue = groupRows[0].ev.used < 0;
        return (
          <div key={date} className="flex gap-6 border-b border-bd-line px-5 py-4 last:border-0">
            <div className="flex w-[100px] shrink-0 items-center gap-2">
              <span className={`text-sm font-bold ${overdue ? "text-bd-faint" : "text-bd-text"}`}>
                {formatMonthDay(date)}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${
                  overdue ? "bg-bd-field text-bd-faint" : "bg-bd-tag text-bd-muted"
                }`}
              >
                {ddayLabel(groupRows[0].ev.used)}
              </span>
            </div>
            <ul className="flex flex-1 flex-col gap-2.5">
              {groupRows.map(({ item, ev }) => {
                const verdict = verdictOf(ev);
                return (
                  <li
                    key={item.keywordId}
                    className={`flex flex-wrap items-center gap-3 ${ev.used < 0 ? "text-bd-faint" : "text-bd-ink"}`}
                  >
                    <span className="font-bold">{item.name}</span>
                    <span className={`rounded px-2 py-0.5 text-xs font-bold whitespace-pre ${BOARD_VERDICT_STYLE[ev.judgment] ?? BOARD_VERDICT_STYLE.UNKNOWN}`}>
                      {verdict.label}
                    </span>
                    <span className="text-xs text-bd-muted">{peakText(ev.used)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      {undated.length > 0 && (
        <div className="flex gap-6 px-5 py-4">
          <div className="w-[100px] shrink-0 text-sm font-bold text-bd-faint">정점 미정</div>
          <ul className="flex flex-1 flex-col gap-2.5">
            {undated.map(({ item, ev }) => {
              const verdict = verdictOf(ev);
              return (
                <li key={item.keywordId} className="flex flex-wrap items-center gap-3 text-bd-faint">
                  <span className="font-bold">{item.name}</span>
                  <span className={`rounded px-2 py-0.5 text-xs font-bold whitespace-pre ${BOARD_VERDICT_STYLE[ev.judgment] ?? BOARD_VERDICT_STYLE.UNKNOWN}`}>
                    {verdict.label}
                  </span>
                  <span className="text-xs text-bd-muted">{peakText(ev.used)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
