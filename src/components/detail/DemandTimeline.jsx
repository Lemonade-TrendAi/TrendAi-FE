import { useEffect, useRef, useState } from "react";
import Card from "@/components/common/Card";
import LineChart from "@/components/common/LineChart";
import SectionTitle from "@/components/common/SectionTitle";
import Skeleton, { ChartSkeleton } from "@/components/common/Skeleton";
import { formatMonthDay, tickIndices } from "@/utils/format";

// 그래프 안쪽 좌표 (TrendScoreChart와 같은 틀)
const PLOT = { left: 87, right: 1107, top: 16, bottom: 142 };
// 선마다 색을 달리해서 한눈에 구분되게 한다 (이 그래프만 흑백이 아닌 색을 쓴다)
const COLOR = {
  demand: "#2563eb", // 예상 수요(중앙 곡선): 파랑
  go: "#16a34a", // 가능 기준선: 초록
  risk: "#dc2626", // 위험 기준선: 빨강
  deadline: "#ea580c", // 도착 마감: 주황
};
// 발주 타임라인 (V2 ⑬ /api/analysis/{id}/timeline): 앞으로 56일 수요 곡선(정점 대비) + 도착 마감("언제까지 도착하면 팔 수 있나").
//  공급 방식별 도착일·판정은 SupplyCompare 카드가 보여 준다. 응답은 useTimeline이 한 번 불러와 같이 쓴다.
//  곡선을 못 만드는 상품(judgeable false)은 그래프 대신 안내 문구만 보여 준다.
//  준비 기간은 서버가 판정에 반영하므로 바뀌면 다시 불러온다. 실패해도 상세 페이지 전체는 막지 않는다.
export default function DemandTimeline({ timeline }) {
  const { data, state } = timeline; // state: loading | done | error (useTimeline)
  const [active, setActive] = useState(null); // 범례에서 마우스를 올린 선 (q50 | go | risk | deadline) → 그래프에서 강조

  const title = (
    <SectionTitle titleClassName="text-2xl leading-8" title="발주 타임라인" description="앞으로 56일 수요 곡선과, 언제까지 도착해야 팔 수 있는지 보여줘요." />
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

  const { curve, deadline, thresholds } = data;
  const showCurve = data.judgeable && curve?.dates?.length > 0 && curve?.q50?.length > 0;
  const axis = showCurve ? getAxis(curve, thresholds) : null;

  return (
    <Card className="px-[23px] pt-[23px] pb-6">
      {title}

      {!showCurve ? (
        <p className="mt-4 text-sm leading-[1.6] text-ink-5">예측 데이터가 부족해서 아직 보여드릴 수 없어요.</p>
      ) : (
        <>
          <DeadlineSummary deadline={deadline} />
          <CurveChart curve={curve} axis={axis} goDate={deadline?.goDate} active={active} />
          <Legend hasGo={axis.hasGo} hasRisk={axis.hasRisk} hasDeadline={curve.dates.includes(deadline?.goDate)} active={active} onActive={setActive} />
        </>
      )}
    </Card>
  );
}

// "01.04까지 도착하면 팔 수 있어요" 요약 카드: 마감 날짜를 크게, 보조 정보(며칠 안·위험 감수·보수 기준)는 작은 알약으로
function DeadlineSummary({ deadline }) {
  if (!deadline) return null;
  const { goDate, riskDate, goDays, goDaysSure } = deadline;
  const chips = [
    goDays != null && { label: "가능", text: `오늘부터 ${goDays}일 안`, color: COLOR.go },
    riskDate && { label: "위험 감수", text: `${formatMonthDay(riskDate)}까지`, color: COLOR.risk },
    goDaysSure != null && { label: "보수적으로", text: `${goDaysSure}일 안`, color: COLOR.demand },
  ].filter(Boolean);
  return (
    <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-surface-soft px-5 py-4 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-4">
        <span className="h-12 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: COLOR.deadline }} aria-hidden="true" />
        <div>
          <p className="text-xs leading-[1.4] font-semibold tracking-[0.04em] text-ink-5">도착 마감</p>
          {goDate ? (
            <p className="mt-0.5 text-[26px] leading-[1.2] font-extrabold tracking-[-0.02em] text-ink-1">
              {formatMonthDay(goDate)}
              <span className="ml-2 text-base font-bold tracking-normal text-ink-3">
                까지 도착하면 <span className="text-primary">팔 수 있어요</span>
              </span>
            </p>
          ) : (
            <p className="mt-0.5 text-lg leading-[1.3] font-bold text-ink-1">오늘 바로 도착해도 판매 가능 구간이 아니에요</p>
          )}
        </div>
      </div>
      {chips.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {chips.map(({ label, text, color }) => (
            <li key={label} className="flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs leading-[1.4] text-ink-3 ring-1 ring-border">
              <span className="size-2 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
              <span className="font-semibold text-ink-2">{label}</span>
              {text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// 세로축 범위: 0~100%를 다 보여주지 않고, 예상 수요 값이 몰려 있는 구간만 확대해서 변화가 크게 보이게 한다.
//  - 값의 최저~최고에 위·아래 여유를 조금 두고, 눈금은 보기 좋은 간격(2·5·10·20%)으로 맞춘다.
//  - 가능(40%)·위험(20%) 기준선은 값 구간 근처(8%p 이내)에 있을 때만 범위에 포함하고, 멀리 있으면 그리지 않는다.
const NEAR = 0.08;
function getAxis(curve, thresholds) {
  const vals = curve.q50.filter((v) => v != null);
  const dMin = Math.min(...vals);
  const dMax = Math.max(...vals);
  const go = thresholds?.go ?? 0.4;
  const risk = thresholds?.risk ?? 0.2;
  const near = (t) => t >= dMin - NEAR && t <= dMax + NEAR;
  const hasGo = near(go);
  const hasRisk = near(risk);
  let lo = Math.min(dMin, ...(hasGo ? [go] : []), ...(hasRisk ? [risk] : []));
  let hi = Math.max(dMax, ...(hasGo ? [go] : []), ...(hasRisk ? [risk] : []));
  const span = Math.max(hi - lo, 0.06);
  lo -= span * 0.12;
  hi += span * 0.12;
  const rough = (hi - lo) / 4;
  const step = [0.02, 0.05, 0.1, 0.2, 0.25].find((v) => v >= rough) ?? 0.5;
  const yMin = Math.max(0, Math.floor(lo / step + 1e-9) * step);
  const yMax = Math.min(2, Math.max(yMin + step * 2, Math.ceil(hi / step - 1e-9) * step));
  const ticks = [];
  for (let v = yMin; v <= yMax + 1e-9; v += step) ticks.push(Math.round(v * 1000) / 1000);
  return { yMin, yMax, ticks, go, risk, hasGo, hasRisk };
}

// 수요 곡선: 중앙(q50) 꺾은선, 가능/위험 기준선, 도착 마감 세로선 (낮게·높게 본 범위 q10·q90은 그리지 않는다)
function CurveChart({ curve, axis, goDate, active }) {
  const count = curve.dates.length;
  const { yMin, yMax, ticks, go, risk } = axis;
  const pct = (v) => `${Math.round(v * 100)}%`;
  // 강조: 범례에서 고른 선은 굵고 또렷하게, 나머지는 흐리게. 아무것도 안 골랐으면 모두 보통
  const dim = (key) => (active == null || active === key ? 1 : 0.15);
  const bold = (key, base) => (active === key ? base + 1.5 : base);
  const eq = (a, b) => Math.abs(a - b) < 1e-6;

  // 눈금 + (범위 안에 있는) 가능/위험 기준선. 기준선이 눈금과 안 겹치면 따로 하나 더 넣는다
  const values = [...ticks];
  if (axis.hasGo && !values.some((v) => eq(v, go))) values.push(go);
  if (axis.hasRisk && !values.some((v) => eq(v, risk))) values.push(risk);
  const grid = values.map((value) => {
    const isGo = axis.hasGo && eq(value, go);
    const isRisk = axis.hasRisk && eq(value, risk);
    return {
      value,
      label: isGo ? `가능 ${pct(value)}` : isRisk ? `위험 ${pct(value)}` : pct(value),
      color: isGo ? COLOR.go : isRisk ? COLOR.risk : "var(--color-divider)",
      dash: isGo || isRisk ? "5 4" : undefined,
      width: isGo ? bold("go", 1.5) : isRisk ? bold("risk", 1.5) : undefined,
      opacity: isGo ? dim("go") : isRisk ? dim("risk") : active == null ? undefined : 0.6,
    };
  });
  const goIndex = goDate ? curve.dates.indexOf(goDate) : -1;

  const series = [];
  // 예상 수요: 곡선으로 부드럽게 잇지 않고 점과 점을 직선으로 잇는 꺾은선 (면 채우기 없음)
  series.push({
    data: curve.q50,
    color: COLOR.demand,
    strokeWidth: bold("q50", 2.5),
    opacity: dim("q50"),
  });

  return (
    <div className="mt-3">
      <p className="text-xs leading-[1.5] text-ink-5">예상 수요 (정점 대비) · 값이 몰린 구간만 확대해서 보여줘요</p>
      <RevealOnScroll className="-mx-[23px] -mt-1.5">
      <LineChart
        className="w-full"
        height={170}
        plot={PLOT}
        yMin={yMin}
        yMax={yMax}
        pointCount={count}
        grid={grid}
        xLabels={tickIndices(count, 7).map((index) => ({ index, label: formatMonthDay(curve.dates[index]) }))}
        xLabelOffset={17}
        series={series}
      >
        {({ xOf, yOf }) => (
          <>
            {/* 도착 마감 전까지는 "가능" 구간이라 옅은 초록 띠로 깔아 둔다 */}
            {goIndex > 0 && <rect x={xOf(0)} y={PLOT.top} width={xOf(goIndex) - xOf(0)} height={PLOT.bottom - PLOT.top} rx="4" fill={COLOR.go} opacity={0.07 * dim("deadline")} />}
            {/* 하루마다 세로 점선 (날짜 글자는 7일마다만 적는다) */}
            {curve.dates.map((_, i) => (
              <line key={i} x1={xOf(i)} x2={xOf(i)} y1={PLOT.top} y2={PLOT.bottom} strokeDasharray="1.5 3" strokeWidth="1" opacity="0.7" style={{ stroke: "var(--color-border)" }} />
            ))}
            {goIndex >= 0 && (
              <g opacity={dim("deadline")}>
                <line x1={xOf(goIndex)} x2={xOf(goIndex)} y1={PLOT.top} y2={PLOT.bottom} strokeDasharray="3 3" strokeWidth={bold("deadline", 1.5)} style={{ stroke: COLOR.deadline }} />
                {typeof curve.q50[goIndex] === "number" && (
                  <circle cx={xOf(goIndex)} cy={yOf(curve.q50[goIndex])} r="5" strokeWidth="2.5" style={{ fill: "var(--color-surface)", stroke: COLOR.deadline }} />
                )}
                <text x={xOf(goIndex)} y={PLOT.top - 5} textAnchor="middle" fontSize="11" fontWeight="700" style={{ fill: COLOR.deadline }}>
                  도착 마감 {formatMonthDay(goDate)}
                </text>
              </g>
            )}
          </>
        )}
      </LineChart>
      </RevealOnScroll>
    </div>
  );
}

// 화면에 보이기 시작하면 왼쪽에서 오른쪽으로 서서히 펼쳐지며 나타난다 (모션 줄이기 설정이면 바로 보여 줌)
function RevealOnScroll({ className = "", children }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    // 바깥 칸(ref)은 가리지 않고 화면에 들어왔는지만 감시하고, 안쪽 칸만 왼쪽부터 열어 준다
    <div ref={ref} className={className}>
      <div
        style={{
          clipPath: shown ? "inset(-20px -20px -20px -20px)" : "inset(-20px 100% -20px -20px)",
          transition: "clip-path 1.6s cubic-bezier(0.22, 0.61, 0.36, 1)",
        }}
      >
        {children}
      </div>
    </div>
  );
}

// 범례: 그래프에 그려진 선 모양을 그대로 보여주고, 옆에 뜻을 적는다. 오른쪽 "?"에 마우스를 올리면 선마다 자세한 설명이 뜬다.
function Legend({ hasGo, hasRisk, hasDeadline, active, onActive }) {
  const items = [
    {
      key: "q50",
      label: "예상 수요",
      line: { stroke: COLOR.demand, width: 3 },
      detail: "앞으로 56일 동안 이 상품의 수요가 가장 높았던 때(정점)의 몇 %쯤일지 가장 가능성 높게 예측한 값이에요. 100%면 정점만큼 수요가 있다는 뜻이고, 숫자가 낮을수록 관심이 식었다는 뜻이에요.",
    },
    hasGo && {
      key: "go",
      label: "가능 기준 (40%)",
      line: { stroke: COLOR.go, width: 1.5, dash: "5 4" },
      detail: "상품이 도착해서 팔기 시작한 뒤 1~2주 동안의 수요가 정점의 40% 이상이면 \"가능\"으로 봐요. 예상 수요 곡선이 이 선 위에 있는 날짜에 도착하면 팔 수 있어요.",
    },
    hasRisk && {
      key: "risk",
      label: "위험 기준 (20%)",
      line: { stroke: COLOR.risk, width: 1.5, dash: "5 4" },
      detail: "수요가 정점의 20%~40% 사이면 \"위험\", 20%보다 낮으면 \"늦음\"이에요. 위험 구간에 도착해도 팔 수는 있지만, 기다리는 사이 수요가 더 줄어들 수 있어요.",
    },
    hasDeadline && {
      key: "deadline",
      label: "도착 마감",
      line: { stroke: COLOR.deadline, width: 1.5, dash: "3 3" },
      detail: "이 날짜까지 상품이 도착하면 계속 \"가능\" 상태로 팔 수 있어요. 이 날짜를 넘겨 도착하면 수요가 가능 기준 아래로 내려갈 수 있어요. 내 공급처의 실제 배송 기간과 비교해 보세요.",
    },
  ].filter(Boolean);

  return (
    <div className="mt-3 flex items-start justify-between gap-3">
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {items.map(({ key, label, line }) => (
          <li
            key={key}
            tabIndex={0}
            onMouseEnter={() => onActive(key)}
            onMouseLeave={() => onActive(null)}
            onFocus={() => onActive(key)}
            onBlur={() => onActive(null)}
            className={`flex cursor-default items-center gap-2 rounded-md px-1.5 py-0.5 text-xs leading-[1.5] transition-colors outline-none ${
              active === key ? "bg-surface-soft font-bold text-ink-1" : "text-ink-4"
            }`}
          >
            <svg width="28" height="8" viewBox="0 0 28 8" aria-hidden="true" className="shrink-0">
              <line
                x1="1"
                x2="27"
                y1="4"
                y2="4"
                strokeWidth={line.width}
                strokeLinecap="round"
                strokeDasharray={line.dash}
                opacity={line.opacity}
                style={{ stroke: line.stroke }}
              />
            </svg>
            {label}
          </li>
        ))}
      </ul>
      <HelpTip items={items} />
    </div>
  );
}

// 동그라미 "?" 아이콘: 마우스를 올리거나 키보드로 포커스하면 선 설명 팝업이 위쪽에 뜬다
function HelpTip({ items }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative shrink-0" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-label="그래프 선 설명 보기"
        aria-describedby="demand-legend-help"
        aria-expanded={open}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="flex size-6 cursor-help items-center justify-center rounded-full border border-border text-xs leading-none font-bold text-ink-4 transition-colors hover:bg-surface-soft hover:text-ink-1"
      >
        ?
      </button>
      {open && (
        <div
          id="demand-legend-help"
          role="tooltip"
          className="absolute right-0 bottom-full z-20 mb-2 w-[min(420px,80vw)] rounded-xl border border-border bg-surface p-4 shadow-lg"
        >
          <ul className="flex flex-col gap-3">
            {items.map(({ key, label, line, detail }) => (
              <li key={key}>
                <p className="flex items-center gap-2 text-xs leading-[1.5] font-bold text-ink-2">
                  <svg width="28" height="8" viewBox="0 0 28 8" aria-hidden="true" className="shrink-0">
                    <line x1="1" x2="27" y1="4" y2="4" strokeWidth={line.width} strokeLinecap="round" strokeDasharray={line.dash} opacity={line.opacity} style={{ stroke: line.stroke }} />
                  </svg>
                  {label}
                </p>
                <p className="mt-1 text-xs leading-[1.6] text-ink-4">{detail}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
