import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "@/api";
import ErrorStateCard from "@/components/ErrorStateCard";
import KeywordHeader from "@/components/detail/KeywordHeader";
import OrderSettingsCard from "@/components/detail/OrderSettingsCard";
import DemandTimeline from "@/components/detail/DemandTimeline";
import SupplyCompare from "@/components/detail/SupplyCompare";
import SourcingGuide from "@/components/detail/SourcingGuide";
import ChannelSignalChart from "@/components/detail/ChannelSignalChart";
import JudgmentReasons from "@/components/detail/JudgmentReasons";
import ReviewVideos from "@/components/detail/ReviewVideos";
import { useSearchHistory } from "@/contexts/SearchHistoryContext";
import useReveal from "@/hooks/useReveal";
import useProductSettings from "@/hooks/useProductSettings";
import useSupportedKeywords from "@/hooks/useSupportedKeywords";
import useTimeline from "@/hooks/useTimeline";
import { loadSupportedKeywords } from "@/utils/supportedProducts";
import { AIR_BANNED_MESSAGE } from "@/utils/boardRules";

// 섹션이 화면에 들어올 때 아래에서 부드럽게 떠오른다 (한 번만)
function Reveal({ children }) {
  const [ref, shown] = useReveal(0.06);
  return (
    <div ref={ref} className={`transition-all duration-700 ease-out ${shown ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"}`}>
      {children}
    </div>
  );
}

// 3. 상세 분석 페이지: 트렌드 지수, 채널별 신호, 타임라인, 판단 근거
export default function DetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const asOf = searchParams.get("asOf");
  const { addHistory, setCurrentKeyword } = useSearchHistory();
  const { getFor, update } = useProductSettings();

  // 분석 데이터가 있는 지원 상품(1~6)만 상세를 보여준다. 숫자가 아니거나("abc", "1.5") 목록에 없으면(7~15, 999) 막는다.
  // 분석 API에는 주소 글자 그대로("01")가 아니라 정리한 숫자 id를 넘긴다.
  const productId = /^\d+$/.test(id) ? Number(id) : NaN;
  // 지원 목록은 서버(/api/keywords)에서 불러온다. 불러오는 동안(supportedList === null)은 판단을 미룬다.
  const { list: supportedList, error: listError } = useSupportedKeywords();
  const supported = supportedList ? supportedList.some((k) => k.keywordId === productId) : false;
  const supportedKnown = supportedList !== null || listError !== null;
  // 발주 타임라인: 결론 배너·공급 방식 비교·수요 곡선이 같이 쓴다 (지원 상품일 때만 불러온다)
  const saved = getFor(productId); // 이 상품의 공급 방식·판매 준비 기간 (관심상품 카드와 같은 값)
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
      api.getAnalysis(apiId, saved.prepDays, asOf),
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
  }, [supported, productId, reloadKey, saved.prepDays, asOf]);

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

  // 배터리·액체류는 항공 운송이 불가해서 공급 방식 항공을 못 고르게 막는다 (서버가 공급 방식에 AIR_BANNED로 알려준다).
  // 저장된 설정이 항공이어도 이 화면에서만 해운으로 읽고, 저장값은 그대로 둔다 (관심상품 보드와 같은 방식)
  const airBanned =
    data?.analysis?.isBattery === true ||
    (data?.analysis?.supplyOptions ?? []).some((o) => o.supplyType === "AIR" && String(o.unavailableReason ?? "").includes("AIR_BANNED"));
  // 소싱 도우미에 배터리·위험물 안내 2줄을 더 보여 줄지: 항공 옵션이 AIR_BANNED(항공 불가)일 때만 (서버 응답에 있는 신호 하나만 쓴다)
  const airBannedForSourcing = (data?.analysis?.supplyOptions ?? []).some((o) => o.supplyType === "AIR" && o.unavailableReason === "AIR_BANNED");
  const settings = airBanned && saved.supplyType === "AIR" ? { ...saved, supplyType: "SEA" } : saved;
  const timeline = useTimeline(supported ? productId : null, settings.prepDays, asOf);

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
    <div className="-mt-2 flex flex-col gap-5" aria-busy={loading}>
      {asOf && (
        <p className="inline-block self-start rounded-md bg-accent-soft px-2.5 py-1 text-xs font-bold text-accent">
          재현 모드 · {asOf} 기준
        </p>
      )}

      {loading && (
        <p role="status" className="sr-only">
          분석 결과를 불러오는 중이에요
        </p>
      )}

      <div className="flex flex-col gap-4">
        {/* 왼쪽: 상품 카드(판정 결론 포함), 오른쪽: 발주 조건 카드 (좁은 화면에서는 위아래로) */}
        <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <KeywordHeader analysis={analysis} loading={loading} name={knownName} keywordId={productId} timeline={timeline} settings={settings} />
          <OrderSettingsCard settings={settings} airBanned={airBanned} airBannedMessage={AIR_BANNED_MESSAGE} onChange={(patch) => update(productId, patch)} />
        </div>
        <Reveal><SupplyCompare analysis={analysis} timeline={timeline} settings={settings} /></Reveal>
        <Reveal><DemandTimeline timeline={timeline} /></Reveal>
        <Reveal><ChannelSignalChart signals={analysis?.signals} replay={data?.replay} loading={loading} /></Reveal>
        {/* 판단 근거 요약(짧음)을 위에, 소싱 도우미(긴 카드)를 아래에 전체 폭으로 쌓는다. 나란히 두면 짧은 카드 아래가 비어 보인다 */}
        {showReasons && <Reveal><JudgmentReasons reasons={analysis?.judgmentReasons} loading={loading} /></Reveal>}
        <Reveal><SourcingGuide keywordId={productId} airBanned={airBannedForSourcing} /></Reveal>
        {/* AI 판매 전략은 항상 UNAVAILABLE(꺼진 기능)로 와서, 응답이 없거나 UNAVAILABLE이면 카드 자체를 숨긴다 */}
      </div>
      <Reveal><ReviewVideos videos={data?.videos} loading={loading} /></Reveal>
    </div>
  );
}
