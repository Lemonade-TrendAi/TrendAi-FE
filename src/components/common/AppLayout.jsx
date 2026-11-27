import { Outlet } from "react-router-dom";
import Sidebar from "@/components/common/Sidebar";
import Footer from "@/components/common/Footer";
import OrderSettingsModal from "@/components/common/OrderSettingsModal";
import ErrorBoundary from "@/components/ErrorBoundary";

// 모든 페이지의 공통 틀: 왼쪽 사이드바 + 본문(페이지마다 바뀜) + 푸터 + 발주 설정 모달
export default function AppLayout({ footerVariant = "brand" }) {
  return (
    <div className="min-h-screen bg-bg font-sans text-ink-1">
      <Sidebar />
      <div className="ml-[220px] flex min-h-screen flex-col px-8 pt-8 pb-6">
        {/* 페이지 코드가 터져도 사이드바는 남기고 본문 영역에만 오류 카드를 보여준다 */}
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
        <Footer variant={footerVariant} />
      </div>
      <OrderSettingsModal />
    </div>
  );
}
