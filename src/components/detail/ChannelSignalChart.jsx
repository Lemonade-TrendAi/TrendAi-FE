import { useState } from "react";
import Card from "@/components/common/Card";
import LineChart from "@/components/common/LineChart";
import SectionTitle from "@/components/common/SectionTitle";
import { ChartSkeleton } from "@/components/common/Skeleton";
import Toggle from "@/components/common/Toggle";
import { formatMonthDay } from "@/utils/format";

// 채널(유튜브/검색량/쇼핑 클릭)마다 캔들 차트를 따로 보여 준다. 기간 탭(1주/전체)은 세 차트가 같이 쓴다.
const RANGES = [
  { key: 7, label: "1주" },
  { key: 0, label: "전체" },
];
const UP = "text-danger"; // 오른 값은 빨강, 내린 값은 파랑 (한국 시세 표시 관례)
const DOWN = "text-[#2563eb]";
const lastValue = (arr) => [...arr].reverse().find((v) => v != null) ?? null;
const firstValue = (arr) => arr.find((v) => v != null) ?? null;

// Figma 카드 안쪽 좌표 기준 (SVG는 카드 y=120부터 시작)
// 차트 세 개를 가로로 나란히 놓으니, 칸 하나 폭(약 400px)에 맞춘 좌표로 그린다
const CHART_W = 400;
const PLOT = { left: 8, right: 336, top: 24, bottom: 200 };
const CHANNELS = [
  { key: "youtube", label: "유튜브 리뷰 영상", color: "var(--color-channel-youtube)" },
  { key: "search", label: "네이버 검색량", color: "var(--color-channel-search)" },
  { key: "shopping", label: "네이버 쇼핑 클릭", color: "var(--color-channel-shopping)" },
];
// 주식 차트(캔들)처럼 그린다: 빨강 = 오른 봉, 파랑 = 내린 봉 (한국 시세 관례)
//  - 하루 값 하나뿐이라, 며칠을 한 봉으로 묶는다: 시가 = 직전 봉의 종가, 종가 = 묶음의 마지막 값, 고가/저가 = 묶음 안 최고/최저
//  - 봉이 TARGET_CANDLES개 안팎이 되도록 묶음 크기를 정한다 (28일이면 2일씩 14봉, 2주 이하는 하루씩)
const TARGET_CANDLES = 20;
const CANDLE_UP = "#e5322d";
const CANDLE_DOWN = "#2563eb";

function buildCandles(values, dates) {
  const size = Math.max(1, Math.ceil(values.length / TARGET_CANDLES));
  const slots = Math.ceil(values.length / size);
  const candles = [];
  let prevClose = null;
  for (let slot = 0; slot < slots; slot++) {
    const part = values.slice(slot * size, (slot + 1) * size).filter((v) => v != null);
    if (!part.length) continue;
    const open = prevClose ?? part[0];
    const close = part[part.length - 1];
    candles.push({
      slot,
      date: dates[slot * size],
      endDate: dates[Math.min((slot + 1) * size, values.length) - 1],
      open,
      close,
      high: Math.max(open, ...part),
      low: Math.min(open, ...part),
    });
    prevClose = close;
  }
  return { candles, slots };
}

// 세로축을 값 범위에 맞춰 "딱 떨어지는" 눈금으로 잡는다
function niceAxis(min, max) {
  const span = Math.max(max - min, 0.1);
  const rough = (span * 1.15) / 4;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((v) => v >= rough);
  const lo = Math.floor((min - span * 0.05) / step) * step;
  const hi = Math.ceil((max + span * 0.05) / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Number(v.toFixed(4)));
  return { yMin: ticks[0], yMax: ticks[ticks.length - 1], ticks };
}

