import { Routes, Route } from "react-router-dom";
import SearchPage from "@/pages/SearchPage";
import ResultPage from "@/pages/ResultPage";
import DetailPage from "@/pages/DetailPage";

export default function App() {
  return (
    <div className="min-h-screen bg-bg text-text">
      <Routes>
        <Route path="/" element={<SearchPage />} />
        <Route path="/result" element={<ResultPage />} />
        <Route path="/detail/:id" element={<DetailPage />} />
      </Routes>
    </div>
  );
}
