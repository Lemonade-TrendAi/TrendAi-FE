import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "@/api";
import AddCandidateModal from "@/components/board/AddCandidateModal";
import BoardFilters from "@/components/board/BoardFilters";
import CandidateCard from "@/components/board/CandidateCard";
import CandidateCardSkeleton from "@/components/board/CandidateCardSkeleton";
import FlipGrid from "@/components/board/FlipGrid";
import Button from "@/components/common/Button";
import ErrorStateCard from "@/components/ErrorStateCard";
import { ALL_CATEGORY } from "@/constants/board";
import { useSearchHistory } from "@/contexts/SearchHistoryContext";
import useCandidates from "@/hooks/useCandidates";
import useProductSettings from "@/hooks/useProductSettings";
import useSavedFeed from "@/hooks/useSavedFeed";
import { AIR_BANNED_MESSAGE, MAX_CANDIDATES, evaluateItem, matchesJudgmentFilter, sortRows } from "@/utils/boardRules";
import { loadSupportedKeywords } from "@/utils/supportedProducts";

function EmptyState({ title, description, children }) {
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center gap-4 rounded-xl bg-bd-field px-6 py-9 text-center">
      <p className="text-[22px] font-bold text-bd-text">{title}</p>
      <p className="text-sm text-bd-faint">{description}</p>
      {children}
    </div>
  );
}

