import { Routes, Route } from "react-router-dom";
import { OrderSettingsProvider } from "@/contexts/OrderSettingsContext";
import { SearchHistoryProvider } from "@/contexts/SearchHistoryContext";
import AppLayout from "@/components/common/AppLayout";
import ErrorStateCard from "@/components/ErrorStateCard";
import HomePage from "@/pages/HomePage";
import SearchPage from "@/pages/SearchPage";
import ProductsPage from "@/pages/ProductsPage";
import TrendingPage from "@/pages/TrendingPage";
import GuidePage from "@/pages/GuidePage";
import UnsupportedSearchPage from "@/pages/UnsupportedSearchPage";
import ResultPage from "@/pages/ResultPage";
import DetailPage from "@/pages/DetailPage";

export default function App() {
  return (
    <OrderSettingsProvider>
      <SearchHistoryProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/trending" element={<TrendingPage />} />
            <Route path="/guide" element={<GuidePage />} />
            <Route path="/search/unsupported" element={<UnsupportedSearchPage />} />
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
