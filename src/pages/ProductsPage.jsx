import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PRODUCT_IMAGES } from "@/constants/productImages";
import { DEFAULT_TINT, PRODUCT_TINTS } from "@/constants/productTints";
import { PRODUCT_CATALOG } from "@/constants/products";
import { CATEGORY_ICON, CATEGORY_ICON_FALLBACK } from "@/constants/ui";
import BookmarkButton from "@/components/common/BookmarkButton";
import SaveFeedback from "@/components/common/SaveFeedback";
import useCandidateSave from "@/hooks/useCandidateSave";
import useReveal from "@/hooks/useReveal";
import useSupportedKeywords from "@/hooks/useSupportedKeywords";

// 참고한 구성: 애플 스토어(상품별 색 타일), 넷플릭스·에어비앤비(카테고리 줄 + 좌우 넘기기, 호버 시 떠오름), 무신사(검색 + 카테고리 탭).
// 카드 한 장의 너비(px)와 카드 사이 간격(px). 화살표를 누르면 카드 한 장만큼 넘어간다.
const CARD_W = 400;
const CARD_GAP = 20;

// 스크롤하면 아래에서 위로 부드럽게 나타나는 틀
function Reveal({ delay = 0, className = "", children }) {
  const [ref, shown] = useReveal(0.1);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${shown ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"} ${className}`}
    >
      {children}
    </div>
  );
}

// 상품 카드: 위에 상품 색에 맞춘 이미지 타일, 아래에 이름·분야·설명. 누르면 상세 페이지로 간다.
// fixed: 가로 넘기기 줄에서는 고정 너비, 한 분야만 골라 격자로 볼 때는 칸 너비에 맞춘다.
function ProductCard({ keyword, saved, onToggle, fixed }) {
  const image = PRODUCT_IMAGES[keyword.keywordId];
  const [tintTop, tintBottom] = PRODUCT_TINTS[keyword.keywordId] ?? DEFAULT_TINT; // 상품 색에 맞춘 연한 배경
  return (
    <div style={fixed ? { width: CARD_W } : undefined} className={`group relative ${fixed ? "max-w-[82vw] shrink-0 snap-start" : "w-full"}`}>
      <BookmarkButton
        saved={saved}
        name={keyword.name}
        onClick={() => onToggle(keyword.keywordId)}
        className="absolute top-4 right-4 z-10 rounded-full bg-white/85 shadow-sm backdrop-blur"
      />
      <Link to={`/detail/${keyword.keywordId}`} aria-label={`${keyword.name} 상세 보기`} className="block cursor-pointer">
        <div
          style={{ background: `linear-gradient(to bottom, ${tintTop}, ${tintBottom})` }}
          className="relative flex h-[290px] items-center justify-center overflow-hidden rounded-3xl shadow-[0_1px_3px_rgba(0,0,0,0.06)] transition-all duration-300 group-hover:-translate-y-1.5 group-hover:shadow-[0_22px_44px_rgba(0,0,0,0.16)]"
        >
          {image ? (
            <img src={image} alt="" loading="lazy" className="h-full w-full object-contain p-5 transition-transform duration-500 group-hover:scale-[1.07]" />
          ) : (
            <img src={CATEGORY_ICON[keyword.category] ?? CATEGORY_ICON_FALLBACK} alt="" className="size-10 opacity-60" />
          )}
          {/* 마우스를 올리면 아래에서 "자세히 보기"가 올라온다 */}
          <span className="absolute inset-x-0 bottom-4 flex justify-center opacity-0 transition-all duration-300 group-hover:opacity-100">
            <span className="translate-y-2 rounded-full bg-ink-1 px-4 py-2 text-sm font-bold text-white shadow-lg transition-transform duration-300 group-hover:translate-y-0">
              분석 보기 →
            </span>
          </span>
        </div>
        <div className="px-1 pt-5">
          <h3 className="text-[22px] leading-[1.3] font-bold tracking-[-0.01em] text-ink-1">{keyword.name}</h3>
          {keyword.desc && <p className="mt-2 line-clamp-2 text-[15px] leading-[1.6] whitespace-pre-line text-ink-4">{keyword.desc}</p>}
        </div>
      </Link>
    </div>
  );
}

function ArrowButton({ direction, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={direction === "prev" ? "이전 상품 보기" : "다음 상품 보기"}
      className={`flex size-11 items-center justify-center rounded-full bg-surface shadow-[0_1px_3px_rgba(0,0,0,0.08)] ring-1 ring-border transition-all ${
        disabled ? "cursor-default text-ink-7" : "cursor-pointer text-ink-1 hover:-translate-y-0.5 hover:shadow-md"
      }`}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={direction === "prev" ? "M10 3 5 8l5 5" : "M6 3l5 5-5 5"} />
      </svg>
    </button>
  );
}

