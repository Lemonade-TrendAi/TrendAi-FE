import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/api";
import BookmarkButton from "@/components/common/BookmarkButton";
import Card from "@/components/common/Card";
import SaveFeedback from "@/components/common/SaveFeedback";
import SectionTitle from "@/components/common/SectionTitle";
import Skeleton from "@/components/common/Skeleton";
import ErrorStateCard from "@/components/ErrorStateCard";
import SourcingGuide from "@/components/detail/SourcingGuide";
import RiskSummary from "@/components/feed/RiskSummary";
import useFeedSave from "@/hooks/useFeedSave";
import useSourcing from "@/hooks/useSourcing";
import { FLAG_LABEL, RELATION_LABEL, STATUS_LABEL, SignalChart } from "@/components/feed/FeedCard";
import { formatMonthDay } from "@/utils/format";
import feedMock from "@mock/feed.json";

// 피드 상품 상세 (/feed/:productKey): 오늘 뜨는 상품 중 분석 번호(keywordId)가 없는 상품의 상세 화면.
// 판정·수요 곡선·타임라인은 keywordId가 있어야 서버가 계산해 주므로 여기서는 보여줄 수 없다 (안내 문구만).
// 피드 응답(왜 뜨는지, 확인할 점, 영상, 연관 상품)과 소싱 도우미(productKey로 조회)를 보여 준다.
export default function FeedDetailPage() {
  const { productKey } = useParams();
  const { isSaved, onToggle, feedbackProps } = useFeedSave();
  const sourcing = useSourcing({ productKey }); // 리스크 요약과 소싱 도우미가 같이 쓴다
  const [data, setData] = useState(null); // { dataAsOf, item }
  const [status, setStatus] = useState("loading"); // loading | done | notfound | error
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    const find = (feed) => feed?.items?.find((i) => i.productKey === productKey);
    api
      .getFeed()
      .then((feed) => {
        if (!alive) return;
        const item = find(feed);
        setData(item ? { dataAsOf: feed.dataAsOf, item } : null);
        setStatus(item ? "done" : "notfound");
      })
      .catch((e) => {
        if (!alive) return;
        // 피드가 아직 없을 때(준비 중)는 오늘 뜨는 상품 페이지가 보여 주는 예시 목록에서 찾는다
        if (e?.code === "DATA_NOT_READY" || e?.status === 503 || e?.status === 404) {
          const item = find(feedMock);
          setData(item ? { dataAsOf: feedMock.dataAsOf, item } : null);
          setStatus(item ? "done" : "notfound");
        } else {
          setError(e ?? new Error("상품 정보를 불러오지 못했어요."));
          setStatus("error");
        }
      });
    return () => {
      alive = false;
    };
  }, [productKey, reloadKey]);

  if (status === "error") {
    return (
      <ErrorStateCard
        error={error}
        variant="server"
        onRetry={error?.retryable === false ? undefined : () => setReloadKey((k) => k + 1)}
      />
    );
  }

  const back = (
    <Link to="/feed" className="text-sm font-bold text-ink-4 hover:text-ink-1">
      ← 오늘 뜨는 상품
    </Link>
  );

  if (status === "loading") {
    return (
      <div className="mt-2 flex flex-col gap-4" aria-busy="true">
        {back}
        <Skeleton className="h-[220px] w-full rounded-xl" />
        <Skeleton className="h-[180px] w-full rounded-xl" />
      </div>
    );
  }

  if (status === "notfound" || !data) {
    return (
      <div className="mt-2 flex flex-col gap-4">
        {back}
        <div className="flex min-h-[320px] flex-col items-center justify-center gap-2 rounded-xl bg-surface-soft px-6 text-center">
          <p className="text-xl font-bold text-ink-1">이 상품을 찾을 수 없어요</p>
          <p className="text-sm text-ink-5">오늘 피드에서 빠졌을 수 있어요. 목록에서 다시 선택해 주세요.</p>
        </div>
      </div>
    );
  }

  const { item, dataAsOf } = data;
  const flags = Object.entries(item.flags ?? {}).filter(([, on]) => on);
  const videos = item.videos ?? [];
  const related = item.related ?? [];

  return (
    <div className="mt-2 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        {back}
        {dataAsOf && <p className="text-sm text-ink-5">{formatMonthDay(dataAsOf)} 기준</p>}
      </div>
      <SaveFeedback {...feedbackProps} />

      {/* 상품 소개: 왼쪽 설명, 오른쪽 최근 7일 반응 */}
      <Card className="p-[23px]">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-base font-bold text-white">
                {item.rank}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-[28px] leading-[1.4] font-bold text-ink-1">{item.name}</h1>
                  {item.kind && <span className="rounded-md bg-tag px-2 py-0.5 text-xs text-ink-4">{item.kind}</span>}
                </div>
              </div>
              <BookmarkButton saved={isSaved(item)} name={item.name} onClick={() => onToggle(item)} className="shrink-0" />
            </div>
            {item.whyText && <p className="mt-4 text-[15px] leading-[1.7] text-ink-2">{item.whyText}</p>}
            {item.checkText && (
              <p className="mt-2 text-[15px] leading-[1.7] text-ink-4">
                <span className="font-bold text-ink-3">확인할 점 · </span>
                {item.checkText}
              </p>
            )}
            {flags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {flags.map(([key]) => (
                  <span key={key} className="rounded-md border border-warn bg-warn-soft px-2 py-0.5 text-xs font-bold text-warn">
                    {FLAG_LABEL[key] ?? key} · 확인 필요
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="w-full shrink-0 md:w-[380px]">
            <SignalChart item={item} />
          </div>
        </div>
      </Card>

      <RiskSummary flags={item.flags} sourcing={sourcing} />

      {/* 판정은 분석 번호가 있어야 서버가 계산해 준다 */}
      <div className="rounded-xl bg-surface-soft px-5 py-4">
        <p className="text-sm font-bold text-ink-2">발주 판정은 아직 지원하지 않아요</p>
        <p className="mt-1 text-[13px] leading-[1.6] text-ink-5">
          이 상품은 오늘 새로 발견된 후보라서 수요 곡선 분석 대상이 아니에요. 분석 대상에 추가되면 가능·위험·늦음 판정을 보여드릴게요.
        </p>
      </div>

      {videos.length > 0 && (
        <Card className="px-[23px] pt-[23px] pb-6">
          <SectionTitle title="관련 영상" />
          <div className="mt-[15px] grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            {videos.map((v) => (
              <a
                key={v.videoId}
                href={`https://www.youtube.com/watch?v=${v.videoId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group block min-w-0 transition-transform duration-200 hover:-translate-y-1"
              >
                <div className="relative overflow-hidden rounded-xl bg-track shadow-none transition-shadow duration-200 group-hover:shadow-lg">
                  <img
                    src={`https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`}
                    alt=""
                    loading="lazy"
                    className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {/* 마우스를 올리면 어두워지면서 재생 아이콘이 나타남 */}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-200 group-hover:bg-black/30">
                    <span className="flex size-12 scale-75 items-center justify-center rounded-full bg-white/90 text-lg text-black opacity-0 transition-all duration-200 group-hover:scale-100 group-hover:opacity-100">
                      ▶
                    </span>
                  </div>
                </div>
                <span className="mt-2 block truncate text-[13px] text-ink-4 transition-colors group-hover:text-ink-1">{v.title ?? "영상 보기"}</span>
              </a>
            ))}
          </div>
        </Card>
      )}

      <SourcingGuide productKey={item.productKey} sourcing={sourcing} />

      {related.length > 0 && (
        <Card className="px-[23px] pt-[23px] pb-6">
          <SectionTitle title="같이 오르는 연관 상품" />
          <ul className="mt-4 flex flex-col gap-3">
            {related.map((r) => (
              <li key={r.key} className="text-sm leading-[1.6] text-ink-2">
                <span className="font-bold">{r.name}</span>
                <span className="text-ink-5">
                  {[STATUS_LABEL[r.naverStatus], RELATION_LABEL[r.relation], r.riseX != null && `${r.riseX}배`]
                    .filter(Boolean)
                    .map((x) => ` · ${x}`)
                    .join("")}
                </span>
                {r.note && <span className="block text-[13px] text-ink-5">{r.note}</span>}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
