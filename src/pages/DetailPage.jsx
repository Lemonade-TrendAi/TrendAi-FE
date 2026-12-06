import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "@/api";
import ErrorStateCard from "@/components/ErrorStateCard";
import ExportControls from "@/components/detail/ExportControls";
import KeywordHeader from "@/components/detail/KeywordHeader";
import OrderSettingsCard from "@/components/detail/OrderSettingsCard";
import OrderSummary from "@/components/detail/OrderSummary";
import DemandTimeline from "@/components/detail/DemandTimeline";
import SupplyCompare from "@/components/detail/SupplyCompare";
import VerdictBanner from "@/components/detail/VerdictBanner";
import SourcingGuide from "@/components/detail/SourcingGuide";
import ChannelSignalChart from "@/components/detail/ChannelSignalChart";
import JudgmentReasons from "@/components/detail/JudgmentReasons";
import ReviewVideos from "@/components/detail/ReviewVideos";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";
import { useSearchHistory } from "@/contexts/SearchHistoryContext";
import useSupportedKeywords from "@/hooks/useSupportedKeywords";
import useTimeline from "@/hooks/useTimeline";
import { loadSupportedKeywords } from "@/utils/supportedProducts";

// 3. 상세 분석 페이지: 트렌드 지수, 채널별 신호, 타임라인, 판단 근거
export default function DetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const asOf = searchParams.get("asOf");
  const { addHistory, setCurrentKeyword } = useSearchHistory();
  const { settings } = useOrderSettings();
  const exportRef = useRef(null); // 리포트 내보내기(이미지 저장)가 캡처할 영역

  // 분석 데이터가 있는 지원 상품(1~6)만 상세를 보여준다. 숫자가 아니거나("abc", "1.5") 목록에 없으면(7~15, 999) 막는다.
  // 분석 API에는 주소 글자 그대로("01")가 아니라 정리한 숫자 id를 넘긴다.
  const productId = /^\d+$/.test(id) ? Number(id) : NaN;
  // 지원 목록은 서버(/api/keywords)에서 불러온다. 불러오는 동안(supportedList === null)은 판단을 미룬다.
  const { list: supportedList, error: listError } = useSupportedKeywords();
  const supported = supportedList ? supportedList.some((k) => k.keywordId === productId) : false;
  const supportedKnown = supportedList !== null || listError !== null;
  // 발주 타임라인: 결론 배너·공급 방식 비교·수요 곡선이 같이 쓴다 (지원 상품일 때만 불러온다)
  const timeline = useTimeline(supported ? productId : null, settings.prepDays, asOf);
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null); // 불러오기에 실패하면 에러 객체(retryable 등)가 들어간다
  const [reloadKey, setReloadKey] = useState(0); // "다시 시도"를 누르면 올라가서 다시 불러온다

  // 지원하지 않는 상품이면 분석 API를 부르지 않고 미지원 안내 화면(/search/unsupported)으로 보낸다.
  // 키워드 목록에서 상품 이름을 찾으면 ?q=이름으로 넘기고, 못 찾으면(이상한 id) q 없이 보낸다.
  // replace: 뒤로 가기를 눌렀을 때 이 주소로 되돌아와 다시 튕겨 나가는 일을 막는다.
  useEffect(() => {
    if (supported || !supportedKnown) return;
    let alive = true;
    api
      .getKeywords()
      .then((data) => data?.keywords?.find((k) => k.keywordId === productId)?.name)
      .catch(() => null)
      .then((name) => {
        if (alive) navigate(`/search/unsupported${name ? `?q=${encodeURIComponent(name)}` : ""}`, { replace: true });
      });
    return () => {
      alive = false;
    };
  }, [supported, supportedKnown, productId, navigate]);

  useEffect(() => {
    if (!supported) return;
    let alive = true;
    // 주소의 id가 바뀌면(사이드바에서 다른 히스토리를 누르면) 이전 상품 화면을 지우고 새로 불러온다
    setData(null);
    setStatus("loading");
    setError(null);
    const apiId = String(productId);
    // 재현(replay)은 실패해도 페이지 전체를 에러로 만들지 않는다
    Promise.all([
      api.getAnalysis(apiId, settings.prepDays, asOf),
      api.getVideos(apiId, asOf),
      api.getReplay(apiId, asOf).catch(() => null),
    ])
      .then(([analysis, videos, replay]) => {
        if (!alive) return;
        setData({ analysis, videos: videos?.videos ?? [], replay });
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
  }, [supported, productId, reloadKey, settings.prepDays, asOf]);

  // 분석 데이터가 오기 전(로딩 화면)에 보여줄 상품 이름: 지원 상품의 키워드 목록(검색에서 이미 불러와 기억해 둔 것)에서 찾는다
  const [knownName, setKnownName] = useState(null);
  useEffect(() => {
    if (!supported) return;
    let alive = true;
    setKnownName(null);
    loadSupportedKeywords()
      .then((list) => alive && setKnownName(list.find((k) => k.keywordId === productId)?.name ?? null))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [supported, productId]);

  // 본 키워드를 분석 히스토리에 남기고, 사이드바에서 현재 키워드로 표시
  const name = data?.analysis.name;
  useEffect(() => {
    if (!name) return;
    addHistory(name);
    setCurrentKeyword(name);
    return () => setCurrentKeyword(null);
  }, [name, addHistory, setCurrentKeyword]);

  // 지원하지 않는 상품은 위 효과가 안내 화면으로 보내는 동안 아무것도 그리지 않는다 (엉뚱한 상품 화면이 번쩍이지 않게)
  if (!supported) return null;

  // 불러오기에 실패하면 페이지 전체를 오류 카드로 바꾼다. retryable이 false면 "다시 시도"는 숨긴다.
  if (status === "error") {
    return (
      <ErrorStateCard
        error={error}
        variant="server"
        onRetry={error?.retryable === false ? undefined : () => setReloadKey((k) => k + 1)}
      />
    );
  }

  // 데이터가 오기 전에는 같은 자리에 회색 블록(스켈레톤)을 그린다. 제목/라벨 같은 글자는 그대로 보인다.
  const loading = !data;
  const analysis = data?.analysis;
  const showReasons = loading || analysis.judgmentReasons?.length > 0;

  return (
    <div className="-mt-2 flex flex-col gap-4" aria-busy={loading}>
      {asOf && (
        <p className="inline-block self-start rounded-md bg-tag px-2.5 py-1 text-xs font-bold text-primary print:hidden">
          재현 모드 · {asOf} 기준
        </p>
      )}

      {!loading && (
        <div className="flex justify-end">
          <ExportControls targetRef={exportRef} fileName={name ?? knownName ?? "분석결과"} />
        </div>
      )}

      {loading && (
        <p role="status" className="sr-only">
          분석 결과를 불러오는 중이에요
        </p>
      )}

      <div ref={exportRef} className="flex flex-col gap-4">
        <VerdictBanner analysis={analysis} timeline={timeline} loading={loading} />
        {/* 왼쪽: 상품 이름 카드, 오른쪽: 공급 방식·판매 준비 기간 카드 (좁은 화면에서는 위아래로) */}
        <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <KeywordHeader analysis={analysis} loading={loading} name={knownName} keywordId={productId} />
          <OrderSettingsCard />
        </div>
        {/* 단계(stage)는 옛 판정(V1) 값이라 지금 판정(V2, 곡선)과 다른 모델이라 모순될 수 있어 아예 안 보여준다 */}
        <OrderSummary analysis={analysis} loading={loading} />
        <SupplyCompare analysis={analysis} timeline={timeline} />
        <DemandTimeline timeline={timeline} />
        <ChannelSignalChart signals={analysis?.signals} replay={data?.replay} loading={loading} />
        {/* 소싱 도우미와 판단 근거는 나란히 (판단 근거가 없으면 소싱 도우미가 전체 폭) */}
        <div className={`grid grid-cols-1 items-start gap-4 ${showReasons ? "lg:grid-cols-2" : ""}`}>
          <SourcingGuide keywordId={productId} />
          {showReasons && <JudgmentReasons reasons={analysis?.judgmentReasons} loading={loading} />}
        </div>
        {/* AI 판매 전략은 항상 UNAVAILABLE(꺼진 기능)로 와서, 응답이 없거나 UNAVAILABLE이면 카드 자체를 숨긴다 */}
      </div>
      {/* 리뷰 영상은 이미지로 저장/인쇄 대상에서 제외한다 (리포트 공유용으로는 불필요) */}
      <div className="print:hidden">
        <ReviewVideos videos={data?.videos} loading={loading} />
      </div>
    </div>
  );
}
