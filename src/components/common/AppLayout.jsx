import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "@/components/common/Sidebar";
import Footer from "@/components/common/Footer";
import OrderSettingsModal from "@/components/common/OrderSettingsModal";
import ErrorBoundary from "@/components/ErrorBoundary";

// 모든 페이지의 공통 틀: 왼쪽 사이드바 + 본문(페이지마다 바뀜) + 푸터 + 발주 설정 모달
export default function AppLayout({ footerVariant = "brand" }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-bg font-sans text-ink-1">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* 모바일 전용 메뉴 버튼: md 이상에서는 사이드바가 항상 보여서 필요 없다 */}
      <button
        type="button"
        onClick={() => setSidebarOpen(true)}
        aria-label="메뉴 열기"
        className="fixed top-4 left-4 z-20 flex size-10 items-center justify-center rounded-lg border border-border bg-surface md:hidden print:hidden"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <div className="flex min-h-screen flex-col px-4 pt-20 pb-6 md:ml-[220px] md:px-8 md:pt-8 print:ml-0">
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
