import { useState } from "react";
import Card from "@/components/common/Card";
import LineChart from "@/components/common/LineChart";
import SectionTitle from "@/components/common/SectionTitle";
import { ChartSkeleton } from "@/components/common/Skeleton";
import Toggle from "@/components/common/Toggle";
import { formatMonthDay, tickIndices } from "@/utils/format";

// Figma 카드 안쪽 좌표 기준 (SVG는 카드 y=120부터 시작)
const PLOT = { left: 87, right: 1107, top: 24, bottom: 200 };
const CHANNELS = [
  { key: "youtube", label: "유튜브 리뷰 영상", color: "var(--color-channel-youtube)" },
  { key: "search", label: "네이버 검색량", color: "var(--color-channel-search)" },
  { key: "shopping", label: "네이버 쇼핑 클릭", color: "var(--color-channel-shopping)" },
];
const GRID = [2.5, 2, 1.5, 1, 0.5].map((value) => ({
  value,
  label: value.toFixed(1),
  color: value === 1 ? "var(--color-grid-dash)" : "var(--color-track)",
  dash: value === 1 ? "2 2" : undefined,
}));

// 채널별 시차 신호 추이 (유튜브 → 검색량 → 쇼핑 클릭). 재현 모드를 켜면 "작년 정점일" 텍스트 배지가 나타난다.
// 작년 쇼핑 클릭 곡선(replay.shopping)은 단위가 달라서(요청기간 최댓값=100 기준 상대값 vs 증가 비율 배수) 그래프에 겹쳐 그리지 않는다.
// 축을 따로 둘지, 증가 비율로 변환할지 팀 결정 전까지 보류.
// loading: 불러오는 중. 제목/설명/범례/안내 글자는 그대로 두고 그래프만 로딩 그림(Figma)으로 비운다. 재현 모드 토글은 숨긴다.
export default function ChannelSignalChart({ signals, replay, loading = false }) {
  const [showLastYear, setShowLastYear] = useState(false);
  const count = signals?.dates?.length ?? 0;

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

  if (!count) {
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

  const series = CHANNELS.filter(({ key }) => signals[key]?.length === count).map(({ key, color }) => ({
    data: signals[key],
    color,
    smooth: true,
    areaOpacity: 0.1,
  }));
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

      <ul className="mt-4 flex flex-wrap items-center gap-x-[52px] gap-y-1 text-xs leading-[1.5] text-ink-4">
        {CHANNELS.map(({ key, label, color }) => (
          <li key={key} className="flex items-center gap-[7px]">
            <span className="size-2 rounded-full" style={{ background: color }} />
            {label}
          </li>
        ))}
        {showLastYear && (
          <li
            className={`rounded-full px-3 py-1 text-xs leading-[1.5] font-bold ${
              replay?.peakDate ? "bg-warn-soft text-warn" : "bg-surface-soft text-ink-5"
            }`}
          >
            {replay?.peakDate ? `작년 정점일: ${replay.peakDate}` : "작년 정점일 정보가 아직 없어요"}
          </li>
        )}
      </ul>

      <LineChart
        className="-mx-[23px] mt-[13px] w-[calc(100%+46px)]"
        height={240}
        plot={PLOT}
        yMin={0.5}
        yMax={2.5}
        pointCount={count}
        grid={GRID}
        xLabels={tickIndices(count).map((index) => ({ index, label: formatMonthDay(signals.dates[index]) }))}
        xLabelOffset={22}
        series={series}
      >
        {({ yOf }) => (
          <>
            <text
              transform="rotate(-90 26 109.5)"
              x="26"
              y="109.5"
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="12"
              className="fill-ink-5"
            >
              증가 비율 (배)
            </text>
            <text x="1014" y={yOf(1) + 11.5} dominantBaseline="central" fontSize="10" className="fill-ink-6">
              1.0 = 평소
            </text>
          </>
        )}
      </LineChart>

      <p className="mt-2 text-[11px] leading-[1.5] text-ink-6">
        각 신호의 최근 7일 대비 직전 28일 증가 비율 기준 · 매일 19:00 KST 갱신
      </p>
    </Card>
  );
}
