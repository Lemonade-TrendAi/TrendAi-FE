import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api";
import Button from "@/components/common/Button";
import SearchInput from "@/components/common/SearchInput";
import Skeleton from "@/components/common/Skeleton";
import Sparkline from "@/components/common/Sparkline";
import ErrorStateCard from "@/components/ErrorStateCard";
import FeatureSection from "@/components/home/FeatureSection";
import { CATEGORY_ICON, CATEGORY_ICON_FALLBACK } from "@/constants/ui";
import useProductSearch from "@/hooks/useProductSearch";

// 애플식 스토리텔링 섹션 4개 (실제 화면 미리보기는 스크린샷 준비되면 image로 채운다)
const FEATURES = [
  {
    headline: "트렌드를 가장 먼저 포착하세요",
    description: "매일 급상승하는 겨울 상품 트렌드를 TOP6 랭킹으로 확인하세요.",
  },
  {
    headline: "후보를 한눈에 비교하세요",
    description: "관심 상품을 최대 10개까지 모아 발주 판정을 나란히 비교할 수 있어요.",
  },
  {
    headline: "발주 타이밍을 놓치지 마세요",
    description: "국내·항공·해운 리드타임까지 반영해서, 지금 발주해도 될지 알려드려요.",
  },
  {
    headline: "전략까지 한 번에",
    description: "AI가 제안하는 판매 전략과 추천 공급 방식까지 함께 확인하세요.",
  },
];

const PLACEHOLDER = "예: 배터리 손선풍기를 1688에서 구매하고 싶어";

// ── 히어로 섹션 ───────────────────────────────────────────
function Hero() {
  return (
    <section className="py-10 text-center">
      <p className="font-logo text-[40px] leading-[1.3] font-bold tracking-[-0.01em] text-ink-1">JETTAE</p>
      <p className="mt-3 text-base leading-[1.5] text-ink-5">트렌드를 읽고, 제때 발주하세요.</p>
    </section>
  );
}

// ── 검색 섹션 ─────────────────────────────────────────────
function SearchSection({ suggestions, sectionRef }) {
  const [query, setQuery] = useState("");
  // 지원 상품이면 상세 분석으로, 아니면 미지원 안내 화면으로 보낸다.
  // 히스토리는 여기서 남기지 않는다 (상세 분석 페이지가 열린 상품 이름을 직접 남긴다)
  const { search, searching, error, retry } = useProductSearch();

  return (
    <section ref={sectionRef} className="mt-12 text-center">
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
            data={item.sparkline}
            trend={item.scoreChangeRate >= 0 ? "up" : "down"}
            className="mt-px shrink-0"
          />
        </div>
      </div>
      <div className="mt-3.5 flex items-center">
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

// ── TOP 6 섹션 ────────────────────────────────────────────
function TrendingSection({ items, status, onRetry }) {
  return (
    <section className="mt-[58px]">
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
        {items.map((item) => (
          <ProductCard key={item.keywordId} item={item} />
        ))}
      </div>
    </section>
  );
}

// ── CTA 섹션 ──────────────────────────────────────────────
function CtaSection({ onSearchClick }) {
  return (
    <section className="-mx-8 bg-surface px-8 py-20 text-center">
      <h2 className="text-[32px] leading-[1.3] font-bold text-ink-1">지금 바로 확인해보세요</h2>
      <Button onClick={onSearchClick} className="mx-auto mt-6 px-8">
        트렌드 검색하기
      </Button>
    </section>
  );
}

// ── 메인 홈 페이지 ────────────────────────────────────────
export default function HomePage() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading");
  const [reloadKey, setReloadKey] = useState(0); // "다시 시도"를 누르면 올라가서 다시 불러온다
  const searchSectionRef = useRef(null);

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
      <Hero />
      <SearchSection suggestions={items.map((item) => item.name)} sectionRef={searchSectionRef} />
      <TrendingSection items={items} status={status} onRetry={() => setReloadKey((k) => k + 1)} />

      {FEATURES.map((feature, i) => (
        <FeatureSection key={feature.headline} {...feature} tone={i % 2 === 0 ? "soft" : "white"} />
      ))}
      <CtaSection
        onSearchClick={() => {
          searchSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
          searchSectionRef.current?.querySelector("input")?.focus();
        }}
      />
    </>
  );
}
