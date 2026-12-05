import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import tints from "@/constants/productTints.json";
import { PRODUCT_IMAGES } from "@/constants/productImages";
import { PRODUCT_CATALOG } from "@/constants/products";
import { CATEGORY_ICON, CATEGORY_ICON_FALLBACK } from "@/constants/ui";
import Modal from "@/components/common/Modal";
import useCandidates from "@/hooks/useCandidates";
import useSupportedKeywords from "@/hooks/useSupportedKeywords";
import { MAX_CANDIDATES } from "@/utils/boardRules";

// 카드 한 장의 너비(px)와 카드 사이 간격(px). 화살표를 누르면 카드 한 장만큼 넘어간다.
const CARD_W = 440;
const CARD_GAP = 16;

// 상품 카드: 위에 흰 이미지 타일, 아래에 상품명. 점수/그래프 없이 상품만 보여주고, 누르면 상세 페이지로 간다.
function BookmarkButton({ saved, name, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? `${name} 후보 보드에서 빼기` : `${name} 후보 보드에 저장`}
      className="absolute top-4 right-4 z-10 flex size-10 cursor-pointer items-center justify-center text-ink-1 transition hover:scale-110"
    >
      <svg width="21" height="21" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M6 3h12v18l-6-4-6 4z" />
      </svg>
    </button>
  );
}

function ProductCard({ keyword, saved, onToggle }) {
  const image = PRODUCT_IMAGES[keyword.keywordId];
  const tint = tints[keyword.keywordId];
  return (
    <div style={{ width: CARD_W }} className="relative max-w-[82vw] shrink-0 snap-start">
    <BookmarkButton saved={saved} name={keyword.name} onClick={() => onToggle(keyword.keywordId)} />
    <Link
      to={`/detail/${keyword.keywordId}`}
      aria-label={`${keyword.name} 상세 보기`}
      className="group block cursor-pointer"
    >
      <div
        style={tint ? { background: `linear-gradient(to bottom, ${tint[0]}, ${tint[1]})` } : undefined}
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
  const { ids: savedIds, toggle, remove } = useCandidates();
  const [fullOpen, setFullOpen] = useState(false); // 10개가 차서 저장 못 할 때 뜨는 "저장 목록" 팝업
  const [notice, setNotice] = useState("");

  // 저장 아이콘: 후보 보드(마이페이지)에 넣고 뺀다. 최대 개수면 넣지 않고 안내만 띄운다.
  const onToggle = (id) => {
    const wasSaved = savedIds.includes(id);
    const ok = toggle(id);
    if (!ok) return setFullOpen(true);
    setNotice(wasSaved ? "후보 보드에서 뺐어요." : "후보 보드에 저장했어요.");
  };
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 2200);
    return () => clearTimeout(t);
  }, [notice]);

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
      {groups.length > 0 && (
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

      {listError && <p className="mt-12 text-base text-ink-5">상품 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>}

      {visibleGroups.map(([category, list]) => (
        <CategoryRow key={category} category={category} list={list} savedIds={savedIds} onToggle={onToggle} />
      ))}

      <Modal
        open={fullOpen}
        onClose={() => setFullOpen(false)}
        title="저장 공간이 가득 찼어요"
        description={`후보는 최대 ${MAX_CANDIDATES}개까지 저장할 수 있어요.`}
      >
        <ul className="mt-5 max-h-[50vh] divide-y divide-divider overflow-y-auto">
          {savedIds.map((id, i) => {
            const item = PRODUCT_CATALOG.find((p) => p.keywordId === id);
            return (
              <li key={id} className="flex items-center gap-3 py-1.5">
                <span className="w-6 shrink-0 text-base font-bold text-ink-5 tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-base font-bold text-ink-1">{item?.name ?? `상품 ${id}`}</span>
                <button
                  type="button"
                  onClick={() => remove(id)}
                  aria-label={`${item?.name ?? "상품"} 저장 해제`}
                  className="flex size-10 shrink-0 cursor-pointer items-center justify-center text-ink-1 transition hover:scale-110"
                >
                  <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                    <path d="M6 3h12v18l-6-4-6 4z" />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
        {savedIds.length === 0 && <p className="mt-5 text-center text-sm text-ink-5">저장된 상품이 없어요.</p>}
        <button
          type="button"
          onClick={() => setFullOpen(false)}
          className="mt-5 h-11 w-full cursor-pointer rounded-full bg-[#1c1c1e] text-sm font-bold text-white transition-colors hover:bg-black"
        >
          {savedIds.length < MAX_CANDIDATES ? "저장" : "닫기"}
        </button>
      </Modal>

      {notice && (
        <div role="status" className="fixed bottom-8 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#1c1c1e] px-6 py-3 text-sm text-white shadow-lg">
          {notice}
        </div>
      )}
    </>
  );
}
