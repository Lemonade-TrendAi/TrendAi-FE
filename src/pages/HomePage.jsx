import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import Button from "@/components/common/Button";
import SearchInput from "@/components/common/SearchInput";
import ErrorStateCard from "@/components/ErrorStateCard";
import FeatureSection from "@/components/home/FeatureSection";
import useProductSearch from "@/hooks/useProductSearch";

// 애플식 스토리텔링 섹션 4개 (실제 화면 미리보기는 스크린샷 준비되면 image로 채운다)
// 첫 번째는 "/trending" 페이지로 가는 카드.
const FEATURES = [
  {
    headline: "트렌드를 가장 먼저 포착하세요",
    description: "매일 급상승하는 겨울 상품 트렌드를 TOP6 랭킹으로 확인하세요.",
    to: "/trending",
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
function SearchSection({ sectionRef }) {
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
  const searchSectionRef = useRef(null);
  const location = useLocation();

  const focusSearch = () => {
    searchSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    searchSectionRef.current?.querySelector("input")?.focus();
  };

  // TopNav의 "검색" 메뉴가 홈으로 올 때마다 새 신호(focusSearch: Date.now())를 같이 보낸다
  useEffect(() => {
    if (location.state?.focusSearch) focusSearch();
  }, [location.state]);

  return (
    <>
      <Hero />
      <SearchSection sectionRef={searchSectionRef} />

      {FEATURES.map((feature, i) => (
        <FeatureSection key={feature.headline} {...feature} tone={i % 2 === 0 ? "soft" : "white"} />
      ))}
      <CtaSection onSearchClick={focusSearch} />
    </>
  );
}
