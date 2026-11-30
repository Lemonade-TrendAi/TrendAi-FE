import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api";
import Button from "@/components/common/Button";
import PageHeader from "@/components/common/PageHeader";
import SearchInput from "@/components/common/SearchInput";
import Skeleton from "@/components/common/Skeleton";
import Pill from "@/components/common/Pill";
import Sparkline from "@/components/common/Sparkline";
import ErrorStateCard from "@/components/ErrorStateCard";
import useProductSearch from "@/hooks/useProductSearch";
import useOnboarding from "@/hooks/useOnboarding";

const PLACEHOLDER = "예: 배터리 손선풍기를 1688에서 구매하고 싶어";
const ALL = "전체";

// ── 검색 섹션 ─────────────────────────────────────────────
function SearchSection({ suggestions }) {
  const [query, setQuery] = useState("");
  // 지원 상품이면 상세 분석으로, 아니면 미지원 안내 화면으로 보낸다.
  // 히스토리는 여기서 남기지 않는다 (상세 분석 페이지가 열린 상품 이름을 직접 남긴다)
  const { search, searching, error, retry } = useProductSearch();

  return (
    <section className="mt-12 text-center">
      <h1 className="text-[28px] leading-[42px] font-bold text-ink-1">어떤 겨울 상품의 트렌드가 궁금하신가요?</h1>
      <SearchInput
        value={query}
        onChange={setQuery}
        onSubmit={search}
        placeholder={PLACEHOLDER}
        className="mx-auto mt-7 w-full max-w-[640px]"
      />
      {searching && <p className="mt-4 text-sm text-ink-5">상품을 찾는 중이에요…</p>}
      {error && <ErrorStateCard variant="server" onRetry={error.retryable === false ? undefined : retry} />}
      {suggestions.length > 0 && (
        <div className="mt-[18px] flex flex-wrap items-center justify-center gap-2">
          <span className="text-sm leading-[21px] text-ink-5">추천 검색어</span>
          {suggestions.map((name) => (
            <Pill key={name} onClick={() => search(name)}>
              #{name.replace(/\s/g, "")}
            </Pill>
          ))}
        </div>
      )}
    </section>
  );
}

// ── 상품 카드 ─────────────────────────────────────────────
function ChangeRate({ rate }) {
  const up = rate >= 0;
  return (
    <span className={`ml-auto text-[13px] leading-5 font-bold ${up ? "text-rise" : "text-fall"}`}>
      {up ? "↗ +" : "↘ "}
      {rate}%
    </span>
  );
}

function ProductCard({ item }) {
  return (
    <article className="relative flex h-[164px] cursor-pointer flex-col justify-between rounded-xl bg-surface px-5 pt-5 pb-[17px] drop-shadow-[0px_1px_1.5px_rgba(0,0,0,0.08)] transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
      <div>
        <div className="flex items-center gap-2.5">
          <span className="flex h-6 w-10 items-center justify-center rounded-md bg-primary text-xs leading-[18px] font-bold text-white">
            {item.rank}위
          </span>
          <span className="text-[13px] leading-5 text-ink-4">{item.category}</span>
          <ChangeRate rate={item.scoreChangeRate} />
        </div>
        <div className="mt-3.5 flex items-start justify-between gap-3">
          <h3 className="text-lg leading-[27px] font-bold text-ink-1">{item.name}</h3>
          <Sparkline
            data={item.sparkline}
            trend={item.scoreChangeRate >= 0 ? "up" : "down"}
            className="mt-px shrink-0"
          />
        </div>
      </div>
      <div className="flex items-center">
        <span className="text-xs leading-[18px] text-ink-5">트렌드 지수</span>
        <span className="ml-[13px] text-xl leading-[30px] font-bold text-ink-1">{item.trendScore}점</span>
        <Link
          to={`/detail/${item.keywordId}`}
          className="after:absolute after:inset-0"
          aria-label={`${item.name} 상세 리포트 보기`}
        />
      </div>
    </article>
  );
}

// 상품 카드 로딩 모양 (Figma 시안 없음: 임의로 만든 것). ProductCard와 같은 크기라 로딩이 끝나도 레이아웃이 튀지 않는다.
// "트렌드 지수", "리포트 보기" 글자는 그대로 두고 순위/카테고리/등락률/상품명/미니 그래프/점수만 회색 블록으로 비운다.
function ProductCardSkeleton() {
  return (
    <article
      aria-hidden="true"
      className="relative flex h-[164px] flex-col justify-between rounded-xl bg-surface px-5 pt-5 pb-[17px] drop-shadow-[0px_1px_1.5px_rgba(0,0,0,0.08)]"
    >
      <div>
        <div className="flex h-6 items-center gap-2.5">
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
      <div className="flex items-center">
        <span className="text-xs leading-[18px] text-ink-5">트렌드 지수</span>
        <Skeleton className="ml-[13px] h-6 w-14 rounded-md" />
      </div>
    </article>
  );
}

// ── TOP 6 섹션 ────────────────────────────────────────────
function TrendingSection({ items, status, onRetry }) {
  const [category, setCategory] = useState(ALL);
  const categories = [ALL, ...new Set(items.map((item) => item.category))];
  const visible = category === ALL ? items : items.filter((item) => item.category === category);

  return (
    <section className="mt-[58px]">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl leading-[30px] font-bold text-ink-1">오늘의 급상승 상품 트렌드 TOP 6</h2>
          <p className="mt-[5px] text-[13px] leading-5 text-ink-5">지금 주목받는 상품 · 최근 24시간 기준</p>
        </div>
        <div className="mt-1 flex items-center gap-2">
          {categories.map((name) => (
            <Pill key={name} variant="tab" active={category === name} onClick={() => setCategory(name)}>
              {name}
            </Pill>
          ))}
        </div>
      </div>

      {status === "error" && (
        <div className="mt-[18px] flex flex-col items-start gap-3">
          <p className="text-sm text-ink-5">트렌드 데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
          <Button onClick={onRetry} className="px-5">
            다시 시도
          </Button>
        </div>
      )}
      <div
        aria-busy={status === "loading"}
        className="mt-[18px] grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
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
        {visible.map((item) => (
          <ProductCard key={item.keywordId} item={item} />
        ))}
      </div>
    </section>
  );
}

// ── 첫 방문 온보딩 배너 ────────────────────────────────────
function OnboardingBanner() {
  const { seen, dismiss } = useOnboarding();
  if (seen) return null;
  return (
    <div className="mt-6 flex items-center justify-between gap-4 rounded-xl bg-tag px-5 py-3 text-sm leading-[21px] text-primary">
      <p>
        <span className="font-bold">검색</span>으로 상품을 찾고 → <span className="font-bold">결과 보드</span>에서 비교하고 →{" "}
        <span className="font-bold">상세 분석</span>에서 발주 타이밍을 확인하세요.
      </p>
      <button
        type="button"
        onClick={dismiss}
        aria-label="안내 닫기"
        className="shrink-0 cursor-pointer text-lg leading-none text-primary"
      >
        ×
      </button>
    </div>
  );
}

// ── 메인 홈 페이지 ────────────────────────────────────────
export default function HomePage() {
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
      <PageHeader pageName="홈" />
      <OnboardingBanner />
      <SearchSection suggestions={items.map((item) => item.name)} />
      <TrendingSection items={items} status={status} onRetry={() => setReloadKey((k) => k + 1)} />
    </>
  );
}
