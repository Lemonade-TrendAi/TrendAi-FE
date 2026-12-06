import { useEffect, useState } from "react";
import { api } from "@/api";
import Card from "@/components/common/Card";
import LineChart from "@/components/common/LineChart";
import SectionTitle from "@/components/common/SectionTitle";
import Skeleton, { ChartSkeleton } from "@/components/common/Skeleton";
import { SUPPLY_OPTIONS } from "@/constants/orderSettings";
import { VERDICT_STYLE } from "@/constants/ui";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";
import { verdictOf } from "@/utils/boardRules";
import { formatMonthDay, tickIndices } from "@/utils/format";

// 그래프 안쪽 좌표 (TrendScoreChart와 같은 틀)
const PLOT = { left: 87, right: 1107, top: 16, bottom: 142 };
const labelOf = (type) => SUPPLY_OPTIONS.find((o) => o.type === type)?.label ?? type;

// 발주 타임라인 (V2 ⑬ /api/analysis/{id}/timeline):
//  앞으로 56일 수요 곡선(정점 대비) + 도착 마감("언제까지 도착하면 팔 수 있나") + 공급 방식별 도착일·판정.
//  곡선을 못 만드는 상품(judgeable false)은 그래프 대신 안내 문구만 보여 준다.
//  준비 기간은 서버가 판정에 반영하므로 바뀌면 다시 불러온다. 실패해도 상세 페이지 전체는 막지 않는다.
export default function DemandTimeline({ keywordId, asOf }) {
  const { settings } = useOrderSettings();
  const [data, setData] = useState(null);
  const [state, setState] = useState("loading"); // loading | done | error

  useEffect(() => {
    let alive = true;
    setState("loading");
    api
      .getTimeline(keywordId, settings.prepDays, asOf)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setState("done");
      })
      .catch(() => alive && setState("error"));
    return () => {
      alive = false;
    };
  }, [keywordId, settings.prepDays, asOf]);

  const title = (
    <SectionTitle title="발주 타임라인" description="앞으로 56일 수요 곡선과, 언제까지 도착해야 팔 수 있는지 보여줘요." />
  );

  if (state === "loading") {
    return (
      <Card className="px-[23px] pt-[23px] pb-6" aria-busy="true">
        {title}
        <Skeleton className="mt-4 h-8 w-[260px] rounded-md" />
        <ChartSkeleton className="mt-4 h-[170px]" />
      </Card>
    );
  }
  if (state === "error" || !data) {
    return (
      <Card className="px-[23px] pt-[23px] pb-6">
        {title}
        <p className="mt-4 text-sm text-ink-5">발주 타임라인을 불러오지 못했어요.</p>
      </Card>
    );
  }

  const { curve, deadline, thresholds, options = [] } = data;
  const showCurve = data.judgeable && curve?.dates?.length > 0 && curve?.q50?.length > 0;

  return (
    <Card className="px-[23px] pt-[23px] pb-6">
      {title}

      {!showCurve ? (
        <p className="mt-4 text-sm leading-[1.6] text-ink-5">예측 데이터가 부족해서 아직 보여드릴 수 없어요.</p>
      ) : (
        <>
          <DeadlineSummary deadline={deadline} />
          <CurveChart curve={curve} thresholds={thresholds} goDate={deadline?.goDate} />
          <Legend hasRange={Array.isArray(curve.q10) || Array.isArray(curve.q90)} />
        </>
      )}

      {options.length > 0 && (
        <table className="mt-5 w-full border-t border-divider text-left text-sm">
          <thead>
            <tr className="text-xs text-ink-5">
              <th className="py-2.5 pr-3 font-normal">공급 방식</th>
              <th className="py-2.5 pr-3 font-normal">오늘 주문하면 판매 시작</th>
              <th className="py-2.5 font-normal">판정</th>
            </tr>
          </thead>
          <tbody>
            {options.map((o) => {
              const verdict = verdictOf(o);
              const style = VERDICT_STYLE[o.judgment] ?? VERDICT_STYLE.UNKNOWN;
              return (
                <tr key={o.supplyType} className="border-t border-divider">
                  <td className="py-3 pr-3 font-bold text-ink-2">{labelOf(o.supplyType)}</td>
                  <td className="py-3 pr-3 text-ink-3">{o.arrivalDate ? formatMonthDay(o.arrivalDate) : "-"}</td>
                  <td className="py-3">
                    <span className={`inline-block rounded-md px-2.5 py-1 text-[13px] font-bold ${style.boxClassName}`}>{verdict.label}</span>
                    {o.judgment === "NOT_ALLOWED" && <span className="ml-2 text-xs text-ink-5">{verdict.note}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Card>
  );
}

// "01.04까지 도착하면 팔 수 있어요" 한 줄 요약 + 위험 구간·보수 기준 보조 문장
function DeadlineSummary({ deadline }) {
  if (!deadline) return null;
  const { goDate, riskDate, goDays, goDaysSure } = deadline;
  return (
    <div className="mt-4">
      <p className="text-xl leading-[1.4] font-bold text-ink-1">
        {goDate ? (
          <>
            {formatMonthDay(goDate)}까지 도착하면 <span className="text-primary">팔 수 있어요</span>
          </>
        ) : (
          "오늘 바로 도착해도 판매 가능 구간이 아니에요"
        )}
      </p>
      <p className="mt-1 text-[13px] leading-[1.6] text-ink-5">
        {goDays != null && `오늘부터 ${goDays}일 안에 받으면 가능해요. `}
        {riskDate && `위험을 감수하면 ${formatMonthDay(riskDate)}까지 도착해도 돼요. `}
        {goDaysSure != null && `보수적으로 보면 ${goDaysSure}일 안에 받아야 해요.`}
      </p>
    </div>
  );
}

// 수요 곡선: 중앙(q50) 굵은 선, 범위(q10·q90) 옅은 점선, 가능/위험 기준선, 도착 마감 세로선
function CurveChart({ curve, thresholds, goDate }) {
  const count = curve.dates.length;
  const all = [...curve.q50, ...(curve.q90 ?? [])].filter((v) => v != null);
  const yMax = Math.min(2, Math.max(1, Math.ceil(Math.max(...all) * 5) / 5));
  const pct = (v) => `${Math.round(v * 100)}%`;
  const go = thresholds?.go ?? 0.4;
  const risk = thresholds?.risk ?? 0.2;

  const grid = [];
  for (let v = 0; v <= yMax + 1e-9; v += 0.2) {
    const value = Math.round(v * 10) / 10;
    const isGo = Math.abs(value - go) < 1e-9;
    const isRisk = Math.abs(value - risk) < 1e-9;
    grid.push({
      value,
      label: isGo ? `가능 ${pct(value)}` : isRisk ? `위험 ${pct(value)}` : pct(value),
      color: isGo ? "var(--color-ink-1)" : isRisk ? "var(--color-ink-6)" : "var(--color-divider)",
      dash: isGo || isRisk ? "5 4" : undefined,
    });
  }
  const goIndex = goDate ? curve.dates.indexOf(goDate) : -1;

  const series = [];
  if (Array.isArray(curve.q90)) series.push({ data: curve.q90, color: "var(--color-ink-6)", strokeWidth: 1.5, dash: "4 4", opacity: 0.6 });
  if (Array.isArray(curve.q10)) series.push({ data: curve.q10, color: "var(--color-ink-6)", strokeWidth: 1.5, dash: "4 4", opacity: 0.6 });
  series.push({ data: curve.q50, color: "var(--color-primary)", strokeWidth: 2.5, smooth: true, areaOpacity: 0.08 });

  return (
    <div className="mt-3">
      <p className="text-xs leading-[1.5] text-ink-5">예상 수요 (정점 대비)</p>
      <LineChart
        className="-mx-[23px] -mt-1.5 w-[calc(100%+46px)]"
        height={170}
        plot={PLOT}
        yMin={0}
        yMax={yMax}
        pointCount={count}
        grid={grid}
        xLabels={tickIndices(count, 7).map((index) => ({ index, label: formatMonthDay(curve.dates[index]) }))}
        xLabelOffset={17}
        series={series}
      >
        {({ xOf }) =>
          goIndex >= 0 && (
            <g>
              <line x1={xOf(goIndex)} x2={xOf(goIndex)} y1={PLOT.top} y2={PLOT.bottom} strokeDasharray="3 3" style={{ stroke: "var(--color-primary)" }} />
              <text x={xOf(goIndex)} y={PLOT.top - 5} textAnchor="middle" fontSize="11" fontWeight="700" className="fill-primary">
                도착 마감 {formatMonthDay(goDate)}
              </text>
            </g>
          )
        }
      </LineChart>
    </div>
  );
}

function Legend({ hasRange }) {
  return (
    <p className="mt-2 text-[11px] leading-[1.5] text-ink-6">
      굵은 선은 예상 수요, {hasRange ? "점선은 낮게·높게 본 범위, " : ""}가로 점선은 가능(40%)·위험(20%) 기준이에요.
    </p>
  );
}
