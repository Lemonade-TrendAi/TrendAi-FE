import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "@/api";
import PageHeader from "@/components/common/PageHeader";
import ErrorStateCard from "@/components/ErrorStateCard";
import KeywordHeader from "@/components/detail/KeywordHeader";
import OrderSummary from "@/components/detail/OrderSummary";
import ChannelSignalChart from "@/components/detail/ChannelSignalChart";
import TrendScoreChart from "@/components/detail/TrendScoreChart";
import JudgmentReasons from "@/components/detail/JudgmentReasons";
import StrategyAdvice from "@/components/detail/StrategyAdvice";
import ReviewVideos from "@/components/detail/ReviewVideos";
import { useSearchHistory } from "@/contexts/SearchHistoryContext";

// 3. 상세 분석 페이지: 트렌드 지수, 채널별 신호, 타임라인, 판단 근거
export default function DetailPage() {
  const { id } = useParams();
  const { addHistory, setCurrentKeyword } = useSearchHistory();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null); // 불러오기에 실패하면 에러 객체(retryable 등)가 들어간다
  const [reloadKey, setReloadKey] = useState(0); // "다시 시도"를 누르면 올라가서 다시 불러온다

  useEffect(() => {
    let alive = true;
    // 주소의 id가 바뀌면(사이드바에서 다른 히스토리를 누르면) 이전 상품 화면을 지우고 새로 불러온다
    setData(null);
    setStatus("loading");
    setError(null);
    // 재현(replay)과 전략(strategy)은 실패해도 페이지 전체를 에러로 만들지 않는다
    Promise.all([
      api.getAnalysis(id),
      api.getVideos(id),
      api.getReplay(id).catch(() => null),
      api.getStrategy(id).catch(() => null),
    ])
      .then(([analysis, videos, replay, strategy]) => {
        if (!alive) return;
        setData({ analysis, videos: videos?.videos ?? [], replay, strategy });
        setStatus("done");
      })
      .catch((e) => {
        if (!alive) return;
        setError(e ?? new Error("분석 결과를 불러오지 못했어요."));
        setStatus("error");
      });
    return () => {
      alive = false;
    };
  }, [id, reloadKey]);

  // 본 키워드를 분석 히스토리에 남기고, 사이드바에서 현재 키워드로 표시
  const name = data?.analysis.name;
  useEffect(() => {
    if (!name) return;
    addHistory(name);
    setCurrentKeyword(name);
    return () => setCurrentKeyword(null);
  }, [name, addHistory, setCurrentKeyword]);

  // 불러오기에 실패하면 페이지 전체를 오류 카드로 바꾼다. retryable이 false면 "다시 시도"는 숨긴다.
  if (status === "error") {
    return (
      <ErrorStateCard
        variant="server"
        onRetry={error?.retryable === false ? undefined : () => setReloadKey((k) => k + 1)}
      />
    );
  }

  return (
    <div className="-mt-2 flex flex-col gap-4">
      <div className="pb-2">
        <PageHeader pageName="분석 결과" current={name} />
      </div>

      {status === "loading" && <p className="text-sm text-ink-5">분석 결과를 불러오는 중이에요…</p>}

      {data && (
        <>
          <KeywordHeader analysis={data.analysis} />
          <OrderSummary analysis={data.analysis} />
          <ChannelSignalChart signals={data.analysis.signals} replay={data.replay} />
          <TrendScoreChart
            history={data.analysis.trendScoreHistory}
            composition={data.analysis.scoreComposition}
          />
          {data.analysis.judgmentReasons?.length > 0 && <JudgmentReasons reasons={data.analysis.judgmentReasons} />}
          <StrategyAdvice strategy={data.strategy} />
          <ReviewVideos videos={data.videos} />
        </>
      )}
    </div>
  );
}
