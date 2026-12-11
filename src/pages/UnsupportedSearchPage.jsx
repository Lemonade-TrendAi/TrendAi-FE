import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Pill from "@/components/common/Pill";
import SearchChoices from "@/components/common/SearchChoices";
import SearchInput from "@/components/common/SearchInput";
import ErrorStateCard, { BadgeIcon } from "@/components/ErrorStateCard";
import useProductSearch from "@/hooks/useProductSearch";
import { loadSupportedKeywords } from "@/utils/supportedProducts";

// 검색어와 맞는 분석 상품이 없을 때 보여주는 안내 화면 (/search/unsupported?q=검색어)
// ?q= 없이 직접 들어와도 안내 문구와 전체 상품 칩이 정상으로 보인다.
export default function UnsupportedSearchPage() {
  const q = (useSearchParams()[0].get("q") ?? "").trim();
  const navigate = useNavigate();
  const { search, searching, error: searchError, retry, choices, pick, clearChoices } = useProductSearch();

  const [value, setValue] = useState(q);
  const [products, setProducts] = useState(null); // 분석 가능한 상품(이름/별칭)
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  // 다른 검색어로 다시 검색해 같은 화면에 머무를 때 입력창도 맞춘다
  useEffect(() => setValue(q), [q]);

  useEffect(() => {
    let alive = true;
    setLoadError(null);
    loadSupportedKeywords()
      .then((list) => alive && setProducts(list))
      .catch((e) => alive && setLoadError(e ?? new Error("상품 목록을 불러오지 못했어요.")));
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  const failure = loadError ?? searchError;
  if (failure) {
    return (
      <ErrorStateCard
        error={failure}
        variant="server"
        onRetry={failure.retryable === false ? undefined : loadError ? () => setReloadKey((k) => k + 1) : retry}
      />
    );
  }

  const title = q ? `'${q}'에 대한\n분석 데이터가 아직 없어요` : "분석 데이터가 아직 없어요";

  return (
    <div className="flex flex-1 items-center justify-center py-8">
      <section className="w-[760px] max-w-full rounded-3xl bg-surface px-8 py-14 shadow-[0_10px_40px_rgba(0,0,0,0.07)] ring-1 ring-border md:px-14">
        <div className="flex flex-col items-center gap-6 text-center">
          <div className="flex size-[84px] items-center justify-center rounded-full bg-tag ring-8 ring-tag/50">
            <BadgeIcon name="search" />
          </div>
          <div className="flex w-full flex-col items-center gap-2">
            <h1 className="w-full text-[26px] leading-[1.4] font-extrabold tracking-[-0.01em] break-all whitespace-pre-line text-ink-1">{title}</h1>
            <p className="max-w-[460px] text-sm leading-[22.4px] text-ink-note">
              현재 수집·분석이 완료된 상품만 조회할 수 있어요.
              <br />
              다른 키워드로 검색하거나 아래 상품을 선택해 보세요.
            </p>
          </div>
          <SearchInput
            value={value}
            onChange={(v) => {
              setValue(v);
              clearChoices();
            }}
            onSubmit={search}
            placeholder="다른 키워드로 검색해 보세요"
            className="w-full max-w-[560px]"
          />
          {searching && <p className="text-sm text-ink-5">상품을 찾는 중이에요… 문장을 해석하느라 몇 초 걸릴 수 있어요</p>}
          <SearchChoices choices={choices} onPick={pick} />
        </div>

        {products && (
          <div className="mt-10 border-t border-divider pt-6">
            <h2 className="flex items-center gap-2 text-lg leading-7 font-bold text-ink-1">현재 분석 가능한 상품 <span className="rounded-full bg-ink-1 px-2.5 py-0.5 text-xs font-bold text-white tabular-nums">{products.length}</span></h2>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {products.map((p) => (
                <Pill key={p.keywordId} onClick={() => navigate(`/detail/${p.keywordId}`)}>
                  {p.name}
                </Pill>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
