import { useNavigate } from "react-router-dom";
import heroVisual from "@/assets/hero-visual.png";
import Button from "@/components/common/Button";
import FeatureSection from "@/components/home/FeatureSection";
import ProductMosaic from "@/components/home/ProductMosaic";
import TrendLineVisual from "@/components/home/TrendLineVisual";
import ProductFan from "@/components/home/ProductFan";
import SupplyCards from "@/components/home/SupplyCards";
import StrategyCarousel from "@/components/home/StrategyCarousel";

// 애플식 스토리텔링 섹션 4개 (실제 화면 미리보기는 스크린샷 준비되면 image로 채운다)
// 첫 번째는 "/trending" 페이지로 가는 카드.
const FEATURES = [
  {
    headline: "트렌드를 가장 먼저 포착하세요",
    description: "매일 급상승하는 겨울 상품 트렌드를 확인하세요.",
    to: "/trending",
    visual: <TrendLineVisual />,
    tone: "dark",
  },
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
    headline: "전략까지 한 번에",
    description: "AI가 제안하는 판매 전략과 추천 공급 방식까지 함께 확인하세요.",
    visual: <StrategyCarousel />,
    bare: true,
  },
];

// ── 히어로 섹션 ───────────────────────────────────────────
// 랜딩 소개용 섹션. 검색은 "검색" 메뉴(/search)로 완전히 옮겨서 여기엔 없다.
function Hero() {
  return (
    <section className="py-14 text-center">
      <p className="font-logo text-[64px] leading-[1.2] font-bold tracking-[-0.01em] text-ink-1">JETTAE</p>
      <p className="mt-3 text-xl leading-[1.5] text-ink-3">트렌드를 읽고, 제때 발주하세요.</p>
      <img
        src={heroVisual}
        alt=""
        className="mx-auto mt-12 aspect-video w-full max-w-[720px] rounded-2xl object-cover"
      />
    </section>
  );
}

// ── CTA 섹션 ──────────────────────────────────────────────
function CtaSection({ onSearchClick }) {
  return (
    <section className="-mx-8 bg-surface px-8 py-20 text-center">
      <h2 className="text-[32px] leading-[1.3] font-bold text-ink-1">지금 바로 확인해보세요</h2>
      <Button onClick={onSearchClick} className="mx-auto mt-6 bg-black! px-8">
        트렌드 검색하기
      </Button>
    </section>
  );
}

// ── 메인 홈 페이지 ────────────────────────────────────────
export default function HomePage() {
  const navigate = useNavigate();

  return (
    <>
      <Hero />
      <ProductMosaic />

      {FEATURES.map((feature, i) => (
        <FeatureSection key={feature.headline} tone={i % 2 === 0 ? "soft" : "white"} {...feature} />
      ))}
      <CtaSection onSearchClick={() => navigate("/search")} />
    </>
  );
}
