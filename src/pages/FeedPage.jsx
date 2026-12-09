import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api";
import Skeleton from "@/components/common/Skeleton";
import ErrorStateCard from "@/components/ErrorStateCard";
import FeedCard from "@/components/feed/FeedCard";
import feedMock from "@mock/feed.json";
import { formatMonthDay } from "@/utils/format";

// 오늘 뜨는 상품 피드 (/feed): 매일 유튜브 상품 영상에서 찾은 후보를 순위대로 보여 준다.
// 피드가 아직 없으면(503 DATA_NOT_READY)는 오류가 아니라 "준비 중" 안내, 오늘 피드가 비면 "없어요" 안내를 보여 준다.
// 실서버 피드가 아직 없을 때(준비 중) 화면 모양을 보여 주기 위한 예시 목록. 실제 데이터가 아니다.
const SAMPLE_ITEMS = feedMock.items;
const PAGE_SIZE = 10;

export default function FeedPage() {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | done | empty | error
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [page, setPage] = useState(1); // 현재 페이지 (10개씩)
  const [batchAt, setBatchAt] = useState(null); // 마지막 배치 완료 시각 { date: "2026-12-06", time: "19:04" } (못 받으면 null)

  // 마지막 배치 완료 시각(/api/meta의 lastBatchAt)에서 날짜와 시각을 뽑는다.
  // 서버가 한국 시간("2026-12-06T19:04:56+09:00")으로 주므로 글자를 그대로 잘라 쓴다 (브라우저 시간대 영향 없음).
  useEffect(() => {
    let alive = true;
    api
      .getMeta()
      .then((meta) => {
        const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(meta?.lastBatchAt ?? "");
        if (alive && m) setBatchAt({ date: m[1], time: m[2] });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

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
  // 10개씩 끊어서 페이지로 나눈다
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const goToPage = (p) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h1 className="text-[36px] leading-[1.15] font-bold tracking-[-0.02em] text-ink-1 md:text-[44px]">오늘 뜨는 상품</h1>
          <p className="mt-3 text-[13px] leading-5 text-ink-5">유튜브 상품 영상에서 새로 반응이 오른 후보예요.</p>
        </div>
        <div className="flex items-center gap-4">
          {data?.dataAsOf && (
            <p className="text-sm leading-5 text-ink-5">
              {formatMonthDay(data.dataAsOf)}
              {/* 시각은 배치 날짜가 피드 기준일과 같을 때만 붙인다 (다른 날 시각이 섞여 보이지 않게) */}
              {batchAt?.date === data.dataAsOf && ` ${batchAt.time}`} 기준
            </p>
          )}
          <Link to="/weekly" className="text-sm font-bold text-primary hover:underline">
            주간 요약 보기 →
          </Link>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-4">
        {status === "loading" &&
          [0, 1, 2].map((i) => <Skeleton key={i} className="h-[200px] w-full rounded-xl" />)}

        {status === "empty" && SAMPLE_ITEMS.map((item) => <FeedCard key={item.productKey} item={item} />)}

        {status === "done" && items.length === 0 && (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-2 rounded-xl bg-surface-soft px-6 text-center">
            <p className="text-xl font-bold text-ink-1">오늘은 새로 뜬 상품이 없어요</p>
            <p className="text-sm text-ink-5">내일 다시 확인해 주세요.</p>
          </div>
        )}

        {status === "done" && pageItems.map((item) => <FeedCard key={item.productKey} item={item} />)}
      </div>

      {status === "done" && totalPages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-2" aria-label="페이지 이동">
          <button
            type="button"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 1}
            className="rounded-lg px-3 py-2 text-sm font-bold text-ink-3 hover:bg-tag disabled:opacity-30 disabled:hover:bg-transparent"
          >
            ← 이전
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => goToPage(p)}
              aria-current={p === currentPage ? "page" : undefined}
              className={`h-9 min-w-9 rounded-lg px-2 text-sm font-bold ${
                p === currentPage ? "bg-black text-white" : "text-ink-3 hover:bg-tag"
              }`}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="rounded-lg px-3 py-2 text-sm font-bold text-ink-3 hover:bg-tag disabled:opacity-30 disabled:hover:bg-transparent"
          >
            다음 →
          </button>
        </nav>
      )}
    </>
  );
}
