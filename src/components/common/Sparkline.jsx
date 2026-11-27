// 작은 꺾은선 그래프. 숫자 배열(data)을 받아 80×40 안에 그린다. (Figma: 선 2px, 둥근 끝)
// trend="up"이면 빨강, "down"이면 파랑
const WIDTH = 80;
const HEIGHT = 40;
const X_PAD = 1;
const Y_TOP = 3;
const Y_BOTTOM = 34;

export default function Sparkline({ data, trend = "up", height = HEIGHT, className = "" }) {
  if (!data || data.length < 2) return null;
  const k = height / HEIGHT; // 높이가 40이 아닐 때 위아래 여백도 같은 비율로

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const step = (WIDTH - X_PAD * 2) / (data.length - 1);

  const points = data
    .map((v, i) => {
      const x = X_PAD + i * step;
      const y = (Y_BOTTOM - ((v - min) / range) * (Y_BOTTOM - Y_TOP)) * k;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      width={WIDTH}
      height={height}
      viewBox={`0 0 ${WIDTH} ${height}`}
      fill="none"
      aria-hidden="true"
      className={`${trend === "down" ? "text-fall" : "text-rise"} ${className}`}
    >
      <polyline
        points={points}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
