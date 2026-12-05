import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Pill from "@/components/common/Pill";
import SearchChoices from "@/components/common/SearchChoices";
import SearchInput from "@/components/common/SearchInput";
import ErrorStateCard, { BadgeIcon } from "@/components/ErrorStateCard";
import { BOARD_VERDICT } from "@/constants/board";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";
import useProductSearch from "@/hooks/useProductSearch";
import { evaluateItem } from "@/utils/boardRules";
import { loadSupportedBoard, loadSupportedKeywords } from "@/utils/supportedProducts";

const MAX_RECOMMENDED = 4;

// 검색어와 맞는 분석 상품이 없을 때 보여주는 안내 화면 (/search/unsupported?q=검색어)
// ?q= 없이 직접 들어와도 안내 문구, 추천 상품, 전체 상품 칩이 정상으로 보인다.
export default function UnsupportedSearchPage() {
  const q = (useSearchParams()[0].get("q") ?? "").trim();
  const navigate = useNavigate();
  const { settings } = useOrderSettings();
  const { search, searching, error: searchError, retry, choices, pick, clearChoices } = useProductSearch();

  const [value, setValue] = useState(q);
  const [products, setProducts] = useState(null); // 분석 가능한 상품(이름/별칭)
  const [boardItems, setBoardItems] = useState(null); // 판정/점수. 못 불러오면 null → 추천 섹션만 숨긴다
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
    // 추천 상품용 데이터는 실패해도 화면 전체를 에러로 만들지 않는다
    loadSupportedBoard()
      .then((items) => alive && setBoardItems(items))
      .catch(() => alive && setBoardItems(null));
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  const failure = loadError ?? searchError;
  if (failure) {
    return (
      <ErrorStateCard
        variant="server"
        onRetry={failure.retryable === false ? undefined : loadError ? () => setReloadKey((k) => k + 1) : retry}
      />
    );
  }

  const title = q ? `'${q}'에 대한 분석 데이터가 아직 없어요` : "분석 데이터가 아직 없어요";

  // 지금 발주 검토 가능한 상품 (내 발주 설정 기준, 트렌드 지수 높은 순). 하나도 없으면 문구로 대체한다
  const recommended = (boardItems ?? [])
    .map((item) => ({ item, ev: evaluateItem(item, settings) }))
    .filter((r) => r.ev.judgment === "ORDER_NOW")
    .sort((a, b) => (b.item.trendScore ?? 0) - (a.item.trendScore ?? 0))
    .slice(0, MAX_RECOMMENDED);
  const verdict = BOARD_VERDICT.ORDER_NOW;

  return (
    <div className="flex flex-1 items-center justify-center py-8">
      <section className="w-[720px] max-w-full rounded-2xl border border-border bg-surface px-12 py-16">
        <div className="flex flex-col items-center gap-6 text-center">
          <div className="flex size-[72px] items-center justify-center rounded-full bg-tag">
            <BadgeIcon name="search" />
          </div>
          <div className="flex w-full flex-col items-center gap-2">
            <h1 className="w-full text-xl leading-[30px] font-bold break-all text-ink-1">{title}</h1>
            <p className="max-w-[460px] text-sm leading-[22.4px] text-ink-note">
              현재 수집·분석이 완료된 상품만 조회할 수 있어요. 다른 키워드로 검색하거나 아래 추천 상품을 선택해 보세요.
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
          {searching && <p className="text-sm text-ink-5">상품을 찾는 중이에요…</p>}
          <SearchChoices choices={choices} onPick={pick} />
        </div>

        {boardItems && (
          <div className="mt-10">
            <h2 className="text-base leading-6 font-bold text-ink-1">지금 발주 검토 가능한 추천 상품</h2>
            {recommended.length > 0 ? (
              <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
                {recommended.map(({ item }) => (
                  <Link
                    key={item.keywordId}
                    to={`/detail/${item.keywordId}`}
                    className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 hover:bg-bg"
                  >
                    <span className="truncate text-[15px] leading-[22px] font-bold text-ink-1">{item.name}</span>
                    <span className="flex items-center justify-between gap-2">
                      <span className={`rounded-md px-2 py-1 text-xs leading-[18px] font-bold whitespace-pre ${verdict.boxClassName}`}>
                        {verdict.label}
                      </span>
                      {item.trendScore != null && <span className="text-xs text-ink-5">{item.trendScore}점</span>}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-ink-5">지금 바로 발주를 검토할 수 있는 상품이 없어요. 아래 상품을 둘러보세요.</p>
            )}
          </div>
        )}

        {products && (
          <div className="mt-10 border-t border-divider pt-6">
            <h2 className="text-base leading-6 font-bold text-ink-1">현재 분석 가능한 상품 ({products.length}개)</h2>
            <div className="mt-3 flex flex-wrap gap-2">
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
