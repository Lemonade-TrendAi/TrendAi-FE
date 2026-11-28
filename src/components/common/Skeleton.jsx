import chartSkeleton from "@/assets/skeleton/chart.svg";

// 로딩 중 자리를 채우는 회색 블록. 크기와 둥글기는 className으로 정한다. (글자는 스켈레톤으로 만들지 않고 그대로 보여준다)
//  tone="dark": 영상 카드의 채널명/조회수 줄처럼 한 단계 어두운 회색
export default function Skeleton({ className = "", tone = "base" }) {
  return <span aria-hidden="true" className={`skeleton block ${tone === "dark" ? "skeleton-dark" : ""} ${className}`} />;
}

// 그래프 로딩 그림 (Figma 그대로: 축 눈금 + 물결선 3개). 크기만 늘어난다.
export function ChartSkeleton({ className = "" }) {
  return <img src={chartSkeleton} alt="" aria-hidden="true" className={`block w-full ${className}`} />;
}