// 채널 하나의 캔들 차트. 마우스를 봉에 올리면 그 봉의 값을 말풍선으로 보여 준다.
function CandleChart({ values, dates }) {
  const [hovered, setHovered] = useState(null); // 마우스를 올린 봉의 slot
  const { candles, slots } = buildCandles(values, dates);
  if (!candles.length) return <p className="mt-3 text-sm text-ink-5">아직 데이터가 없어요.</p>;
  const axis = niceAxis(Math.min(...candles.map((c) => c.low)), Math.max(...candles.map((c) => c.high)));
  const labelEvery = Math.max(1, Math.ceil(slots / 4));
  return (
        <LineChart
          className="mt-[8px] w-full"
          width={CHART_W}
          height={240}
          plot={PLOT}
          yMin={axis.yMin}
          yMax={axis.yMax}
          pointCount={slots + 2}
          grid={axis.ticks.map((value) => ({
            value,
            label: value.toFixed(2).replace(/0$/, ""),
            color: value === 1 ? "var(--color-grid-dash)" : "var(--color-border)",
            dash: value === 1 ? "2 2" : undefined,
            opacity: value === 1 ? 1 : 0.6,
          }))}
          yLabelSide="right"
          xLabels={candles
            .filter((c) => c.slot % labelEvery === 0)
            .map((c) => ({ index: c.slot + 1, label: formatMonthDay(c.date) }))}
          xLabelOffset={22}
          series={[]}
        >
          {({ xOf, yOf }) => {
            const step = (PLOT.right - PLOT.left) / (slots + 1);
            const bodyW = Math.min(26, step * 0.62);
            const last = candles[candles.length - 1];
            const lastUp = last.close >= candles[0].open;
            return (
              <>
                {/* 오른쪽 세로축 */}
                <line x1={PLOT.right} x2={PLOT.right} y1={PLOT.top} y2={PLOT.bottom} style={{ stroke: "var(--color-border)" }} />
                {candles.map((c) => {
                  const up = c.close >= c.open;
                  const color = up ? CANDLE_UP : CANDLE_DOWN;
                  const x = xOf(c.slot + 1);
                  const top = yOf(Math.max(c.open, c.close));
                  const bottom = yOf(Math.min(c.open, c.close));
                  return (
                    <g key={c.slot}>
                      {hovered === c.slot && (
                        <rect x={x - step / 2} y={PLOT.top} width={step} height={PLOT.bottom - PLOT.top} style={{ fill: "var(--color-border)" }} opacity="0.35" />
                      )}
                      <line x1={x} x2={x} y1={yOf(c.high)} y2={yOf(c.low)} strokeWidth="1.4" style={{ stroke: color }} />
                      <rect x={x - bodyW / 2} y={top} width={bodyW} height={Math.max(1.5, bottom - top)} style={{ fill: color }} />
                    </g>
                  );
                })}
                {/* 마우스를 올릴 칸: 봉 하나 폭만큼 투명하게 덮어서 가는 꼬리 위에서도 잘 잡힌다 */}
                {candles.map((c) => (
                  <rect
                    key={`hit-${c.slot}`}
                    x={xOf(c.slot + 1) - step / 2}
                    y={PLOT.top}
                    width={step}
                    height={PLOT.bottom - PLOT.top}
                    fill="transparent"
                    onMouseEnter={() => setHovered(c.slot)}
                    onMouseLeave={() => setHovered(null)}
                  />
                ))}
                {hovered != null &&
                  (() => {
                    const c = candles.find((k) => k.slot === hovered);
                    if (!c) return null;
                    const W = 132;
                    const H = 84;
                    const tx = Math.min(Math.max(xOf(c.slot + 1) - W / 2, PLOT.left), PLOT.right - W);
                    const above = yOf(c.high) - H - 8;
                    const ty = above >= 0 ? above : Math.min(yOf(c.low) + 8, 240 - H);
                    const up = c.close >= c.open;
                    const rows = [
                      ["시작", c.open],
                      ["최고", c.high],
                      ["최저", c.low],
                      ["끝", c.close],
                    ];
                    return (
                      <g pointerEvents="none">
                        <rect x={tx} y={ty} width={W} height={H} rx="6" fill="#111" opacity="0.92" />
                        <text x={tx + 10} y={ty + 15} fontSize="10.5" fontWeight="700" fill="#fff">
                          {c.date === c.endDate ? formatMonthDay(c.date) : `${formatMonthDay(c.date)} ~ ${formatMonthDay(c.endDate)}`}
                        </text>
                        {rows.map(([name, v], i) => (
                          <g key={name}>
                            <text x={tx + 10} y={ty + 32 + i * 13} fontSize="10.5" fill="#bbb">
                              {name}
                            </text>
                            <text
                              x={tx + W - 10}
                              y={ty + 32 + i * 13}
                              textAnchor="end"
                              fontSize="10.5"
                              fontWeight="700"
                              fill={name === "끝" ? (up ? "#ff6b66" : "#6ea0ff") : "#fff"}
                            >
                              {v.toFixed(2)}배
                            </text>
                          </g>
                        ))}
                      </g>
                    );
                  })()}
                {/* 가장 최근 값 표시 (주식 앱의 현재가 꼬리표) */}
                <g>
                  <rect x={PLOT.right + 2} y={yOf(last.close) - 9} width="54" height="18" rx="3" style={{ fill: lastUp ? CANDLE_UP : CANDLE_DOWN }} />
                  <text x={PLOT.right + 29} y={yOf(last.close)} textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight="700" fill="#fff">
                    {last.close.toFixed(2)}
                  </text>
                </g>
              </>
            );
          }}
        </LineChart>
  );
}

