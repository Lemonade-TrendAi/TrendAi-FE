import { Outlet } from "react-router-dom";
import Sidebar from "@/components/common/Sidebar";
import Footer from "@/components/common/Footer";
import OrderSettingsModal from "@/components/common/OrderSettingsModal";

// 모든 페이지의 공통 틀: 왼쪽 사이드바 + 본문(페이지마다 바뀜) + 푸터 + 발주 설정 모달
export default function AppLayout({ footerVariant = "brand" }) {
  return (
    <div className="min-h-screen bg-bg font-sans text-ink-1">
      <Sidebar />
      <div className="ml-[220px] flex min-h-screen flex-col px-8 pt-8 pb-6">
        <Outlet />
        <Footer variant={footerVariant} />
      </div>
      <OrderSettingsModal />
    </div>
  );
}
