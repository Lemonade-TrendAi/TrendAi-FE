import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api";
import Button from "@/components/common/Button";
import Skeleton from "@/components/common/Skeleton";
import ErrorStateCard from "@/components/ErrorStateCard";
import FeedCard from "@/components/feed/FeedCard";
import feedMock from "@mock/feed.json";
import { formatMonthDay } from "@/utils/format";

// 오늘 뜨는 상품 피드 (/feed): 매일 유튜브 상품 영상에서 찾은 후보를 순위대로 보여 준다.
// 피드가 아직 없으면(503 DATA_NOT_READY)는 오류가 아니라 "준비 중" 안내, 오늘 피드가 비면 "없어요" 안내를 보여 준다.
// 실서버 피드가 아직 없을 때(준비 중) 화면 모양을 보여 주기 위한 예시 1건. 실제 데이터가 아니다.
const SAMPLE_ITEM = feedMock.items[0];

export default function FeedPage() {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | done | empty | error
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    api
      .getFeed()
      .then((d) => {
        if (!alive) return;
        setData(d);
        setStatus("done");
      })
      .catch((e) => {
        if (!alive) return;
        // 503(데이터 준비 전)과 404(서버가 아직 이 주소를 못 찾음)는 오류 카드가 아니라 "준비 중" 안내로 처리한다
        if (e?.code === "DATA_NOT_READY" || e?.status === 503 || e?.status === 404) setStatus("empty");
        else {
          setError(e ?? new Error("피드를 불러오지 못했어요."));
          setStatus("error");
        }
      });
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  if (status === "error") {
    return (
      <ErrorStateCard
        error={error}
        variant="server"
        onRetry={error?.retryable === false ? undefined : () => setReloadKey((k) => k + 1)}
      />
    );
  }

  const items = data?.items ?? [];

  return (
    <>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h1 className="text-[36px] leading-[1.15] font-bold tracking-[-0.02em] text-ink-1 md:text-[44px]">오늘 뜨는 상품</h1>
          <p className="mt-3 text-[13px] leading-5 text-ink-5">유튜브 상품 영상에서 새로 반응이 오른 후보예요. 공급 제약은 확정이 아니라 확인이 필요해요.</p>
        </div>
        <div className="flex items-center gap-4">
          {data?.dataAsOf && <p className="text-sm leading-5 text-ink-5">{formatMonthDay(data.dataAsOf)} 기준</p>}
          <Link to="/weekly" className="text-sm font-bold text-primary hover:underline">
            주간 요약 보기 →
          </Link>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-4">
        {status === "loading" &&
          [0, 1, 2].map((i) => <Skeleton key={i} className="h-[200px] w-full rounded-xl" />)}

        {status === "empty" && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-soft px-5 py-4">
              <div>
                <p className="text-base font-bold text-ink-1">아직 준비 중이에요</p>
                <p className="mt-0.5 text-sm text-ink-5">실제 피드는 매일 배치가 끝나면 올라와요. 아래는 화면 예시예요.</p>
              </div>
              <Button onClick={() => setReloadKey((k) => k + 1)} className="px-5">
                다시 확인
              </Button>
            </div>
            <div className="flex flex-col gap-2">
              <span className="w-fit rounded-md bg-tag px-2 py-0.5 text-[11px] font-bold text-ink-4">예시 데이터</span>
              <FeedCard item={SAMPLE_ITEM} />
            </div>
          </>
        )}

        {status === "done" && items.length === 0 && (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-2 rounded-xl bg-surface-soft px-6 text-center">
            <p className="text-xl font-bold text-ink-1">오늘은 새로 뜬 상품이 없어요</p>
            <p className="text-sm text-ink-5">내일 다시 확인해 주세요.</p>
          </div>
        )}

        {status === "done" && items.map((item) => <FeedCard key={item.productKey} item={item} />)}
      </div>
    </>
  );
}