// 분야 제목: 아이콘 + 이름 + 상품 수
function RowHead({ category, count, children }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex items-center gap-3.5">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-surface shadow-[0_1px_3px_rgba(0,0,0,0.08)] ring-1 ring-border">
          <img src={CATEGORY_ICON[category] ?? CATEGORY_ICON_FALLBACK} alt="" className="size-6 opacity-80" />
        </span>
        <div>
          <h2 className="text-[26px] leading-8 font-bold tracking-[-0.02em] text-ink-1">{category}</h2>
          <p className="text-sm leading-5 text-ink-5">상품 {count}개</p>
        </div>
      </div>
      {children}
    </div>
  );
}

// 분야 한 줄: 제목 + 가로로 넘기는 상품 카드 목록. 넘칠 때는 제목 오른쪽 화살표, 양옆 그림자, 아래 스크롤 위치 막대로 넘길 수 있다.
function CategoryRow({ category, list, savedIds, onToggle }) {
  const scroller = useRef(null);
  const [edge, setEdge] = useState({ canPrev: false, canNext: false, thumb: 100, left: 0 });

  // 스크롤 위치를 보고 화살표 활성/비활성, 스크롤 막대(길이·위치)를 정한다
  const update = () => {
    const el = scroller.current;
    if (!el) return;
    setEdge({
      canPrev: el.scrollLeft > 4,
      canNext: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
      thumb: Math.min(100, (el.clientWidth / el.scrollWidth) * 100),
      left: (el.scrollLeft / el.scrollWidth) * 100,
    });
  };

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [list.length]);

  const move = (dir) => scroller.current?.scrollBy({ left: dir * (CARD_W + CARD_GAP), behavior: "smooth" });
  const overflowing = edge.canPrev || edge.canNext;

  return (
    <Reveal className="mt-14">
      <RowHead category={category} count={list.length}>
        {overflowing && (
          <div className="flex gap-2.5">
            <ArrowButton direction="prev" disabled={!edge.canPrev} onClick={() => move(-1)} />
            <ArrowButton direction="next" disabled={!edge.canNext} onClick={() => move(1)} />
          </div>
        )}
      </RowHead>
      <div className="relative mt-6">
        <div
          ref={scroller}
          onScroll={update}
          style={{ gap: CARD_GAP }}
          className="-mx-1 flex snap-x snap-mandatory overflow-x-auto scroll-smooth px-1 pt-2 pb-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {list.map((keyword) => (
            <ProductCard key={keyword.keywordId} keyword={keyword} saved={savedIds.includes(keyword.keywordId)} onToggle={onToggle} fixed />
          ))}
        </div>
        {/* 더 넘길 곳이 있으면 해당 쪽 가장자리를 배경색으로 살짝 흐리게 (이어지는 느낌) */}
        <div className={`pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-bg to-transparent transition-opacity duration-300 ${edge.canPrev ? "opacity-100" : "opacity-0"}`} />
        <div className={`pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-bg to-transparent transition-opacity duration-300 ${edge.canNext ? "opacity-100" : "opacity-0"}`} />
      </div>
      {overflowing && (
        <div className="mx-auto h-1 w-40 rounded-full bg-black/10" aria-hidden="true">
          <div className="h-full rounded-full bg-ink-1 transition-[margin] duration-150" style={{ width: `${edge.thumb}%`, marginLeft: `${edge.left}%` }} />
        </div>
      )}
    </Reveal>
  );
}

// 한 분야만 골랐거나 검색 중일 때: 가로 넘기기 대신 격자로 한눈에 보여 준다
function CategoryGrid({ category, list, savedIds, onToggle }) {
  return (
    <Reveal className="mt-14">
      <RowHead category={category} count={list.length} />
      <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((keyword, i) => (
          <Reveal key={keyword.keywordId} delay={Math.min(i, 5) * 60}>
            <ProductCard keyword={keyword} saved={savedIds.includes(keyword.keywordId)} onToggle={onToggle} />
          </Reveal>
        ))}
      </div>
    </Reveal>
  );
}

