// "2026-11-01" → "11.01"
export const formatMonthDay = (iso) => (iso ? iso.slice(5).replace("-", ".") : "");

// 가로 눈금을 찍을 위치: 처음, 4칸 간격, 마지막
export function tickIndices(count, step = 4) {
  const indices = [];
  for (let i = 0; i < count; i += step) indices.push(i);
  if (indices[indices.length - 1] !== count - 1) indices.push(count - 1);
  return indices;
}

// 15230 → "1.5만회", 8740 → "8,740회"
export function formatViews(count) {
  if (count == null) return "-";
  if (count >= 10000) return `${(count / 10000).toFixed(1)}만회`;
  return `${count.toLocaleString("ko-KR")}회`;
}

// 등락 표시용: 24.8 → "↗ +24.8%", -8.2 → "↘ -8.2%"
export function formatChange(rate) {
  return `${rate >= 0 ? "↗ +" : "↘ "}${rate}%`;
}
