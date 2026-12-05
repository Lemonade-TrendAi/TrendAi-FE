import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api";
import Button from "@/components/common/Button";
import Skeleton from "@/components/common/Skeleton";
import Sparkline from "@/components/common/Sparkline";
import { CATEGORY_ICON, CATEGORY_ICON_FALLBACK } from "@/constants/ui";

// ── 상품 카드 ─────────────────────────────────────────────
function ChangeRate({ rate }) {
  if (rate == null) return null; // 서버가 아직 변화율을 못 구했을 때(null)는 숨긴다
  const up = rate >= 0;
  return (
    <span className={`ml-auto text-[13px] leading-5 font-bold ${up ? "text-rise" : "text-fall"}`}>
      {up ? "↗ +" : "↘ "}
      {rate}%
    </span>
  );
}

// 상품 이미지 영역: item.image가 있으면 실제 이미지, 없으면 연한 회색 박스 + 카테고리 아이콘
function ProductImage({ item }) {
  if (item.image) {
    return <img src={item.image} alt="" className="h-[88px] w-full rounded-lg object-cover" />;
  }
  return (
    <div className="flex h-[88px] w-full items-center justify-center rounded-lg bg-bd-field">
      <img src={CATEGORY_ICON[item.category] ?? CATEGORY_ICON_FALLBACK} alt="" className="size-6 opacity-60" />
    </div>
  );
}

function ProductCard({ item }) {
  return (
    <article className="relative flex h-auto cursor-pointer flex-col justify-between rounded-xl bg-surface px-5 pt-5 pb-[17px] drop-shadow-[0px_1px_1.5px_rgba(0,0,0,0.08)] transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
      <div>
        <ProductImage item={item} />
        <div className="mt-3 flex items-center gap-2.5">
          <span className="flex h-6 w-10 items-center justify-center rounded-md bg-primary text-xs leading-[18px] font-bold text-white">
            {item.rank}위
          </span>
          <span className="text-[13px] leading-5 text-ink-4">{item.category}</span>
          <ChangeRate rate={item.scoreChangeRate} />
        </div>
        <div className="mt-3.5 flex items-start justify-between gap-3">
          <h3 className="text-lg leading-[27px] font-bold text-ink-1">{item.name}</h3>
          <Sparkline
            data={item.sparkline?.every((v) => v != null) ? item.sparkline : null}
            trend={item.scoreChangeRate >= 0 ? "up" : "down"}
            className="mt-px shrink-0"
          />
        </div>
      </div>
      <div className="mt-3.5 flex items-center">
        <span className="text-xs leading-[18px] text-ink-5">트렌드 지수</span>
        {item.trendScore != null ? (
          <span className="ml-[13px] text-xl leading-[30px] font-bold text-ink-1">{item.trendScore}점</span>
        ) : (
          <span className="ml-[13px] text-base leading-[30px] text-ink-5">측정 중</span>
        )}
        <Link
          to={`/detail/${item.keywordId}`}
          className="after:absolute after:inset-0"
          aria-label={`${item.name} 상세 리포트 보기`}
        />
      </div>
    </article>
  );
}

// 상품 카드 로딩 모양. ProductCard와 같은 크기라 로딩이 끝나도 레이아웃이 튀지 않는다.
function ProductCardSkeleton() {
  return (
    <article
      aria-hidden="true"
      className="relative flex h-auto flex-col justify-between rounded-xl bg-surface px-5 pt-5 pb-[17px] drop-shadow-[0px_1px_1.5px_rgba(0,0,0,0.08)]"
    >
      <div>
        <Skeleton className="h-[88px] w-full rounded-lg" />
        <div className="mt-3 flex h-6 items-center gap-2.5">
          <Skeleton className="h-6 w-10 rounded-md" />
          <Skeleton className="h-3.5 w-14 rounded" />
          <Skeleton className="ml-auto h-3.5 w-16 rounded" />
        </div>
        <div className="mt-3.5 flex items-start justify-between gap-3">
          <div className="flex h-[27px] w-[55%] items-center">
            <Skeleton className="h-[18px] w-full rounded-md" />
          </div>
          <Skeleton className="mt-px h-10 w-20 shrink-0 rounded-md" />
        </div>
      </div>
      <div className="mt-3.5 flex items-center">
        <span className="text-xs leading-[18px] text-ink-5">트렌드 지수</span>
        <Skeleton className="ml-[13px] h-6 w-14 rounded-md" />
      </div>
    </article>
  );
}

// 트렌드 페이지: 오늘의 급상승 상품 트렌드 TOP 6 (예전 HomePage의 TrendingSection을 그대로 옮김)
export default function TrendingPage() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading");
  const [reloadKey, setReloadKey] = useState(0); // "다시 시도"를 누르면 올라가서 다시 불러온다

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    api
      .getTrendingTop6()
      .then((data) => {
        if (!alive) return;
        setItems(data?.items ?? []);
        setStatus("done");
      })
      .catch(() => alive && setStatus("error"));
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  return (
    <>
      <div className="mt-4">
        <h1 className="text-[36px] leading-[1.15] font-bold tracking-[-0.02em] text-ink-1 md:text-[44px]">오늘의 급상승 TOP 6</h1>
        <p className="mt-3 text-[13px] leading-5 text-ink-5">지금 주목받는 상품 · 최근 24시간 기준</p>
      </div>

      {status === "error" && (
        <div className="mt-[18px] flex flex-col items-start gap-3">
          <p className="text-sm text-ink-5">트렌드 데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
          <Button onClick={() => setReloadKey((k) => k + 1)} className="px-5">
            다시 시도
          </Button>
        </div>
      )}
      <div
        aria-busy={status === "loading"}
        className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
      >
        {status === "loading" && (
          <>
            <p role="status" className="sr-only">
              트렌드 데이터를 불러오는 중이에요
            </p>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </>
        )}
        {items.map((item) => (
          <ProductCard key={item.keywordId} item={item} />
        ))}
      </div>
    </>
  );
}
