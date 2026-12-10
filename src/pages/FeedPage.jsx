import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api";
import Skeleton from "@/components/common/Skeleton";
import ErrorStateCard from "@/components/ErrorStateCard";
import FeedCard from "@/components/feed/FeedCard";
import feedMock from "@mock/feed.json";
import { formatMonthDay } from "@/utils/format";
import useReveal from "@/hooks/useReveal";

// 오늘 뜨는 상품 피드 (/feed): 매일 유튜브 상품 영상에서 찾은 후보를 순위대로 보여 준다.
// 피드가 아직 없으면(503 DATA_NOT_READY)는 오류가 아니라 "준비 중" 안내, 오늘 피드가 비면 "없어요" 안내를 보여 준다.
// 실서버 피드가 아직 없을 때(준비 중) 화면 모양을 보여 주기 위한 예시 목록. 실제 데이터가 아니다.
const SAMPLE_ITEMS = feedMock.items;
const PAGE_SIZE = 10;

// 카드가 화면에 들어올 때 아래에서 부드럽게 떠오른다 (한 번만)
function Reveal({ children }) {
  const [ref, shown] = useReveal(0.08);
  return (
    <div ref={ref} className={`transition-all duration-700 ease-out ${shown ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"}`}>
      {children}
    </div>
  );
}

// 위쪽 요약 칸 한 개
function Stat({ label, value, unit, hint }) {
  return (
    <li className="rounded-2xl bg-surface px-5 py-4 shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-border">
      <p className="text-sm font-medium text-ink-4">{label}</p>
      <p className="mt-1 flex items-baseline gap-1">
        <span className="text-[32px] leading-none font-extrabold tracking-[-0.03em] text-ink-1 tabular-nums">{value}</span>
        <span className="text-sm text-ink-4">{unit}</span>
      </p>
      {hint && <p className="mt-1.5 truncate text-xs text-ink-5">{hint}</p>}
    </li>
  );
}

export default function FeedPage() {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | done | empty | error
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [page, setPage] = useState(1); // 현재 페이지 (10개씩)
  const [kind, setKind] = useState("ALL"); // 종류 필터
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

  const allItems = data?.items ?? [];
  // 종류(kind)별 개수: 값이 있는 것만 알약으로 보여 준다
  const kindCounts = allItems.reduce((m, i) => (i.kind ? m.set(i.kind, (m.get(i.kind) ?? 0) + 1) : m), new Map());
  const activeKind = kindCounts.has(kind) ? kind : "ALL";
  const items = activeKind === "ALL" ? allItems : allItems.filter((i) => i.kind === activeKind);
  // 요약 칸: 후보 수 / 쇼핑 클릭이 가장 많이 오른 상품 / 급등 채널이 가장 많은 상품
  const topRise = allItems.reduce((best, i) => (i.riseX != null && (best == null || i.riseX > best.riseX) ? i : best), null);
  const topSurge = allItems.reduce((best, i) => ((i.surgeChannels7d ?? 0) > (best?.surgeChannels7d ?? 0) ? i : best), null);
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
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-ink-5">TODAY&apos;S RISING</p>
          <h1 className="mt-2 text-[36px] leading-[1.15] font-bold tracking-[-0.02em] text-ink-1 md:text-[44px]">오늘 뜨는 상품</h1>
          <p className="mt-3 text-base leading-6 text-ink-4">유튜브 상품 영상에서 새로 반응이 오른 후보예요.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {data?.dataAsOf && (
            <p className="flex items-center gap-2 rounded-full bg-surface px-3.5 py-1.5 text-sm leading-5 text-ink-4 ring-1 ring-border">
              <span className="relative flex size-2" aria-hidden="true">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#16a34a] opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-[#16a34a]" />
              </span>
              <span className="tabular-nums">
                {formatMonthDay(data.dataAsOf)}
                {/* 시각은 배치 날짜가 피드 기준일과 같을 때만 붙인다 (다른 날 시각이 섞여 보이지 않게) */}
                {batchAt?.date === data.dataAsOf && ` ${batchAt.time}`} 기준
              </span>
            </p>
          )}
          <Link
            to="/weekly"
            className="inline-flex items-center rounded-full bg-ink-1 px-4 py-2 text-sm font-bold text-white transition-transform hover:-translate-y-0.5"
          >
            주간 요약 보기 →
          </Link>
        </div>
      </div>

      {status === "done" && allItems.length > 0 && (
        <>
          <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Stat label="오늘의 후보" value={allItems.length} unit="개" hint={allItems[0] ? `1위 ${allItems[0].name}` : undefined} />
            {topRise && <Stat label="쇼핑 클릭 최고 증가" value={topRise.riseX} unit="배" hint={topRise.name} />}
            {topSurge && (topSurge.surgeChannels7d ?? 0) > 0 && <Stat label="급등 채널 최다" value={topSurge.surgeChannels7d} unit="개" hint={topSurge.name} />}
          </ul>

          {kindCounts.size > 1 && (
            <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="종류별 보기">
              {[["ALL", "전체", allItems.length], ...kindCounts].map(([k, label, count]) => {
                const name = k === "ALL" ? label : k;
                const n = k === "ALL" ? count : label;
                const on = activeKind === k;
                return (
                  <button
                    key={k}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => {
                      setKind(k);
                      setPage(1);
                    }}
                    className={`cursor-pointer rounded-full px-4 py-2 text-sm font-bold transition-all ${on ? "bg-ink-1 text-white shadow-md" : "bg-surface text-ink-3 ring-1 ring-border hover:-translate-y-0.5 hover:text-ink-1"}`}
                  >
                    {name} <span className={`ml-1 tabular-nums ${on ? "text-white/70" : "text-ink-5"}`}>{n}</span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      <div className="mt-6 flex flex-col gap-5">
        {status === "loading" &&
          [0, 1, 2].map((i) => <Skeleton key={i} className="h-[200px] w-full rounded-2xl" />)}

        {status === "empty" && SAMPLE_ITEMS.map((item) => <Reveal key={item.productKey}><FeedCard item={item} /></Reveal>)}

        {status === "done" && items.length === 0 && (
          <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 rounded-3xl bg-surface-soft px-6 text-center ring-1 ring-border/60">
            <span className="flex size-16 items-center justify-center rounded-full bg-surface text-3xl shadow-sm ring-1 ring-border" aria-hidden="true">🔍</span>
            <p className="mt-2 text-2xl font-bold text-ink-1">오늘은 새로 뜬 상품이 없어요</p>
            <p className="text-base text-ink-4">내일 다시 확인해 주세요.</p>
          </div>
        )}

        {status === "done" && pageItems.map((item) => <Reveal key={item.productKey}><FeedCard item={item} /></Reveal>)}
      </div>

      {status === "done" && totalPages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-2" aria-label="페이지 이동">
          <button
            type="button"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 1}
            className="rounded-full px-4 py-2 text-sm font-bold text-ink-3 transition-colors hover:bg-surface disabled:opacity-30 disabled:hover:bg-transparent"
          >
            ← 이전
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => goToPage(p)}
              aria-current={p === currentPage ? "page" : undefined}
              className={`h-10 min-w-10 rounded-full px-2 text-sm font-bold transition-colors ${
                p === currentPage ? "bg-ink-1 text-white shadow-md" : "text-ink-3 hover:bg-surface"
              }`}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="rounded-full px-4 py-2 text-sm font-bold text-ink-3 transition-colors hover:bg-surface disabled:opacity-30 disabled:hover:bg-transparent"
          >
            다음 →
          </button>
        </nav>
      )}
    </>
  );
}
