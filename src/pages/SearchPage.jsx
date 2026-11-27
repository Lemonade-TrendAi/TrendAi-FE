import { useState } from "react";
import { useNavigate } from "react-router-dom";

const EXAMPLE_QUERIES = [
  "배터리 손선풍기를 1688에서 구매하고 싶어",
  "전기요를 국내 도매로 사입하고 싶어",
  "크리스마스 트리를 항공으로 수입하려면?",
  "가습기 지금 발주해도 될까?",
];

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  function handleSearch(text) {
    const searchText = text || query;
    if (!searchText.trim()) return;
    navigate("/result", { state: { query: searchText } });
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4">
      <h1 className="mb-2 text-4xl font-bold text-primary">제때</h1>
      <p className="mb-8 text-text-secondary">
        어떤 상품을 발주하고 싶으세요?
      </p>

      <div className="w-full max-w-xl">
        <div className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="예: 전기요를 국내 도매로 사입하고 싶어"
            className="flex-1 rounded-xl border border-border bg-surface px-4 py-3 text-base shadow-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <button
            onClick={() => handleSearch()}
            className="rounded-xl bg-primary px-6 py-3 font-medium text-white shadow-sm hover:bg-primary-dark"
          >
            분석
          </button>
        </div>

        <div className="mt-6">
          <p className="mb-2 text-sm text-text-secondary">이런 식으로 물어보세요</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_QUERIES.map((q) => (
              <button
                key={q}
                onClick={() => {
                  setQuery(q);
                  handleSearch(q);
                }}
                className="rounded-lg bg-chip-default px-3 py-1.5 text-sm text-chip-default-text hover:bg-border"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
