import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api";
import Card from "@/components/common/Card";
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

  return (
    <>
      <div className="mt-4">
        <h1 className="text-[36px] leading-[1.15] font-bold tracking-[-0.02em] text-ink-1 md:text-[44px]">주간 요약</h1>
        {status === "done" && data?.weekStart && (
          <p className="mt-3 text-[13px] leading-5 text-ink-5">
            {formatMonthDay(data.weekStart)} ~ {formatMonthDay(data.weekEnd)} 한 주 정리
            {data.textSource === "AI" && " · AI 작성"}
          </p>
        )}
        <Link to="/feed" className="mt-2 inline-block text-sm font-bold text-primary hover:underline">
          ← 오늘 뜨는 상품
        </Link>
      </div>

      <div className="mt-6 flex flex-col gap-4">
        {status === "loading" && <Skeleton className="h-[240px] w-full rounded-xl" />}

        {status === "empty" && (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-xl bg-surface-soft px-6 text-center">
            <p className="text-xl font-bold text-ink-1">아직 준비 중이에요</p>
            <p className="text-sm text-ink-5">주간 요약은 매주 일요일 배치가 끝나면 만들어져요.</p>
          </div>
        )}

        {status === "done" && data && (
          <>
            <Card className="p-[23px]">
              <h2 className="text-2xl leading-[1.4] font-bold text-ink-1">{data.headline}</h2>
              {data.summary && <p className="mt-3 text-sm leading-[1.7] text-ink-2">{data.summary}</p>}
            </Card>

            {(data.sections ?? []).map((sec) => {
              const names = (sec.items ?? []).map(itemName).filter(Boolean);
              return (
                <Card key={sec.key} className="p-[23px]">
                  <h3 className="text-base leading-6 font-bold text-ink-1">{sec.title}</h3>
                  {sec.sentence && <p className="mt-2 text-sm leading-[1.6] text-ink-3">{sec.sentence}</p>}
                  {names.length > 0 ? (
                    <ul className="mt-3 flex flex-wrap gap-1.5">
                      {names.map((n) => (
                        <li key={n} className="rounded-md bg-tag px-2.5 py-1 text-[13px] font-bold text-ink-2">
                          {n}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-[13px] text-ink-5">이번 주는 해당하는 항목이 없어요.</p>
                  )}
                </Card>
              );
            })}
          </>
        )}
      </div>
    </>
  );
}