// 채널 하나의 칸: 이름 + 최근 값/변화 + 1주/전체 탭 + 캔들 차트. 기간 탭은 채널마다 따로 고른다.
function ChannelPanel({ label, color, values, dates }) {
  const [range, setRange] = useState(0); // 0 = 전체
  const total = values.length;
  const count = range && range < total ? range : total; // 보여줄 최근 일수
  const part = values.slice(total - count);
  const partDates = dates.slice(total - count);
  const last = lastValue(part);
  const first = firstValue(part);
  const change = last != null && first ? ((last - first) / first) * 100 : null;
  return (
    <section className="min-w-0 border-t border-border pt-5 lg:border-t-0 lg:pt-0">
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
      {last != null && (
        <>
          <div role="tablist" aria-label={`${label} 그래프 기간`} className="mt-3 flex max-w-[200px] rounded-xl bg-[#f4f4f4] p-1">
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
          <CandleChart values={part} dates={partDates} />
        </>
      )}
    </section>
  );
}

// 채널별 시차 신호 추이 (유튜브 → 검색량 → 쇼핑 클릭). 재현 모드를 켜면 "작년 정점일" 텍스트 배지가 나타난다.
// 작년 쇼핑 클릭 곡선(replay.shopping)은 단위가 달라서(요청기간 최댓값=100 기준 상대값 vs 증가 비율 배수) 그래프에 겹쳐 그리지 않는다.
// 축을 따로 둘지, 증가 비율로 변환할지 팀 결정 전까지 보류.
// loading: 불러오는 중. 제목/설명/범례/안내 글자는 그대로 두고 그래프만 로딩 그림(Figma)으로 비운다. 재현 모드 토글은 숨긴다.
export default function ChannelSignalChart({ signals, replay, loading = false }) {
  const [showLastYear, setShowLastYear] = useState(false);
  const total = signals?.dates?.length ?? 0;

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

  if (!total) {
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

      {showLastYear && (
        <p
          className={`mt-3 inline-block rounded-full px-3 py-1 text-xs leading-[1.5] font-bold ${
            replay?.peakDate ? "bg-warn-soft text-warn" : "bg-surface-soft text-ink-5"
          }`}
        >
          {replay?.peakDate ? `작년 정점일: ${replay.peakDate}` : "작년 정점일 정보가 아직 없어요"}
        </p>
      )}

      {/* 채널마다 칸을 따로 둔다 (기간 탭도 채널별) */}
      <div className="mt-7 grid gap-x-8 gap-y-8 lg:grid-cols-3">
      {shown.map(({ key, label, color }) => (
        <ChannelPanel key={key} label={label} color={color} values={signals[key]} dates={signals.dates} />
      ))}
      </div>

      <p className="mt-4 text-[11px] leading-[1.5] text-ink-6">
        각 신호의 최근 7일 대비 직전 28일 증가 비율 기준 · 매일 19:00 KST 갱신
      </p>
    </Card>
  );
}
