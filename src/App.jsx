import { Routes, Route } from "react-router-dom";
import { OrderSettingsProvider } from "@/contexts/OrderSettingsContext";
import { SearchHistoryProvider } from "@/contexts/SearchHistoryContext";
import AppLayout from "@/components/common/AppLayout";
import ErrorStateCard from "@/components/ErrorStateCard";
import HomePage from "@/pages/HomePage";
import SearchPage from "@/pages/SearchPage";
import ProductsPage from "@/pages/ProductsPage";
import GuidePage from "@/pages/GuidePage";
import FeedPage from "@/pages/FeedPage";
import FeedDetailPage from "@/pages/FeedDetailPage";
import TrendingPage from "@/pages/TrendingPage";
import WeeklyPage from "@/pages/WeeklyPage";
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
            <Route path="/feed" element={<FeedPage />} />
            <Route path="/feed/:productKey" element={<FeedDetailPage />} />
            {/* 시즌 상품 급상승 순위: 시즌 상품 페이지의 "급상승 순위 보기" 버튼으로 들어온다 (상단 메뉴에는 없음) */}
            <Route path="/trending" element={<TrendingPage />} />
            {/* 주간 요약은 상단 메뉴에 두지 않고 피드 페이지의 링크로만 들어온다 (주소로 직접 접근은 가능) */}
            <Route path="/weekly" element={<WeeklyPage />} />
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
