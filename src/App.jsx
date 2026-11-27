import { Routes, Route } from "react-router-dom";
import { OrderSettingsProvider } from "@/contexts/OrderSettingsContext";
import { SearchHistoryProvider } from "@/contexts/SearchHistoryContext";
import AppLayout from "@/components/common/AppLayout";
import ErrorStateCard from "@/components/ErrorStateCard";
import HomePage from "@/pages/HomePage";
import ResultPage from "@/pages/ResultPage";
import DetailPage from "@/pages/DetailPage";

export default function App() {
  return (
    <OrderSettingsProvider>
      <SearchHistoryProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<HomePage />} />
            {/* 로그인/권한 기능이 아직 없어서, 관리자 페이지는 항상 권한 없음으로 안내한다 */}
            <Route path="/admin" element={<ErrorStateCard variant="forbidden" />} />
            <Route path="*" element={<ErrorStateCard variant="notFound" />} />
          </Route>
          <Route element={<AppLayout footerVariant="board" />}>
            <Route path="/result" element={<ResultPage />} />
          </Route>
          <Route element={<AppLayout footerVariant="notice" />}>
            <Route path="/detail/:id" element={<DetailPage />} />
          </Route>
        </Routes>
      </SearchHistoryProvider>
    </OrderSettingsProvider>
  );
}
