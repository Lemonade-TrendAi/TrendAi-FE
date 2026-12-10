import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PRODUCT_IMAGES } from "@/constants/productImages";
import { DEFAULT_TINT, PRODUCT_TINTS } from "@/constants/productTints";
import { PRODUCT_CATALOG } from "@/constants/products";
import { CATEGORY_ICON, CATEGORY_ICON_FALLBACK } from "@/constants/ui";
import BookmarkButton from "@/components/common/BookmarkButton";
import SaveFeedback from "@/components/common/SaveFeedback";
import useCandidateSave from "@/hooks/useCandidateSave";
import useSupportedKeywords from "@/hooks/useSupportedKeywords";

// 카드 한 장의 너비(px)와 카드 사이 간격(px). 화살표를 누르면 카드 한 장만큼 넘어간다.
const CARD_W = 440;
const CARD_GAP = 16;

// 상품 카드: 위에 흰 이미지 타일, 아래에 상품명. 점수/그래프 없이 상품만 보여주고, 누르면 상세 페이지로 간다.
function ProductCard({ keyword, saved, onToggle }) {
  const image = PRODUCT_IMAGES[keyword.keywordId];
  const [tintTop, tintBottom] = PRODUCT_TINTS[keyword.keywordId] ?? DEFAULT_TINT; // 상품 색에 맞춘 연한 배경
  return (
    <div style={{ width: CARD_W }} className="relative max-w-[82vw] shrink-0 snap-start">
    <BookmarkButton
      saved={saved}
      name={keyword.name}
      onClick={() => onToggle(keyword.keywordId)}
      className="absolute top-4 right-4 z-10"
    />
    <Link
      to={`/detail/${keyword.keywordId}`}
      aria-label={`${keyword.name} 상세 보기`}
      className="group block cursor-pointer"
    >
      <div
        style={{ background: `linear-gradient(to bottom, ${tintTop}, ${tintBottom})` }}
        className="flex h-[300px] items-center justify-center overflow-hidden rounded-3xl bg-surface transition-shadow duration-200 group-hover:shadow-md"
      >
        {image ? (
          <img
            src={image}
            alt=""
            loading="lazy"
            className="h-full w-full object-contain p-4 transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <img src={CATEGORY_ICON[keyword.category] ?? CATEGORY_ICON_FALLBACK} alt="" className="size-10 opacity-60" />
        )}
      </div>
      <h3 className="mt-6 text-center text-2xl leading-[1.3] font-bold text-ink-1">{keyword.name}</h3>
      {keyword.desc && (
        <p className="mt-3 text-center text-base leading-normal whitespace-pre-line text-ink-3">{keyword.desc}</p>
      )}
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
      className={`flex size-11 items-center justify-center rounded-full bg-[#e8e8ec] transition-colors ${
        disabled ? "cursor-default text-ink-7" : "cursor-pointer text-ink-1 hover:bg-[#dcdce0]"
      }`}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d={direction === "prev" ? "M10 3 5 8l5 5" : "M6 3l5 5-5 5"} />
      </svg>
    </button>
  );
}

// 카테고리 한 줄: 제목 + 가로로 넘기는 상품 카드 목록. 상품이 늘어 화면을 넘치면 오른쪽 화살표/스와이프로 넘긴다.
function CategoryRow({ category, list, savedIds, onToggle }) {
  const scroller = useRef(null);
  const [edge, setEdge] = useState({ canPrev: false, canNext: false });

  // 스크롤 위치를 보고 화살표 활성/비활성(그리고 넘칠 때만 화살표 표시)을 정한다
  const update = () => {
    const el = scroller.current;
    if (!el) return;
    setEdge({
      canPrev: el.scrollLeft > 4,
      canNext: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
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
    <section className="mt-12">
      <h2 className="text-xl leading-[30px] font-bold text-ink-1">
        {category} <span className="text-base font-normal text-ink-5">{list.length}</span>
      </h2>
      <div
        ref={scroller}
        onScroll={update}
        style={{ gap: CARD_GAP }}
        className="mt-4 flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {list.map((keyword) => (
          <ProductCard key={keyword.keywordId} keyword={keyword} saved={savedIds.includes(keyword.keywordId)} onToggle={onToggle} />
        ))}
      </div>
      {overflowing && (
        <div className="mt-6 flex justify-end gap-3">
          <ArrowButton direction="prev" disabled={!edge.canPrev} onClick={() => move(-1)} />
          <ArrowButton direction="next" disabled={!edge.canNext} onClick={() => move(1)} />
        </div>
      )}
    </section>
  );
}

// 상품 페이지: 카테고리별로 나눠서 상품 카드만 보여준다. 위의 칩으로 카테고리 하나만 골라볼 수도 있다.
export default function ProductsPage() {
  const [selected, setSelected] = useState("전체");
  const { savedIds, onToggle, feedbackProps } = useCandidateSave();

  // 카테고리별로 묶기 (정해둔 순서대로, 모르는 카테고리는 뒤에)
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

  const visibleGroups = selected === "전체" ? groups : groups.filter(([c]) => c === selected);

  return (
    <>
      <p className="mt-4 text-[36px] leading-[1.15] font-bold tracking-[-0.02em] text-ink-1 md:text-[44px]">
        시즌 상품 둘러보기.
      </p>

      {/* 카테고리 선택: 회색 알약 안에서 선택된 항목만 검은 알약으로 강조 (세그먼트 컨트롤) */}
      {/* 같은 줄 오른쪽 끝에 오늘 뜨는 상품 보기 링크: 상단 메뉴에서 "트렌드"가 빠져서 이 페이지로 가는 통로를 여기에 둔다 */}
      <div className="mt-9 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 md:mt-12">
        {groups.length > 0 ? (
          <div role="tablist" aria-label="카테고리" className="inline-flex max-w-full overflow-x-auto rounded-full bg-surface p-1.5 shadow-[0_1px_3px_rgba(0,0,0,0.08)] ring-1 ring-border">
            {["전체", ...groups.map(([c]) => c)].map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={selected === c}
                onClick={() => setSelected(c)}
                className={`shrink-0 cursor-pointer rounded-full px-[22px] py-2.5 text-base whitespace-nowrap transition-colors duration-200 ${
                  selected === c ? "bg-[#1c1c1e] font-bold text-white" : "text-ink-2 hover:text-ink-1"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        ) : (
          <span />
        )}
        <Link
          to="/trending"
          className="inline-flex h-11 items-center rounded-full bg-[#1c1c1e] px-5 text-[15px] font-bold text-white transition-colors hover:bg-black"
        >
          급상승 순위 보기
        </Link>
      </div>

      {listError && <p className="mt-12 text-base text-ink-5">상품 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>}

      {visibleGroups.map(([category, list]) => (
        <CategoryRow key={category} category={category} list={list} savedIds={savedIds} onToggle={onToggle} />
      ))}

      <SaveFeedback {...feedbackProps} />
    </>
  );
}