// 2. 결과 페이지 (내 후보 상품 보드): 후보 카드마다 내 발주 설정 기준 판정을 보여준다.
export default function ResultPage() {
  const navigate = useNavigate();
  const { getFor, update } = useProductSettings(); // 상품마다 따로 고른 공급 방식·판매 준비 기간
  const { ids, setAll, remove, isFull } = useCandidates();
  const { history } = useSearchHistory();
  const savedFeed = useSavedFeed(); // 저장해 둔 오늘 뜨는 상품 (분석 번호 없는 피드 상품)
  const [searchParams] = useSearchParams();
  const asOf = searchParams.get("asOf");

  // 히스토리에는 검색어 글자만 저장돼 있어서, 키워드 목록(이름/별칭)에서 상품 id를 찾는다.
  // 목록은 처음 눌렀을 때 한 번만 불러와 기억해 둔다.
  const keywordsRef = useRef(null);
  const loadKeywords = () => {
    keywordsRef.current ??= loadSupportedKeywords()
      .catch(() => {
        keywordsRef.current = null; // 실패하면 다음에 다시 시도
        return [];
      });
    return keywordsRef.current;
  };
  const normalizeQuery = (text) => text.replace(/\s+/g, "").toLowerCase();

  // 키워드와 이름이 같으면 상세 분석(/detail/:id)으로, 문장 검색 기록처럼 맞는 상품이 없으면 이 보드에 그대로 머문다
  const openHistory = async (query) => {
    const keywords = await loadKeywords();
    const target = normalizeQuery(query);
    const found = keywords.find((k) => [k.name, ...(k.aliases ?? [])].some((n) => normalizeQuery(n) === target));
    if (found) navigate(`/detail/${found.keywordId}`);
  };

  const [board, setBoard] = useState(null);
  const [error, setError] = useState(null); // 불러오기에 실패하면 에러 객체(retryable 등)가 들어간다
  const [reloadKey, setReloadKey] = useState(0);

  const [judgment, setJudgment] = useState("ALL");
  const [sortKey, setSortKey] = useState("judgment");
  const [category, setCategory] = useState(ALL_CATEGORY);
  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [recommended, setRecommended] = useState([]); // 빈 상태에서 보여줄 추천 상품(시즌 대표 상품 3개)

  // 후보가 비어있을 때만 불러온다 (loadSupportedKeywords는 캐싱돼서 다른 화면과 요청을 같이 씀)
  useEffect(() => {
    if (ids.length > 0) return;
    let alive = true;
    loadSupportedKeywords()
      .then((list) => {
        if (!alive) return;
        // 트렌드 지수가 아직 없어서 점수 순 대신, 시즌 대표(SHOWCASE) 상품을 먼저 추천한다
        const picks = [...list].sort((a, b) => (b.poolRole === "SHOWCASE") - (a.poolRole === "SHOWCASE"));
        setRecommended(picks.slice(0, 3));
      })
      .catch(() => alive && setRecommended([])); // 실패하면 추천 영역만 조용히 비움
    return () => {
      alive = false;
    };
  }, [ids.length]);

  // 후보 목록이 바뀌거나 "다시 시도"를 누르면 보드를 다시 불러온다.
  // 준비 기간은 서버가 판정에 반영하고 서버는 한 번에 준비 기간 하나만 받는다.
  // 그래서 준비 기간이 같은 상품끼리 묶어서 여러 번 부르고, 공급 방식은 받아 둔 3개 중에서 화면에서 바로 고른다.
  const idsKey = ids.map((id) => `${id}:${getFor(id).prepDays}`).join(",");
  useEffect(() => {
    // 후보가 0개면 서버 요청 없이 빈 상태를 보여준다 (keywordIds가 비면 서버가 400을 돌려준다)
    if (ids.length === 0) return;
    let alive = true;
    const groups = new Map(); // 준비 기간 → 상품 id들
    ids.forEach((id) => {
      const days = getFor(id).prepDays;
      groups.set(days, [...(groups.get(days) ?? []), id]);
    });
    Promise.all([...groups].map(([days, list]) => api.getBoard(list, days, asOf).then((res) => ({ res, days }))))
      .then((results) => {
        if (!alive) return;
        // 상품마다 "어떤 준비 기간으로 계산한 결과인지"(_prepDays)를 붙여 하나로 합친다
        setBoard({
          dataAsOf: results[0]?.res.dataAsOf,
          items: results.flatMap(({ res, days }) => (res.items ?? []).map((item) => ({ ...item, _prepDays: days }))),
        });
        setError(null);
      })
      .catch((e) => alive && setError(e ?? new Error("후보 상품을 불러오지 못했어요.")));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey, reloadKey, asOf]);

  const rows = ids.length === 0 ? [] : (board?.items ?? []).filter((i) => ids.includes(i.keywordId)).map((item) => ({
    item,
    ev: evaluateItem(item, getFor(item.keywordId)), // 서버가 준 공급 방식별 판정 중 이 상품에 맞게 고른 것을 쓴다
  }));
  const categories = [...new Set(rows.map((r) => r.item.category).filter(Boolean))];
  const shown = sortRows(
    rows
      .filter((r) => matchesJudgmentFilter(r.ev.judgment, judgment))
      .filter((r) => category === ALL_CATEGORY || r.item.category === category),
    sortKey,
  );
  const anySwitched = rows.some((r) => r.ev.switchedToSea);
  const loading = ids.length > 0 && board === null && !error;

  const openAdd = () => {
    if (isFull) {
      setNotice(`후보는 최대 ${MAX_CANDIDATES}개까지만 비교할 수 있어요. 하나를 삭제한 뒤 추가해 주세요.`);
      return;
    }
    setNotice("");
    setModalOpen(true);
  };

  let content;
  if (ids.length === 0) {
    content = (
      <EmptyState title="아직 후보 상품이 없어요." description="상품을 추가해서 발주 타이밍을 비교해 보세요.">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button onClick={openAdd} className="px-6">
            상품 추가
          </Button>
          {recommended.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-bd-faint">추천:</span>
              {recommended.map((item) => (
                <button
                  key={item.keywordId}
                  type="button"
                  onClick={() => setAll([...ids, item.keywordId])}
                  className="cursor-pointer rounded-md border border-bd-line bg-surface px-3 py-2 text-xs font-medium text-bd-text hover:bg-bd-field"
                >
                  {item.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </EmptyState>
    );
  } else if (loading) {
    // 불러오는 중: 후보 개수만큼 카드 모양 회색 블록 (Figma 시안 없음: 임의로 만든 것)
    content = (
      <div aria-busy="true" className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        <p role="status" className="sr-only">
          후보 상품을 불러오는 중이에요
        </p>
        {ids.map((id) => (
          <CandidateCardSkeleton key={id} />
        ))}
      </div>
    );
  } else if (rows.length === 0) {
    content = (
      <EmptyState title="분석 데이터가 있는 후보 상품이 없어요." description="다른 상품을 추가하거나 잠시 뒤에 다시 확인해 주세요." />
    );
  } else if (shown.length === 0) {
    content = (
      <EmptyState title="조건에 맞는 후보 상품이 없어요." description="필터를 전체로 변경하거나, 상품을 추가해보세요." />
    );
  } else {
    content = (
      <FlipGrid
        className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
        items={shown.map(({ item, ev }) => ({
          id: item.keywordId,
          node: (
            <CandidateCard
              item={item}
              ev={ev}
              // 내 설정이 서버 계산 기준(준비 기간, 추천 공급 방식)과 같을 때만 서버 안내 문장을 쓴다.
              // 추천 공급 방식이 없는 상품(선행/포화)의 문장은 단계 설명이라 공급 방식과 무관하다.
              serverLineOk={
                getFor(item.keywordId).prepDays === item._prepDays &&
                (item.bestOption == null || getFor(item.keywordId).supplyType === item.bestOption)
              }
              settings={getFor(item.keywordId)}
              onSettingsChange={(patch) => update(item.keywordId, patch)}
              onRemove={remove}
            />
          ),
        }))}
      />
    );
  }

  // 불러오기에 실패하면 페이지 전체를 오류 카드로 바꾼다. retryable이 false면 "다시 시도"는 숨긴다.
  if (error) {
    return (
      <ErrorStateCard
        error={error}
        variant="server"
        onRetry={
          error.retryable === false
            ? undefined
            : () => {
                setError(null);
                setReloadKey((k) => k + 1);
              }
        }
      />
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="min-w-[320px] max-w-[660px] flex-1">
          <h1 className="text-[36px] leading-[1.15] font-bold tracking-[-0.02em] text-bd-title md:text-[44px]">관심상품</h1>
          <p className="mt-3 text-base leading-6 text-bd-faint">관심 상품을 한눈에 비교하고, 발주 타이밍을 판단하세요.</p>
          {asOf && (
            <p className="mt-3 inline-block rounded-full bg-ink-1 px-3 py-1 text-xs font-bold text-white">
              재현 모드 · {asOf} 기준
            </p>
          )}
        </div>
        <div className="flex items-center gap-4 whitespace-nowrap">
          <p className="flex items-center gap-2.5 rounded-full bg-surface px-4 py-2 text-[13px] leading-5 text-bd-faint ring-1 ring-bd-line">
            <span className="h-1.5 w-16 overflow-hidden rounded-full bg-track" aria-hidden="true">
              <span className="block h-full rounded-full bg-ink-1 transition-all duration-300" style={{ width: `${Math.min(100, (ids.length / MAX_CANDIDATES) * 100)}%` }} />
            </span>
            <span>
              {MAX_CANDIDATES}개 중 <span className="font-bold text-ink-1">{ids.length}</span>개 선택됨
            </span>
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-ink-1 px-5 text-white transition-transform hover:-translate-y-0.5"
          >
            <span className="text-xl leading-[31px] font-medium">+</span>
            <span className="text-sm leading-[22px] font-bold">상품 추가</span>
          </button>
        </div>
      </div>
      {notice && (
        <p role="alert" className="mt-3 text-right text-[13px] leading-5 font-bold text-bd-late">
          {notice}
        </p>
      )}

      {anySwitched && (
        <p role="alert" className="mt-3 text-[13px] leading-5 font-bold text-bd-late">
          {AIR_BANNED_MESSAGE}
        </p>
      )}

      <div className="mt-6">
        <BoardFilters
          judgment={judgment}
          onJudgment={setJudgment}
          sortKey={sortKey}
          onSort={setSortKey}
          categories={categories}
          category={category}
          onCategory={setCategory}
        />
      </div>

      <div className="mt-6">{content}</div>

      {savedFeed.list.length > 0 && (
        <div className="mt-10">
          <h2 className="text-xl leading-7 font-bold text-bd-title">저장한 오늘 뜨는 상품</h2>
          <p className="mt-1 text-sm text-bd-faint">판정 분석 대상이 아닌 새 후보예요. 눌러서 상세를 볼 수 있어요.</p>
          <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {savedFeed.list.map((x) => (
              <li key={x.productKey} className="relative flex items-center gap-3 rounded-2xl border border-bd-line bg-surface px-5 py-4 shadow-[0px_3px_12px_rgba(16,32,51,0.05)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_24px_rgba(0,0,0,0.1)]">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg leading-7 font-bold text-bd-ink">{x.name}</p>
                  {x.kind && <span className="mt-1 inline-block rounded-full bg-bd-tag px-2.5 py-0.5 text-xs text-bd-muted">{x.kind}</span>}
                </div>
                <Link to={`/feed/${encodeURIComponent(x.productKey)}`} className="absolute inset-0 rounded-2xl" aria-label={`${x.name} 상세 보기`} />
                <button
                  type="button"
                  onClick={() => savedFeed.remove(x.productKey)}
                  aria-label={`${x.name} 저장 해제`}
                  className="relative z-10 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-1 transition hover:bg-surface-soft"
                >
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
                    <path d="M6 3h12v18l-6-4-6 4z" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-10">
        <h2 className="text-xl leading-7 font-bold text-bd-title">최근 검색 기록</h2>
        {history.length === 0 ? (
          <p className="mt-2 text-sm text-bd-faint">아직 검색 기록이 없어요.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {history.map((query) => (
              <li key={query}>
                <button
                  type="button"
                  onClick={() => openHistory(query)}
                  className="cursor-pointer rounded-full border border-bd-line bg-surface px-4 py-2 text-sm text-bd-text transition-colors hover:border-ink-4 hover:bg-bd-field"
                >
                  {query}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <AddCandidateModal
        open={modalOpen}
        currentIds={ids}
        onSave={(selected) => {
          setAll(selected);
          setModalOpen(false);
        }}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
