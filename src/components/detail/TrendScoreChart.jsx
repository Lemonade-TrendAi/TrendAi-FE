import Card from "@/components/common/Card";
import LineChart from "@/components/common/LineChart";
import SectionTitle from "@/components/common/SectionTitle";
import Skeleton, { ChartSkeleton } from "@/components/common/Skeleton";
import { formatMonthDay, tickIndices } from "@/utils/format";

// Figma 카드 안쪽 좌표 기준 (SVG는 카드 y=95부터 시작)
const PLOT = { left: 87, right: 1107, top: 16, bottom: 142 };
const SEGMENTS = [
  { key: "youtube", label: "유튜브", color: "bg-channel-youtube" },
  { key: "search", label: "검색량", color: "bg-channel-search" },
  { key: "shopping", label: "클릭", color: "bg-channel-shopping" },
];

// 트렌드 지수 추이: 일별 점수 곡선 + (있으면) 지수 구성 비율 막대
// 70/50점 기준선과 기준선 라벨은 그리지 않는다 (scoreThresholds 값이 와도 사용하지 않음).
// composition은 null일 수 있다 → 없으면 구성 막대만 그리지 않는다.
// loading: 불러오는 중 (Figma 시안 없음: 채널 그래프와 같은 회색 스타일로 임의로 만든 것). 글자는 그대로, 그래프와 구성 막대만 비운다.
export default function TrendScoreChart({ history, composition, loading = false }) {
  const count = history?.dates?.length ?? 0;
  const title = (
    <SectionTitle title="트렌드 지수 추이" description="유튜브·검색·클릭 신호를 종합한 일별 트렌드 점수 변화" />
  );

  if (loading) {
    return (
      <Card className="px-[23px] pt-[23px] pb-6" aria-busy="true">
        {title}
        <p className="mt-2.5 text-xs leading-[1.5] text-ink-5">트렌드 지수 (점)</p>
        <ChartSkeleton className="h-[159px]" />
        <Skeleton className="mt-4 h-6 rounded-xl" />
        <p className="mt-2 text-[11px] leading-[1.5] text-ink-6">트렌드 지수 = 유튜브 신호 + 검색량 신호 + 쇼핑 클릭 신호 종합</p>
      </Card>
    );
  }

  const lastIndex = history.scores?.findLastIndex?.((v) => v != null) ?? -1;

  if (!count || lastIndex === -1) {
    return (
      <Card className="px-[23px] pt-[23px] pb-6">
        {title}
        <p className="mt-4 text-sm text-ink-5">트렌드 지수 데이터가 아직 없어요.</p>
      </Card>
    );
  }

  const last = history.scores[lastIndex];

  const grid = [
    ...[0, 20, 40, 60, 80, 100].map((value) => ({
      value,
      label: String(value),
      color: "var(--color-divider)",
    })),
  ];

  return (
    <Card className="px-[23px] pt-[23px] pb-6">
      {title}
      <p className="mt-2.5 text-xs leading-[1.5] text-ink-5">트렌드 지수 (점)</p>

      <LineChart
        className="-mx-[23px] -mt-1.5 w-[calc(100%+46px)]"
        height={170}
        plot={PLOT}
        yMin={0}
        yMax={100}
        pointCount={count}
        grid={grid}
        xLabels={tickIndices(count).map((index) => ({ index, label: formatMonthDay(history.dates[index]) }))}
        xLabelOffset={17}
        series={[{ data: history.scores, color: "var(--color-primary)", strokeWidth: 2.5, areaOpacity: 0.08 }]}
      >
        {({ xOf, yOf }) => (
          <>
            <circle cx={xOf(lastIndex)} cy={yOf(last)} r="3" className="fill-primary" />
            <text x={xOf(lastIndex) - 20} y={yOf(last) - 16} textAnchor="middle" dominantBaseline="central" fontSize="12" fontWeight="700" className="fill-primary">
              {last}점
            </text>
          </>
        )}
      </LineChart>

      {composition && (
        <>
          <div className="mt-4 flex h-6 overflow-hidden rounded-xl">
            {SEGMENTS.map(({ key, label, color }) => (
              <div
                key={key}
                className={`flex items-center justify-center text-[11px] leading-[1.5] font-bold text-white ${color}`}
                style={{ width: `${composition[key] ?? 0}%` }}
              >
                {label} {composition[key] ?? 0}%
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-[1.5] text-ink-6">트렌드 지수 = 유튜브 신호 + 검색량 신호 + 쇼핑 클릭 신호 종합</p>
        </>
      )}
    </Card>
  );
}
