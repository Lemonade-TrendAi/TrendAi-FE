import { useEffect, useState } from "react";
import Card from "@/components/common/Card";
import SectionTitle from "@/components/common/SectionTitle";
import { STAGE_LABEL } from "@/constants/ui";
import useReveal from "@/hooks/useReveal";

// 수요 4단계 곡선 카드 (발표 슬라이드의 "수요 4단계 정규분포 개념도"를 재현한 개념도, 실측 데이터 아님).
// 3개 채널 신호(유튜브 → 네이버 검색량 → 네이버 쇼핑 클릭)가 시차를 두고 정점을 찍는 모습을 보여주고,
// stage 값에 따라 "현재 위치"를 표시한다.
//
// 애니메이션 순서
//  1) 페이지에 들어오면 곡선 3개가 왼쪽에서 오른쪽으로 그려진다 (시차를 두고 차례로)
//  2) 다 그려지면 현재 위치 점선이 아래에서 위로 점 하나씩 나타난다
//  3) 점이 다 올라오면 "현재 위치" 이름표가 나타난다
// "움직임 줄이기"를 켠 사용자에게는 처음부터 전부 보여준다.
const W = 960;
const H = 300;
const BAND = W / 4;
const BASE = 260;
const STAGES = ["LEADING", "SPREADING", "CONVERTING", "SATURATED"];
// 단계 이름 글자색: 현재 단계만 검정, 나머지는 연한 회색
const STAGE_ON = "#111111";
const STAGE_OFF = "#a3a3a3";

// 단계별 짧은 설명 (오른쪽 목록)
const STAGE_DESC = {
  LEADING: "콘텐츠가 막 생기는 시기예요",
  SPREADING: "리뷰와 검색이 함께 늘어나요",
  CONVERTING: "검색이 구매로 이어져요",
  SATURATED: "정점을 지나 수요가 줄어요",
};

// 위치 표시 아이콘(핀). 24×24 기준 모양이고, 뾰족한 끝이 (12, 22)에 있다.
const PIN_PATH =
  "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z";
const PIN_SCALE = 2.4;

// 정점 x좌표(cx)·높이(peakY)만 받아서 매끄러운 종모양 곡선을 만든다.
function bellPath(cx, peakY) {
  return `M0,${BASE} C${cx - 240},${BASE} ${cx - 80},${peakY} ${cx},${peakY} S${cx + 240},${BASE} ${W},${BASE}`;
}

// 오른쪽 범례는 이름만 적고, 그래프와 같은 순서·같은 선 모양(점선/실선/굵은 선)으로 맞춘다
const CURVES = [
  {
    key: "youtube",
    label: "유튜브 리뷰 영상",
    path: bellPath(300, 84), // 확산 초반
    className: "stroke-channel-youtube",
    strokeWidth: 4,
    dasharray: "3 12",
    swatch: "border-dotted border-t-[3px]",
    color: "var(--color-channel-youtube)",
  },
  {
    key: "search",
    label: "네이버 검색량",
    path: bellPath(480, 72), // 확산~구매전환 사이
    className: "stroke-channel-search",
    strokeWidth: 4,
    swatch: "border-solid border-t-[3px]",
    color: "var(--color-channel-search)",
  },
  {
    key: "shopping",
    label: "네이버 쇼핑 클릭",
    path: bellPath(688, 96), // 구매전환~포화 사이
    className: "stroke-channel-shopping",
    strokeWidth: 7,
    swatch: "border-solid border-t-[4px]",
    color: "var(--color-channel-shopping)",
  },
];

const DRAW_MS = 1800; // 곡선 하나가 그려지는 시간
const DRAW_STEP = 350; // 곡선 사이 시작 간격
const DRAW_TOTAL = DRAW_MS + DRAW_STEP * (CURVES.length - 1); // 곡선이 모두 그려지는 시간
const DOT_STEP = 90; // 점이 하나씩 나타나는 간격
const DOT_GAP = 16; // 점 사이 세로 간격
const DOT_TOP = 130; // 점이 올라가는 맨 위 위치 (그 위에 핀이 꽂힌다)

