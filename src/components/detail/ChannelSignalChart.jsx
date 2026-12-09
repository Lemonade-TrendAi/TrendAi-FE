import { useState } from "react";
import Card from "@/components/common/Card";
import LineChart from "@/components/common/LineChart";
import SectionTitle from "@/components/common/SectionTitle";
import { ChartSkeleton } from "@/components/common/Skeleton";
import Toggle from "@/components/common/Toggle";
import { formatMonthDay, tickIndices } from "@/utils/format";

// 크림 시세 차트처럼: 기간 탭 + 최근 값/변화 요약 + 면 없는 꺾은선 + 오른쪽 세로축
const RANGES = [
  { key: 7, label: "1주" },
  { key: 14, label: "2주" },
  { key: 0, label: "전체" },
];
const UP = "text-danger"; // 오른 값은 빨강, 내린 값은 파랑 (한국 시세 표시 관례)
const DOWN = "text-[#2563eb]";
const lastValue = (arr) => [...arr].reverse().find((v) => v != null) ?? null;
const firstValue = (arr) => arr.find((v) => v != null) ?? null;

// Figma 카드 안쪽 좌표 기준 (SVG는 카드 y=120부터 시작)
const PLOT = { left: 24, right: 1090, top: 24, bottom: 200 };
const CHANNELS = [
  { key: "youtube", label: "유튜브 리뷰 영상", color: "var(--color-channel-youtube)" },
  { key: "search", label: "네이버 검색량", color: "var(--color-channel-search)" },
  { key: "shopping", label: "네이버 쇼핑 클릭", color: "var(--color-channel-shopping)" },
];
// 가로 가이드선은 지우고(투명), 평소선(1.0)은 점선, 맨 아래(0.5)는 실선 축으로 둔다. 글자는 오른쪽에 붙는다
const GRID = [2.5, 2, 1.5, 1, 0.5].map((value) => ({
  value,
  label: value.toFixed(1),
  color: value === 1 ? "var(--color-grid-dash)" : value === 0.5 ? "var(--color-border)" : "transparent",
  dash: value === 1 ? "2 2" : undefined,
}));

