import { STAGE_LABEL } from "@/constants/ui";

// 발표 슬라이드의 "수요 4단계 정규분포 개념도"를 재현한 고정 SVG (실측 데이터 아님, 개념도).
// 3개 채널 신호(유튜브 리뷰 → 네이버 검색량 → 네이버 쇼핑 클릭)가 시차를 두고 정점을 찍는 모습을
// 고정된 곡선으로 보여주고, stage 값에 따라 "지금 위치"만 다르게 표시한다.
const STAGES = ["LEADING", "SPREADING", "CONVERTING", "SATURATED"];
const BAND_WIDTH = 60;
const BASELINE = 88;

// 정점 x좌표(cx)·높이(peakY)만 받아서 매끄러운 종모양 곡선을 만든다.
function bellPath(cx, peakY) {
  return `M0,${BASELINE} C${cx - 60},${BASELINE} ${cx - 20},${peakY} ${cx},${peakY} S${cx + 60},${BASELINE} 240,${BASELINE}`;
}

const CURVES = [
  {
    key: "youtube",
    path: bellPath(75, 30), // 확산 초반
    className: "stroke-channel-youtube",
    strokeWidth: 1.5,
    dasharray: "2 3",
  },
  {
    key: "search",
    path: bellPath(120, 26), // 확산~구매전환 사이
    className: "stroke-channel-search",
    strokeWidth: 1.5,
  },
  {
    key: "shopping",
    path: bellPath(172, 34), // 구매전환~포화 사이
    className: "stroke-channel-shopping",
    strokeWidth: 2.5,
  },
];

// 발표 슬라이드 개념도: 수요 4단계(선행→확산→구매전환→포화) 중 지금이 어디인지 보여준다.
export default function StageCurve({ stage, className = "" }) {
  const stageIndex = STAGES.indexOf(stage);
  const markerX = stageIndex >= 0 ? stageIndex * BAND_WIDTH + BAND_WIDTH / 2 : null;

  return (
    <svg viewBox="0 0 240 100" className={className}>
      {STAGES.map((s, i) => (
        <rect
          key={s}
          x={i * BAND_WIDTH}
          y={0}
          width={BAND_WIDTH}
          height={100}
          className={i % 2 === 1 ? "fill-surface-soft" : "fill-transparent"}
        />
      ))}
      {STAGES.map((s, i) => (
        <text key={s} x={i * BAND_WIDTH + BAND_WIDTH / 2} y={26} textAnchor="middle" fontSize="9" className="fill-ink-5">
          {STAGE_LABEL[s]}
        </text>
      ))}

      {CURVES.map(({ key, path, className: curveClassName, strokeWidth, dasharray }) => (
        <path
          key={key}
          d={path}
          fill="none"
          strokeWidth={strokeWidth}
          strokeDasharray={dasharray}
          strokeLinecap="round"
          className={curveClassName}
        />
      ))}

      {markerX != null && (
        <>
          <line x1={markerX} y1={30} x2={markerX} y2={BASELINE} strokeDasharray="3 2" className="stroke-primary" />
          <rect x={markerX - 24} y={2} width={48} height={14} rx={3} className="fill-primary" />
          <text x={markerX} y={11} textAnchor="middle" fontSize="9" fontWeight="700" className="fill-white">
            현재 위치
          </text>
        </>
      )}
    </svg>
  );
}
