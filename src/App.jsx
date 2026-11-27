import { Routes, Route } from "react-router-dom";
import { OrderSettingsProvider } from "@/contexts/OrderSettingsContext";
import { SearchHistoryProvider } from "@/contexts/SearchHistoryContext";
import AppLayout from "@/components/common/AppLayout";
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
