import { useState } from "react";
import Card from "@/components/common/Card";
import LineChart from "@/components/common/LineChart";
import SectionTitle from "@/components/common/SectionTitle";
import { ChartSkeleton } from "@/components/common/Skeleton";
import { formatMonthDay } from "@/utils/format";

// 채널(유튜브/검색량/쇼핑 클릭)마다 꺾은선 차트를 따로 보여 준다. 기간 탭(1주/전체)은 세 차트가 같이 쓴다.
const RANGES = [
  { key: 7, label: "1주" },
  { key: 0, label: "전체" },
];
const UP = "text-danger"; // 오른 값은 빨강, 내린 값은 파랑 (한국 시세 표시 관례)
const DOWN = "text-[#2563eb]";
// 값 단위: "ratio"(평소 대비 배수, 1.0 = 평소) 또는 "count"(일별 업로드 수, 가중 합).
//  유튜브 증가율(signals.youtube)은 수집이 35일 이상 쌓여야 나와서 한동안 비어 있다. 그때는 백엔드가 주는 일별 업로드 수(signals.youtubeCount)로 대신 그린다.
const hasValues = (arr) => Array.isArray(arr) && arr.some((v) => v != null);
const trim1 = (v) => String(Number(v.toFixed(1)));
const fmt = (v, unit) => (unit === "count" ? `${trim1(v)}건` : `${v.toFixed(2)}배`);
const lastValue = (arr) => [...arr].reverse().find((v) => v != null) ?? null;
const firstValue = (arr) => arr.find((v) => v != null) ?? null;

// 값이 있는 첫날~마지막 날만 남긴다. 수집 시작 전(앞)과 기준일(맨 끝, 수집기가 전날까지만 넣어서 늘 null)의 빈 날을 그래프에서 뺀다.
function trimEmpty(values, dates) {
  const first = values.findIndex((v) => v != null);
  if (first < 0) return { values, dates };
  const last = values.reduce((acc, v, i) => (v != null ? i : acc), -1);
  return { values: values.slice(first, last + 1), dates: dates.slice(first, last + 1) };
}

// Figma 카드 안쪽 좌표 기준 (SVG는 카드 y=120부터 시작)
// 차트 세 개를 가로로 나란히 놓으니, 칸 하나 폭(약 400px)에 맞춘 좌표로 그린다
const CHART_W = 400;
const PLOT = { left: 8, right: 336, top: 24, bottom: 200 };
const CHANNELS = [
  { key: "youtube", label: "유튜브 리뷰 영상", color: "var(--color-channel-youtube)" },
  { key: "search", label: "네이버 검색량", color: "var(--color-channel-search)" },
  { key: "shopping", label: "네이버 쇼핑 클릭", color: "var(--color-channel-shopping)" },
];
// 세로축을 값 범위에 맞춰 "딱 떨어지는" 눈금으로 잡는다
function niceAxis(min, max, floorZero = false) {
  const span = Math.max(max - min, 0.1);
  const rough = (span * 1.15) / 4;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((v) => v >= rough);
  const lo = floorZero ? 0 : Math.floor((min - span * 0.05) / step) * step;
  const hi = Math.ceil((max + span * 0.05) / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Number(v.toFixed(4)));
  return { yMin: ticks[0], yMax: ticks[ticks.length - 1], ticks };
}

