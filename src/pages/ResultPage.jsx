import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "@/api";
import AddCandidateModal from "@/components/board/AddCandidateModal";
import BoardFilters from "@/components/board/BoardFilters";
import BoardSummaryBar from "@/components/board/BoardSummaryBar";
import CandidateCard from "@/components/board/CandidateCard";
import CandidateCardSkeleton from "@/components/board/CandidateCardSkeleton";
import CandidateTimeline from "@/components/board/CandidateTimeline";
import Button from "@/components/common/Button";
import PageHeader from "@/components/common/PageHeader";
import Pill from "@/components/common/Pill";
import ErrorStateCard from "@/components/ErrorStateCard";
import { ALL_CATEGORY } from "@/constants/board";
import { useOrderSettings } from "@/contexts/OrderSettingsContext";
import { useSearchHistory } from "@/contexts/SearchHistoryContext";
import useCandidates from "@/hooks/useCandidates";
import { AIR_BANNED_MESSAGE, MAX_CANDIDATES, evaluateItem, sortRows } from "@/utils/boardRules";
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
  const { settings } = useOrderSettings();
  const { ids, setAll, remove, isFull } = useCandidates();
  const { history } = useSearchHistory();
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
  const [sortKey, setSortKey] = useState("score");
  const [category, setCategory] = useState(ALL_CATEGORY);
  const [modalOpen, setModalOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [view, setView] = useState("card"); // "card" | "timeline"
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
  // 준비 기간/공급 방식을 바꾼 것은 다시 부르지 않고 화면에서 바로 다시 계산한다.
  const idsKey = ids.join(",");
  useEffect(() => {
    // 후보가 0개면 서버 요청 없이 빈 상태를 보여준다 (keywordIds가 비면 서버가 400을 돌려준다)
    if (ids.length === 0) return;
    let alive = true;
    api
      .getBoard(ids, settings.prepDays, asOf)
      .then((data) => {
        if (!alive) return;
        setBoard(data);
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
    ev: evaluateItem(item, settings), // 내 발주 설정으로 여유일/판정을 직접 계산
  }));
  const categories = [...new Set(rows.map((r) => r.item.category).filter(Boolean))];
  const shown = sortRows(
    rows
      .filter((r) => judgment === "ALL" || r.ev.judgment === judgment)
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
    content =
      view === "timeline" ? (
        <CandidateTimeline rows={shown} dataAsOf={board?.dataAsOf} />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {shown.map(({ item, ev }) => (
            <CandidateCard
              key={item.keywordId}
              item={item}
              ev={ev}
              // 내 설정이 서버 계산 기준(준비 기간, 추천 공급 방식)과 같을 때만 서버 안내 문장을 쓴다.
              // 추천 공급 방식이 없는 상품(선행/포화)의 문장은 단계 설명이라 공급 방식과 무관하다.
              serverLineOk={
                settings.prepDays === board?.prepDays &&
                (item.bestOption == null || settings.supplyType === item.bestOption)
              }
              onRemove={remove}
            />
          ))}
        </div>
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
      <PageHeader pageName="후보 보드" hideSummary />

      <div className="mt-14 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="min-w-[320px] max-w-[660px] flex-1">
          <h1 className="text-[30px] leading-[47px] font-bold text-bd-title">내 후보 상품 보드</h1>
          <p className="mt-2 text-sm leading-[22px] text-bd-faint">관심 상품을 한눈에 비교하고, 발주 타이밍을 판단하세요.</p>
          {asOf && (
            <p className="mt-2 inline-block rounded-md bg-tag px-2.5 py-1 text-xs font-bold text-primary">
              재현 모드 · {asOf} 기준
            </p>
          )}
        </div>
        <div className="flex items-center gap-4 whitespace-nowrap">
          <p className="text-[13px] leading-5 text-bd-faint">
            {MAX_CANDIDATES}개 중 <span className="font-bold text-bd-brand">{ids.length}</span>개 선택됨
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="flex w-32 cursor-pointer items-center justify-center gap-2 rounded-lg bg-bd-brand p-3 text-white"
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

      <div className="mt-6">
        <BoardSummaryBar />
      </div>
      {anySwitched && (
        <p role="alert" className="mt-3 text-[13px] leading-5 font-bold text-bd-late">
          {AIR_BANNED_MESSAGE}
        </p>
      )}

      <div className="mt-6 flex items-center gap-2">
        <Pill variant="tab" active={view === "card"} aria-pressed={view === "card"} onClick={() => setView("card")}>
          카드형
        </Pill>
        <Pill
          variant="tab"
          active={view === "timeline"}
          aria-pressed={view === "timeline"}
          onClick={() => setView("timeline")}
        >
          타임라인
        </Pill>
      </div>

      <div className="mt-4">
        <BoardFilters
          judgment={judgment}
          onJudgment={setJudgment}
          sortKey={sortKey}
          onSort={setSortKey}
          categories={categories}
          category={category}
          onCategory={setCategory}
          showSort={view !== "timeline"}
        />
      </div>

      <div className="mt-6">{content}</div>

      <div className="mt-10">
        <h2 className="text-base leading-6 font-bold text-bd-title">최근 검색 기록</h2>
        {history.length === 0 ? (
          <p className="mt-2 text-sm text-bd-faint">아직 검색 기록이 없어요.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {history.map((query) => (
              <li key={query}>
                <button
                  type="button"
                  onClick={() => openHistory(query)}
                  className="cursor-pointer rounded-md border border-bd-line bg-surface px-3 py-2 text-sm text-bd-text hover:bg-bd-field"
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