// 상품 페이지: 분야별로 나눠서 상품 카드만 보여준다. 위의 탭으로 분야 하나만 골라볼 수 있고, 검색창으로 이름을 찾을 수 있다.
export default function ProductsPage() {
  const [selected, setSelected] = useState("전체");
  const [query, setQuery] = useState("");
  const { savedIds, onToggle, feedbackProps } = useCandidateSave();

  // 분야별로 묶기 (정해둔 순서대로, 모르는 분야는 뒤에)
  // 셀러에게 보여줄 상품(poolRole이 MONITORING/SHOWCASE)만 남긴다. 서버 목록을 불러오기 전에는 비워 둔다.
  const { list: supportedList, error: listError } = useSupportedKeywords();
  const groups = useMemo(() => {
    const visible = new Set((supportedList ?? []).map((k) => k.keywordId));
    const map = new Map();
    for (const k of PRODUCT_CATALOG.filter((p) => visible.has(p.keywordId))) {
      const c = k.category ?? "기타";
      if (!map.has(c)) map.set(c, []);
      map.get(c).push(k);
    }
    return [...map.entries()];
  }, [supportedList]);

  const total = groups.reduce((n, [, list]) => n + list.length, 0);
  const q = query.trim().toLowerCase();
  // 분야 탭 + 검색어(이름·설명에 포함)로 걸러서, 남은 상품이 없는 분야는 뺀다
  const visibleGroups = (selected === "전체" ? groups : groups.filter(([c]) => c === selected))
    .map(([c, list]) => [c, q ? list.filter((k) => `${k.name} ${k.desc ?? ""}`.toLowerCase().includes(q)) : list])
    .filter(([, list]) => list.length > 0);
  const gridMode = selected !== "전체" || q !== "";

  return (
    <>
      {/* 머리글: 작은 영문 라벨 + 큰 제목 + 요약 */}
      <div className="mt-4">
        <p className="text-xs font-bold tracking-[0.16em] text-ink-5">SEASON</p>
        <p className="mt-2 text-[36px] leading-[1.15] font-bold tracking-[-0.02em] text-ink-1 md:text-[44px]">시즌 상품 둘러보기.</p>
        {total > 0 && (
          <p className="mt-3 text-base leading-6 text-ink-4">
            지금 시즌에 맞춰 지켜보고 있는 상품 <b className="font-bold text-ink-1 tabular-nums">{total}</b>개, 분야 <b className="font-bold text-ink-1 tabular-nums">{groups.length}</b>개예요.
          </p>
        )}
      </div>

      {/* 분야 탭(상품 수 표시) + 검색창, 오른쪽 끝에 급상승 순위 링크 (상단 메뉴에서 "트렌드"가 빠져서 그 통로를 여기에 둔다) */}
      <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3 md:mt-10">
        {groups.length > 0 && (
          <div role="tablist" aria-label="분야" className="inline-flex max-w-full overflow-x-auto rounded-full bg-surface p-1.5 shadow-[0_1px_3px_rgba(0,0,0,0.08)] ring-1 ring-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[["전체", total], ...groups.map(([c, list]) => [c, list.length])].map(([c, n]) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={selected === c}
                onClick={() => setSelected(c)}
                className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-base whitespace-nowrap transition-colors duration-200 ${
                  selected === c ? "bg-[#1c1c1e] font-bold text-white shadow-md" : "text-ink-2 hover:bg-surface-soft hover:text-ink-1"
                }`}
              >
                {c}
                <span className={`text-xs tabular-nums ${selected === c ? "text-white/60" : "text-ink-5"}`}>{n}</span>
              </button>
            ))}
          </div>
        )}
        {groups.length > 0 && (
          <label className="relative min-w-[200px] flex-1 md:max-w-[300px]">
            <span className="sr-only">상품 이름 검색</span>
            <svg className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-5" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <circle cx="7" cy="7" r="4.8" />
              <path d="m11 11 3 3" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="상품 이름 검색"
              className="h-[52px] w-full rounded-full bg-surface pr-4 pl-11 text-[15px] text-ink-1 shadow-[0_1px_3px_rgba(0,0,0,0.08)] ring-1 ring-border outline-none transition-shadow placeholder:text-ink-6 focus:ring-2 focus:ring-ink-1"
            />
          </label>
        )}
        <Link
          to="/trending"
          className="ml-auto inline-flex h-11 items-center rounded-full bg-[#1c1c1e] px-5 text-[15px] font-bold text-white transition-transform hover:-translate-y-0.5"
        >
          급상승 순위 보기 →
        </Link>
      </div>

      {listError && <p className="mt-12 text-base text-ink-5">상품 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>}

      {groups.length > 0 && visibleGroups.length === 0 && (
        <div className="mt-14 flex min-h-[260px] flex-col items-center justify-center gap-2 rounded-3xl bg-surface-soft px-6 text-center ring-1 ring-border/60">
          <p className="text-2xl font-bold text-ink-1">"{query}"에 맞는 상품이 없어요</p>
          <p className="text-base text-ink-4">다른 이름으로 찾아보거나 분야를 바꿔 보세요.</p>
        </div>
      )}

      {visibleGroups.map(([category, list]) =>
        gridMode ? (
          <CategoryGrid key={category} category={category} list={list} savedIds={savedIds} onToggle={onToggle} />
        ) : (
          <CategoryRow key={category} category={category} list={list} savedIds={savedIds} onToggle={onToggle} />
        ),
      )}

      <SaveFeedback {...feedbackProps} />
    </>
  );
}