// 채널 하나의 꺾은선 차트. 하루마다 점 하나, 점끼리 직선으로 잇는다. 마우스를 올린 날은 점과 값을 보여 준다.
function LineSignalChart({ values, dates, color, unit = "ratio" }) {
  const [hovered, setHovered] = useState(null); // 마우스를 올린 날의 index
  const n = values.length;
  const nums = values.filter((v) => v != null);
  if (n < 2 || nums.length === 0) return <p className="mt-3 text-sm text-ink-5">아직 데이터가 없어요.</p>;
  const axis = unit === "count" ? niceAxis(0, Math.max(...nums, 1), true) : niceAxis(Math.min(...nums), Math.max(...nums));
  const labelEvery = Math.max(1, Math.ceil(n / 4));
  const lastIndex = values.reduce((acc, v, i) => (v != null ? i : acc), -1);
  const lastValue = values[lastIndex];
  return (
    <LineChart
      className="mt-3 w-full"
      width={CHART_W}
      height={240}
      plot={PLOT}
      yMin={axis.yMin}
      yMax={axis.yMax}
      pointCount={n}
      grid={axis.ticks.map((value) => ({
        value,
        label: unit === "count" ? trim1(value) : value.toFixed(2).replace(/0$/, ""),
        // 증가율 그래프에서만 "평소(1.0)" 기준선을 점선으로 강조한다
        color: unit === "ratio" && value === 1 ? "var(--color-grid-dash)" : "var(--color-border)",
        dash: unit === "ratio" && value === 1 ? "2 2" : undefined,
        opacity: unit === "ratio" && value === 1 ? 1 : 0.6,
      }))}
      yLabelSide="right"
      xLabels={dates.map((d, i) => ({ index: i, label: formatMonthDay(d) })).filter((l) => l.index % labelEvery === 0)}
      xLabelOffset={22}
      series={[{ data: values, color, strokeWidth: 2 }]}
    >
      {({ xOf, yOf }) => {
        const step = (PLOT.right - PLOT.left) / (n - 1);
        const hv = hovered != null ? values[hovered] : null;
        return (
          <>
            {/* 오른쪽 세로축 */}
            <line x1={PLOT.right} x2={PLOT.right} y1={PLOT.top} y2={PLOT.bottom} style={{ stroke: "var(--color-border)" }} />
            {/* 마우스를 올릴 칸: 하루 폭만큼 세로로 투명하게 덮는다 */}
            {values.map((v, i) =>
              v == null ? null : (
                <rect
                  key={i}
                  x={xOf(i) - step / 2}
                  y={PLOT.top}
                  width={step}
                  height={PLOT.bottom - PLOT.top}
                  fill="transparent"
                  onMouseEnter={() => setHovered(i)}
                  onMouseLeave={() => setHovered(null)}
                />
              ),
            )}
            {hv != null && (
              <g pointerEvents="none">
                <line x1={xOf(hovered)} x2={xOf(hovered)} y1={PLOT.top} y2={PLOT.bottom} strokeDasharray="2 3" style={{ stroke: "var(--color-border)" }} />
                <circle cx={xOf(hovered)} cy={yOf(hv)} r="4.5" strokeWidth="2" style={{ fill: "#fff", stroke: color }} />
                {(() => {
                  const W = 96;
                  const H = 40;
                  const tx = Math.min(Math.max(xOf(hovered) - W / 2, PLOT.left), PLOT.right - W);
                  const above = yOf(hv) - H - 10;
                  const ty = above >= 0 ? above : yOf(hv) + 10;
                  return (
                    <g>
                      <rect x={tx} y={ty} width={W} height={H} rx="6" fill="#111" opacity="0.92" />
                      <text x={tx + W / 2} y={ty + 15} textAnchor="middle" fontSize="10.5" fill="#bbb">
                        {formatMonthDay(dates[hovered])}
                      </text>
                      <text x={tx + W / 2} y={ty + 31} textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#fff">
                        {fmt(hv, unit)}
                      </text>
                    </g>
                  );
                })()}
              </g>
            )}
            {/* 가장 최근 값 꼬리표 */}
            <rect x={PLOT.right + 2} y={yOf(lastValue) - 9} width="54" height="18" rx="3" style={{ fill: color }} />
            <text x={PLOT.right + 29} y={yOf(lastValue)} textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight="700" fill="#fff">
              {unit === "count" ? trim1(lastValue) : lastValue.toFixed(2)}
            </text>
          </>
        );
      }}
    </LineChart>
  );
}

