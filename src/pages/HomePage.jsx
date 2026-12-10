import { useNavigate } from "react-router-dom";
import heroVisual from "@/assets/hero-visual.png";
import FeatureSection from "@/components/home/FeatureSection";
import ProductMosaic from "@/components/home/ProductMosaic";
import ProductFan from "@/components/home/ProductFan";
import SupplyCards from "@/components/home/SupplyCards";
import StrategyCarousel from "@/components/home/StrategyCarousel";

// 애플식 스토리텔링 섹션 4개 (실제 화면 미리보기는 스크린샷 준비되면 image로 채운다)
const FEATURES = [
  {
    headline: "후보를 한눈에 비교하세요",
    description: "관심 상품을 최대 10개까지 모아 발주 판정을 나란히 비교할 수 있어요.",
    visual: <ProductFan />,
  },
  {
    headline: "발주 타이밍을 놓치지 마세요",
    description: "국내·항공·해운 리드타임까지 반영해서, 지금 발주해도 될지 알려드려요.",
    visual: <SupplyCards />,
    bare: true,
  },
  {
    headline: "발주 판단을 한 번에",
    description: "추천 공급 방식, 발주 판정, 오늘 뜨는 상품, 판단 근거까지 한곳에서 확인하세요.",
    visual: <StrategyCarousel />,
    bare: true,
  },
];

// ── 히어로 섹션 ───────────────────────────────────────────
// 랜딩 소개용 섹션. 검색은 "검색" 메뉴(/search)로 옮겼고, 여기엔 이동 버튼만 둔다.
function Hero({ onSearchClick, onGuideClick }) {
  return (
    <section className="relative py-16 text-center md:py-20">
      {/* 뒤에 깔리는 은은한 빛 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px]"
        style={{ background: "radial-gradient(ellipse 60% 55% at 50% 0%, rgba(99,102,241,0.16), transparent 70%), radial-gradient(ellipse 40% 40% at 85% 30%, rgba(234,88,12,0.10), transparent 70%)" }}
      />
      <h1 className="font-logo text-[72px] leading-[1.1] font-bold tracking-[-0.02em] text-ink-1 md:text-[96px]">JETTAE</h1>
      <p className="mt-5 text-2xl leading-[1.5] font-medium text-ink-3 md:text-[28px]">트렌드를 읽고, 제때 발주하세요.</p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onSearchClick}
          className="h-13 cursor-pointer rounded-full bg-ink-1 px-9 text-base font-bold text-white shadow-[0_10px_24px_rgba(0,0,0,0.2)] transition-transform hover:-translate-y-0.5"
        >
          트렌드 검색하기
        </button>
        <button
          type="button"
          onClick={onGuideClick}
          className="h-13 cursor-pointer rounded-full bg-surface px-8 text-base font-bold text-ink-1 ring-1 ring-border transition-all hover:-translate-y-0.5 hover:shadow-md"
        >
          이용 가이드 보기
        </button>
      </div>
      <div className="mx-auto mt-14 max-w-[760px] rounded-[28px] bg-surface p-2 shadow-[0_30px_70px_rgba(0,0,0,0.14)] ring-1 ring-border">
        <img src={heroVisual} alt="" className="aspect-video w-full rounded-[22px] object-cover" />
      </div>
    </section>
  );
}

// ── CTA 섹션 ──────────────────────────────────────────────
function CtaSection({ onSearchClick }) {
  return (
    <section className="-mx-8 bg-surface px-8 py-20">
      <div className="relative mx-auto max-w-[960px] overflow-hidden rounded-[32px] bg-ink-1 px-8 py-16 text-center text-white shadow-[0_24px_60px_rgba(0,0,0,0.2)]">
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 -left-16 size-[340px] rounded-full opacity-60 blur-3xl" style={{ background: "radial-gradient(circle, rgba(99,102,241,0.55), transparent 70%)" }} />
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -bottom-28 size-[320px] rounded-full opacity-50 blur-3xl" style={{ background: "radial-gradient(circle, rgba(234,88,12,0.45), transparent 70%)" }} />
        <div className="relative">
          <h2 className="text-[34px] leading-[1.3] font-extrabold tracking-[-0.02em] md:text-[44px]">지금 바로 확인해보세요</h2>
          <p className="mt-3 text-base text-white/70">궁금한 상품을 문장으로 물어보면, 발주 타이밍을 알려드려요.</p>
          <button
            type="button"
            onClick={onSearchClick}
            className="mt-8 h-13 cursor-pointer rounded-full bg-white px-9 text-base font-bold text-ink-1 transition-transform hover:-translate-y-0.5"
          >
            트렌드 검색하기 →
          </button>
        </div>
      </div>
    </section>
  );
}

// ── 메인 홈 페이지 ────────────────────────────────────────
export default function HomePage() {
  const navigate = useNavigate();

  return (
    <>
      <Hero onSearchClick={() => navigate("/search")} onGuideClick={() => navigate("/guide")} />
      <ProductMosaic />

      {FEATURES.map((feature, i) => (
        <FeatureSection key={feature.headline} index={i + 1} tone={i % 2 === 0 ? "soft" : "white"} {...feature} />
      ))}
      <CtaSection onSearchClick={() => navigate("/search")} />
    </>
  );
}
