import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "@/api";
import Button from "@/components/common/Button";
import PageHeader from "@/components/common/PageHeader";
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
  const [reloadKey, setReloadKey] = useState(0); // "다시 시도"를 누르면 올라가서 다시 불러온다

  useEffect(() => {
    let alive = true;
    setStatus("loading");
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
      .catch(() => alive && setStatus("error"));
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

  return (
    <div className="-mt-2 flex flex-col gap-4">
      <div className="pb-2">
        <PageHeader pageName="분석 결과" current={name} />
      </div>

      {status === "loading" && <p className="text-sm text-ink-5">분석 결과를 불러오는 중이에요…</p>}
      {status === "error" && (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-ink-5">분석 결과를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
          <Button onClick={() => setReloadKey((k) => k + 1)} className="px-5">
            다시 시도
          </Button>
        </div>
      )}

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