// 채널 하나의 칸: 이름 + 최근 값/변화 + 1주/전체 탭 + 꺾은선 차트. 기간 탭은 채널마다 따로 고른다.
function ChannelPanel({ label, color, values, dates, unit = "ratio" }) {
  const [range, setRange] = useState(0); // 0 = 전체
  const total = values.length;
  const count = range && range < total ? range : total; // 보여줄 최근 일수
  const part = values.slice(total - count);
  const partDates = dates.slice(total - count);
  const last = lastValue(part);
  const first = firstValue(part);
  const change = unit === "ratio" && last != null && first ? ((last - first) / first) * 100 : null;
  // 업로드 수 그래프는 증가율 대신, 보이는 기간 동안 올라온 영상 수 합계를 보여 준다
  const total_ = unit === "count" ? part.reduce((a, v) => a + (v ?? 0), 0) : null;
  return (
    <section className="min-w-0 rounded-2xl bg-surface-soft p-5 ring-1 ring-border/60">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[13px] leading-[1.5] font-semibold text-ink-3">
            <span className="size-2.5 rounded-full" style={{ background: color }} />
            {label}
          </p>
          <p className="mt-1.5 text-[28px] leading-[1.2] font-extrabold tracking-[-0.02em] text-ink-1 tabular-nums">
            {last == null ? (
              <span className="text-sm font-normal tracking-normal text-ink-5">데이터 없음</span>
            ) : total_ != null ? (
              // 업로드 수 그래프: 큰 숫자는 보이는 기간(1주/전체)의 합계. 가장 최근 하루 값은 아래에 따로 작게 보여 준다
              <>
                {trim1(total_)}건<span className="ml-1.5 text-sm font-medium tracking-normal text-ink-5">{range && range < total ? "최근 1주 합계" : "기간 합계"}</span>
              </>
            ) : (
              fmt(last, unit)
            )}
          </p>
          {total_ != null && last != null && (
            <span className="mt-1.5 inline-flex items-center rounded-full bg-surface px-2.5 py-0.5 text-xs font-bold text-ink-3 ring-1 ring-border">
              최근 하루 {trim1(last)}건
            </span>
          )}
          {change != null && (
            <span className={`mt-1.5 inline-flex items-center rounded-full bg-surface px-2.5 py-0.5 text-xs font-bold ring-1 ring-border ${change >= 0 ? UP : DOWN}`}>
              {change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(1)}%
            </span>
          )}
        </div>
        {last != null && (
          <div role="tablist" aria-label={`${label} 그래프 기간`} className="flex shrink-0 rounded-full bg-surface p-0.5 ring-1 ring-border">
            {RANGES.filter((r) => r.key === 0 || r.key < total).map((r) => (
              <button
                key={r.key}
                type="button"
                role="tab"
                aria-selected={range === r.key}
                onClick={() => setRange(r.key)}
                className={`h-7 cursor-pointer rounded-full px-3 text-xs transition-colors ${
                  range === r.key ? "bg-ink-1 font-bold text-white" : "text-ink-4 hover:text-ink-2"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        )}
      </div>
      {last != null && (
        <>
          <LineSignalChart values={part} dates={partDates} color={color} unit={unit} />
        </>
      )}
    </section>
  );
}

// 채널별 시차 신호 추이 (유튜브 → 검색량 → 쇼핑 클릭). "작년 정점일" 배지를 오른쪽 위에 항상 보여 준다 (켜고 끄는 버튼 없음).
// 작년 쇼핑 클릭 곡선(replay.shopping)은 단위가 달라서(요청기간 최댓값=100 기준 상대값 vs 증가 비율 배수) 그래프에 겹쳐 그리지 않는다.
// 축을 따로 둘지, 증가 비율로 변환할지 팀 결정 전까지 보류.
// loading: 불러오는 중. 제목/설명/범례/안내 글자는 그대로 두고 그래프만 로딩 그림(Figma)으로 비운다. 재현 모드 토글은 숨긴다.
export default function ChannelSignalChart({ signals, replay, loading = false }) {
  const total = signals?.dates?.length ?? 0;

  if (loading) {
    return (
      <Card className="px-[23px] pt-[23px] pb-6" aria-busy="true">
        <SectionTitle
          titleClassName="text-2xl leading-8"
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

  if (!total) {
    return (
      <Card className="px-[23px] pt-[23px] pb-6">
        <SectionTitle
          titleClassName="text-2xl leading-8"
          title="채널별 시차 신호 추이"
          description="유튜브 리뷰 영상 → 네이버 검색량 → 네이버 쇼핑 클릭량 증가 비율 비교"
        />
        <p className="mt-4 text-sm text-ink-5">채널별 신호 데이터가 아직 없어요.</p>
      </Card>
    );
  }

  // 채널마다 보여 줄 값: 유튜브는 증가율이 비어 있고 일별 업로드 수가 있으면 업로드 수로 대신한다
  const shown = CHANNELS.flatMap((ch) => {
    const ratio = signals[ch.key];
    if (ratio?.length === total && (ch.key !== "youtube" || hasValues(ratio))) return [{ ...ch, ...trimEmpty(ratio, signals.dates), unit: "ratio" }];
    const count = ch.key === "youtube" ? signals.youtubeCount : null;
    if (count?.length === total && hasValues(count)) return [{ ...ch, ...trimEmpty(count, signals.dates), unit: "count", label: "유튜브 리뷰 영상 · 일별 업로드 수" }];
    return ratio?.length === total ? [{ ...ch, ...trimEmpty(ratio, signals.dates), unit: "ratio" }] : [];
  });
  const usingCount = shown.some((c) => c.unit === "count");
  return (
    <Card className="px-[23px] pt-[23px] pb-6">
      <div className="flex items-start justify-between">
        <SectionTitle
          titleClassName="text-2xl leading-8"
          title="채널별 시차 신호 추이"
          description={usingCount ? "유튜브 리뷰 영상(일별 업로드 수) → 네이버 검색량·쇼핑 클릭량(평소 대비 증가 비율) 비교" : "유튜브 리뷰 영상 → 네이버 검색량 → 네이버 쇼핑 클릭량 증가 비율 비교"}
        />
        {/* 켜고 끄는 버튼 없이 작년 정점일을 항상 보여 준다 */}
        <p
          className={`mt-[3px] shrink-0 rounded-full px-3 py-1 text-xs leading-[1.5] font-bold ${
            replay?.peakDate ? "bg-warn-soft text-warn" : "bg-surface-soft text-ink-5"
          }`}
        >
          {replay?.peakDate ? `작년 정점일: ${replay.peakDate}` : "작년 정점일 정보가 아직 없어요"}
        </p>
      </div>

      {/* 채널마다 칸을 따로 둔다 (기간 탭도 채널별) */}
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
      {shown.map(({ key, label, color, values, dates, unit }) => (
        <ChannelPanel key={key} label={label} color={color} values={values} dates={dates} unit={unit} />
      ))}
      </div>

      <p className="mt-4 text-[11px] leading-[1.5] text-ink-6">
        각 신호의 최근 7일 대비 직전 28일 증가 비율 기준 · 매일 19:00 KST 갱신
        {usingCount && " · 유튜브는 증가 비율이 아직 쌓이는 중이라 일별 업로드 수(키워드 가중 합)로 보여 줘요. 맨 끝 기준일은 수집 전이라 뺐어요"}
      </p>
    </Card>
  );
}