// 채널별 시차 신호 추이 (유튜브 → 검색량 → 쇼핑 클릭). 재현 모드를 켜면 "작년 정점일" 텍스트 배지가 나타난다.
// 작년 쇼핑 클릭 곡선(replay.shopping)은 단위가 달라서(요청기간 최댓값=100 기준 상대값 vs 증가 비율 배수) 그래프에 겹쳐 그리지 않는다.
// 축을 따로 둘지, 증가 비율로 변환할지 팀 결정 전까지 보류.
// loading: 불러오는 중. 제목/설명/범례/안내 글자는 그대로 두고 그래프만 로딩 그림(Figma)으로 비운다. 재현 모드 토글은 숨긴다.
export default function ChannelSignalChart({ signals, replay, loading = false }) {
  const [showLastYear, setShowLastYear] = useState(false);
  const [range, setRange] = useState(0); // 0 = 전체
  const total = signals?.dates?.length ?? 0;
  const count = range && range < total ? range : total; // 보여줄 최근 일수
  const tail = (arr) => arr.slice(arr.length - count);

  if (loading) {
    return (
      <Card className="px-[23px] pt-[23px] pb-6" aria-busy="true">
        <SectionTitle
          title="채널별 시차 신호 추이"
          description="유튜브 리뷰 영상 → 네이버 검색량 → 네이버 쇼핑 클릭량 증가 비율 비교"
        />
        <ul className="mt-4 flex flex-wrap items-center gap-x-[52px] gap-y-1 text-xs leading-[1.5] text-ink-4">
          {CHANNELS.map(({ key, label, color }) => (
            <li key={key} className="flex items-center gap-[7px]">
              <span className="size-2 rounded-full" style={{ background: color }} />
              {label}
            </li>
          ))}
        </ul>
        {/* 실제 그래프 영역(높이 240)과 맞추려고 그래프 200 + 여백 */}
        <ChartSkeleton className="mt-[17px] h-[200px]" />
        <p className="mt-[37px] text-[11px] leading-[1.5] text-ink-6">
          각 신호의 최근 7일 대비 직전 28일 증가 비율 기준 · 매일 19:00 KST 갱신
        </p>
      </Card>
    );
  }

  if (!count) {
    return (
      <Card className="px-[23px] pt-[23px] pb-6">
        <SectionTitle
          title="채널별 시차 신호 추이"
          description="유튜브 리뷰 영상 → 네이버 검색량 → 네이버 쇼핑 클릭량 증가 비율 비교"
        />
        <p className="mt-4 text-sm text-ink-5">채널별 신호 데이터가 아직 없어요.</p>
      </Card>
    );
  }

  const shown = CHANNELS.filter(({ key }) => signals[key]?.length === total);
  const series = shown.map(({ key, color }) => ({
    data: tail(signals[key]),
    color,
    strokeWidth: 1.6,
  }));
  const dates = tail(signals.dates);
  const xStep = count > 21 ? 4 : count > 10 ? 2 : 1;
  // 채널별 요약: 가장 최근 값과, 고른 기간 처음 대비 변화율
  const summary = shown.map(({ key, label, color }) => {
    const part = tail(signals[key]);
    const last = lastValue(part);
    const first = firstValue(part);
    const change = last != null && first ? ((last - first) / first) * 100 : null;
    return { key, label, color, last, change };
  });
  return (
    <Card className="px-[23px] pt-[23px] pb-6">
      <div className="flex items-start justify-between">
        <SectionTitle
          title="채널별 시차 신호 추이"
          description="유튜브 리뷰 영상 → 네이버 검색량 → 네이버 쇼핑 클릭량 증가 비율 비교"
        />
        <div className="mt-[3px] flex items-center gap-[78px]">
          <span className="text-xs leading-[1.5] text-ink-note">재현 모드 (작년 기준)</span>
          <Toggle checked={showLastYear} onChange={setShowLastYear} label="재현 모드 (작년 기준)" />
        </div>
      </div>

      {/* 채널별 최근 값 + 기간 대비 변화 (크림의 "최근 시세 ▲3,000원(+2.4%)" 줄) */}
      <ul className="mt-5 flex flex-wrap items-start gap-x-10 gap-y-3">
        {summary.map(({ key, label, color, last, change }) => (
          <li key={key}>
            <p className="flex items-center gap-[7px] text-xs leading-[1.5] text-ink-4">
              <span className="size-2 rounded-full" style={{ background: color }} />
              {label}
            </p>
            <p className="mt-0.5 text-lg leading-[1.4] font-bold text-ink-1">
              {last != null ? `${last.toFixed(2)}배` : <span className="text-sm font-normal text-ink-5">데이터 없음</span>}
              {change != null && (
                <span className={`ml-1.5 text-sm font-bold ${change >= 0 ? UP : DOWN}`}>
                  {change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(1)}%
                </span>
              )}
            </p>
          </li>
        ))}
        {showLastYear && (
          <li
            className={`rounded-full px-3 py-1 text-xs leading-[1.5] font-bold ${
              replay?.peakDate ? "bg-warn-soft text-warn" : "bg-surface-soft text-ink-5"
            }`}
          >
            {replay?.peakDate ? `작년 정점일: ${replay.peakDate}` : "작년 정점일 정보가 아직 없어요"}
          </li>
        )}
      </ul>

      {/* 기간 탭 */}
      <div role="tablist" aria-label="그래프 기간" className="mt-5 flex max-w-[360px] rounded-xl bg-[#f4f4f4] p-1">
        {RANGES.filter((r) => r.key === 0 || r.key < total).map((r) => (
          <button
            key={r.key}
            type="button"
            role="tab"
            aria-selected={range === r.key}
            onClick={() => setRange(r.key)}
            className={`h-8 flex-1 cursor-pointer rounded-lg text-sm transition-colors ${
              range === r.key ? "bg-surface font-bold text-ink-1 shadow-sm" : "text-ink-4 hover:text-ink-2"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      <LineChart
        className="-mx-[23px] mt-[13px] w-[calc(100%+46px)]"
        height={240}
        plot={PLOT}
        yMin={0.5}
        yMax={2.5}
        pointCount={count}
        grid={GRID}
        yLabelSide="right"
        xLabels={tickIndices(count, xStep).map((index) => ({ index, label: formatMonthDay(dates[index]) }))}
        xLabelOffset={22}
        series={series}
      >
        {({ yOf }) => (
          <>
            {/* 오른쪽 세로축 */}
            <line x1={PLOT.right} x2={PLOT.right} y1={PLOT.top} y2={PLOT.bottom} style={{ stroke: "var(--color-border)" }} />
            <text x="1008" y={yOf(1) + 11.5} dominantBaseline="central" fontSize="10" className="fill-ink-6">
              1.0 = 평소
            </text>
          </>
        )}
      </LineChart>

      <p className="mt-2 text-[11px] leading-[1.5] text-ink-6">
        각 신호의 최근 7일 대비 직전 28일 증가 비율 기준 · 매일 19:00 KST 갱신
      </p>
    </Card>
  );
}
