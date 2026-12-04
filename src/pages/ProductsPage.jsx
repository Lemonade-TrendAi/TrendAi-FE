import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api";
import Skeleton from "@/components/common/Skeleton";
import { CATEGORY_ICON, CATEGORY_ICON_FALLBACK } from "@/constants/ui";

// 카테고리 표시 순서 (여기 없는 카테고리는 뒤에 붙는다)
const CATEGORY_ORDER = ["소형가전", "방한용품", "크리스마스", "연말"];

// 카드 한 장의 너비(px)와 카드 사이 간격(px). 화살표를 누르면 카드 한 장만큼 넘어간다.
const CARD_W = 340;
const CARD_GAP = 16;

// 상품 카드: 위에 흰 이미지 타일, 아래에 상품명. 점수/그래프 없이 상품만 보여주고, 누르면 상세 페이지로 간다.
// (카탈로그엔 아직 image 필드가 없어서 이미지 자리는 카테고리 아이콘 플레이스홀더)
function ProductCard({ keyword }) {
  return (
    <Link
      to={`/detail/${keyword.keywordId}`}
      aria-label={`${keyword.name} 상세 보기`}
      style={{ width: CARD_W }}
      className="group block max-w-[82vw] shrink-0 cursor-pointer snap-start"
    >
      <div className="flex h-[220px] items-center justify-center rounded-3xl bg-surface transition-shadow duration-200 group-hover:shadow-md">
        <img src={CATEGORY_ICON[keyword.category] ?? CATEGORY_ICON_FALLBACK} alt="" className="size-10 opacity-60" />
      </div>
      <h3 className="mt-6 text-center text-2xl leading-[1.3] font-bold text-ink-1">{keyword.name}</h3>
      {keyword.aliases?.length > 0 && (
        <p className="mt-2 truncate text-center text-sm text-ink-5">{keyword.aliases.join(" · ")}</p>
      )}
    </Link>
  );
}

function ProductCardSkeleton() {
  return (
    <div aria-hidden="true" style={{ width: CARD_W }} className="max-w-[82vw] shrink-0">
      <Skeleton className="h-[220px] w-full rounded-3xl" />
      <Skeleton className="mx-auto mt-6 h-6 w-[60%] rounded-md" />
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
function CategoryRow({ category, list }) {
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
          <ProductCard key={keyword.keywordId} keyword={keyword} />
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
  const [keywords, setKeywords] = useState([]);
  const [status, setStatus] = useState("loading");
  const [selected, setSelected] = useState("전체");

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    api
      .getKeywords()
      .then((data) => {
        if (!alive) return;
        setKeywords(data?.keywords ?? []);
        setStatus("done");
      })
      .catch(() => alive && setStatus("error"));
    return () => {
      alive = false;
    };
  }, []);

  // 카테고리별로 묶기 (정해둔 순서대로, 모르는 카테고리는 뒤에)
  const groups = useMemo(() => {
    const map = new Map();
    for (const k of keywords) {
      const c = k.category ?? "기타";
      if (!map.has(c)) map.set(c, []);
      map.get(c).push(k);
    }
    const rank = (c) => (CATEGORY_ORDER.includes(c) ? CATEGORY_ORDER.indexOf(c) : CATEGORY_ORDER.length);
    return [...map.entries()].sort((a, b) => rank(a[0]) - rank(b[0]));
  }, [keywords]);

  const visibleGroups = selected === "전체" ? groups : groups.filter(([c]) => c === selected);

  return (
    <>
      <p className="mt-4 text-[36px] leading-[1.15] font-bold tracking-[-0.02em] text-ink-1 md:text-[44px]">
        상품 둘러보기.
      </p>

      {status === "error" && (
        <p className="mt-6 text-sm text-ink-5">상품 목록을 불러오지 못했어요. 잠시 후 다시 확인해 주세요.</p>
      )}

      {/* 카테고리 선택: 회색 알약 안에서 선택된 항목만 검은 알약으로 강조 (세그먼트 컨트롤) */}
      {status === "done" && groups.length > 0 && (
        <div className="mt-9 flex justify-start md:mt-12">
          <div role="tablist" aria-label="카테고리" className="inline-flex max-w-full overflow-x-auto rounded-full bg-[#e8e8ec] p-1.5">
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
        </div>
      )}

      {status === "loading" && (
        <div aria-busy="true" style={{ gap: CARD_GAP }} className="mt-10 flex overflow-hidden">
          <p role="status" className="sr-only">
            상품 목록을 불러오는 중이에요
          </p>
          {Array.from({ length: 4 }, (_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      )}

      {visibleGroups.map(([category, list]) => (
        <CategoryRow key={category} category={category} list={list} />
      ))}
    </>
  );
}
