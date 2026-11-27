import { useNavigate } from "react-router-dom";
import JudgmentBadge from "../components/JudgmentBadge";
import Chip from "../components/Chip";
import analysisData from "../../mock/analysis.json";
import videosData from "../../mock/videos.json";

const SUPPLY_LABEL = { DOMESTIC: "국내 도매", AIR: "항공", SEA: "해운" };
const STAGE_LABEL = {
  LEADING: "선도 단계",
  SPREADING: "확산 단계",
  CONVERTING: "전환 단계",
  SATURATED: "포화 단계",
};

function ScoreBar({ label, value, max = 100 }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-16 text-xs text-text-secondary">{label}</span>
      <div className="h-2 flex-1 rounded-full bg-border">
        <div
          className="h-2 rounded-full bg-primary"
          style={{ width: `${(value / max) * 100}%` }}
        />
      </div>
      <span className="w-8 text-right text-xs font-medium">{value}</span>
    </div>
  );
}

function TimelineItem({ date, label, highlight }) {
  return (
    <div className="flex items-center gap-3">
      <div className={`h-3 w-3 rounded-full ${highlight ? "bg-primary" : "bg-border"}`} />
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-text-secondary">{date}</div>
      </div>
    </div>
  );
}

export default function DetailPage() {
  const navigate = useNavigate();
  const data = analysisData;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <button
        onClick={() => navigate(-1)}
        className="mb-6 text-sm text-text-secondary hover:text-primary"
      >
        ← 돌아가기
      </button>

      <div className="mb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">{data.name}</h1>
          <Chip label={STAGE_LABEL[data.stage] || data.stage} type="attribute" />
        </div>
        <p className="mt-1 text-sm text-text-secondary">
          {data.category} · {data.dataAsOf} 기준
        </p>
      </div>

      <div className="mb-6 grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-border bg-surface p-4 text-center">
          <div className="text-3xl font-bold text-primary">{data.trendScore}</div>
          <div className="text-xs text-text-secondary">트렌드 지수</div>
          <div className={`text-sm font-medium ${data.scoreChangeRate >= 0 ? "text-order-now" : "text-too-late"}`}>
            {data.scoreChangeRate >= 0 ? "+" : ""}{data.scoreChangeRate}%
          </div>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4 text-center">
          <div className="text-3xl font-bold">{data.peakDaysLeft.used}</div>
          <div className="text-xs text-text-secondary">예상 정점까지</div>
          <div className="text-sm text-text-secondary">일 남음</div>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4 text-center">
          <JudgmentBadge judgment={data.bestOption ? "ORDER_NOW" : "TOO_LATE"} />
          <div className="mt-1 text-xs text-text-secondary">
            {data.bestOption ? SUPPLY_LABEL[data.bestOption] : "발주 불가"}
          </div>
        </div>
      </div>

      <section className="mb-6 rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-3 text-lg font-semibold">채널별 신호 강도</h2>
        <div className="space-y-3">
          <ScoreBar label="유튜브" value={data.scoreComposition.youtube} max={50} />
          <ScoreBar label="검색" value={data.scoreComposition.search} max={50} />
          <ScoreBar label="쇼핑" value={data.scoreComposition.shopping} max={50} />
        </div>
      </section>

      <section className="mb-6 rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-3 text-lg font-semibold">발주 판단 근거</h2>
        <ul className="space-y-2">
          {data.judgmentReasons.map((reason, i) => (
            <li key={i} className="text-sm text-text-secondary">
              {reason}
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-6 rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-3 text-lg font-semibold">공급 방식별 판정</h2>
        <div className="space-y-3">
          {data.supplyOptions.map((opt) => (
            <div key={opt.supplyType} className="flex items-center justify-between rounded-lg bg-bg p-3">
              <div>
                <span className="font-medium">{SUPPLY_LABEL[opt.supplyType]}</span>
                {!opt.available && (
                  <span className="ml-2 text-xs text-too-late">({opt.unavailableReason})</span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm text-text-secondary">{opt.totalDays}일 소요</span>
                <span className={`text-sm font-medium ${opt.marginDays >= 0 ? "text-order-now" : "text-too-late"}`}>
                  여유 {opt.marginDays >= 0 ? "+" : ""}{opt.marginDays}일
                </span>
                <JudgmentBadge judgment={opt.judgment} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-6 rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-3 text-lg font-semibold">주요 일정 타임라인</h2>
        <div className="space-y-4 border-l-2 border-border pl-4">
          <TimelineItem date={data.keyDates.orderDeadline} label="발주 마감일" highlight />
          <TimelineItem date={data.keyDates.recommendedSaleStart} label="판매 시작 추천일" />
          <TimelineItem date={data.keyDates.expectedPeakDate} label="예상 정점일" highlight />
          <TimelineItem date={data.keyDates.expectedSaturation} label="예상 포화일" />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-3 text-lg font-semibold">관련 유튜브 영상</h2>
        <div className="space-y-3">
          {videosData.videos.map((v) => (
            <div key={v.videoId} className="flex items-center justify-between rounded-lg bg-bg p-3">
              <div>
                <div className="text-sm font-medium">{v.title}</div>
                <div className="text-xs text-text-secondary">
                  {v.channelName} · {v.uploadDaysAgo}일 전
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-medium">{v.viewCount.toLocaleString()}회</div>
                <div className={`text-xs ${v.growthLabel === "FAST" ? "text-order-now" : "text-text-secondary"}`}>
                  {v.growthLabel === "FAST" ? "급상승" : "보통"}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