export default function StageCurveCard({ stage }) {
  const [ref, shown] = useReveal(0.25);
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [drawn, setDrawn] = useState(reduced); // 곡선이 다 그려졌는가

  // 곡선이 그려지기 시작(shown)한 뒤 그리는 시간이 지나면 현재 위치 표시를 시작한다
  useEffect(() => {
    if (!shown || drawn) return;
    const t = setTimeout(() => setDrawn(true), DRAW_TOTAL + 150);
    return () => clearTimeout(t);
  }, [shown, drawn]);

  const stageIndex = STAGES.indexOf(stage);
  const markerX = stageIndex >= 0 ? stageIndex * BAND + BAND / 2 : null;
  // 아래(BASE)에서 위(DOT_TOP)로 올라가는 점들의 y좌표
  const dots = [];
  for (let y = BASE - 12; y >= DOT_TOP; y -= DOT_GAP) dots.push(y);
  const pinDelay = dots.length * DOT_STEP + 100;

  return (
    <Card className="px-[23px] pt-[23px] pb-6">
      <SectionTitle
        title="수요 단계 곡선"
        description="지금 이 상품이 수요 4단계(선행 → 확산 → 구매전환 → 포화) 중 어디쯤인지 보여줘요."
      />

      {/* 왼쪽: 그래프(넓게), 오른쪽: 선 설명 (좁은 화면에서는 위아래로) */}
      <div className="mt-4 grid grid-cols-1 items-center gap-6 lg:grid-cols-[2.2fr_1fr]">
      <div ref={ref}>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`현재 수요 단계: ${STAGE_LABEL[stage] ?? "확인 중"}`}>
          {/* 단계 구역: 한 칸씩 번갈아 연한 배경 + 단계 이름 */}
          {STAGES.map((s, i) => (
            <g key={s}>
              <rect x={i * BAND} y={0} width={BAND} height={H} className={i % 2 === 1 ? "fill-surface-soft" : "fill-transparent"} />
              <text x={i * BAND + BAND / 2} y={52} textAnchor="middle" fontSize="20" fontWeight="700" fill={STAGES[i] === stage ? STAGE_ON : STAGE_OFF}>
                {STAGE_LABEL[s]}
              </text>
            </g>
          ))}
          <line x1={0} y1={BASE} x2={W} y2={BASE} className="stroke-border" strokeWidth="2" />

          {/* 곡선: 왼쪽에서 오른쪽으로 그려진다. 곡선은 모두 0~W 폭이라 같은 잘라내기 값으로 그림 그리듯 보인다 */}
          {CURVES.map(({ key, path, className, strokeWidth, dasharray }, i) => (
            <path
              key={key}
              d={path}
              fill="none"
              strokeWidth={strokeWidth}
              strokeDasharray={dasharray}
              strokeLinecap="round"
              className={className}
              style={{
                clipPath: shown || reduced ? "inset(-20px 0 -20px 0)" : "inset(-20px 100% -20px 0)",
                transition: reduced ? "none" : `clip-path ${DRAW_MS}ms cubic-bezier(0.4, 0, 0.2, 1) ${i * DRAW_STEP}ms`,
              }}
            />
          ))}

          {/* 현재 위치: 곡선이 다 그려진 뒤 아래에서부터 점이 하나씩 올라온다 */}
          {drawn && markerX != null && (
            <g>
              {dots.map((y, i) => (
                <circle
                  key={y}
                  cx={markerX}
                  cy={y}
                  r={5}
                  className="dot-pop fill-primary"
                  style={{ animationDelay: reduced ? "0ms" : `${i * DOT_STEP}ms` }}
                />
              ))}
              {/* 핀: 점이 다 올라오면 위에서 살짝 떨어지듯 꽂힌다. 바깥 g는 위치, 안쪽 g는 움직임 */}
              <g transform={`translate(${markerX - 12 * PIN_SCALE} ${DOT_TOP - 10 - 22 * PIN_SCALE}) scale(${PIN_SCALE})`}>
                <g className="pin-drop" style={{ animationDelay: reduced ? "0ms" : `${pinDelay}ms` }}>
                  <path d={PIN_PATH} className="fill-primary" />
                </g>
              </g>
            </g>
          )}
        </svg>
      </div>

      <div>
      {/* 곡선이 무엇을 뜻하는지: 선 모양은 그래프와 같게 */}
      <ul className="flex flex-col gap-4">
        {CURVES.map(({ key, label, swatch, color }) => (
          <li key={key} className="flex items-start gap-2.5">
            <span className={`mt-[9px] w-[22px] shrink-0 ${swatch}`} style={{ borderColor: color }} />
            <p className="text-sm leading-[1.6] font-bold text-ink-3">{label}</p>
          </li>
        ))}
      </ul>

      {/* 단계 이름과 짧은 설명. 지금 단계는 진하게 표시한다 */}
      <ol className="mt-6 flex flex-col gap-2.5 border-t border-divider pt-5">
        {STAGES.map((s) => {
          const current = s === stage;
          return (
            <li key={s} className="flex items-baseline gap-3" aria-current={current ? "step" : undefined}>
              <span className="w-[64px] shrink-0 text-sm font-bold" style={{ color: current ? STAGE_ON : STAGE_OFF }}>
                {STAGE_LABEL[s]}
              </span>
              <span className={`text-[13px] leading-[1.5] ${current ? "font-bold text-ink-1" : "text-ink-5"}`}>
                {STAGE_DESC[s]}
              </span>
            </li>
          );
        })}
      </ol>
      </div>
      </div>
    </Card>
  );
}
