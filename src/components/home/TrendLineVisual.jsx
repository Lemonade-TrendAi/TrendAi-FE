import useReveal from "@/hooks/useReveal";
import productImage from "@/assets/trend-product.png";

// 검은 배경 위에 상품(발라클라바)이 떠 있고, 우상향 붉은 꺾은선이 왼쪽→오른쪽으로 빛나며 그려지는 장식용 그래프.
// 텍스트·수치 없음 (분위기용). 그래프 모양은 LINE_POINTS만 고치면 바뀐다.
const W = 960;
const H = 420;
const LINE_POINTS = [
  [40, 360],
  [150, 330],
  [250, 345],
  [360, 275],
  [470, 290],
  [580, 205],
  [690, 220],
  [800, 125],
  [920, 70],
];

const LINE = LINE_POINTS.map(([x, y]) => `${x},${y}`).join(" ");
const [END_X, END_Y] = LINE_POINTS[LINE_POINTS.length - 1];

const DRAW = "2.4s cubic-bezier(0.4, 0, 0.2, 1)";

export default function TrendLineVisual() {
  const [ref, shown] = useReveal(0.35);

  const lineStyle = {
    strokeDasharray: 1,
    strokeDashoffset: shown ? 0 : 1,
    transition: `stroke-dashoffset ${DRAW}`,
  };

  return (
    <div ref={ref} className="relative h-[420px] w-full overflow-hidden">
      {/* 상품: 어둠 속에서 서서히 떠오른다 */}
      {/* 바깥: 등장(떠오르기), 안쪽: 계속 둥둥 */}
      <div
        className="absolute bottom-6 left-10 h-[340px]"
        style={{
          opacity: shown ? 1 : 0,
          transform: shown ? "translateY(0)" : "translateY(24px)",
          transition: "opacity 1.2s ease-out, transform 1.2s ease-out",
        }}
      >
        <img src={productImage} alt="" className="float-slow h-full w-auto max-w-none" />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <defs>
          {/* 빛번짐용 블러 */}
          <filter id="trend-glow" x="-10%" y="-30%" width="120%" height="160%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
        </defs>

        {/* 빛번짐: 같은 선을 굵게 겹쳐 블러 처리 */}
        <polyline
          points={LINE}
          fill="none"
          stroke="var(--color-rise)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          pathLength="1"
          filter="url(#trend-glow)"
          opacity="0.85"
          style={lineStyle}
        />

        <polyline
          points={LINE}
          fill="none"
          stroke="#ff7a7e"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          pathLength="1"
          style={lineStyle}
        />

        {/* 끝점: 선이 다 그려질 즈음 나타나 빛난다 */}
        <g style={{ opacity: shown ? 1 : 0, transition: "opacity 0.5s ease-out 2.2s" }}>
          <circle cx={END_X} cy={END_Y} r="16" fill="var(--color-rise)" opacity="0.5" filter="url(#trend-glow)" />
          <circle cx={END_X} cy={END_Y} r="7" fill="#ffb3b5" />
        </g>
      </svg>
    </div>
  );
}
