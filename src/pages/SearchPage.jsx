import { useState } from "react";
import { Link } from "react-router-dom";
import SearchInput from "@/components/common/SearchInput";
import ErrorStateCard from "@/components/ErrorStateCard";
import useProductSearch from "@/hooks/useProductSearch";
import useReveal from "@/hooks/useReveal";

const PLACEHOLDER = "예: 배터리 손선풍기를 1688에서 구매하고 싶어";

// 눌러서 바로 채워 볼 수 있는 예시 문장
const EXAMPLES = ["핫팩 지금 발주해도 될까?", "충전식 손난로를 해운으로 구매하고 싶어", "크리스마스 전구 항공으로 들여오고 싶어"];

// 검색 페이지(애플식): 큰 헤드라인 + 크고 둥근 검색창 + 예시 문장. 자연어 문장 입력.
export default function SearchPage() {
  const [query, setQuery] = useState("");
  // 지원 상품이면 상세 분석으로, 아니면 미지원 안내 화면으로 보낸다.
  // 히스토리는 여기서 남기지 않는다 (상세 분석 페이지가 열린 상품 이름을 직접 남긴다)
  const { search, searching, error, retry } = useProductSearch();
  const [ref, shown] = useReveal(0.1);

  return (
    <section
      ref={ref}
      className={`mx-auto max-w-[800px] pt-16 pb-24 text-center transition-all duration-700 ease-out md:pt-24 ${
        shown ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      }`}
    >
      <p className="text-sm font-bold text-primary">트렌드 검색</p>
      <h1 className="mt-3 text-[40px] leading-[1.1] font-bold tracking-[-0.02em] text-ink-1 md:text-[56px]">
        어떤 상품이
        <br />
        궁금하신가요.
      </h1>
      <p className="mt-5 text-lg leading-normal text-ink-5 md:text-xl">
        문장으로 편하게 물어보세요. 제때가 트렌드를 읽고 발주 타이밍을 알려드려요.
      </p>

      <SearchInput
        large
        value={query}
        onChange={setQuery}
        onSubmit={search}
        placeholder={PLACEHOLDER}
        className="mx-auto mt-10 w-full md:mt-12"
      />

      {searching && <p className="mt-6 text-sm text-ink-5">상품을 찾는 중이에요…</p>}
      {error && (
        <div className="mt-6">
          <ErrorStateCard variant="server" onRetry={error.retryable === false ? undefined : retry} />
        </div>
      )}

      <div className="mt-10 flex flex-wrap justify-center gap-2.5">
        {EXAMPLES.map((text) => (
          <button
            key={text}
            type="button"
            onClick={() => setQuery(text)}
            className="cursor-pointer rounded-full bg-[#e8e8ed] px-5 py-2.5 text-[15px] text-ink-2 transition-colors hover:bg-[#dcdce1]"
          >
            {text}
          </button>
        ))}
      </div>

      <p className="mt-12 text-base text-ink-5">
        찾는 상품이 막막하다면{" "}
        <Link to="/products" className="font-bold text-primary hover:underline">
          시즌 상품 둘러보기 ›
        </Link>
      </p>
    </section>
  );
}
