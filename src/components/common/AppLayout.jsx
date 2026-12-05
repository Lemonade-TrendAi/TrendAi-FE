import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import TopNav from "@/components/common/TopNav";
import Footer from "@/components/common/Footer";
import OrderSettingsModal from "@/components/common/OrderSettingsModal";
import ErrorBoundary from "@/components/ErrorBoundary";

// 모든 페이지의 공통 틀: 상단 내비게이션 + 본문(페이지마다 바뀜) + 푸터 + 발주 설정 모달
export default function AppLayout({ footerVariant = "brand" }) {
  const { pathname } = useLocation();

  // 다른 페이지로 이동하면 항상 맨 위부터 보이게 한다 (홈에서 아래쪽 버튼을 눌러 이동해도 이전 스크롤 위치가 남지 않는다)
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-bg font-sans text-ink-1">
      <TopNav />

      <div className="flex min-h-screen flex-col px-8 pt-24 pb-6 print:pt-0">
        {/* 페이지 코드가 터져도 상단 내비게이션은 남기고 본문 영역에만 오류 카드를 보여준다 */}
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
        <Footer variant={footerVariant} />
      </div>
      <OrderSettingsModal />
    </div>
  );
}
