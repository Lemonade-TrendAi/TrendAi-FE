import { useState } from "react";
import SearchInput from "@/components/common/SearchInput";
import ErrorStateCard from "@/components/ErrorStateCard";
import useProductSearch from "@/hooks/useProductSearch";

const PLACEHOLDER = "예: 배터리 손선풍기를 1688에서 구매하고 싶어";

// 1. 검색 페이지: 자연어 문장 입력 (예전 HomePage의 SearchSection을 그대로 옮김)
export default function SearchPage() {
  const [query, setQuery] = useState("");
  // 지원 상품이면 상세 분석으로, 아니면 미지원 안내 화면으로 보낸다.
  // 히스토리는 여기서 남기지 않는다 (상세 분석 페이지가 열린 상품 이름을 직접 남긴다)
  const { search, searching, error, retry } = useProductSearch();

  return (
    <section className="mt-12 text-center">
      <h1 className="text-[28px] leading-[42px] font-bold text-ink-1">어떤 겨울 상품의 트렌드가 궁금하신가요?</h1>
      <SearchInput
        value={query}
        onChange={setQuery}
        onSubmit={search}
        placeholder={PLACEHOLDER}
        className="mx-auto mt-7 w-full max-w-[640px]"
      />
      {searching && <p className="mt-4 text-sm text-ink-5">상품을 찾는 중이에요…</p>}
      {error && <ErrorStateCard variant="server" onRetry={error.retryable === false ? undefined : retry} />}
    </section>
  );
}
