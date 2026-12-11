// 꺾은선/영역 차트 틀 (SVG). 숫자 배열을 받아 가이드선·눈금·곡선을 직접 그린다.
// 좌표는 Figma 카드 안쪽 좌표 그대로 쓸 수 있게 viewBox를 width×height로 두고, 화면 폭에 맞춰 늘어난다.
//
//  plot     : 그래프가 그려지는 영역 {left, right, top, bottom}
//  yMin/yMax: 세로 값 범위 (범위를 벗어난 값은 가장자리에 붙여 그린다)
//  grid     : 가로 가이드선 [{ value, label?, color, dash?, opacity?, width? }]
//  xLabels  : 가로 눈금 글자 [{ index, label }]
//  series   : 곡선들 [{ data, color, strokeWidth?, smooth?, areaOpacity?, dash?, opacity? }]
//  children : 함수 ({ xOf, yOf }) => 추가로 그릴 SVG 요소 (점, 글자 등)

// 점들을 부드러운 곡선(Catmull-Rom → 베지어)으로 잇는다
function smoothPath(points) {
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(2)} ${c1[1].toFixed(2)} ${c2[0].toFixed(2)} ${c2[1].toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d;
}

const straightPath = (points) => points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");

// data에서 값이 있는 구간만 끊어 모은다 (null은 0이 아니라 "데이터 없음"이라, 이어 그리면 안 된다)
function nonNullRuns(data) {
  const runs = [];
  let current = [];
  data.forEach((v, idx) => {
    if (v == null) {
      if (current.length) runs.push(current);
      current = [];
    } else {
      current.push(idx);
    }
  });
  if (current.length) runs.push(current);
  return runs;
}

export default function LineChart({
  width = 1154,
  height,
  plot,
  yMin,
  yMax,
  pointCount,
  grid = [],
  xLabels = [],
  xLabelOffset = 20,
  yLabelX = 66,
  yLabelSide = "left", // "right"면 눈금 글자를 그래프 오른쪽(right + 12)에 왼쪽 정렬로 그린다
  series = [],
  className = "",
  children,
}) {
  const { left, right, top, bottom } = plot;
  const xOf = (i) => left + (i * (right - left)) / (pointCount - 1);
  const yOf = (v) => bottom - ((Math.min(Math.max(v, yMin), yMax) - yMin) / (yMax - yMin)) * (bottom - top);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      fill="none"
      aria-hidden="true"
      className={`block h-auto max-w-none ${className}`}
    >
      {grid.map(({ value, label, color, dash, opacity, width: lineWidth }, gi) => (
        <g key={gi}>
          <line
            x1={left}
            x2={right}
            y1={yOf(value)}
            y2={yOf(value)}
            strokeDasharray={dash}
            strokeWidth={lineWidth}
            opacity={opacity}
            style={{ stroke: color }}
          />
          {label !== undefined && (
            <text x={yLabelSide === "right" ? right + 12 : yLabelX} y={yOf(value)} textAnchor={yLabelSide === "right" ? "start" : "end"} dominantBaseline="central" fontSize="11" className="fill-ink-5">
              {label}
            </text>
          )}
        </g>
      ))}

      {xLabels.map(({ index, label }) => (
        <text
          key={index}
          // 맨 왼쪽 눈금 글자가 그래프 칸 밖으로 잘리지 않게, 글자 폭(약 36px)의 절반만큼은 안쪽으로 붙인다
          x={Math.max(xOf(index), 20)}
          y={bottom + xLabelOffset}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="11"
          className="fill-ink-5"
        >
          {label}
        </text>
      ))}

      {series.map(({ data, color, strokeWidth = 2, smooth = false, areaOpacity, dash, opacity }, i) => (
        <g key={i}>
          {nonNullRuns(data).map((run, ri) => {
            const points = run.map((idx) => [xOf(idx), yOf(data[idx])]);
            if (points.length < 2) return null;
            const line = smooth ? smoothPath(points) : straightPath(points);
            return (
              <g key={ri}>
                {areaOpacity && (
                  <path
                    d={`${line} L${xOf(run[run.length - 1])} ${bottom} L${xOf(run[0])} ${bottom} Z`}
                    fillOpacity={areaOpacity}
                    style={{ fill: color }}
                  />
                )}
                <path
                  d={line}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={dash}
                  opacity={opacity}
                  style={{ stroke: color }}
                />
              </g>
            );
          })}
        </g>
      ))}

      {children?.({ xOf, yOf })}
    </svg>
  );
}
