import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api";
import Skeleton from "@/components/common/Skeleton";
import ErrorStateCard from "@/components/ErrorStateCard";
import { formatMonthDay } from "@/utils/format";

// 항목(items)의 모양은 첫 실제 배치 뒤에 확정된다. 그때까지는 이름이 있는 항목만 목록으로 보여 준다.
const itemName = (it) => (typeof it === "string" ? it : (it?.name ?? null));

// 주간 요약 (/weekly): 매주 일요일 배치로 만든 한 장짜리 요약.
// 첫 요약이 생기기 전에는 503 DATA_NOT_READY가 정상이라, 오류 화면이 아니라 "준비 중" 안내를 보여 준다.
export default function WeeklyPage() {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | done | empty | error
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    api
      .getWeekly()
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
          setError(e ?? new Error("주간 요약을 불러오지 못했어요."));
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

  const sections = data?.sections ?? [];
  return (
    <>
      <div className="mt-4">
        <Link
          to="/feed"
          className="inline-flex items-center gap-1 rounded-full bg-surface px-3.5 py-1.5 text-sm font-bold text-ink-3 ring-1 ring-border transition-colors hover:bg-surface-soft hover:text-ink-1"
        >
          ← 오늘 뜨는 상품
        </Link>
        <h1 className="mt-5 text-[36px] leading-[1.15] font-bold tracking-[-0.02em] text-ink-1 md:text-[44px]">주간 요약</h1>
        {status === "done" && data?.weekStart && (
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm leading-5 text-ink-4">
            <span className="rounded-full bg-ink-1 px-3 py-1 text-xs font-bold text-white tabular-nums">
              {formatMonthDay(data.weekStart)} ~ {formatMonthDay(data.weekEnd)}
            </span>
            한 주 정리
            {data.textSource === "AI" && " · AI 작성"}
          </p>
        )}
      </div>

      <div className="mt-8 flex flex-col gap-5">
        {status === "loading" && (
          <>
            <Skeleton className="h-[220px] w-full rounded-3xl" />
            <div className="grid gap-5 md:grid-cols-2">
              <Skeleton className="h-[180px] w-full rounded-2xl" />
              <Skeleton className="h-[180px] w-full rounded-2xl" />
            </div>
          </>
        )}

        {status === "empty" && (
          <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 rounded-3xl bg-surface-soft px-6 text-center ring-1 ring-border/60">
            <span className="flex size-16 items-center justify-center rounded-full bg-surface text-3xl shadow-sm ring-1 ring-border" aria-hidden="true">
              🗓️
            </span>
            <p className="mt-2 text-2xl font-bold text-ink-1">아직 준비 중이에요</p>
            <p className="text-base text-ink-4">주간 요약은 매주 일요일 배치가 끝나면 만들어져요.</p>
          </div>
        )}

        {status === "done" && data && (
          <>
            {/* 대표 카드: 이번 주 한 줄 결론 + 요약 */}
            <section className="rounded-3xl bg-gradient-to-br from-surface to-surface-soft p-8 shadow-[0_1px_3px_rgba(0,0,0,0.06)] ring-1 ring-border md:p-10">
              <p className="text-xs font-bold tracking-[0.14em] text-ink-5">THIS WEEK</p>
              <h2 className="mt-3 text-[28px] leading-[1.35] font-extrabold tracking-[-0.02em] text-ink-1 md:text-[34px]">{data.headline}</h2>
              {data.summary && <p className="mt-5 max-w-[760px] text-base leading-[1.8] text-ink-3">{data.summary}</p>}
            </section>

            {sections.length > 0 && (
              <div className="grid gap-5 md:grid-cols-2">
                {sections.map((sec, i) => {
                  const names = (sec.items ?? []).map(itemName).filter(Boolean);
                  return (
                    <section key={sec.key} className="flex flex-col rounded-2xl bg-surface p-7 shadow-[0_1px_3px_rgba(0,0,0,0.05)] ring-1 ring-border transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_30px_rgba(0,0,0,0.1)]">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-xl leading-7 font-bold text-ink-1">{sec.title}</h3>
                        <span className="text-[28px] leading-none font-extrabold text-ink-6/60 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                      </div>
                      {sec.sentence && <p className="mt-3 text-[15px] leading-[1.7] text-ink-3">{sec.sentence}</p>}
                      <div className="mt-auto pt-5">
                        {names.length > 0 ? (
                          <ul className="flex flex-wrap gap-2 border-t border-divider pt-4">
                            {names.map((n) => (
                              <li key={n} className="rounded-full bg-surface-soft px-3.5 py-1.5 text-sm font-bold text-ink-2 ring-1 ring-border">
                                {n}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="border-t border-divider pt-4 text-sm text-ink-5">이번 주는 해당하는 항목이 없어요.</p>
                        )}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
